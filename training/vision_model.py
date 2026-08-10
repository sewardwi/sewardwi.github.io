"""CNN that regresses the plane's position from a stack of perception frames.

Input:  (B, VIS_FRAMES, VIS_H, VIS_W)  grayscale frames in [0,1]
Output: (B, 2)                          normalized position (x/FIELD_W, y/FIELD_H)

Localizing a tiny (~6px) blob to sub-pixel accuracy is a spatial task, so the
head is a SPATIAL SOFT-ARGMAX: the conv stack produces a single-channel heatmap,
a spatial softmax turns it into a probability map, and the output is that map's
expected (x,y) coordinate. This is precise (the expectation is sub-pixel) and,
unlike a raw pixel centroid, it can learn the plane's asymmetric shape offset and
suppress the older frames in the stack — so it beats the centroid baseline. It
also has very few parameters, which avoids the overfitting a big FC head showed.

All ops (conv, relu, softmax, mul, reduce-sum) export cleanly to ONNX / ORT-web.
"""

import torch
import torch.nn as nn

import config as C


class VisionNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(C.VIS_FRAMES, 16, 3, stride=1, padding=1), nn.ReLU(),
            nn.Conv2d(16, 32, 3, stride=2, padding=1), nn.ReLU(),   # H/2, W/2
            nn.Conv2d(32, 32, 3, stride=1, padding=1), nn.ReLU(),
            nn.Conv2d(32, 1, 1),                                     # heatmap logits
        )
        self.beta = nn.Parameter(torch.tensor(4.0))                 # softmax sharpness

    def forward(self, x):
        hm = self.features(x)                       # (B,1,Hf,Wf)
        b, _, hf, wf = hm.shape
        prob = torch.softmax((hm * self.beta).reshape(b, -1), dim=1).reshape(b, 1, hf, wf)
        gx = torch.linspace(0.0, 1.0, wf, device=x.device, dtype=x.dtype)
        gy = torch.linspace(0.0, 1.0, hf, device=x.device, dtype=x.dtype)
        px = prob.sum(dim=2).squeeze(1)             # (B,Wf) marginal over rows
        py = prob.sum(dim=3).squeeze(1)             # (B,Hf) marginal over cols
        x_hat = (px * gx).sum(dim=1)
        y_hat = (py * gy).sum(dim=1)
        return torch.stack([x_hat, y_hat], dim=1)
