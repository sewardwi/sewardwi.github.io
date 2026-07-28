"""Synthetic plane-trajectory generator (numpy only).

Mirrors the game's plane dynamics and drives them with a randomized,
piecewise-constant control policy so the trajectories contain real maneuvering
(turns + throttle changes) — the structure a learned predictor can exploit and a
constant-velocity model cannot. Recorded human play (see datagen loading in
dataset.py) is the higher-fidelity source; this lets you train before collecting
any.

Trajectories are kept in continuous (un-wrapped) coordinates: the predictor
works on short relative-offset windows, so absolute position and screen wrapping
don't matter here.
"""

import numpy as np

import config as C


def simulate(n_steps, rng, soft_center=True):
    """Return an (n_steps, 2) array of continuous positions."""
    pos = np.array([rng.uniform(0, C.FIELD_W), rng.uniform(0, C.FIELD_H)])
    heading = rng.uniform(-np.pi, np.pi)
    speed = rng.uniform(C.MIN_SPEED, C.MAX_SPEED)

    out = np.empty((n_steps, 2), dtype=np.float32)
    turn_cmd, thr_cmd, hold = 0.0, 0.0, 0

    for i in range(n_steps):
        if hold <= 0:
            # New random control segment held for 0.2–1.2 s.
            turn_cmd = rng.choice([-1.0, 0.0, 1.0], p=[0.35, 0.30, 0.35])
            thr_cmd = rng.choice([-1.0, 0.0, 1.0])
            hold = int(rng.uniform(0.2, 1.2) / C.DT)
        hold -= 1

        # Gently bias heading back toward the field center when far outside it,
        # so the maneuvering distribution stays representative of real play.
        if soft_center:
            cx, cy = C.FIELD_W / 2, C.FIELD_H / 2
            if not (-200 < pos[0] - cx < 200 and -200 < pos[1] - cy < 200):
                to_center = np.arctan2(cy - pos[1], cx - pos[0])
                err = (to_center - heading + np.pi) % (2 * np.pi) - np.pi
                heading += np.clip(err, -1, 1) * 0.6 * C.DT

        heading += turn_cmd * C.TURN_RATE * C.DT
        speed = np.clip(speed + thr_cmd * C.ACCEL * C.DT, C.MIN_SPEED, C.MAX_SPEED)
        pos = pos + np.array([np.cos(heading), np.sin(heading)]) * speed * C.DT
        out[i] = pos

    return out


def generate(n_traj, steps_per_traj, seed=0):
    """Return a list of trajectory arrays."""
    rng = np.random.default_rng(seed)
    return [simulate(steps_per_traj, rng) for _ in range(n_traj)]
