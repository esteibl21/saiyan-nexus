"""Refresh the offline file list and revision after editing the static app."""
import argparse
import hashlib
import json
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
files = ["index.html", "chamber-profile.js", "launch-scenes.js", "barcode/reader.js", "barcode/zxing_reader.wasm", "movement-thumbnails.js", "manifest.json", "nexus14.js", "character-art.js", "cardio.js", "sleep.js", "theme-media.js", "chamber-friends.js", "power-ranks.js", "nexus14.css", "simplified.css", "movement14.js", "meal-art/product-sources.md", "restaurant-photos.js", "product-library.js", "food-portions.js", "food-scanner.js", "nutrition-label.mjs", "scanner-product.mjs", "drink-types.json", "drink-types.mjs", "restaurant-menu.mjs", "restaurant-listings.mjs", "menu-additions.mjs"]
files += sorted(p.name for p in root.iterdir() if p.suffix in {".png", ".jpg", ".webp", ".svg", ".wav"})
for folder, pattern in [("fonts", "*.ttf"), ("meal-art", "*.webp"), ("demos", "*.webp"), ("portraits", "*.webp"), ("portrait-scenes", "*.webp"), ("page-scenes", "*.webp"), ("motion-art", "*.webm"), ("motion-art", "launch-*.mp4"), ("motion-art", "*.webp")]:
    files += sorted(p.relative_to(root).as_posix() for p in (root / folder).glob(pattern))
digest = hashlib.sha256()
for name in files:
    digest.update(name.encode() + b"\0")
    digest.update(hashlib.sha256((root / name).read_bytes()).digest())
worker = root / "sw.js"
old = worker.read_text()
new = re.sub(r"const release = prefix \+ '[^']+';",
             f"const release = prefix + '1.4-{digest.hexdigest()[:12]}';", old)
new = re.sub(r"const FILES = \[.*?\];", "const FILES = " + json.dumps(files, indent=2) + ";", new, flags=re.S)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true")
if parser.parse_args().check:
    if new != old:
        raise SystemExit("Offline manifest is stale. Run python3 scripts/update-cache.py.")
else:
    worker.write_text(new)
