"""
Packs a trained voice model from github.com/sewardwi/wave-field-diffusion into
model.bin for the browser. Matrices are stored as 8-bit integers with one scale
per row, everything else as float32.

    python export.py path/to/wave-field-diffusion

model.bin: header length (uint32), JSON header padded to a multiple of 4, then
the data. Each tensor in the header has its shape and byte offset; an 8-bit one
starts with its row scales.
"""

import json
import struct
import sys
from pathlib import Path

import torch

RUN = "sc09_wave_dyn_hyena_physics_cond"

repo = Path(sys.argv[1])
config = json.loads((repo / "outputs" / RUN / "config.json").read_text())
weights = torch.load(repo / "outputs" / RUN / "checkpoint_epoch0100_ema.pt",
                     map_location="cpu", weights_only=True)["ema_state_dict"]

tensors, data = [], bytearray()
for name, w in weights.items():
    entry = {"name": name, "shape": list(w.shape), "offset": len(data)}
    if w.dim() >= 2:
        rows = w.float().flatten(1)
        scale = rows.abs().amax(dim=1).clamp(min=1e-9) / 127
        entry["bits"] = 8
        data += scale.numpy().tobytes()
        data += (rows / scale[:, None]).round().to(torch.int8).numpy().tobytes()
    else:
        entry["bits"] = 32
        data += w.float().numpy().tobytes()
    data += b"\0" * (-len(data) % 4)
    tensors.append(entry)

keep = ("dim", "depth", "num_heads", "timestep_dim", "patch_size", "num_classes", "num_timesteps")
header = json.dumps({"run": RUN, "config": {k: config[k] for k in keep}, "tensors": tensors}).encode()
header += b" " * (-len(header) % 4)
out = Path(__file__).with_name("model.bin")
out.write_bytes(struct.pack("<I", len(header)) + header + data)
print(f"{out.name}: {out.stat().st_size / 1e6:.2f} MB, {sum(w.numel() for w in weights.values()):,} parameters")
