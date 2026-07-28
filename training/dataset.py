"""Turn trajectories into (history, future) training windows.

A window centered at index t uses the HIST positions up to and including t as
input and the next HORIZON positions as the target. Everything is expressed as
offsets from position t and divided by SCALE. Windows containing a large jump
(e.g. a screen wrap in recorded data) are dropped.
"""

import glob
import json
import os

import numpy as np

import config as C


def _windows_from_traj(pos):
    """Yield (hist_off, fut_off) float32 arrays from one (N,2) trajectory."""
    n = len(pos)
    last = n - C.HORIZON
    for t in range(C.HIST - 1, last):
        anchor = pos[t]
        hist = (pos[t - C.HIST + 1:t + 1] - anchor) / C.SCALE          # (HIST,2)
        fut = (pos[t + 1:t + 1 + C.HORIZON] - anchor) / C.SCALE         # (HORIZON,2)
        # Drop windows with a discontinuity (wrap / dropped frames).
        if np.abs(np.diff(np.vstack([hist, fut]), axis=0)).max() > 0.5:
            continue
        yield hist.astype(np.float32), fut.astype(np.float32)


def build(trajectories):
    """Stack windows from a list of trajectories into (X, Y) arrays."""
    xs, ys = [], []
    for pos in trajectories:
        for h, f in _windows_from_traj(np.asarray(pos, dtype=np.float32)):
            xs.append(h)
            ys.append(f)
    if not xs:
        raise ValueError("no training windows produced (trajectories too short?)")
    return np.stack(xs), np.stack(ys)


def load_recordings(recordings_dir):
    """Load browser-exported JSON sessions into a list of (N,2) position arrays.

    Each file is {"meta": {...}, "samples": [{"x":..,"y":..}, ...]}.
    """
    trajs = []
    for path in sorted(glob.glob(os.path.join(recordings_dir, "*.json"))):
        with open(path) as f:
            data = json.load(f)
        samples = data.get("samples", [])
        if len(samples) > C.HIST + C.HORIZON:
            trajs.append(np.array([[s["x"], s["y"]] for s in samples], dtype=np.float32))
    return trajs


def constant_velocity_baseline(X, Y):
    """MSE of the const-velocity extrapolation on the same windows.

    The model has to beat this number. Velocity is estimated from the last step
    of the history; future offsets are v * step.
    """
    v = X[:, -1, :] - X[:, -2, :]                      # (B,2) per-step velocity
    steps = np.arange(1, C.HORIZON + 1)[None, :, None]  # (1,HORIZON,1)
    pred = v[:, None, :] * steps                         # (B,HORIZON,2)
    return float(np.mean((pred - Y) ** 2))
