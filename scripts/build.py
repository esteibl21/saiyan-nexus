"""Package the PWA and the separately runnable scanner service."""
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse
import json
import re
import subprocess

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("archive", type=Path)
args = parser.parse_args()
subprocess.run(["python3", "scripts/update-cache.py", "--check"], cwd=root, check=True)
stamp = subprocess.check_output(["git","show","-s","--format=%ct","HEAD"],cwd=root,text=True)
when = datetime.fromtimestamp(int(stamp),timezone.utc).timetuple()[:6]
worker = (root / "sw.js").read_text()
files = json.loads(re.search(r"const FILES = (\[.*?\]);", worker, re.S)[1])
files += ["sw.js", "fonts/OFL.txt", "demos/SOURCES.md", "scanner/README.md", "scanner/requirements.txt",
          "scanner/prepare_model.py", "scanner/server.py", "scanner/foods.py", "scanner/package_foods.py", "scanner/branded.json.gz", "scanner/foods.json", "scanner/labels.json"]
with ZipFile(args.archive, "w") as archive:
    for file in sorted(files):
        info = ZipInfo(file, when)
        info.external_attr = 0o100644 << 16
        archive.writestr(info, (root/file).read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
print(f"{len(files)} files written to {args.archive}")
