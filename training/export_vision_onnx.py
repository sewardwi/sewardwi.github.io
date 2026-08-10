"""Export the trained vision regressor to ONNX + vision_meta.json.

Usage:
    python export_vision_onnx.py [--ckpt vision.pt]

Writes:
    ../anti-aircraft/models/vision.onnx
    ../anti-aircraft/models/vision_meta.json   (frame size, stack, stride, I/O)
"""

import argparse
import json
import os

import numpy as np
import torch

import config as C
from vision_model import VisionNet

MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "anti-aircraft", "models")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ckpt", default="vision.pt")
    args = ap.parse_args()

    os.makedirs(MODELS_DIR, exist_ok=True)

    model = VisionNet()
    model.load_state_dict(torch.load(args.ckpt, map_location="cpu"))
    model.eval()

    onnx_path = os.path.join(MODELS_DIR, "vision.onnx")
    dummy = torch.zeros(1, C.VIS_FRAMES, C.VIS_H, C.VIS_W)
    torch.onnx.export(
        model, dummy, onnx_path,
        input_names=[C.VIS_INPUT_NAME], output_names=[C.VIS_OUTPUT_NAME],
        dynamic_axes={C.VIS_INPUT_NAME: {0: "batch"}, C.VIS_OUTPUT_NAME: {0: "batch"}},
        opset_version=17,
        dynamo=False,   # legacy exporter; new default needs onnxscript (unlisted dep)
    )
    print(f"wrote {onnx_path}")

    meta = {
        "w": C.VIS_W, "h": C.VIS_H, "frames": C.VIS_FRAMES, "stride": C.VIS_STRIDE,
        "downscale": C.VIS_DOWNSCALE, "ss": C.VIS_SS,
        "field_w": C.FIELD_W, "field_h": C.FIELD_H,
        "input_name": C.VIS_INPUT_NAME, "output_name": C.VIS_OUTPUT_NAME,
    }
    meta_path = os.path.join(MODELS_DIR, "vision_meta.json")
    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=2)
    print(f"wrote {meta_path}")

    try:
        import onnxruntime as ort
        sess = ort.InferenceSession(onnx_path)
        out = sess.run(None, {C.VIS_INPUT_NAME:
                              np.zeros((1, C.VIS_FRAMES, C.VIS_H, C.VIS_W), np.float32)})
        print(f"onnxruntime check OK, output shape {out[0].shape}")
    except ImportError:
        print("onnxruntime not installed; skipped runtime check")


if __name__ == "__main__":
    main()
