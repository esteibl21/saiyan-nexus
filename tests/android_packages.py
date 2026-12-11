"""Verify the signed Android releases and drive the exact bundled first-run UI."""
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import threading
import unittest
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = ("CHAMBER_PERSONAL_APK", "CHAMBER_RECIPIENT_APK", "CHAMBER_BACKUP", "CHAMBER_ANDROID_SDK")


@unittest.skipUnless(all(os.getenv(v) for v in REQUIRED), "Provide both releases, the source backup and Android SDK")
class AndroidPackages(unittest.TestCase):
    def test_signed_contents_and_profile_isolation(self):
        sdk = Path(os.environ["CHAMBER_ANDROID_SDK"]) / "build-tools/35.0.0"
        backup = json.loads(Path(os.environ["CHAMBER_BACKUP"]).read_text(encoding="utf-8-sig"))
        certs, signers = set(), set()
        editions = [("personal", "CHAMBER_PERSONAL_APK"), ("shared", "CHAMBER_RECIPIENT_APK")]
        if os.getenv("CHAMBER_SECOND_APK"):
            editions.append(("shared2", "CHAMBER_SECOND_APK"))
        if os.getenv("CHAMBER_THIRD_APK"):
            editions.append(("shared3","CHAMBER_THIRD_APK"))
        for edition, variable in editions:
            apk = os.environ[variable]
            subprocess.run([sdk/"zipalign", "-c", "4", apk], check=True)
            report = subprocess.check_output(["java", "-jar", sdk/"lib/apksigner.jar", "verify", "--print-certs", apk], text=True)
            signers.add(re.search(r"certificate SHA-256 digest: (\w+)", report)[1])
            badge = subprocess.check_output([sdk/"aapt", "dump", "badging", apk], text=True)
            self.assertIn("package: name='com.trainingchamber."+edition+"'", badge)
            self.assertIn("launchable-activity: name='com.trainingchamber.app.ChamberActivity'", badge)
            names = {"shared": "Codi", "shared2": "Kyle", "shared3": "Danielle"}
            self.assertEqual("android.permission.REQUEST_INSTALL_PACKAGES" in badge, edition in names)
            if edition in names:
                self.assertIn("application-label:'Saiyan Training Chamber · "+names[edition]+"'", badge)
            with ZipFile(apk) as z:
                names = z.namelist()
                self.assertIn("classes.dex", names)
                self.assertFalse(any(n.lower().endswith((".p12",".jks",".pem",".key")) for n in names))
                certs.add(z.read("assets/approval.cer"))
                prefix = "assets/www/"
                profile = z.read(prefix+"chamber-profile.js").decode()
                web_edition = "personal" if edition == "personal" else "shared"
                self.assertIn('chamberEdition = "'+web_edition+'"', profile)
                seed = json.loads(re.search(r"^const chamberSeed = (.*);$", profile, re.M)[1])
                self.assertTrue(seed == (backup if edition=="personal" else None), "Seed differs from the requested edition")
                self.assertEqual({n.removeprefix(prefix+"portraits/") for n in names
                                  if n.startswith(prefix+"portraits/") and n.endswith(".webp")},
                                 {p.name for p in (ROOT/"portraits").glob("*.webp")})
                self.assertIn('data-android', z.read(prefix+"index.html").decode())
                self.assertNotIn(prefix+"sw.js", names)
                metadata = json.loads(z.read(prefix+"engine/model.json"))
                self.assertTrue(metadata["bundled"])
                self.assertEqual(hashlib.sha256(z.read(prefix+"engine/food101.onnx")).hexdigest(), metadata["sha256"])
        self.assertEqual(len(certs), 1)
        self.assertEqual(len(signers), 1)

    @unittest.skipUnless(os.getenv("CHAMBER_UPDATE_APK"), "Provide the data-free personal update")
    def test_data_free_update_uses_installed_personal_profile(self):
        sdk = Path(os.environ["CHAMBER_ANDROID_SDK"]) / "build-tools/35.0.0"
        update = os.environ["CHAMBER_UPDATE_APK"]
        with ZipFile(update) as new, ZipFile(os.environ["CHAMBER_PERSONAL_APK"]) as fresh:
            profile = "assets/www/chamber-profile.js"
            code = new.read(profile).decode()
            self.assertIn('const chamberSeed = null;', code)
            self.assertIn('const chamberEdition = "personal";', code)
            expected = re.sub(r"^const chamberSeed = .*;$", "const chamberSeed = null;", fresh.read(profile).decode(), flags=re.M)
            self.assertTrue(code == expected, "Only the initial backup should differ")
            for member in ["classes.dex", "AndroidManifest.xml", "assets/approval.cer", "assets/www/index.html"]:
                self.assertTrue(new.read(member) == fresh.read(member), member)
        def signer(apk):
            report = subprocess.check_output(["java", "-jar", sdk/"lib/apksigner.jar", "verify", "--print-certs", apk], text=True)
            return re.search(r"certificate SHA-256 digest: (\w+)", report)[1]
        self.assertEqual(signer(update), signer(os.environ["CHAMBER_PERSONAL_APK"]))

    def test_recipient_bundled_ui_first_launch(self):
        recipient = os.getenv("CHAMBER_THIRD_APK") or os.getenv("CHAMBER_SECOND_APK") or os.environ["CHAMBER_RECIPIENT_APK"]
        with tempfile.TemporaryDirectory() as folder, ZipFile(recipient) as apk:
            apk.extractall(folder, members=[n for n in apk.namelist() if n.startswith("assets/www/")])
            class Quiet(SimpleHTTPRequestHandler):
                def log_message(self,*args): pass
            server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=Path(folder)/"assets/www"))
            threading.Thread(target=server.serve_forever, daemon=True).start()
            self.addCleanup(server.server_close)
            self.addCleanup(server.shutdown)
            with sync_playwright() as driver:
                browser = driver.chromium.launch(executable_path=shutil.which("chromium"))
                page = browser.new_page(viewport={"width":393, "height":852})
                page.goto(f"http://localhost:{server.server_port}/index.html")
                expect(page.locator("#setup13")).to_contain_text("Step 1 of 3")
                self.assertTrue(page.evaluate("chamberSeed===null && chamberEdition==='shared' && !S.setup13 && chamberInstalled()"))
                self.assertFalse(page.evaluate("!!navigator.serviceWorker.controller"))
                setup = page.locator("#setup13")
                for name, value in [("age","30"), ("height","170"), ("weight","150")]:
                    setup.locator(f"[name={name}]").fill(value)
                setup.get_by_role("button", name="Continue").click()
                setup.get_by_role("button", name="Continue").click()
                setup.get_by_role("button", name="Generate my plan").click()
                setup.get_by_role("button", name="Save personalized plan").click()
                page.reload()
                expect(setup).to_have_count(0)
                page.get_by_role("button", name="Switch to Simplified").click()
                expect(page.locator("#rb-screen .zc-intake")).to_be_visible()
                page.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
                menu=page.locator("#rb-dialog")
                mode=menu.get_by_label("Simplified mode")
                expect(mode).to_have_value("full-light")
                for value in ("dark","full-dark","light","full-light","full-dark"):
                    mode.select_option(value)
                    self.assertEqual(page.evaluate("S.clubCustomization"),not value.startswith("full-"))
                    expect(page.locator("html")).to_have_attribute("data-club",value.split("-")[-1])

                menu.get_by_label("Home nutrition").select_option("panel")
                page.reload()
                expect(page.locator("html")).to_have_attribute("data-club","dark")
                for tab in ("Training","Food diary","Groceries","Progress","Overview"):
                    page.locator("#rb-dock").get_by_role("button",name=tab,exact=True).click()
                    expect(page.locator(".zc-page-title h1")).to_have_text(tab)
                page.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
                menu.get_by_role("button",name="Switch to Training Chamber").click()
                expect(page.locator("#rb-screen .standalone-intake")).to_be_visible()
                page.get_by_role("button", name="Scan food", exact=True).click()
                scanner = page.locator(".food-scanner")
                for file, name in [(ROOT/"tests/fixtures/doritos-flamin-hot-limon.jpg", "Limon"), (ROOT/"tacos.webp", "Taco")]:
                    scanner.locator("[data-upload]").set_input_files(file)
                    expect(scanner.locator("[data-food-title]")).to_contain_text(name, timeout=150000)
                browser.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
