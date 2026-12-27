"""
Train WingNet. python train.py <data dir> <minutes> [resume]
Writes wingnet.pt next to the data and results/training.csv here. With "resume"
it carries on from wingnet.pt at a lower rate and adds to the same log.
"""
import csv
import glob
import math
import sys
import time
from pathlib import Path

import numpy as np
import torch

from model import WingNet, loss_fn

HERE = Path(__file__).parent
data, minutes = Path(sys.argv[1]), float(sys.argv[2])
torch.manual_seed(7)
torch.set_num_threads(4)

files = sorted(glob.glob(str(data / "train-*.npz")))
sets = [np.load(f) for f in files]
X = torch.from_numpy(np.concatenate([s["x"] for s in sets]))
Y = torch.from_numpy(np.concatenate([s["y"] for s in sets]))
held = np.load(data / "held.npz")
HX, HY = torch.from_numpy(held["x"][:512]), torch.from_numpy(held["y"][:512]).float()
print(len(X), "drawings", flush=True)

resume = "resume" in sys.argv
log = HERE / "results" / "training.csv"
net = WingNet().to(memory_format=torch.channels_last)
if resume:
    net.load_state_dict(torch.load(data / "wingnet.pt"))
    before = [r for r in csv.reader(open(log))][1:]
top = 1.8e-3 if resume else 3e-3
opt = torch.optim.AdamW(net.parameters(), 3e-3, weight_decay=1e-4)
batch, rows, t0, step, run = 48, [], time.time(), 0, None
step0, min0 = (int(before[-1][0]), float(before[-1][1])) if resume else (0, 0.0)
print(sum(p.numel() for p in net.parameters()), "parameters", flush=True)


def iou(p, y, i):
    a, b = p[:, i] < 0, y[:, i] < 0
    return ((a & b).sum((1, 2)) / (a | b).sum((1, 2)).clamp(min=1)).mean().item()


while (gone := (time.time() - t0) / 60 / minutes) < 1:
    lr = top * min(1, (step + 1) / 100) * (0.5 + 0.5 * math.cos(math.pi * gone)) + 1e-5
    for g in opt.param_groups:
        g["lr"] = lr
    i = torch.randint(0, len(X), (batch,))
    loss = loss_fn(net(X[i, None].float() / 255), Y[i].float())
    opt.zero_grad(set_to_none=True)
    loss.backward()
    opt.step()
    run = loss.item() if run is None else run * .98 + loss.item() * .02
    step += 1
    if step % 250 == 0:
        net.eval()
        with torch.no_grad():
            p = torch.cat([net(b[:, None].float() / 255) for b in HX.split(64)])
        net.train()
        rows.append([step0 + step, round(min0 + (time.time() - t0) / 60, 2), round(run, 4), round(loss_fn(p, HY).item(), 4), round(iou(p, HY, 0), 4), round(iou(p, HY, 3), 4)])
        print(rows[-1], flush=True)
        torch.save(net.state_dict(), data / "wingnet.pt")

net.eval()
torch.save(net.state_dict(), data / "wingnet.pt")
(HERE / "results").mkdir(exist_ok=True)
with open(log, "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["step", "minutes", "train_loss", "heldout_loss", "heldout_forewing_iou", "heldout_hindwing_iou"])
    w.writerows((before if resume else []) + rows)
print("done", step, flush=True)
