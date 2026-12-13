"""Build a clean static PWA with on-device recognition for hosting without Python."""
import argparse
from io import BytesIO
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("directory",type=Path)
parser.add_argument("--asset-cache",type=Path,required=True)
args = parser.parse_args()
dist=args.directory.resolve()
dist.mkdir(parents=True,exist_ok=True)
if any(dist.iterdir()):
    parser.error("Use an empty output directory.")
args.asset_cache.mkdir(parents=True,exist_ok=True)
with TemporaryDirectory() as tmp:
    archive=Path(tmp)/"clean.zip"
    subprocess.run(["python3",str(root/"scripts/build.py"),str(archive),"--edition","shared"],check=True)
    with ZipFile(archive) as z:
        files=json.loads(re.search(r"const FILES = (\[.*?\]);",z.read("sw.js").decode(),re.S)[1])
        for name in [*files,"sw.js","fonts/OFL.txt","barcode/ZXing-WASM-LICENSE","barcode/Apache-2.0.txt","barcode/NOTICE.txt","demos/SOURCES.md"]:
            z.extract(name,dist)
index=dist/"index.html"
index.write_text(index.read_text().replace('data-edition="nexus"', 'data-edition="nexus" data-scanner="browser"',1))
engine=dist/"engine";engine.mkdir()
for src,dst in [("branded.json.gz","products.gz"),("foods.json","foods.json"),("labels.json","labels.json"),("ocr-keys.json","ocr-keys.json"),("BROWSER-NOTICES.txt","NOTICES.txt"),("ONNX-LICENSE.txt","ONNX-LICENSE.txt"),("ONNX-NOTICES.txt","ONNX-NOTICES.txt")]:
    shutil.copyfile(root/"scanner"/src,engine/dst)
(engine/"foods.json").write_text(json.dumps(json.loads((engine/"foods.json").read_text())+json.loads((root/"scanner/legacy-foods.json").read_text()),separators=(",",":")))
for name in ("ingredient-vision.onnx","ingredient-labels.json","TinyCLIP-LICENSE.txt"):
    shutil.copyfile(root/"scanner"/name,engine/name)
for script in ("portable-scanner.js","portable-ocr.js"):
    shutil.copyfile(root/script,dist/script)
config=json.loads((root/"scripts/browser-engine.json").read_text())
for name,metadata in config.items():
    target=args.asset_cache/name
    if not target.exists() or sha256(target.read_bytes()).hexdigest()!=metadata["sha256"]:
        with urlopen(metadata["url"],timeout=120) as response:
            blob=response.read()
        if "member" in metadata:
            with ZipFile(BytesIO(blob)) as wheel:
                blob=wheel.read(metadata["member"])
        if sha256(blob).hexdigest()!=metadata["sha256"]:
            raise ValueError("Scanner dependency checksum mismatch: "+name)
        target.write_bytes(blob)
    shutil.copyfile(target,engine/name)
# Fetch the pinned classifier from its publisher only when a meal photo needs it.
# Its digest is shared with the Python service.
import sys
sys.path.insert(0,str(root/"scanner"))
from prepare_model import URL, DIGEST
(engine/"model.json").write_text(json.dumps({"parts":[URL],"sha256":DIGEST}))
worker=dist/"sw.js"
# The application and catalogs install offline. Large photo models are fetched on first use.
files+=["engine/ingredient-vision.onnx","engine/ingredient-labels.json","engine/TinyCLIP-LICENSE.txt","portable-scanner.js","portable-ocr.js","engine/products.gz","engine/foods.json","engine/labels.json"]
s=worker.read_text()
# The invite-only host must authorize each launch, even if this device has a cached shell.
# Other assets keep the app responsive during an open session.
navigation = """if (request.mode === 'navigate') {
    event.respondWith(fetch(request, {cache:'no-store'}).catch(() =>
      new Response('Connect to open your approved Training Chamber installation.', {
        status:503, headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}
      })));
    return;
  }"""
s=s.replace("const url = new URL(request.url);",navigation+"\n  const url = new URL(request.url);")
s=re.sub(r"const FILES = \[.*?\];","const FILES = "+json.dumps(files,indent=2)+";",s,flags=re.S)
release=sha256((s+index.read_text()+(dist/"portable-scanner.js").read_text()+
    (dist/"portable-ocr.js").read_text()+json.dumps(config,sort_keys=True)+sha256((engine/"products.gz").read_bytes()).hexdigest()).encode()).hexdigest()[:12]
worker.write_text(re.sub(r"const release = prefix \+ '[^']+';",f"const release = prefix + '1.4-{release}';",s))
print("Built clean review app with on-device barcode, package and meal recognition.")
