# AI Anti-Aircraft Turret

A browser game (player-flown plane vs. an automated turret) and a perception →
prediction → control stack for shooting the plane down. All inference runs
client-side; models are trained offline in Python and exported to ONNX.

## Layout

```
anti-aircraft/
  index.html        page served by GitHub Pages
  game/game.js      fixed-timestep loop, plane physics, turret, projectiles, render
  ai/intercept.js   closed-form constant-velocity intercept (analytic baseline)
  ai/predictor.js   learned predictor — loads models/predictor.onnx via onnxruntime-web
  ai/vision.js      vision perception — CNN regresses plane position from pixels (models/vision.onnx)
  ai/recorder.js    captures play sessions as JSON for offline training
  models/           exported predictor.onnx + meta.json and vision.onnx + vision_meta.json
```

Training code lives at the repo root in `training/` (Python, not part of any
build). See `training/README.md`.

## What makes this an AI problem

The turret has **finite projectile speed** and a **bounded slew rate**, so it
must lead the target and start turning early. With instant bullets and instant
aim the optimal policy is trivially "aim at the current pixel."

## Build phases

1. **Done — game + physics.** Player plane, turret with slew/speed limits, hit
   detection, manual + analytic-AI (oracle state) turret, overlays, stats.
2. **Done — learned predictor.** In-browser data recording, GRU predictor +
   training pipeline (`training/`), ONNX export, and a Const-vel vs Learned
   turret toggle that intercepts along the predicted path. The learned model
   beats the constant-velocity baseline by ~61% val MSE on synthetic maneuvers.
3. **Done — vision perception.** A CNN (`ai/vision.js` + `training/train_vision.py`)
   regresses the plane's position from a stack of low-res, plane-only grayscale
   frames — pixels only, no state read — replacing the oracle. The **Perception:
   Oracle/Vision** toggle swaps it in; the stats show the live tracking error (px)
   vs. the oracle, and a green ring marks the estimate. The whole predictor →
   intercept pipeline then runs on the sensed position.
4. (Optional) RL controller benchmarked against the analytic controller.

Each phase keeps the loop/physics/scoring identical and only swaps the
perception/prediction front-end. Perception (oracle vs. vision) and prediction
(const-vel vs. learned) are independent toggles.
