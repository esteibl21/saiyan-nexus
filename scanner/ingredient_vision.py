"""Rank plain ingredients alongside prepared dishes using TinyCLIP image embeddings."""
from functools import lru_cache
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


@lru_cache(maxsize=1)
def resources():
    import numpy as np
    import onnxruntime as ort
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(str(ROOT / "ingredient-vision.onnx"), options, providers=["CPUExecutionProvider"])
    labels, vectors, references = zip(*json.loads((ROOT / "ingredient-labels.json").read_text()))
    return session, labels, np.float32(vectors), np.float32([v or [0]*len(vectors[0]) for v in references])


def ingredient_scores(image):
    import numpy as np
    from PIL import Image, ImageOps
    session, labels, vectors, references = resources()
    crop = ImageOps.fit(image, (224, 224), method=Image.Resampling.BICUBIC)
    pixels = np.asarray(crop, dtype=np.float32) / 255
    pixels = (pixels - np.float32([.48145466, .4578275, .40821073])) / np.float32([.26862954, .26130258, .27577711])
    embedding = session.run(None, {"pixel_values": pixels.transpose(2, 0, 1)[None]})[0][0]
    embedding = embedding / max(np.linalg.norm(embedding), 1e-8)
    scores = vectors @ embedding
    # Give close visual references a vote only above the similarity cutoff.
    scores += np.maximum(0, references @ embedding - .88) * 1.25
    return sorted(zip(labels, map(float, scores)), key=lambda item: -item[1])
