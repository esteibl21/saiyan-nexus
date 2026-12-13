"""Check packaged profile isolation and installability on one origin."""
from contextlib import ExitStack
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from threading import Thread
import unittest
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class EditionTests(unittest.TestCase):
    def test_first_install_backup_and_clean_profile(self):
        fixture = {"logs":{"3-1":{"dinner":True,"water":1.5,"done0":True}}, "shop":{"oats":True},
                   "week":3,"day":1,"library11":[{"id":"sentinel","name":"Migration test food","c":175}],
                   "recent16":["e16_9"],"units16":{"water":"L","length":"cm","weight":"kg"}}
        with TemporaryDirectory() as temp, ExitStack() as resources:
            folder=Path(temp);backup=folder/"backup.json";backup.write_text(json.dumps(fixture))
            for edition in ("personal","shared"):
                archive=folder/(edition+".zip")
                args=["python3","scripts/build.py",str(archive),"--edition",edition]
                if edition=="personal":args+=["--backup",str(backup)]
                subprocess.run(args,cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
                with ZipFile(archive) as z:
                    z.extractall(folder/edition)
                    if edition=="shared":self.assertNotIn(b"Migration test food",z.read("chamber-profile.js"))
            class Quiet(SimpleHTTPRequestHandler):
                def log_message(self,*args):pass
            server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=folder))
            Thread(target=server.serve_forever,daemon=True).start()
            resources.callback(server.server_close);resources.callback(server.shutdown)
            driver=resources.enter_context(sync_playwright())
            context=driver.chromium.launch_persistent_context(str(folder/"browser-state"),executable_path=shutil.which("chromium"),viewport={"width":393,"height":852})
            resources.callback(context.close);page=context.new_page()
            # Open on the Tuesday recorded in the backup so device-day sync selects that log.
            page.clock.set_fixed_time("2026-12-08T12:00:00")
            base=f"http://127.0.0.1:{server.server_port}/"
            page.goto(base+"personal/");page.wait_for_selector("#rb-dock")
            for field in fixture:self.assertEqual(page.evaluate("(k)=>S[k]",field),fixture[field])
            page.evaluate("log().water=2;save()")
            page.goto(base+"shared/");page.wait_for_selector("#rb-dock")
            self.assertFalse(page.evaluate("Object.values(S.logs).some(x=>x.water || x.done0)"))
            self.assertFalse(page.evaluate("S.library11?.some(x=>x.id==='sentinel')"))
            expect(page.get_by_role("button",name="Install app",exact=True)).to_be_visible()
            page.evaluate("chamberInstallPrompt=null");page.get_by_role("button",name="Install app",exact=True).click()
            expect(page.locator(".chamber-install-sheet")).to_be_visible()
            page.get_by_role("button",name="Close",exact=True).click()
            page.evaluate("document.querySelector('#rb-dock').querySelectorAll('button')[1].click();showLibrary17('exercise')")
            thumbnails=page.locator("movement-thumbnail")
            self.assertGreater(thumbnails.count(),120)
            self.assertEqual(thumbnails.count(),page.locator(".lib16row").count())
            self.assertEqual(thumbnails.count(),page.locator("movement-thumbnail > svg, movement-thumbnail > span").count())
            page.locator(".asc11-dialog [data-search]").fill("bench press")
            expect(thumbnails.first).to_have_attribute("name","Dumbbell Bench press")
            if output:=os.getenv("NEXUS_SCREENSHOTS"):
                page.screenshot(path=Path(output)/"27-exercise-library.png")
            page.goto(base+"personal/");self.assertEqual(page.evaluate("log().water"),2)
            self.assertEqual(page.evaluate("chamberKey('media')"),"training-chamber:personal:media")
            page.goto(base+"shared/");self.assertEqual(page.evaluate("chamberKey('media')"),"training-chamber:shared:media")
            page.wait_for_function("!!navigator.serviceWorker.controller")
            cdp=page.context.new_cdp_session(page)
            self.assertEqual(cdp.send("Page.getInstallabilityErrors")["installabilityErrors"],[])
            if output:page.screenshot(path=Path(output)/"28-clean-install.png")


if __name__=="__main__":unittest.main(verbosity=2)
