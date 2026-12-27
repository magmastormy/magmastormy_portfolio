"""WingNet: a small encoder-decoder from a 64 x 128 drawing to six 32 x 64 fields."""
import torch
import torch.nn as nn
import torch.nn.functional as F


class Conv(nn.Module):
    """3 x 3 convolution, batch norm, leaky ReLU. The norm is folded into the convolution on export."""

    def __init__(self, a, b, stride=1):
        super().__init__()
        self.conv = nn.Conv2d(a, b, 3, stride, 1, bias=False)
        self.norm = nn.BatchNorm2d(b)

    def forward(self, x):
        return F.leaky_relu(self.norm(self.conv(x)), 0.1)


class WingNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.e1 = Conv(3, 16, 2)     # 32 x 64
        self.e2 = Conv(16, 32, 2)    # 16 x 32
        self.e3 = Conv(32, 48, 2)    #  8 x 16
        self.e4 = Conv(48, 64, 2)    #  4 x 8
        self.m1 = Conv(64, 64)
        self.look = nn.Linear(64, 64)  # the whole drawing at a glance, handed to every cell
        self.m2 = Conv(64, 64)
        self.d3 = Conv(64 + 48, 48)
        self.d2 = Conv(48 + 32, 32)
        self.d1 = Conv(32 + 16, 24)
        self.out = nn.Conv2d(24, 6, 3, 1, 1)
        y, x = torch.meshgrid(torch.linspace(-1, 1, 128), torch.linspace(-1, 1, 64), indexing="ij")
        self.register_buffer("where", torch.stack([x, y])[None])

    def forward(self, ink):
        up = lambda t: F.interpolate(t, scale_factor=2, mode="nearest")
        a = self.e1(torch.cat([ink, self.where.expand(len(ink), -1, -1, -1)], 1))
        b = self.e2(a)
        c = self.e3(b)
        m = self.m1(self.e4(c))
        m = self.m2(m + F.leaky_relu(self.look(m.mean((2, 3))), 0.1)[..., None, None])
        d = self.d3(torch.cat([up(m), c], 1))
        d = self.d2(torch.cat([up(d), b], 1))
        d = self.d1(torch.cat([up(d), a], 1))
        return self.out(d)


def loss_fn(p, y):
    """Edges matter most; u and v only count on or near their own wing."""
    total = 0.0
    for i in (0, 3):
        sdf = y[:, i:i + 1]
        total = total + (F.l1_loss(p[:, i:i + 1], sdf, reduction="none") * (1 + 5 * torch.exp(-sdf.abs() * 4))).mean()
        near = (sdf < 0.25).float()
        total = total + 1.5 * ((p[:, i + 1:i + 3] - y[:, i + 1:i + 3]).abs() * near).sum() / (2 * near.sum() + 1)
    return total
