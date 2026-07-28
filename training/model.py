"""GRU trajectory predictor.

Input:  (B, HIST, 2)   recent position offsets (scaled)
Output: (B, HORIZON, 2) future position offsets (scaled), relative to the most
        recent observed position.
"""

import torch
import torch.nn as nn

import config as C


class TrajPredictor(nn.Module):
    def __init__(self, hidden=64, horizon=C.HORIZON):
        super().__init__()
        self.horizon = horizon
        self.gru = nn.GRU(input_size=2, hidden_size=hidden, batch_first=True)
        self.head = nn.Sequential(
            nn.Linear(hidden, hidden), nn.ReLU(),
            nn.Linear(hidden, horizon * 2),
        )

    def forward(self, x):
        _, h = self.gru(x)            # h: (1, B, hidden)
        y = self.head(h[-1])          # (B, horizon*2)
        return y.view(-1, self.horizon, 2)
