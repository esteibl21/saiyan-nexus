"""Package an upgrade, a clean shareable install, or a private install from a fitness backup."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("archive", type=Path)
parser.add_argument("--edition", choices=("upgrade", "shared", "personal"), default="upgrade")
parser.add_argument("--backup", type=Path)
args = parser.parse_args()
if (args.edition == "personal") != bool(args.backup):
    parser.error("Only the personal edition takes a required --backup file.")
if args.edition == "personal" and args.archive.resolve().is_relative_to(root):
    parser.error("Choose a private archive destination outside the source checkout.")
subprocess.run(["python3", "scripts/update-cache.py", "--check"], cwd=root, check=True)
seed = None
if args.backup:
    seed = json.loads(args.backup.read_text(encoding="utf-8-sig"))
    if not (isinstance(seed, dict) and isinstance(seed.get("logs"), dict) and isinstance(seed.get("shop"), dict)
            and type(seed.get("day")) is int and 0 <= seed["day"] <= 6 and type(seed.get("week")) is int and seed["week"] >= 1):
        parser.error("Invalid Saiyan Ascension fitness backup.")
cfg = (root/"chamber-profile.js").read_text().replace('= "upgrade";', '= '+json.dumps(args.edition)+';', 1)
cfg = cfg.replace('const chamberSeed = null;', 'const chamberSeed = '+json.dumps(seed, ensure_ascii=True, allow_nan=False, separators=(",",":"))+';', 1)
manifest = json.loads((root/"manifest.json").read_text())
worker = (root/"sw.js").read_text()
if args.edition != "upgrade":
    manifest["id"] = "./?profile=" + args.edition
    revision = sha256((worker+cfg).encode()).hexdigest()[:12]
    worker = re.sub(r"const release = prefix \+ '[^']+';", f"const release = prefix + '1.4-{revision}';", worker)
files = json.loads(re.search(r"const FILES = (\[.*?\]);", worker, re.S)[1])
files += ["sw.js", "fonts/OFL.txt", "barcode/ZXing-WASM-LICENSE", "barcode/Apache-2.0.txt", "barcode/NOTICE.txt", "demos/SOURCES.md",
          "scanner/README.md", "scanner/requirements.txt", "scanner/prepare_model.py", "scanner/server.py",
          "scanner/ingredient_vision.py", "scanner/legacy-foods.json", "scanner/ingredient-vision.onnx", "scanner/ingredient-labels.json", "scanner/TinyCLIP-LICENSE.txt", "scanner/foods.py", "scanner/package_foods.py", "scanner/branded.json.gz", "scanner/foods.json", "scanner/labels.json"]
overrides = {"chamber-profile.js":cfg.encode(), "manifest.json":json.dumps(manifest,indent=2).encode(), "sw.js":worker.encode()}
stamp = subprocess.check_output(["git","show","-s","--format=%ct","HEAD"],cwd=root,text=True)
when = datetime.fromtimestamp(int(stamp),timezone.utc).timetuple()[:6]
with ZipFile(args.archive, "w") as archive:
    for file in sorted(files):
        info = ZipInfo(file, when)
        info.external_attr = 0o100644 << 16
        archive.writestr(info, overrides[file] if file in overrides else (root/file).read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=8)
print(f"{args.edition}: {len(files)} files written to {args.archive}")
