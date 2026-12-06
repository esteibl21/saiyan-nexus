"""Run against an exported clean review build. Uses the published classifier's verified bytes."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import shutil
from tempfile import TemporaryDirectory
from threading import Thread
import unittest

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]


@unittest.skipUnless(os.getenv("CHAMBER_REVIEW_BUILD"),"Set CHAMBER_REVIEW_BUILD to a static review export")
class PortableReviewTests(unittest.TestCase):
    def test_clean_install_and_real_meal_recognition(self):
        dist=Path(os.environ["CHAMBER_REVIEW_BUILD"])
        class Quiet(SimpleHTTPRequestHandler):
            def log_message(self,*args):pass
            def do_GET(self):
                if self.path=="/engine/model.json":
                    metadata=json.loads((dist/"engine/model.json").read_text())
                    self.assert_public_model(metadata)
                    metadata["parts"]=["fixture-food101.onnx"]
                    body=json.dumps(metadata).encode();self.send_response(200)
                    self.send_header("Content-Type","application/json");self.end_headers();self.wfile.write(body)
                elif self.path=="/engine/fixture-food101.onnx":
                    model=ROOT/"scanner/food101.onnx";self.send_response(200)
                    self.send_header("Content-Length",str(model.stat().st_size));self.end_headers()
                    with model.open("rb") as stream:shutil.copyfileobj(stream,self.wfile)
                else:super().do_GET()
            @staticmethod
            def assert_public_model(metadata):
                assert metadata["parts"][0].startswith("https://huggingface.co/onnx-community/")

        server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=dist))
        self.addCleanup(server.server_close);self.addCleanup(server.shutdown)
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as driver,TemporaryDirectory() as profile:
            context=driver.chromium.launch_persistent_context(profile,executable_path=shutil.which("chromium"),viewport={"width":393,"height":852})
            try:
                page=context.new_page();page.on('pageerror',lambda e:print('page error',e,flush=True))
                page.goto(f"http://localhost:{server.server_port}/")
                page.wait_for_function("!!navigator.serviceWorker.controller")
                self.assertTrue(page.evaluate("chamberEdition==='shared' && chamberSeed===null"))
                self.assertEqual(context.new_cdp_session(page).send("Page.getInstallabilityErrors")["installabilityErrors"],[])
                page.get_by_role("button",name="Scan food",exact=True).click()
                dialog=page.locator(".food-scanner")
                for file,expected in [(ROOT/"tests/fixtures/doritos-flamin-hot-limon.jpg","Limon"),(ROOT/"tacos.webp","Taco")]:
                    dialog.locator("[data-upload]").set_input_files(file)
                    page.wait_for_function("""() => document.querySelector('.food-scanner [data-status]').textContent!=='Reading the food and its nutrition…'""",timeout=155000)
                    print(file.name,dialog.locator("[data-food-title]").text_content(),dialog.locator("[data-status]").text_content(),dialog.locator("[data-results] button").all_text_contents()[:3],flush=True)
                    expect(dialog.locator(".scan-match")).to_be_visible(timeout=5000)
                    expect(dialog.locator("[data-food-title]")).to_contain_text(expected,ignore_case=True)
                    self.assertGreater(int(dialog.locator("[data-macro-strip] b").first.text_content()),0)
                context.set_offline(True)
                page.reload()
                expect(page.locator("body")).to_contain_text("Connect to open your approved")
                self.assertEqual(page.locator("#rb-dock").count(),0)
            finally:context.close()


if __name__=="__main__":unittest.main(verbosity=2)
