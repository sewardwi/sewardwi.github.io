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
