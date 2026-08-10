"""Train the vision position regressor.

Usage:
    python train_vision.py [--n-traj 150] [--steps 700] [--epochs 25]

Renders synthetic plane-only perception frames (vision_render.py), trains the CNN
(vision_model.py) to regress the plane's normalized position, and reports mean
position error in PIXELS on a validation split. The oracle's error is 0 by
definition, so this number IS the perception degradation the game will show; the
centroid baseline is a dumb non-learned reference the CNN should beat.
"""

import argparse

import numpy as np
import torch
from torch.utils.data import DataLoader, Dataset

import config as C
import sim
import vision_dataset as VD
from vision_model import VisionNet

PXNORM = np.array([C.FIELD_W, C.FIELD_H], dtype=np.float32)


class FrameDataset(Dataset):
    """uint8 frame stacks -> float tensors in [0,1], with optional pixel noise."""

    def __init__(self, X, Y, noise=0.0):
        self.X, self.Y, self.noise = X, Y, noise

    def __len__(self):
        return len(self.X)

    def __getitem__(self, i):
        x = torch.from_numpy(self.X[i].astype(np.float32) / 255.0)
        if self.noise:
            x = (x + torch.randn_like(x) * self.noise).clamp_(0.0, 1.0)
        return x, torch.from_numpy(self.Y[i])


def px_error(model, X, Y, device):
    """Mean Euclidean position error in full-res pixels over (X,Y)."""
    model.eval()
    errs = []
    with torch.no_grad():
        for i in range(0, len(X), 1024):
            xb = torch.from_numpy(X[i:i + 1024].astype(np.float32) / 255.0).to(device)
            pred = model(xb).cpu().numpy() * PXNORM
            true = Y[i:i + 1024] * PXNORM
            errs.append(np.sqrt(((pred - true) ** 2).sum(axis=1)))
    return float(np.concatenate(errs).mean())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--n-traj", type=int, default=150)
    ap.add_argument("--steps", type=int, default=700)
    ap.add_argument("--sample-every", type=int, default=4)
    ap.add_argument("--epochs", type=int, default=25)
    ap.add_argument("--batch", type=int, default=256)
    ap.add_argument("--noise", type=float, default=0.05, help="train-time pixel noise std")
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--out", default="vision.pt")
    args = ap.parse_args()

    torch.manual_seed(args.seed)

    print("rendering synthetic trajectories...")
    trajs = sim.generate(args.n_traj, args.steps, seed=args.seed)
    X, Y = VD.build_vision(trajs, sample_every=args.sample_every)
    print(f"dataset: X={X.shape} ({X.nbytes / 1e6:.0f} MB uint8)  Y={Y.shape}")

    n = len(X)
    idx = np.random.default_rng(args.seed).permutation(n)
    cut = int(n * 0.9)
    tr, va = idx[:cut], idx[cut:]
    Xtr, Ytr, Xva, Yva = X[tr], Y[tr], X[va], Y[va]

    base = VD.centroid_baseline(Xva, Yva)
    print(f"centroid-baseline val error: {base:.2f} px")

    device = "cpu"
    model = VisionNet().to(device)
    opt = torch.optim.Adam(model.parameters(), lr=1e-3)
    loss_fn = torch.nn.MSELoss()
    loader = DataLoader(FrameDataset(Xtr, Ytr, noise=args.noise),
                        batch_size=args.batch, shuffle=True)

    best_err, best_state = float("inf"), None
    for ep in range(1, args.epochs + 1):
        model.train()
        for xb, yb in loader:
            xb, yb = xb.to(device), yb.to(device)
            opt.zero_grad()
            loss = loss_fn(model(xb), yb)
            loss.backward()
            opt.step()
        err = px_error(model, Xva, Yva, device)   # cheap; also drives best-checkpoint
        if err < best_err:
            best_err = err
            best_state = {k: v.clone() for k, v in model.state_dict().items()}
        if ep % 5 == 0 or ep == 1:
            print(f"epoch {ep:3d}  val error {err:6.2f} px   (vs centroid {base:.2f} px)")

    torch.save(best_state, args.out)
    print(f"saved {args.out}  (best val error {best_err:.2f} px, centroid {base:.2f} px)")


if __name__ == "__main__":
    main()
