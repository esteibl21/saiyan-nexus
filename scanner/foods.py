"""Serving-independent nutrient lookups and local Food-101 inference."""
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from threading import Lock
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import json
import math
import re
import unicodedata

ROOT = Path(__file__).resolve().parent
KEYS = ("c", "p", "f", "carb", "fat")


def tokens(name):
    name = unicodedata.normalize("NFKD", name.lower()).encode("ascii", "ignore").decode()
    return tuple(word.removesuffix("s") for word in re.findall(r"[a-z0-9]+", name) if word not in {"and", "with", "of", "the"})


@lru_cache(maxsize=1)
def catalog():
    return [(row, tokens(row[1])) for row in json.loads((ROOT / "foods.json").read_text())]


def search(query):
    terms = set(tokens(query))
    if not terms:
        return []
    matches = []
    for row, words in catalog():
        if terms.issubset(words):
            # Prefer the dish itself over a sauce, filling or side mentioning it.
            base = set(tokens(row[1].split(",")[0]))
            matches.append(((base != terms, words[0] not in terms, "nfs" not in words, len(words), row[1]), row))
    return [{"id": row[0], "name": row[1], "source": "USDA FoodData Central",
             "per100g": dict(zip(KEYS, row[2:]))} for _, row in sorted(matches)[:12]]


class ScanError(Exception):
    def __init__(self, status, message):
        self.status = status
        super().__init__(message)


def barcode(code):
    if not re.fullmatch(r"(?:[0-9]{8}|[0-9]{12,14})", code) or sum(
            int(digit) * (3 if i % 2 else 1) for i, digit in enumerate(reversed(code))) % 10:
        raise ScanError(400, "Check the barcode digits and try again.")
    return lookup_product(code)


@lru_cache(maxsize=512)
def lookup_product(code):
    url = "https://world.openfoodfacts.org/api/v2/product/" + code + ".json?fields=product_name,nutriments"
    try:
        req = Request(url, headers={"User-Agent": "SaiyanNexus/1.4 (https://github.com/esteibl21/saiyan-nexus)"})
        with urlopen(req, timeout=9) as response:
            data = json.load(response)
    except HTTPError as error:
        if error.code == 404:
            raise ScanError(404, "Product not found. Search by name or use the label.") from error
        raise ScanError(503, "Product lookup is temporarily unavailable. Try again or use the label.") from error
    except (OSError, ValueError) as error:
        raise ScanError(503, "Product lookup is temporarily unavailable. Try again or use the label.") from error
    if not isinstance(data, dict) or data.get("status") != 1:
        raise ScanError(404, "Product not found. Search by name or use the label.")
    product = data["product"]
    values = product.get("nutriments") or {}
    def number(key):
        try:
            value = float(values[key + "_100g"])
            return value if math.isfinite(value) and value >= 0 else None
        except (KeyError, TypeError, ValueError):
            return None
    nutrients = dict(zip(KEYS, map(number, ["energy-kcal", "proteins", "fiber", "carbohydrates", "fat"])))
    if nutrients["c"] is None and number("energy-kj") is not None:
        nutrients["c"] = round(number("energy-kj") / 4.184, 2)
    return {"id": code, "name": product.get("product_name") or code,
            "source": "Open Food Facts", "per100g": nutrients}


_model_lock = Lock()


@lru_cache(maxsize=1)
def model():
    import onnxruntime as ort
    path = ROOT / "food101.onnx"
    if not path.is_file():
        raise ScanError(503, "Photo recognition is unavailable. Search by name or scan a barcode.")
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    return ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])


def recognize(content):
    import numpy as np
    from PIL import Image, ImageOps
    try:
        with Image.open(BytesIO(content)) as image:
            if image.format not in ("JPEG", "PNG", "WEBP") or image.width * image.height > 12_000_000:
                raise ValueError()
            image = ImageOps.exif_transpose(image).convert("RGB")
            image = image.resize((224, 224), Image.Resampling.BICUBIC)
            pixels = np.asarray(image, dtype=np.float32) / 255
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        raise ScanError(422, "Use a clear JPEG, PNG or WebP photo of the food.") from error
    pixels = (pixels - np.array([.485, .456, .406], dtype=np.float32)) / np.array([.229, .224, .225], dtype=np.float32)
    with _model_lock:
        session = model()
        scores = session.run(None, {session.get_inputs()[0].name: pixels.transpose(2,0,1)[None]})[0][0]
    labels = json.loads((ROOT / "labels.json").read_text())
    return [labels[index].replace("_", " ") for index in np.argsort(scores)[-3:][::-1]]
