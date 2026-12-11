"""Publish all three signed Android recipient updates together."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

SITE = "https://chamber-recipient-updates.opalhake16384.chatgpt.site"
SIGNER = "b0107984e30b405d30de6ed55223afba4facbcc44399b9c33e336489490eb52d"
NAMES = ("Codi", "Kyle", "Danielle")
CHUNK = 8 * 1024 * 1024


def describe(apk, sdk, package, version):
    badge = subprocess.check_output([sdk / "aapt", "dump", "badging", apk], text=True)
    match = re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'", badge)
    if not match or match[1] != package or match[3] != version:
        raise ValueError(f"Wrong Android edition or version in {apk.name}")
    report = subprocess.check_output(["java", "-jar", sdk / "lib/apksigner.jar", "verify", "--print-certs", apk], text=True)
    if re.findall(r"certificate SHA-256 digest: ([a-f0-9]+)", report) != [SIGNER]:
        raise ValueError(f"Unexpected signer for {apk.name}")
    parts, digest = [], hashlib.sha256()
    with apk.open("rb") as source:
        while block := source.read(CHUNK):
            digest.update(block)
            parts.append({"size": len(block), "sha": hashlib.sha256(block).hexdigest()})
    return int(match[2]), {"size": apk.stat().st_size, "sha": digest.hexdigest(), "parts": parts}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("version")
    parser.add_argument("--sdk", default=os.environ.get("ANDROID_HOME"), required=not os.environ.get("ANDROID_HOME"))
    parser.add_argument("--publisher-file", type=Path, help="Private JSON file containing the publisher credential")
    args = parser.parse_args()
    if not re.fullmatch(r"\d{1,4}\.\d{1,4}\.\d{1,5}", args.version):
        parser.error("Enter the Android version name")
    secret = (json.loads(args.publisher_file.read_text())["publisher"] if args.publisher_file
              else os.environ.get("CHAMBER_PUBLISHER"))
    if not secret:
        parser.error("Supply --publisher-file or CHAMBER_PUBLISHER")

    def request(path, method, body=None, headers=None):
        req = Request(SITE + "/publish/" + path, data=body, method=method,
                      headers={"X-Chamber-Publisher": secret, **(headers or {})})
        with urlopen(req, timeout=120) as response:
            return response.read()

    payload = {"versionName": args.version, "files": {}}
    apks = {}
    for channel, name in enumerate(NAMES, 1):
        apk = args.directory / f"Saiyan-Training-Chamber-{name}-{args.version}.apk"
        package = "com.trainingchamber.shared" + (str(channel) if channel > 1 else "")
        code, item = describe(apk, Path(args.sdk) / "build-tools/35.0.0", package, args.version)
        if code != payload.setdefault("versionCode", code):
            raise ValueError("All editions must share the same Android version code")
        apks[str(channel)] = apk
        payload["files"][str(channel)] = item
    draft = request("prepare", "POST", json.dumps(payload).encode(), {"Content-Type": "application/json"}).decode()
    if not re.fullmatch("[a-f0-9]{64}", draft):
        raise ValueError("Invalid upload identifier")

    def upload(channel):
        path = f"{draft}/{channel}/"
        apk = apks[channel]
        try:
            upload_id = request(path + "begin", "POST", b"").decode()
        except HTTPError as exc:
            if exc.code != 409:
                raise
        else:
            headers = {"X-Upload-Id": upload_id}
            tags = []
            try:
                with apk.open("rb") as source:
                    while block := source.read(CHUNK):
                        for attempt in range(4):
                            try:
                                part = request(path + str(len(tags) + 1), "PUT", block, headers)
                                tags.append(json.loads(part))
                                break
                            except (URLError, TimeoutError, OSError):
                                if attempt == 3:
                                    raise
                                time.sleep(2 ** attempt)
                request(path + "complete", "POST", json.dumps(tags).encode(), {**headers, "Content-Type": "application/json"})
            except Exception:
                try:
                    request(path + "abort", "POST", b"", headers)
                except (URLError, OSError):
                    pass
                raise
        # Stream a readback to check the complete stored file before changing the public feed.
        req = Request(SITE + "/publish/" + path + "verify", headers={"X-Chamber-Publisher": secret})
        with urlopen(req, timeout=120) as response:
            if hashlib.file_digest(response, "sha256").hexdigest() != payload["files"][channel]["sha"]:
                raise ValueError(f"Stored file differs from {apk.name}")
        print(f"{apk.name} verified", flush=True)

    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(upload, apks))
    request(draft + "/activate", "POST", b"")
    print(f"Published {args.version} for Codi, Kyle and Danielle", flush=True)


if __name__ == "__main__":
    main()
