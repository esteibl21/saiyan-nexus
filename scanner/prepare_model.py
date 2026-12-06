"""Download the pinned Food-101 model for server-side inference."""
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen
import shutil

MODEL = Path(__file__).with_name("food101.onnx")
URL = ("https://huggingface.co/onnx-community/swin-finetuned-food101-ONNX/resolve/"
       "e5e50bfc6425aa546f3b4421ca8bd79d0dd610b8/onnx/model_quantized.onnx?download=true")
DIGEST = "a80994b195389eb16c6bfd65e55841e888bb09886e86dce0957e124ad44c64a8"

if __name__ == "__main__":
    if MODEL.exists() and sha256(MODEL.read_bytes()).hexdigest() == DIGEST:
        print("Food-101 model is ready.")
    else:
        with NamedTemporaryFile(dir=MODEL.parent, delete=False) as out:
            path = Path(out.name)
        try:
            with urlopen(URL, timeout=90) as response, path.open("wb") as out:
                shutil.copyfileobj(response, out)
            if sha256(path.read_bytes()).hexdigest() != DIGEST:
                raise ValueError("Food-101 model checksum mismatch.")
            path.replace(MODEL)
        finally:
            path.unlink(missing_ok=True)
