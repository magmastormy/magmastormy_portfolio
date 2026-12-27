"""
Procedural wings, and the untidy pencil drawings people might make of them.

Everything lives in the site's "specimen" space: the left half of a mounted
butterfly, x 0..600 (body axis at 600), y 0..1200. The network never sees a
photograph. It sees a drawing and learns six smooth fields:

  0  fore_sdf   signed distance to the forewing's edge (negative inside)
  1  fore_u     0 at the leading edge .. 1 at the trailing edge
  2  fore_v     0 at the root .. 1 at the outer margin
  3  hind_sdf   the same three for the hindwing
  4  hind_u
  5  hind_v

u and v say where on a wing a point is, whatever shape the wing has. The
browser paints veins, bands and eyespots in those coordinates.
"""
import numpy as np
from PIL import Image, ImageDraw

W, H = 600, 1200          # specimen units
IN_W, IN_H = 64, 128      # drawing
OUT_W, OUT_H = 32, 64     # fields
SDF_SCALE = 120.0
ROOT_F = np.array([586.0, 596.0])
ROOT_H = np.array([584.0, 646.0])

_gx, _gy = np.meshgrid((np.arange(OUT_W) + .5) * W / OUT_W, (np.arange(OUT_H) + .5) * H / OUT_H)
GRID = np.stack([_gx, _gy], -1).reshape(-1, 2).astype(np.float32)


def bezier(a, b, c, d, n=40):
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    return (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d


def edge(a, b, bulge, skew=0.0, n=40):
    """A curve from a to b that bows to the left of its direction by `bulge` x length."""
    d = b - a
    nrm = np.array([d[1], -d[0]])
    return bezier(a, a + d * (.33 + skew) + nrm * bulge, a + d * (.67 + skew) + nrm * bulge, b, n)


def soften(p, r, hold):
    """Round the corners of a closed outline, keeping the points near the root where they are."""
    if r <= 0:
        return p
    k = np.exp(-.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2)
    k /= k.sum()
    q = np.stack([np.convolve(np.pad(p[:, i], 3 * r, mode="wrap"), k, "valid") for i in (0, 1)], 1)
    m = np.clip(np.linalg.norm(p - hold, axis=1) / 90, 0, 1)[:, None]
    return p * (1 - m) + q * m


def lobes(p, root, rng, amp):
    """Slow, uneven swelling in and out from the root, for wings nobody has catalogued."""
    d = p - root
    a = np.arctan2(d[:, 1], d[:, 0])
    k = sum(rng.normal() / f * np.sin(a * f * 2 + rng.uniform(0, 6.28)) for f in (1, 2, 3, 4))
    return root + d * (1 + amp * k)[:, None]


def wing_pair(rng):
    size = rng.uniform(.66, 1.04)
    odd = rng.random() < .35
    # forewing
    apex = np.array([rng.uniform(40, 300), rng.uniform(60, 330)])
    torn = np.array([rng.uniform(80, 320), rng.uniform(max(480, apex[1] + 190), 690)])
    f = np.concatenate([
        edge(ROOT_F, apex, -rng.uniform(-.02, .2), rng.uniform(-.1, .12)),
        edge(apex, torn, -rng.uniform(-.2, .24)),
        edge(torn, ROOT_F + [0, 14], -rng.uniform(-.1, .1)),
    ])
    # hindwing
    top = np.array([rng.uniform(70, 330), rng.uniform(610, 770)])
    low = np.array([rng.uniform(170, 470), rng.uniform(870, 1130)])
    heel = np.array([rng.uniform(478, 566), rng.uniform(750, 900)])
    h = [edge(ROOT_H, top, -rng.uniform(-.05, .16)), edge(top, low, -rng.uniform(.06, .34))]
    tail = rng.random() < .28
    if tail:
        ln, wd = rng.uniform(60, 190), rng.uniform(46, 78)
        away = np.array([rng.uniform(-.45, .2), 1.0])
        away /= np.linalg.norm(away)
        side = np.array([away[1], -away[0]]) * wd / 2
        tip = low + away * ln
        h += [edge(low - side, tip - side * .9, 0, n=14), edge(tip - side * .9, tip + side * .9, -.5, n=12), edge(tip + side * .9, low + side, 0, n=14)]
        low = low + side
    h += [edge(low, heel, -rng.uniform(-.04, .22)), edge(heel, ROOT_H + [2, 10], -rng.uniform(-.06, .08))]
    h = np.concatenate(h)
    f = soften(f, int(rng.integers(1, 9)), ROOT_F)
    h = soften(h, int(rng.integers(2, 4) if tail else rng.integers(4, 10)), ROOT_H)
    if odd:
        amp = rng.uniform(.03, .15)
        f, h = lobes(f, ROOT_F, rng, amp), lobes(h, ROOT_H, rng, amp)
    if rng.random() < .35:  # scalloped edges
        for p, root, n in ((f, ROOT_F, 7), (h, ROOT_H, 8)):
            d = p - root
            a = np.arctan2(d[:, 1], d[:, 0])
            far = np.clip(np.linalg.norm(d, axis=1) / 260 - .5, 0, 1)
            p += d * (np.abs(np.sin(a * n)) * rng.uniform(.01, .05) * far)[:, None]
    turn = rng.normal(0, .07)
    c, s = np.cos(turn), np.sin(turn)
    out = []
    for p, root in ((f, ROOT_F), (h, ROOT_H)):
        q = (p - root) * size @ np.array([[c, s], [-s, c]]) + root
        q[:, 0] = np.clip(q[:, 0], 8, 597)
        q[:, 1] = np.clip(q[:, 1], 8, 1192)
        out.append(q)
    return out


def fields(poly, root):
    """Signed distance, u and v of one wing on the output grid."""
    a = poly[::2].astype(np.float32)
    b = np.roll(a, -1, 0)
    ab = b - a
    pa = GRID[:, None] - a[None]
    t = np.clip((pa[..., 0] * ab[:, 0] + pa[..., 1] * ab[:, 1]) / np.maximum((ab ** 2).sum(-1), 1e-6), 0, 1)
    dist = np.sqrt(((pa[..., 0] - ab[:, 0] * t) ** 2 + (pa[..., 1] - ab[:, 1] * t) ** 2).min(1))
    up = (a[:, 1] > GRID[:, 1:2]) != (b[:, 1] > GRID[:, 1:2])
    with np.errstate(divide="ignore", invalid="ignore"):
        xs = ab[:, 0] * (GRID[:, 1:2] - a[:, 1]) / ab[:, 1] + a[:, 0]
    inside = ((up & (GRID[:, :1] < xs)).sum(1) % 2) == 1
    sdf = np.where(inside, -dist, dist)
    # polar about the root, measured from straight up, turning through the left to straight down
    d = poly - root
    far = np.linalg.norm(d, axis=1) > 60
    ang = np.arctan2(-d[:, 0], -d[:, 1])[far]
    rad = np.linalg.norm(d, axis=1)[far]
    lo, hi = ang.min(), ang.max()
    bins = np.linspace(lo, hi, 49)
    idx = np.clip(((ang - lo) / (hi - lo) * 48).round().astype(int), 0, 48)
    reach = np.zeros(49)
    np.maximum.at(reach, idx, rad)
    ok = reach > 0
    reach = np.interp(bins, bins[ok], reach[ok])
    reach = np.convolve(np.pad(reach, 2, mode="edge"), np.ones(5) / 5, "valid")
    g = GRID - root
    ga = np.arctan2(-g[:, 0], -g[:, 1])
    u = np.clip((ga - lo) / (hi - lo), -.2, 1.2)
    v = np.clip(np.linalg.norm(g, axis=1) / np.interp(ga, bins, reach), 0, 1.4)
    return np.stack([np.clip(sdf / SDF_SCALE, -1.6, 1.6), u, v])


def draw(f, h, rng, mode=None):
    """A drawing of the pair: shaky, unfinished, sometimes with things scribbled inside."""
    S = 4
    im = Image.new("L", (IN_W * S, IN_H * S), 0)
    pen = ImageDraw.Draw(im)
    k = np.array([IN_W * S / W, IN_H * S / H])
    width = int(round(rng.uniform(1.2, 2.3) * S))
    shake = rng.uniform(0, 13)

    def line(p):
        if len(p) < 2:
            return
        n = len(p)
        wob = np.stack([np.interp(np.arange(n), np.linspace(0, n, 9), rng.normal(0, shake, 9)) for _ in (0, 1)], 1)
        pen.line([tuple(q) for q in (p + wob) * k], fill=255, width=width, joint="curve")

    def part(p, share):
        n = len(p)
        m = max(8, int(n * share))
        s = rng.integers(0, n - m + 1)
        return p[s:s + m]

    mode = mode or rng.choice(["full", "fore", "fore-part", "hind", "parts", "none"], p=[.36, .22, .17, .07, .16, .02])
    if mode in ("full", "fore"):
        line(f)
    if mode in ("full", "hind"):
        line(h)
    if mode == "fore-part":
        line(f[:max(12, int(len(f) * rng.uniform(.2, .95)))])
    if mode == "parts":
        for p in (f, h):
            for _ in range(rng.integers(1, 3)):
                line(part(p, rng.uniform(.2, .7)))
    if mode != "none" and rng.random() < .4:  # veins, spots, scribbles: not outlines
        for _ in range(rng.integers(1, 6)):
            p, root = ((f, ROOT_F), (h, ROOT_H))[rng.integers(0, 2)]
            tip = root + (p[rng.integers(0, len(p))] - root) * rng.uniform(.4, .95)
            if rng.random() < .5:
                line(root + (tip - root) * np.linspace(rng.uniform(0, .4), 1, 12)[:, None])
            else:
                a = np.linspace(0, 6.4, 18)
                line(root + (tip - root) * .8 + np.stack([np.cos(a), np.sin(a)], 1) * rng.uniform(10, 45))
    return np.asarray(im.resize((IN_W, IN_H), Image.BOX), np.uint8)


def sample(seed, mode=None):
    rng = np.random.default_rng(seed)
    f, h = wing_pair(rng)
    y = np.concatenate([fields(f, ROOT_F), fields(h, ROOT_H)]).reshape(6, OUT_H, OUT_W)
    return draw(f, h, rng, mode), y.astype(np.float16)
