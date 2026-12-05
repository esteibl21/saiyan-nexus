"""Exercise the real scanner service, local classifier, browser form and food log."""
from functools import partial
from http.server import ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from unittest import TestCase, main
from unittest.mock import patch
import json
import os
import shutil
import sys

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright, expect

ROOT = Path(os.getenv("NEXUS_BUILD_DIR") or Path(__file__).resolve().parents[1])
sys.path.insert(0, str(ROOT / "scanner"))
from foods import lookup_product
from server import AppHandler


def ean_image():
    # EAN-13, 3017620422003, with standard guard bars and quiet zones.
    left = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"]
    right = [x.translate(str.maketrans("01","10")) for x in left]
    code = "3017620422003"
    bits = "101" + "".join(left[int(d)] if parity=="L" else right[int(d)][::-1]
                            for d,parity in zip(code[1:7],"LLGGGL")) + "01010"
    bits += "".join(right[int(d)] for d in code[7:]) + "101"
    image=Image.new("RGB",((len(bits)+24)*4,140),"white")
    draw=ImageDraw.Draw(image)
    for i,bit in enumerate(bits,12):
        if bit=="1": draw.rectangle((i*4,8,i*4+3,130),fill="black")
    buffer=BytesIO();image.save(buffer,"PNG");return buffer.getvalue()


class ScannerTests(TestCase):
    @classmethod
    def setUpClass(cls):
        class Quiet(AppHandler):
            def log_message(self,*args): pass
        cls.server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
        Thread(target=cls.server.serve_forever,daemon=True).start()
        cls.url=f"http://127.0.0.1:{cls.server.server_port}/"
        cls.driver=sync_playwright().start()
        cls.browser=cls.driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or shutil.which("chromium"))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.driver.stop();cls.server.shutdown();cls.server.server_close()

    def setUp(self):
        self.context=self.browser.new_context(viewport={"width":393,"height":852},is_mobile=True,has_touch=True,reduced_motion="reduce")
        self.addCleanup(self.context.close)
        self.page=self.context.new_page()
        errors=[]
        self.page.on("pageerror",lambda e:errors.append(str(e)))
        self.addCleanup(self.assertEqual,errors,[])
        self.page.goto(self.url+"#home")
        self.page.get_by_role("button",name="Scan food",exact=True).click()
        self.dialog=self.page.locator(".food-scanner")

    def capture(self,name):
        if dest:=os.getenv("NEXUS_SCREENSHOTS"):
            self.page.screenshot(path=Path(dest)/(name+".png"))

    def test_meal_photo_to_logged_portion(self):
        d=self.dialog
        d.locator("[data-upload]").set_input_files(ROOT/"tacos.webp")
        d.get_by_role("button",name="Identify food").click()
        suggestion=d.get_by_role("button",name="tacos",exact=True)
        expect(suggestion).to_be_visible(timeout=18000)
        self.capture("20-food-photo-suggestions")
        suggestion.click()
        d.get_by_role("button",name="Taco, meat, no cheese",exact=True).click()
        grams=d.get_by_label("Serving grams");grams.fill("150")
        values=self.page.request.get(self.url+"api/foods?q=tacos").json()["foods"]
        food=next(x for x in values if x["name"]=="Taco, meat, no cheese")
        calories=d.get_by_label("Calories",exact=True).input_value()
        self.assertAlmostEqual(float(calories),food["per100g"]["c"]*1.5,places=1)
        self.capture("21-scanner-serving")
        d.get_by_role("button",name="Confirm and log meal").click()
        expect(d).to_have_count(0)
        self.page.reload()
        entry=self.page.evaluate("log().customFoods.at(-1)")
        self.assertEqual(entry["c"],float(calories))
        self.assertEqual(entry["scannerSource"]["id"],food["id"])
        self.assertEqual(entry["portion"],"150 g")
        self.assertTrue(entry["foodPhoto201"])

    def test_barcode_image_serving_and_network_error(self):
        d=self.dialog
        d.get_by_role("button",name="Barcode",exact=True).click()
        product={"status":1,"product":{"product_name":"Packaged sample","nutriments":{"energy-kcal_100g":520,"proteins_100g":10}}}
        lookup_product.cache_clear()
        with patch("foods.urlopen",return_value=BytesIO(json.dumps(product).encode())):
            d.locator("[data-bfile19]").set_input_files({"name":"barcode.png","mimeType":"image/png","buffer":ean_image()})
            expect(d.get_by_label("Food / portion")).to_have_value("Packaged sample")
        expect(d.locator("[data-code19]")).to_have_value("3017620422003")
        d.get_by_label("Serving grams").fill("25")
        expect(d.get_by_label("Calories",exact=True)).to_have_value("130")
        expect(d.get_by_label("Fiber g")).to_have_value("")
        lookup_product.cache_clear()
        with patch("foods.urlopen",side_effect=TimeoutError()):
            d.get_by_role("button",name="Look up barcode").click()
            expect(d.locator("[data-status]")).to_contain_text("temporarily unavailable")
        d.get_by_role("button",name="Confirm and log meal").click()
        expect(d).to_have_count(0)
        self.assertIsNone(self.page.evaluate("log().customFoods.at(-1).f"))

    def test_api_validation_and_manual_search(self):
        api=self.page.request
        self.assertEqual(api.get(self.url+"api/barcode/abc").status,400)
        self.assertEqual(api.get(self.url+"api/foods?q=x").status,400)
        self.assertEqual(api.post(self.url+"api/recognize",headers={"Content-Type":"image/jpeg"},data=b"not a photo").status,422)
        self.assertEqual(api.post(self.url+"api/recognize",headers={"Content-Type":"text/plain"},data="bad").status,415)
        d=self.dialog;d.get_by_role("button",name="Food search").click()
        d.get_by_label("Food name").fill("zzzzzz");d.get_by_role("button",name="Search foods").click()
        expect(d.locator("[data-status]")).to_contain_text("No matching food")
        d.get_by_label("Food name").fill("apple")
        d.get_by_label("Food name").press("Enter")
        expect(d.locator("[data-results] button").first).to_be_visible()


if __name__=="__main__":
    main(verbosity=2)
