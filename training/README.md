# training/ — trajectory predictor

Offline pipeline that learns to predict a plane's future path and exports an
ONNX model the browser turret loads at runtime. Never served as part of the
site; lives here in the repo only.

## Files

| file | role |
|------|------|
| `config.py` | shared constants (HIST/HORIZON/SCALE/DT, plane dynamics, vision frame spec) — keep in sync with the game |
| `sim.py` | synthetic maneuvering-trajectory generator (numpy) |
| `dataset.py` | windows trajectories into (history, future); loads browser recordings; const-velocity baseline |
| `model.py` | GRU predictor |
| `train.py` | trains, reports val MSE vs the const-velocity baseline, saves `predictor.pt` |
| `export_onnx.py` | exports `predictor.pt` → `../anti-aircraft/models/predictor.onnx` + `meta.json` |

### Phase 3 — vision perception

| file | role |
|------|------|
| `vision_render.py` | numpy rasterizer for the plane-only perception frame (same polygon as the game, anti-aliased to match the browser) |
| `vision_dataset.py` | builds (frame-stack, normalized-position) samples; brightest-pixel centroid baseline |
| `vision_model.py` | position-regression CNN |
| `train_vision.py` | trains, reports mean position error in **pixels** on a val split, saves `vision.pt` |
| `export_vision_onnx.py` | exports `vision.pt` → `../anti-aircraft/models/vision.onnx` + `vision_meta.json` |

## Quick start

```bash
cd training
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

python train.py                  # synthetic data only
python export_onnx.py            # writes the model into anti-aircraft/models/

python train_vision.py           # phase 3: vision position regressor
python export_vision_onnx.py     # writes vision.onnx into anti-aircraft/models/
```

Reload `/anti-aircraft/` and switch the turret predictor to **Learned**, and/or
the perception to **Vision**.

## Training on your own play

In the game, click **Record**, fly for a while, then **Download** — you'll get a
JSON session. Drop those files in a `recordings/` dir at the repo root and:

```bash
python train.py --recordings ../recordings
```

Human maneuvering is the distribution that makes the learned predictor beat
constant-velocity, so this is where the real gains come from.

## The metric

`train.py` prints the constant-velocity baseline MSE and the model's validation
MSE each few epochs. The headline result of the project is the gap between them —
and, in the game, the hit-rate difference between the two turret modes.
