"""
Fold the norms into the convolutions, squeeze the weights to 8 bits and write
one file for the browser. python export.py <data dir>

Writes public/wing-net.bin, results/evaluation.csv (the 8-bit network, on
drawings it never saw) and results/parity.json (a fixture for the browser engine).
"""
import copy
import csv
import json
import sys
from pathlib import Path

import numpy as np
import torch
from torch.nn.utils.fusion import fuse_conv_bn_eval

from model import WingNet
from wings import sample

HERE = Path(__file__).parent
data = Path(sys.argv[1])
torch.set_num_threads(4)
net = WingNet()
net.load_state_dict(torch.load(data / "wingnet.pt"))
net.eval()

flat = copy.deepcopy(net)
blob, layers = b"", []
for name in ["e1", "e2", "e3", "e4", "m1", "look", "m2", "d3", "d2", "d1", "out"]:
    m = getattr(flat, name)
    if hasattr(m, "norm"):
        m.conv = fuse_conv_bn_eval(m.conv, m.norm)
        m.norm = torch.nn.Identity()
        m = m.conv
    w, b = m.weight.data, m.bias.data
    scale = w.flatten(1).abs().amax(1).clamp(min=1e-8) / 127
    q = torch.round(w.flatten(1) / scale[:, None]).to(torch.int8)
    w.copy_((q.float() * scale[:, None]).view_as(w))  # evaluate exactly what ships
    at = len(blob)
    blob += scale.numpy().astype("<f4").tobytes() + b.numpy().astype("<f4").tobytes() + q.numpy().tobytes()
    blob += b"\0" * (-len(blob) % 4)
    layers.append({"name": name, "in": w.shape[1], "out": w.shape[0], "stride": m.stride[0] if w.dim() == 4 else 0, "at": at})
head = json.dumps({"params": sum(p.numel() for p in flat.parameters()), "layers": layers}).encode()
head += b" " * (-len(head) % 4)
out = HERE.parents[1] / "public" / "wing-net.bin"
out.write_bytes(np.uint32(len(head)).tobytes() + head + blob)
print(out.name, out.stat().st_size, "bytes")


def run(model, x):
    with torch.no_grad():
        return torch.cat([model(b[:, None].float() / 255) for b in torch.from_numpy(x).split(64)]).numpy()


(HERE / "results").mkdir(exist_ok=True)
rows = []
for mode, what in (("full", "both wings drawn"), ("fore", "only the forewing drawn"), ("fore-part", "part of the forewing drawn"), ("parts", "scattered pieces drawn"), ("hind", "only the hindwing drawn")):
    pairs = [sample(9500000 + i, mode) for i in range(200)]
    x, y = np.stack([p[0] for p in pairs]), np.stack([p[1] for p in pairs]).astype(np.float32)
    row = [mode, what, len(x)]
    for model in (net, flat):
        p = run(model, x)
        for i in (0, 3):
            a, b = p[:, i] < 0, y[:, i] < 0
            row.append(round(float(((a & b).sum((1, 2)) / np.maximum((a | b).sum((1, 2)), 1)).mean()), 4))
    rows.append(row)
    print(row)
with open(HERE / "results" / "evaluation.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["mode", "what_was_drawn", "drawings", "float_forewing_iou", "float_hindwing_iou", "int8_forewing_iou", "int8_hindwing_iou"])
    w.writerows(rows)

x, _ = sample(9700001, "fore")
(HERE / "results" / "parity.json").write_text(json.dumps({"ink": x.flatten().tolist(), "fields": np.round(run(flat, x[None])[0], 4).flatten().tolist()}))
