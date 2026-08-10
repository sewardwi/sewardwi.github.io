"""Build (frame-stack, position) samples for the vision regressor.

Each sample is a stack of VIS_FRAMES perception frames (strided by VIS_STRIDE,
oldest first) and a label = the plane's normalized position (x/FIELD_W,
y/FIELD_H) in [0,1] at the most recent frame. Frames are stored as uint8 to keep
memory reasonable; the torch Dataset rescales to [0,1] on access.

Headings come from the continuous trajectory (velocity direction); positions are
wrapped into the field for rendering and labels, matching the game's edge wrap.
"""

import numpy as np

import config as C
from vision_render import render_frame


def _headings(pos):
    """Per-step heading (rad) from continuous positions."""
    d = np.diff(pos, axis=0)
    h = np.arctan2(d[:, 1], d[:, 0])
    return np.concatenate([h[:1], h]) if len(h) else np.zeros(1)


def _render_traj(pos):
    """Render every step of one continuous trajectory to a (N,H,W) uint8 array."""
    head = _headings(pos)
    wrapped = pos % np.array([C.FIELD_W, C.FIELD_H])
    frames = np.empty((len(pos), C.VIS_H, C.VIS_W), dtype=np.uint8)
    for i in range(len(pos)):
        f = render_frame(wrapped[i, 0], wrapped[i, 1], head[i])
        frames[i] = np.round(f * 255).astype(np.uint8)
    return frames, wrapped


def build_vision(trajectories, sample_every=4):
    """Stack strided frames into (X uint8 [N,VF,H,W], Y float32 [N,2])."""
    span = (C.VIS_FRAMES - 1) * C.VIS_STRIDE
    norm = np.array([C.FIELD_W, C.FIELD_H], dtype=np.float32)
    xs, ys = [], []
    for pos in trajectories:
        pos = np.asarray(pos, dtype=np.float32)
        if len(pos) <= span:
            continue
        frames, wrapped = _render_traj(pos)
        for t in range(span, len(pos), sample_every):
            idxs = [t - k * C.VIS_STRIDE for k in reversed(range(C.VIS_FRAMES))]
            xs.append(frames[idxs])
            ys.append(wrapped[t] / norm)
    if not xs:
        raise ValueError("no vision samples produced (trajectories too short?)")
    return np.stack(xs), np.stack(ys).astype(np.float32)


def centroid_baseline(X, Y):
    """Mean pixel error of a naive 'brightest-pixel centroid' localizer.

    A dumb non-learned reference: take the intensity-weighted centroid of the most
    recent frame as the position estimate. The CNN should beat it (it can use the
    plane's shape/heading and sub-pixel cues, and reject edge clipping).
    """
    last = X[:, -1].astype(np.float32)                       # (N,H,W)
    ys, xs = np.mgrid[0:C.VIS_H, 0:C.VIS_W]
    m = last.reshape(len(last), -1)
    total = m.sum(axis=1) + 1e-6
    cx = (m * xs.ravel()[None, :]).sum(axis=1) / total       # perception px
    cy = (m * ys.ravel()[None, :]).sum(axis=1) / total
    est = np.stack([cx * C.VIS_DOWNSCALE, cy * C.VIS_DOWNSCALE], axis=1)
    true = Y * np.array([C.FIELD_W, C.FIELD_H], dtype=np.float32)
    return float(np.sqrt(((est - true) ** 2).sum(axis=1)).mean())
