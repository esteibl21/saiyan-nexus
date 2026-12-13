"""Exercise the real scanner service, local classifier, browser form and food log."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from unittest.mock import patch
import os
import re
import shutil
import sys

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright, expect

ROOT = Path(os.getenv("NEXUS_BUILD_DIR") or Path(__file__).resolve().parents[1])
sys.path.insert(0, str(ROOT / "scanner"))
from foods import lookup_product
from package_foods import products
from server import AppHandler


def barcode_video(path):
    # A real virtual camera device continuously presents this retail EAN-13.
    left = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"]
    right = [x.translate(str.maketrans("01","10")) for x in left]
    code = "0028400516662"
    bits = "101"+"".join(left[int(d)] for d in code[1:7])+"01010"+"".join(right[int(d)] for d in code[7:])+"101"
    image=Image.new("L",(640,480),235)
    draw=ImageDraw.Draw(image)
    for i,bit in enumerate(bits):
        if bit=="1":draw.rectangle((120+4*i,100,123+4*i,380),fill=16)
    frame=b"FRAME\n"+image.tobytes()+bytes([128])*(640*480//2)
    # Present a package front first, then turn it to the barcode.
    front=Image.new("L",(640,480),76)
    with Image.open(Path(__file__).parent/"fixtures/doritos-flamin-hot-limon.jpg") as source:
        source.thumbnail((460,470));front.paste(source.convert("L"),((640-source.width)//2,(480-source.height)//2))
    intro=b"FRAME\n"+front.tobytes()+bytes([128])*(640*480//2)
    path.write_bytes(b"YUV4MPEG2 W640 H480 F10:1 Ip A1:1 C420jpeg\n"+intro*16+frame*14)


class ScannerTests(TestCase):
    @classmethod
    def setUpClass(cls):
        class Quiet(AppHandler):
            def log_message(self,*args): pass
        products()
        cls.server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
        Thread(target=cls.server.serve_forever,daemon=True).start()
        cls.url=f"http://127.0.0.1:{cls.server.server_port}/"
        cls.driver=sync_playwright().start()
        cls.temp=TemporaryDirectory();fixture=Path(cls.temp.name)/"barcode.y4m";barcode_video(fixture)
        cls.browser=cls.driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or shutil.which("chromium"),
            args=["--use-fake-device-for-media-stream","--use-file-for-fake-video-capture="+str(fixture)])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.driver.stop();cls.server.shutdown();cls.server.server_close();cls.temp.cleanup()

    def setUp(self):
        self.context=self.browser.new_context(viewport={"width":393,"height":852},is_mobile=True,has_touch=True,reduced_motion="reduce")
        self.addCleanup(self.context.close)
        self.context.grant_permissions(["camera"],origin=self.url.rstrip("/"))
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
        expect(d.get_by_label("Food name on label")).to_have_value("Taco, NFS",timeout=30000)
        self.assertGreater(float(d.get_by_label("Calories",exact=True).input_value()),0)
        self.capture("20-food-photo-suggestions")
        d.get_by_text("Other matches",exact=True).click()
        d.get_by_role("button",name="Taco, fish",exact=True).click()
        d.get_by_role("button",name="Custom amount",exact=True).click()
        grams=d.get_by_label("Serving grams");grams.fill("150")
        values=self.page.request.get(self.url+"api/foods?q=tacos").json()["foods"]
        food=next(x for x in values if x["name"]=="Taco, fish")
        calories=d.get_by_label("Calories",exact=True).input_value()
        self.assertAlmostEqual(float(calories),food["per100g"]["c"]*1.5,places=1)
        self.capture("21-scanner-serving")
        d.get_by_role("button",name="Log portion").click()
        expect(d).to_have_count(0)
        self.page.reload()
        entry=self.page.evaluate("log().customFoods.at(-1)")
        self.assertEqual(entry["c"],float(calories))
        self.assertEqual(entry["scannerSource"]["id"],food["id"])
        self.assertEqual(entry["portion"],"150 g")
        self.assertTrue(entry["foodPhoto201"])

    def test_package_photo_automatically_fills_label_macros(self):
        d=self.dialog
        source=Path(__file__).parent/"fixtures/doritos-flamin-hot-limon.jpg"
        d.locator("[data-camera]").set_input_files(source)
        expect(d.get_by_label("Food name on label")).to_have_value(re.compile("Doritos.*Flamin.*Hot.*Limon",re.I),timeout=30000)
        self.assertEqual([d.get_by_label(label,exact=True).input_value() for label in
            ["Serving grams","Calories","Protein g","Fiber g","Carbs g","Fat g"]],["28","150","2","1","18","8"])
        self.capture("23-package-photo")
        self.assertFalse(self.page.evaluate("!!log().customFoods?.length"))
        d.get_by_role("button",name="Custom amount",exact=True).click()
        d.get_by_label("Serving grams").fill("56")
        d.get_by_role("button",name="Log portion").click();expect(d).to_have_count(0)
        self.page.reload()
        self.assertEqual(self.page.evaluate("log().customFoods.at(-1).scannerSource.grams"),56)
        self.assertIsNone(products().match_text(["Doritos"])[0])

    def test_live_barcode_camera_reads_and_stops(self):
        d=self.dialog
        self.page.evaluate("""() => {
            const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
            navigator.mediaDevices.getUserMedia=async options=>(window.testStream=await get(options));
        }""")
        d.get_by_role("button",name="Barcode",exact=True).click()
        expect(d.locator("video")).to_be_visible()
        self.page.wait_for_function("document.querySelector('.food-scanner video').readyState>=2")
        self.capture("26-barcode-camera")
        expect(d.get_by_label("Food name on label")).to_have_value(re.compile("Doritos.*Limon",re.I),timeout=18000)
        expect(d.locator("[data-code19]")).to_have_value("0028400516662")
        self.assertEqual(d.locator("[data-pane=barcode] input[type=file]").count(),0)
        self.assertEqual(self.page.evaluate("testStream.getTracks()[0].readyState"),"ended")
        expect(d.get_by_label("Serving grams")).to_have_value("28")
        self.capture("24-live-barcode-result")

    def test_lays_tilted_barcode_and_label(self):
        # Render a retail UPC tilted within a landscape frame, as it can appear on a bag.
        digits = "0028400160148"
        left = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"]
        right = [x.translate(str.maketrans("01","10")) for x in left]
        stripe = "101"+"".join(left[int(n)] for n in digits[1:7])+"01010"+"".join(right[int(n)] for n in digits[7:])+"101"
        decoded = self.page.evaluate("""async stripe => {
          const c=document.createElement('canvas');c.width=660;c.height=540;
          const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#eee';ctx.fillRect(0,0,660,540);
          ctx.translate(330,270);ctx.rotate(.32);ctx.fillStyle='#323232';
          [...stripe].forEach((bit,i)=>{if(bit==='1')ctx.fillRect(i*4-190,-65,4,130)});
          return decodeRetailFrame14(c);
        }""",stripe)
        self.assertEqual(decoded.lstrip("0"),digits.lstrip("0"))
        for code in ("028400160148",digits,"00028400160148"):
            response=self.page.request.get(self.url+"api/barcode/"+code)
            self.assertEqual(response.status,200)
            product=response.json();self.assertIn("Classic",product["name"]);self.assertEqual(product["servingGrams"],28)
        self.assertTrue(self.page.request.get(self.url+"api/foods?q=lays%20classic").json()["foods"])
        self.assertEqual(self.page.evaluate("retailCode14('04252614','upc_e')"),"042100005264")

    def test_exact_barcode_label_and_corrected_rescan(self):
        import io, json
        from foods import lookup_product, ScanError
        code="012345678905"
        item={"code":code,"product_name":"Yogurt cup","brands":"Test Dairy","serving_quantity":125,"serving_quantity_unit":"g",
              "nutriments":{"energy-kj_serving":523,"proteins_serving":12.5,"sugars_serving":0,"sodium_serving":.05}}
        def response():
            return io.BytesIO(json.dumps({"status":1,"product":item}).encode())
        with patch("foods.urlopen", return_value=response()):
            data=lookup_product.__wrapped__(code)
        self.assertEqual(data["per100g"]["p"],10)
        self.assertEqual(data["per100g"]["sodium"],40)
        self.assertIsNone(data["per100g"]["f"])
        portable=self.page.evaluate("""async ([product,code])=>{
          const {openFactsProduct}=await import('./scanner-product.mjs'); return openFactsProduct(product,code)
        }""",[item,code])
        self.assertEqual(portable["per100g"],data["per100g"])
        with patch("foods.urlopen", return_value=response()), self.assertRaises(ScanError):
            lookup_product.__wrapped__("000000000000")
        self.assertTrue(self.page.evaluate("""async ([product,code])=>{
          const {openFactsProduct}=await import('./scanner-product.mjs');
          try{openFactsProduct({...product,code:'2'},code);return false}catch{return true}
        }""",[item,code]))
        self.page.route("**/api/barcode/"+code,lambda route:route.fulfill(json=data))
        def find_code():
            d=self.dialog
            d.get_by_role("button",name="Barcode",exact=True).click()
            d.get_by_label("Packaged food barcode").fill(code)
            d.get_by_role("button",name="Look up barcode").click()
            return d
        d=find_code()
        expect(d.get_by_label("Food name on label")).to_have_value("Yogurt cup")
        d.get_by_role("button",name="Save product to library").click()
        expect(d.get_by_role("button",name="Saved in food library")).to_be_disabled()
        d.locator("details.scan-edit > summary").click()
        d.get_by_label("Food name on label").fill("Vanilla yogurt")
        d.get_by_label("Calories",exact=True).fill("150")
        d.get_by_role("button",name="Update saved product").click()
        d.locator("[data-close17]").click()
        self.page.unroute("**/api/barcode/"+code)
        self.page.route("**/api/barcode/"+code,lambda route:route.abort())
        self.page.evaluate("scan19()")
        d=find_code()
        expect(d.get_by_label("Food name on label")).to_have_value("Vanilla yogurt")
        expect(d.get_by_label("Calories",exact=True)).to_have_value("150")
        d.get_by_role("button",name="Log portion").click()
        self.assertEqual(self.page.evaluate("log().customFoods.at(-1).c"),150)
        self.assertEqual(self.page.evaluate("S.library11.filter(f=>f.barcode==='"+code+"').length"),1)

    def test_scanned_serving_portion_in_today(self):
        d=self.dialog
        d.get_by_role("button",name="Barcode",exact=True).click()
        d.get_by_label("Packaged food barcode").fill("028400310413")
        d.get_by_role("button",name="Look up barcode").click()
        expect(d.locator("[data-selected-portion]")).to_contain_text("1 serving · 28 g")
        d.get_by_role("button",name="Whole package").click()
        expect(d.locator("[data-selected-portion]")).to_contain_text("1 package")
        d.get_by_role("button",name="Custom amount").click()
        d.get_by_label("Serving unit").select_option("servings")
        d.get_by_label("Number of servings").fill("0.5")
        expect(d.locator("[data-selected-portion]")).to_have_text("½ serving · 14 g")
        expect(d.locator("[data-macro-strip] b").first).to_have_text("80")
        self.capture("scanner-half-serving")
        d.get_by_role("button",name="Log portion").click()
        expect(d).to_have_count(0)
        self.page.locator("#rb-dock").get_by_role("button",name="Nutrition",exact=True).click()
        row=self.page.locator('[data-card="Meals today"] .rb-foodrow').filter(has_text="Classic Potato Chips")
        expect(row).to_contain_text("½ serving · 14 g")
        expect(row).to_contain_text("80 calories")
        row.scroll_into_view_if_needed()
        self.capture("meals-today-portions")
        self.page.evaluate("log().customFoods.at(-1).portion='0.5 servings';save();render()")
        expect(row).to_contain_text("½ serving · 14 g")
        row.click()
        self.page.get_by_role("button",name="Update food log",exact=True).click()
        expect(row).to_contain_text("½ serving · 14 g")
        self.assertEqual(self.page.evaluate("snapshot().total[0]"),80)

    def test_two_scans_log_one_consumed_meal_now(self):
        p,d=self.page,self.dialog
        p.clock.set_fixed_time("2026-12-08T12:34:00")
        p.evaluate("S.startDate='2026-12-07';S.week=1;S.day=1;save()")
        def scan(code):
            d.get_by_role("button",name="Barcode",exact=True).click()
            d.get_by_label("Packaged food barcode").fill(code)
            d.get_by_role("button",name="Look up barcode").click()
            expect(d.locator(".scan-match")).to_be_visible()
        scan("028400310413")
        d.get_by_role("button",name="Add to meal",exact=True).click()
        d.get_by_label("Plate name").fill("Lunch break")
        self.assertEqual(p.evaluate("dailyExtraNutrients().length"),0)
        d.get_by_role("button",name="Scan another item").click()
        scan("635985100331")
        d.get_by_text("Label details",exact=True).click()
        d.get_by_text("Use alcohol by volume from the label").click()
        d.get_by_label("Alcohol by volume (%)",exact=True).fill("5")
        d.get_by_role("button",name="Add to meal",exact=True).click()
        expect(d.locator("[data-plate-list] > div")).to_have_count(2)
        d.locator("[data-plate-list]").scroll_into_view_if_needed()
        self.capture("scan-items-into-meal")
        d.get_by_role("button",name="Review plate").click()
        expect(d.get_by_label("Log time")).to_have_value("now")
        expected=p.evaluate("""() => Object.fromEntries([...nutrientKeys201,...Object.keys(extraNutrients)].map(k=>{
          const input=document.querySelector('.food-scanner input[name="'+k+'"]');
          return [k,input.value===''?null:input.valueAsNumber];}))""")
        self.assertGreater(expected["c"],250)
        self.assertEqual(expected["alcohol"],14)
        self.assertEqual(p.evaluate("dailyExtraNutrients().length"),0)
        d.get_by_role("button",name="Log plate").click()
        expect(d).to_have_count(0)
        p.locator("#rb-dock").get_by_role("button",name="Nutrition",exact=True).click()
        p.reload()
        row=p.locator('[data-card="Meals today"] .rb-foodrow').filter(has_text="Lunch break")
        expect(row).to_have_count(1)
        expect(row).to_contain_text("12:34 PM · Logged")
        row.scroll_into_view_if_needed()
        self.capture("scanned-meal-today")
        food=p.evaluate("dailyExtraNutrients()[0]")
        self.assertEqual(len(food["parts201"]),2)
        self.assertEqual([part["source"]["id"] for part in food["parts201"]],[food["plateIngredients"][0]["scannerSource"]["id"],food["plateIngredients"][1]["scannerSource"]["id"]])
        self.assertEqual({k:food.get(k) for k in expected},expected)
        self.assertEqual(p.evaluate("total201().totals"),[expected[k] for k in ["c","p","f","carb","fat"]])
        self.assertEqual(p.evaluate("new Date(log().customFoods[0].consumedAt).getMinutes()"),34)
        row.click()
        p.get_by_label("Consumed time minute",exact=True).select_option("42")
        p.get_by_role("button",name="Update food log").click()
        expect(row).to_contain_text("12:42 PM")
        p.get_by_role("button",name="Consumed",exact=True).click()
        card=p.locator('[data-card="Consumed foods"]')
        expect(card).to_contain_text("Lunch break")
        expect(card).to_contain_text("12:42 PM")
        p.get_by_role("button",name="Today",exact=True).click()
        row.click()
        p.get_by_role("button",name="Remove from food log").click()
        expect(row).to_have_count(0)
        self.assertEqual(p.evaluate("dailyExtraNutrients().length"),0)

    def test_now_uses_device_date_at_save_and_custom_time_uses_chosen_day(self):
        p,d=self.page,self.dialog
        p.clock.set_fixed_time("2026-12-13T23:59:00")
        p.evaluate("S.startDate='2026-12-07';S.week=1;S.day=6;save()")
        def manual():
            d.get_by_role("button",name="Enter label manually").click()
            d.get_by_label("Food name on label").fill("Snack")
            d.get_by_label("Calories",exact=True).fill("80")
            d.get_by_role("button",name="Use this serving").click()
        manual()
        p.clock.set_fixed_time("2026-12-14T00:01:00")
        d.get_by_role("button",name="Log portion").click()
        expect(d).to_have_count(0)
        self.assertEqual(p.evaluate("S.logs['2-0'].customFoods.at(-1).time"),"12:01 AM")
        p.get_by_role("button",name="Scan food",exact=True).click()
        manual()
        d.get_by_label("Log time").select_option("custom")
        d.get_by_label("Custom time hour",exact=True).select_option("8")
        d.get_by_label("Custom time minute",exact=True).select_option("05")
        d.get_by_label("Custom time AM or PM",exact=True).select_option("PM")
        d.get_by_text("When and where to log",exact=True).click()
        d.get_by_label("Program week").fill("1")
        d.get_by_label("Day",exact=True).select_option("6")
        d.get_by_role("button",name="Log portion").click()
        expect(d).to_have_count(0)
        self.assertEqual(p.evaluate("S.logs['1-6'].customFoods.at(-1).time"),"8:05 PM")

    def test_switch_tab_while_camera_permission_is_pending(self):
        d=self.dialog
        self.page.evaluate("""() => {
          const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
          navigator.mediaDevices.getUserMedia=async options=>{
            const stream=await get(options); window.pendingCamera=stream;
            await new Promise(resolve=>window.finishPermission=resolve); return stream;
          };
        }""")
        d.get_by_role("button",name="Barcode",exact=True).click()
        self.page.wait_for_function("!!window.finishPermission")
        d.get_by_role("button",name="Food photo",exact=True).click()
        self.page.evaluate("finishPermission()")
        self.page.wait_for_function("pendingCamera.getTracks().every(t=>t.readyState==='ended')")
        expect(d.get_by_label("Food name on label")).to_have_value("")

    def test_camera_denied_and_upstream_failure(self):
        d=self.dialog
        self.page.evaluate("""() => {navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')}}""")
        d.get_by_role("button",name="Barcode",exact=True).click()
        expect(d.locator("[data-camera-status]")).to_contain_text("declined")
        d.locator("[data-code19]").fill("1234567890128")
        lookup_product.cache_clear()
        with patch("foods.urlopen",side_effect=TimeoutError()):
            d.get_by_role("button",name="Look up barcode").click()
            expect(d.locator("[data-status]")).to_contain_text("temporarily unavailable")
        self.assertEqual(d.get_by_label("Calories",exact=True).input_value(),"")

    def test_drink_categories_use_product_identity(self):
        from foods import drink_type, search
        examples={"A&W Root Beer":"soda", "Heineken Original":"beer",
                  "White Claw Mango Hard Seltzer Spiked Sparkling Water":"hard seltzer",
                  "Coffee, brewed, prepared with tap water":"coffee",
                  "Energy Drink with carbonated water":"energy drink",
                  "Starbucks Doubleshot Espresso":"coffee","Water, bottled, generic":"water"}
        for name,category in examples.items():
            self.assertEqual(drink_type(name),category,name)
        for category in ("water","beer","soda","coffee","energy drink"):
            results=search(category,group="drinks",category=category)
            self.assertTrue(results,category)
            for food in results:
                identity=food["name"].split(" · ")[-1]
                allowed={category,"latte"} if category=="coffee" else {category}
                self.assertIn(drink_type(identity),allowed,identity)

    def test_beer_serving_and_optional_nutrients(self):
        d=self.dialog
        d.get_by_role("button",name="Drinks & alcohol").click()
        d.get_by_role("button",name="Beer",exact=True).click()
        d.locator("[data-results]").get_by_role("button",name="Beer",exact=True).click()
        expect(d.get_by_label("Serving US fluid ounces")).to_have_value("12")
        self.capture("17-full-portion")
        d.get_by_role("button",name="Log portion").click()
        self.assertEqual(self.page.evaluate("log().customFoods.at(-1).alcohol"),14)
        self.assertAlmostEqual(self.page.evaluate("log().customFoods.at(-1).c"),155,delta=1)
        self.page.locator("#rb-dock").get_by_role("button",name="Nutrition",exact=True).click()
        self.page.get_by_role("button",name="Nutrient trackers",exact=True).click()
        self.page.get_by_role("checkbox",name="Alcohol (g)",exact=True).check()
        self.page.get_by_role("button",name="Save trackers").click()
        card=self.page.locator('[data-card="Nutrient trackers"]')
        expect(card).to_contain_text("14 g")
        self.page.get_by_role("button",name="Nutrient trackers",exact=True).click()
        self.page.get_by_role("checkbox",name="Alcohol (g)",exact=True).uncheck()
        self.page.get_by_role("button",name="Save trackers").click()
        expect(card).to_have_count(0)
        self.page.reload()
        self.assertEqual(self.page.evaluate("log().customFoods.at(-1).alcohol"),14)

    def test_label_nutrients_save_with_trackers_hidden(self):
        d=self.dialog
        d.get_by_role("button",name="Drinks & alcohol").click()
        d.get_by_role("button",name="Enter label manually").click()
        d.get_by_label("Food name on label").fill("Cold brew")
        for key,value in {"c":"20","caffeine":"35","sugar":"0","sodium":"2.5","satFat":"0"}.items():
            d.locator('input[name="'+key+'"]').fill(value)
        d.get_by_role("button",name="Use this serving").click()
        d.get_by_role("button",name="Custom amount").click()
        d.get_by_label("Serving unit").select_option("ml")
        d.get_by_label("Serving milliliters").fill("250")
        d.get_by_text("Nutrients per portion",exact=True).click()
        expect(d.locator("[data-tracker-values]")).to_contain_text("87.5 mg")
        expect(d.locator("[data-tracker-values]").get_by_text("Alcohol",exact=True)).to_have_count(0)
        self.capture("scanner-tracked-nutrients")
        d.get_by_role("button",name="Log portion").click()
        self.page.reload()
        got=self.page.evaluate("""() => {S.trackedNutrients=Object.keys(extraNutrients);
          const foods=dailyExtraNutrients();return Object.fromEntries(S.trackedNutrients.map(k=>[k,nutrientTotal(foods,k)]));}""")
        self.assertEqual(got,{"caffeine":"87.5 mg","sugar":"0 g","sodium":"6.25 mg","satFat":"0 g","alcohol":"—"})

    def test_packaged_seltzer_pour_and_label_abv(self):
        api=self.page.request
        drink=api.get(self.url+"api/barcode/635985100331").json()
        self.assertIn("Hard Seltzer",drink["name"])
        self.assertEqual(drink["servingMl"],355)
        self.assertIsNone(drink["per100g"]["alcohol"])
        self.page.evaluate("S.trackedNutrients=['sugar','alcohol'];save()")
        self.dialog.locator("[data-close17]").click()
        self.page.get_by_role("button",name="Scan food",exact=True).click()
        d=self.dialog
        d.get_by_role("button",name="Barcode",exact=True).click()
        d.get_by_label("Packaged food barcode").fill("635985100331")
        d.get_by_role("button",name="Look up barcode").click()
        expect(d.locator("[data-food-title]")).to_contain_text("White Claw")
        d.get_by_role("button",name="Custom amount",exact=True).click()
        d.get_by_label("Serving unit").select_option("ml")
        d.get_by_label("Serving milliliters").fill("250")
        d.get_by_text("Label details",exact=True).click()
        d.get_by_text("Use alcohol by volume from the label").click()
        d.get_by_label("Alcohol by volume (%)",exact=True).fill("5")
        d.get_by_role("button",name="Log portion").click()
        entry=self.page.evaluate("log().customFoods.at(-1)")
        self.assertEqual((entry['c'],entry['sugar'],entry['alcohol'],entry['scannerSource']['ml']),(70,1.4,9.9,250))

    def test_select_match_then_full_package_and_custom_amount(self):
        d=self.dialog
        product={"id":987,"name":"Unsweetened iced tea","basis":"ml","servingMl":250,"packageAmount":500,
                 "source":"Test label","per100g":{"c":20,"p":0,"f":0,"carb":5,"fat":0,"caffeine":16,"sugar":None}}
        self.page.route("**/api/foods?*",lambda route:route.fulfill(json={"foods":[product,{**product,"id":986,"name":"Sweet iced tea"}]}))
        d.get_by_role("button",name="Drinks & alcohol").click()
        d.get_by_label("Drink name").fill("iced tea")
        d.get_by_role("button",name="Find drink",exact=True).click()
        expect(d.get_by_role("button",name="Log portion")).to_be_hidden()
        d.get_by_role("button",name="Unsweetened iced tea",exact=True).click()
        calories=d.locator("[data-macro-strip] b").first
        expect(calories).to_have_text("50")
        d.get_by_role("button",name="Whole package").click()
        expect(calories).to_have_text("100")
        d.get_by_role("button",name="Custom amount",exact=True).click()
        d.get_by_label("Serving unit").select_option("servings")
        d.get_by_label("Number of servings").fill("0.5")
        expect(calories).to_have_text("25")
        d.get_by_label("Number of servings").fill("")
        expect(d.get_by_role("button",name="Log portion")).to_be_disabled()
        d.get_by_role("button",name="Full serving").click()
        expect(calories).to_have_text("50")
        d.get_by_role("button",name="Log portion").click()
        saved=self.page.evaluate("log().customFoods.at(-1)")
        self.assertEqual((saved['c'],saved['caffeine'],saved['scannerSource']['ml']),(50,40,250))
        self.assertIsNone(saved.get('sugar'))

    def test_expanded_meal_library(self):
        self.dialog.locator("[data-close17]").click()
        self.page.locator("#rb-dock").get_by_role("button",name="Nutrition",exact=True).click()
        self.page.get_by_role("button",name="Tools",exact=True).click()
        self.page.get_by_role("button",name="Food & meal library",exact=True).click()
        library=self.page.locator(".asc11-dialog")
        library.locator("input[data-search]").fill("Doritos Flamin Hot Limon")
        row=library.locator(".expanded-food-library > div > div").first
        expect(row).to_contain_text("Doritos")
        expect(row.locator("img").first).to_have_attribute("src","meal-art/chips.webp")
        row.get_by_text("Food photo (optional)",exact=True).click()
        row.get_by_label("Take photo",exact=True).set_input_files(ROOT/"r4-food0.jpg")
        row.get_by_text("Save to my foods").click()
        expect(row.get_by_text("Saved",exact=True)).to_be_disabled()
        self.assertFalse(self.page.evaluate("!!log().customFoods?.length"))
        expect(library.locator("[data-results]")).to_contain_text("Limon")
        expect(library.locator("[data-results] .meal-saved-photo img[src^='data:image/']")).to_be_visible()
        self.capture("25-expanded-food-library")
        row.get_by_text("Review & log").click()
        expect(self.page.locator(".food-scanner [name=name]")).to_have_value(re.compile("Doritos"))
        self.page.reload()
        self.assertEqual(self.page.evaluate("S.library11.at(-1).scannerSource.name"),"USDA Branded Foods")

    def test_api_validation_and_manual_search(self):
        api=self.page.request
        self.assertEqual(api.get(self.url+"api/barcode/abc").status,400)
        self.assertEqual(api.get(self.url+"api/foods?q=x").status,400)
        self.assertEqual(api.post(self.url+"api/recognize",headers={"Content-Type":"image/jpeg"},data=b"not a photo").status,422)
        self.assertEqual(api.post(self.url+"api/recognize",headers={"Content-Type":"text/plain"},data="bad").status,415)
        d=self.dialog;d.get_by_role("button",name="Food search").click()
        d.get_by_label("Food name",exact=True).fill("zzzzzz");d.get_by_role("button",name="Search foods").click()
        expect(d.locator("[data-status]")).to_contain_text("No matching food")
        d.get_by_label("Food name",exact=True).fill("apple")
        d.get_by_label("Food name",exact=True).press("Enter")
        expect(d.locator("[data-results] button").first).to_be_visible()


if __name__=="__main__":
    main(verbosity=2)
