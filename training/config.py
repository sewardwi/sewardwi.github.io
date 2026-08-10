"""Shared constants for the trajectory-predictor pipeline.

These MUST stay in sync with the browser (anti-aircraft/game/game.js for the
plane dynamics, and the values exported into models/meta.json that the inference
code reads back). The predictor consumes a window of recent positions expressed
as offsets from the most recent position, scaled by SCALE.
"""

DT = 1.0 / 60.0          # physics timestep (s) — matches the game loop
HIST = 24                # past steps fed to the model (~0.4 s)
HORIZON = 90             # future steps predicted (~1.5 s, covers the field)
SCALE = 300.0            # px; offsets are divided by this to keep inputs ~O(1)

# Plane dynamics — mirror anti-aircraft/game/game.js PLANE block.
MIN_SPEED = 70.0
MAX_SPEED = 340.0
ACCEL = 220.0            # px/s^2 throttle change
TURN_RATE = 2.6          # rad/s

# Field size (for spawning representative trajectories).
FIELD_W = 960.0
FIELD_H = 600.0

INPUT_NAME = "history"
OUTPUT_NAME = "future"

# ---- Vision perception (Phase 3) ---------------------------------------------
# A CNN regresses the plane's CURRENT position from a stack of low-res grayscale
# frames that contain ONLY the plane (a dedicated perception buffer, not the
# cluttered game canvas). It replaces the oracle position read; velocity is then
# finite-differenced from successive estimates. These constants are exported into
# models/vision_meta.json and mirrored by anti-aircraft/ai/vision.js.
VIS_DOWNSCALE = 8                        # full-res px per perception px
VIS_W = int(FIELD_W // VIS_DOWNSCALE)    # 120
VIS_H = int(FIELD_H // VIS_DOWNSCALE)    # 75
VIS_FRAMES = 3                           # stacked frames fed to the CNN
VIS_STRIDE = 2                           # physics steps between stacked frames
VIS_SS = 3                               # supersampling factor for anti-aliasing

# Plane body polygon in local px (matches drawPlane() in game.js): an arrow
# drawn as two triangles (A,B,C) and (A,C,D).
PLANE_POLY = [(14.0, 0.0), (-10.0, -8.0), (-6.0, 0.0), (-10.0, 8.0)]

VIS_INPUT_NAME = "frames"
VIS_OUTPUT_NAME = "pos"                   # normalized (x/FIELD_W, y/FIELD_H) in [0,1]
