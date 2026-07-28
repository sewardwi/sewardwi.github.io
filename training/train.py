"""Train the trajectory predictor.

Usage:
    python train.py [--recordings ../recordings] [--epochs 40]

Builds a dataset from synthetic trajectories (sim.py) plus any browser-recorded
sessions, trains the GRU, reports validation MSE against the constant-velocity
baseline (the number to beat), and saves predictor.pt.
"""

import argparse

import numpy as np
import torch
from torch.utils.data import DataLoader, TensorDataset

import config as C
import dataset as D
import sim
from model import TrajPredictor


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--recordings", default=None, help="dir of browser JSON sessions")
    ap.add_argument("--n-traj", type=int, default=400)
    ap.add_argument("--steps", type=int, default=1200)
    ap.add_argument("--epochs", type=int, default=40)
    ap.add_argument("--batch", type=int, default=256)
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--out", default="predictor.pt")
    args = ap.parse_args()

    torch.manual_seed(args.seed)

    trajs = sim.generate(args.n_traj, args.steps, seed=args.seed)
    if args.recordings:
        rec = D.load_recordings(args.recordings)
        print(f"loaded {len(rec)} recorded session(s)")
        trajs += rec

    X, Y = D.build(trajs)
    print(f"dataset: X={X.shape} Y={Y.shape}")

    # Split.
    n = len(X)
    idx = np.random.default_rng(args.seed).permutation(n)
    cut = int(n * 0.9)
    tr, va = idx[:cut], idx[cut:]

    base = D.constant_velocity_baseline(X[va], Y[va])
    print(f"constant-velocity baseline val MSE: {base:.6f}")

    Xt = torch.from_numpy(X[tr]); Yt = torch.from_numpy(Y[tr])
    Xv = torch.from_numpy(X[va]); Yv = torch.from_numpy(Y[va])
    loader = DataLoader(TensorDataset(Xt, Yt), batch_size=args.batch, shuffle=True)

    model = TrajPredictor()
    opt = torch.optim.Adam(model.parameters(), lr=1e-3)
    loss_fn = torch.nn.MSELoss()

    for ep in range(1, args.epochs + 1):
        model.train()
        for xb, yb in loader:
            opt.zero_grad()
            loss = loss_fn(model(xb), yb)
            loss.backward()
            opt.step()
        model.eval()
        with torch.no_grad():
            val = loss_fn(model(Xv), Yv).item()
        if ep % 5 == 0 or ep == 1:
            improve = (1 - val / base) * 100
            print(f"epoch {ep:3d}  val MSE {val:.6f}  ({improve:+.1f}% vs baseline)")

    torch.save(model.state_dict(), args.out)
    print(f"saved {args.out}")


if __name__ == "__main__":
    main()
