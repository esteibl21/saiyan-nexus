"""Serve the static app and same-origin food-scanner API."""
import argparse
import json
import re
from functools import lru_cache, partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import BoundedSemaphore
from urllib.parse import parse_qs, urlsplit

from foods import ScanError, barcode, catalog, recognize, search
from package_foods import products

PHOTO_LIMIT = 2 * 1024 * 1024
photo_slots = BoundedSemaphore(3)


@lru_cache(maxsize=16)
def assets(directory, modified):
    worker = (directory / "sw.js").read_text()
    files = json.loads(re.search(r"const FILES = (\[.*?\]);", worker, re.S)[1])
    return set(files) | {"sw.js", "fonts/OFL.txt", "demos/SOURCES.md"}


class AppHandler(SimpleHTTPRequestHandler):
    def reply(self, status, data):
        body = json.dumps(data, allow_nan=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def dispatch(self):
        url = urlsplit(self.path)
        path = url.path.lstrip("/")
        root = Path(self.directory)
        # Pinned private builds share the service but keep their own asset scope.
        version, slash, rest = path.partition("/")
        if re.fullmatch(r"v1\.4-[a-f0-9]{7,40}", version) and (root / version / "sw.js").is_file() and slash:
            path = rest
            root = root / version
        if not path.startswith("api/"):
            if self.command == "POST":
                return self.reply(404, {"error": "Unknown scanner endpoint."})
            name = path or "index.html"
            if name not in assets(root, (root/"sw.js").stat().st_mtime_ns) and not re.fullmatch(
                    r"Saiyan-Nexus-V1\.4-[a-f0-9]{7,40}\.zip", name):
                return self.send_error(404)
            if self.command == "HEAD":
                return super().do_HEAD()
            return super().do_GET()
        try:
            if path.startswith("api/barcode/") and self.command == "GET":
                return self.reply(200, barcode(path.removeprefix("api/barcode/")))
            if path == "api/foods" and self.command == "GET":
                query = parse_qs(url.query).get("q", [""])[0].strip()
                params=parse_qs(url.query)
                try:
                    minimum={k:float(params[k][0]) for k in ("c","p","f","carb","fat") if k in params}
                    if any(not 0<v<=100000 for v in minimum.values()):raise ValueError()
                except ValueError:
                    raise ScanError(400,"Enter positive nutrient amounts.")
                if len(query)>100 or (not minimum and len(query)<2):
                    raise ScanError(400, "Enter a food name between 2 and 100 characters.")
                return self.reply(200, {"foods": search(query, params.get("group",[None])[0],minimum,params.get("category",[None])[0]), "total":len(catalog())+len(products().rows)})
            if path in ("api/recognize","api/nutrition-label") and self.command == "POST":
                if self.headers.get_content_type() not in {"image/jpeg", "image/png", "image/webp"}:
                    raise ScanError(415, "Choose a JPEG, PNG or WebP photo.")
                length = self.headers.get("Content-Length", "")
                if not length.isdigit() or not 0 < int(length) <= PHOTO_LIMIT:
                    raise ScanError(413, "Choose a smaller food photo.")
                if not photo_slots.acquire(blocking=False):
                    raise ScanError(503, "The scanner is busy. Try the photo again in a moment.")
                try:
                    self.connection.settimeout(15)
                    content = self.rfile.read(int(length))
                    return self.reply(200, recognize(content, label_only=path == "api/nutrition-label"))
                finally:
                    photo_slots.release()
            raise ScanError(404, "Unknown scanner endpoint.")
        except ScanError as error:
            self.reply(error.status, {"error": str(error)})
        except (ImportError, TimeoutError):
            self.reply(503, {"error": "Scanner unavailable. Search by name or enter label values."})

    do_GET = do_HEAD = do_POST = dispatch


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3000)
    args = parser.parse_args()
    products()  # Build the barcode and name indexes before accepting scanner requests.
    handler = partial(AppHandler, directory=str(args.directory.resolve()))
    with ThreadingHTTPServer((args.bind, args.port), handler) as server:
        print(f"Serving Saiyan Training Chamber on port {server.server_port}", flush=True)
        server.serve_forever()
