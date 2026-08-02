"""Export a trained predictor to ONNX + meta.json for in-browser inference.

Usage:
    python export_onnx.py [--ckpt predictor.pt]

Writes:
    ../anti-aircraft/models/predictor.onnx
    ../anti-aircraft/models/meta.json   (HIST/HORIZON/SCALE/DT + I/O names)
"""

import argparse
import json
import os

import torch

import config as C
from model import TrajPredictor

MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "anti-aircraft", "models")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ckpt", default="predictor.pt")
    args = ap.parse_args()

    os.makedirs(MODELS_DIR, exist_ok=True)

    model = TrajPredictor()
    model.load_state_dict(torch.load(args.ckpt, map_location="cpu"))
    model.eval()

    onnx_path = os.path.join(MODELS_DIR, "predictor.onnx")
    dummy = torch.zeros(1, C.HIST, 2)
    torch.onnx.export(
        model, dummy, onnx_path,
        input_names=[C.INPUT_NAME], output_names=[C.OUTPUT_NAME],
        dynamic_axes={C.INPUT_NAME: {0: "batch"}, C.OUTPUT_NAME: {0: "batch"}},
        opset_version=17,
        dynamo=False,
    )
    print(f"wrote {onnx_path}")

    meta = {
        "hist": C.HIST, "horizon": C.HORIZON, "scale": C.SCALE, "dt": C.DT,
        "input_name": C.INPUT_NAME, "output_name": C.OUTPUT_NAME,
    }
    meta_path = os.path.join(MODELS_DIR, "meta.json")
    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=2)
    print(f"wrote {meta_path}")

    # Optional self-check if onnxruntime is available.
    try:
        import numpy as np
        import onnxruntime as ort
        sess = ort.InferenceSession(onnx_path)
        out = sess.run(None, {C.INPUT_NAME: np.zeros((1, C.HIST, 2), np.float32)})
        print(f"onnxruntime check OK, output shape {out[0].shape}")
    except ImportError:
        print("onnxruntime not installed; skipped runtime check")


if __name__ == "__main__":
    main()
