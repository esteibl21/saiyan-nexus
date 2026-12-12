"""Mobile regression suite. Run from the checkout with Python Playwright and Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import io
import json
import os
import re
import shutil
import subprocess
import tarfile
import tempfile
import threading
import unittest

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASELINE = "0f78ec9"
MOBILE = {"width": 393, "height": 852}


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class MobileTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.directory = tempfile.TemporaryDirectory()
        cls.folder = Path(cls.directory.name)
        (cls.folder / "saiyan-nexus").symlink_to(ROOT, target_is_directory=True)
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticFiles, directory=cls.folder))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.server.server_port}/saiyan-nexus/"
        cls.driver = sync_playwright().start()
        cls.browser = cls.driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or shutil.which("chromium"))
        print("Chromium", cls.browser.version, flush=True)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.driver.stop()
        cls.server.shutdown()
        cls.server.server_close()
        cls.directory.cleanup()

    def setUp(self):
        self.context = self.browser.new_context(viewport=MOBILE, is_mobile=True, has_touch=True, reduced_motion="reduce")
        self.page = self.context.new_page()
        self.page.set_default_timeout(7000)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("response", lambda r: self.errors.append(f"{r.status} {r.url}") if r.status >= 400 and r.url.startswith(self.url) else None)

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [])

    def open(self, route="home"):
        self.page.goto(self.url + "#" + route)
        expect(self.page).to_have_title("Saiyan Training Chamber · V1.4")

    def main_tab(self, name):
        self.page.locator("#rb-dock").get_by_role("button", name=name, exact=True).click()

    def capture(self, name):
        if dest := os.getenv("NEXUS_SCREENSHOTS"):
            folder = Path(dest)
            folder.mkdir(parents=True, exist_ok=True)
            expect(self.page.locator(".achievement10,.power-aura94")).to_have_count(0)
            self.page.evaluate("document.fonts.ready")
            self.page.screenshot(path=folder / (name + ".png"))

    def fit(self):
        self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        self.assertEqual(self.page.locator("#rb-screen img:visible").evaluate_all(
            "async imgs => (await Promise.all(imgs.map(i => i.decode().then(() => true, () => false)))).filter(ok => !ok).length"
        ), 0)

    def test_loading_scene_choices_audio_and_skip(self):
        self.open("training")
        self.page.emulate_media(reduced_motion="no-preference")
        self.page.get_by_role("button", name="Menu", exact=True).click()
        self.page.get_by_role("button",name="Screen effects & sound",exact=True).click()
        fighter = self.page.get_by_label("Loading screen", exact=True)
        sound = self.page.get_by_label("Loading screen audio")
        for name in ("vegeta", "gohan", "goku", "trunks"):
            fighter.select_option(name)
            self.page.get_by_role("button",name="Preview loading screen").click()
            video = self.page.locator(".launch-cinema video")
            self.page.wait_for_function("document.querySelector('.launch-cinema video')?.currentTime > 0.15")
            self.assertRegex(video.get_attribute("src"),r"launch-"+name+r"(?:-hd|-lite)?\.mp4$")
            self.assertFalse(video.evaluate("v => v.muted"))
            self.page.get_by_role("button",name="Skip",exact=True).click()
            expect(video).to_have_count(0)
        sound.uncheck()
        fighter.select_option("gohan")
        self.page.get_by_role("button",name="Preview loading screen").click()
        video = self.page.locator(".launch-cinema video")
        self.assertTrue(video.evaluate("v => v.muted"))
        self.page.wait_for_function("document.querySelector('.launch-cinema video')?.readyState >= 2")
        video.evaluate("v => v.addEventListener('ended', () => { window.launchFinished = true }, {once:true})")
        expect(video).to_have_count(0,timeout=25000)
        self.assertTrue(self.page.evaluate("window.launchFinished"))
        self.page.reload()
        self.assertEqual(self.page.evaluate("JSON.parse(chamberStorage.getItem('launch-options'))"), {"fighter":"gohan","sound":False})
        expect(self.page.locator("#rb-screen")).to_have_attribute("data-page","training")

    def test_loading_scene_matches_decoder_capacity(self):
        self.open("training")
        self.page.emulate_media(reduced_motion="no-preference")
        self.page.get_by_role("button", name="Menu", exact=True).click()
        self.page.get_by_role("button", name="Screen effects & sound", exact=True).click()
        self.page.get_by_label("Loading screen", exact=True).select_option("goku")
        for supported_width, suffix in ((3840,".mp4"),(1920,"-hd.mp4"),(0,"-lite.mp4")):
            self.page.evaluate("""limit => {
                Object.defineProperty(window,'devicePixelRatio',{configurable:true,value:4});
                Object.defineProperty(navigator,'mediaCapabilities',{configurable:true,value:{
                    decodingInfo:async ({video}) => ({supported:true, powerEfficient:true,
                        smooth:video.framerate===60 && video.width<=limit})
                }});
            }""", supported_width)
            self.page.get_by_role("button",name="Preview loading screen").click()
            video = self.page.locator(".launch-cinema video")
            expect(video).to_have_attribute("src","motion-art/launch-goku"+suffix)
            self.page.wait_for_function("document.querySelector('.launch-cinema video')?.currentTime > 0")
            self.page.get_by_role("button",name="Skip",exact=True).click()

    def test_trunks_phone_framing(self):
        self.open("home")
        p=self.page
        p.emulate_media(reduced_motion="no-preference")
        p.get_by_role("button",name="Menu",exact=True).click()
        p.get_by_role("button",name="Screen effects & sound",exact=True).click()
        p.get_by_label("Loading screen",exact=True).select_option("trunks")
        p.get_by_role("button",name="Preview loading screen").click()
        video=p.locator(".launch-cinema video")
        p.wait_for_function("document.querySelector('.launch-cinema video')?.currentTime > 0")
        video.evaluate("v=>v.pause()")
        for w,h in [(320,740),(360,640),(393,852),(852,393),(1024,768)]:
            p.set_viewport_size({"width":w,"height":h})
            bounds=video.bounding_box()
            scale=max(bounds["width"]/3840,bounds["height"]/1600)
            x=bounds["x"]+bounds["width"]/2
            y=bounds["y"]+bounds["height"]/2
            self.assertGreaterEqual(x-432*scale,-1)
            self.assertLessEqual(x+432*scale,w+1)
            self.assertGreaterEqual(y-800*scale,-1)
            self.assertLessEqual(y+800*scale,h+1)
            if w<h:
                skip=p.get_by_role("button",name="Skip",exact=True).bounding_box()
                self.assertLess(y+(1464-800)*scale,skip["y"])
        p.get_by_role("button",name="Skip",exact=True).click()

    def test_creatine_theme_background_survives_render(self):
        self.open("nutrition")
        p=self.page
        card=p.locator('#rb-screen [data-card="Creatine"]')
        self.assertNotEqual(card.evaluate("c=>getComputedStyle(c).backgroundImage"),"none")
        p.evaluate("""S.rbThemes={nutrition:{all:{fill:'art',picture:'motion-art/masenko.webm',rim:'charged'}}};save();render()""")
        for _ in range(2):
            expect(card.locator(":scope > .surface-art > .panel-picture")).to_have_count(1)
            expect(card.locator(":scope > .ki-rim")).to_have_count(1)
            card.get_by_role("checkbox").click()
        p.reload()
        expect(card.get_by_role("button",name="Edit amount")).to_be_visible()
        expect(card.locator(".surface-art")).to_have_count(1)
        self.assertEqual(card.locator(".surface-art").evaluate("n=>getComputedStyle(n).backgroundColor"),"rgb(12, 24, 42)")

    def test_creatine_amount_per_day_and_default(self):
        self.open("nutrition")
        p=self.page
        p.evaluate("S.day=0;log().creatine=true;save();render()")
        card=p.locator('#rb-screen [data-card="Creatine"]')
        def edit(grams,default=False):
            card.get_by_role("button",name="Edit amount").click()
            dialog=p.get_by_role("dialog",name="Creatine amount")
            dialog.get_by_label("Amount (g)").fill(grams)
            if default:dialog.get_by_label("Use as my default amount").check()
            dialog.get_by_role("button",name="Save amount").click()
        expect(card.get_by_role("checkbox",name="Creatine · 3 g taken")).to_be_checked()
        p.evaluate("S.day=1;save();render()")
        edit("4.5",True)
        expect(card.get_by_role("checkbox",name="Creatine · 4.5 g taken")).not_to_be_checked()
        card.get_by_role("checkbox").check()
        p.reload()
        expect(card.get_by_role("checkbox",name="Creatine · 4.5 g taken")).to_be_checked()
        p.evaluate("S.day=2;save();render()")
        expect(card.get_by_role("checkbox",name="Creatine · 4.5 g taken")).not_to_be_checked()
        edit("2.25")
        self.assertEqual(p.evaluate("S.creatineDefaultGrams"),4.5)
        edit("0")
        expect(p.get_by_role("dialog",name="Creatine amount")).to_be_visible()
        self.assertEqual(p.evaluate("log().creatineGrams"),2.25)
        p.get_by_role("dialog",name="Creatine amount").get_by_label("Close",exact=True).click()
        p.evaluate("S.day=0;save();render()")
        expect(card.get_by_role("checkbox",name="Creatine · 3 g taken")).to_be_checked()
        p.goto(self.url+"#nutrition/tools/nutritionlog")
        legacy=p.locator(".creatine-tracker:visible").first
        expect(legacy.get_by_role("checkbox",name="Creatine · 3 g taken")).to_be_checked()
        legacy.get_by_role("button",name="Edit amount").click()
        p.get_by_label("Amount (g)",exact=True).fill("3.75")
        p.get_by_role("button",name="Save amount",exact=True).click()
        p.goto(self.url+"#nutrition")
        expect(card.get_by_role("checkbox",name="Creatine · 3.75 g taken")).to_be_checked()
        card.get_by_role("checkbox").uncheck()
        p.reload()
        expect(card.get_by_role("checkbox",name="Creatine · 3.75 g taken")).not_to_be_checked()

    def test_entry_and_bottom_tab_sounds(self):
        p = self.page
        p.emulate_media(reduced_motion="no-preference")
        p.add_init_script("""Object.defineProperty(navigator,'standalone',{value:true});
          window.cues = [];
          const original = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function() {
            if (this instanceof HTMLAudioElement) window.cues.push(this);
            return original.call(this);
          };""")
        self.open()
        expect(p.locator(".launch-cinema")).to_be_visible()
        self.assertEqual(p.evaluate("cues.length"), 0)
        p.get_by_role("button", name="Skip", exact=True).click()
        expect(p.locator(".entry-arcs")).to_be_attached()
        p.wait_for_function("cues[0]?.currentTime > 0")
        self.assertTrue(p.evaluate("cues.length===1 && cues[0].src.endsWith('/entry-power.wav') && cues[0].duration>7.3 && cues[0].duration<7.4"))
        p.evaluate("ChamberLaunch.enter()")
        self.main_tab("Home")
        self.assertEqual(p.evaluate("cues.length"), 1)
        self.main_tab("Training")
        p.wait_for_function("cues[1]?.currentTime > 0")
        self.main_tab("Nutrition")
        self.assertTrue(p.evaluate("cues.length===3 && cues[0].paused && cues[1]===cues[2] && cues[2].src.endsWith('/nav-transmission.wav') && cues[2].volume===.45"))
        p.get_by_role("button", name="Menu", exact=True).click()
        p.get_by_role("button", name="Screen effects & sound", exact=True).click()
        p.get_by_label("Bottom tab sound").select_option("off")
        p.get_by_label("Loading screen audio").uncheck()
        p.reload()
        p.get_by_role("button", name="Skip", exact=True).click()
        self.main_tab("Training")
        self.assertEqual(p.evaluate("cues.length"), 0)
        p.emulate_media(reduced_motion="reduce")
        p.reload()
        self.assertEqual(p.evaluate("cues.length"), 0)
        expect(p.locator(".entry-arcs,.launch-cinema")).to_have_count(0)

    def test_startup_shows_only_current_interface(self):
        # APK launches bypass the PWA worker. Keep the renderer request under test control.
        context = self.browser.new_context(viewport=MOBILE, service_workers="block")
        self.addCleanup(context.close)
        p = context.new_page()
        held = []
        p.route("**/nexus14.js", lambda route: held.append(route))
        p.goto(self.url + "#training", wait_until="commit")
        p.wait_for_selector(".hero", state="attached")
        expect(p.locator(".hero").first).to_be_hidden()
        expect(p.locator("#main")).to_be_hidden()
        launch_art = "getComputedStyle(document.documentElement, '::before').backgroundImage"
        p.emulate_media(reduced_motion="no-preference")
        self.assertIn("launch-goku-start.webp", p.evaluate(launch_art))
        p.emulate_media(reduced_motion="reduce")
        self.assertIn("launch-goku.webp", p.evaluate(launch_art))
        p.wait_for_selector("#chamber-layout", state="attached")
        for _ in range(100):
            if held: break
            p.wait_for_timeout(20)
        self.assertTrue(held, "The current renderer was not requested")
        held.pop().continue_()
        expect(p.locator("#rb-screen")).to_have_attribute("data-page", "training")
        expect(p.locator("#rb-dock")).to_be_visible()
        expect(p.locator("html")).not_to_have_attribute("data-chamber-starting", "")
        p.unroute("**/nexus14.js")
        p.route("**/nexus14.js", lambda route: route.abort())
        p.reload()
        expect(p.get_by_role("button", name="Try again")).to_be_visible()
        expect(p.locator(".hero")).to_have_count(0)
        p.unroute("**/nexus14.js")
        p.get_by_role("button", name="Try again").click()
        expect(p.locator("#rb-screen")).to_have_attribute("data-page", "training")

    def test_action_symbols_and_friends_shortcut(self):
        p = self.page
        p.add_init_script("window.ChamberNative={}")
        p.set_viewport_size({"width":320,"height":740})
        self.open()
        p.evaluate("S.day=0;save();render()")
        bar = p.locator("#rb-screen .scan-seal")
        workout = p.locator("#rb-screen .mini-cta .workout-seal")
        expect(bar).to_have_attribute("data-symbol","goku")
        expect(workout).to_have_attribute("data-symbol","goku")

        def studio():
            p.get_by_role("button", name="Theme Studio",exact=True).last.click()
            p.get_by_text("Button icons · all pages",exact=True).click()

        studio()
        p.get_by_role("group", name="Scan Food",exact=True).get_by_role("button",name="Kame · 亀").click()
        expect(p.locator(".mini-page .scan-seal")).to_have_attribute("data-symbol","kame")
        p.get_by_label("Close Theme Studio").click()
        expect(bar).to_have_attribute("data-symbol","goku")
        studio()
        p.get_by_role("group", name="Scan Food",exact=True).get_by_role("button",name="Kame · 亀").click()
        p.get_by_role("group", name="Start or resume workout").get_by_role("button",name="Majin",exact=True).click()
        self.capture("36-button-icons")
        p.get_by_role("button",name="Apply theme",exact=True).click()
        p.reload()
        expect(bar).to_have_attribute("data-symbol","kame")
        expect(workout).to_have_attribute("data-symbol","majin")
        self.main_tab("Training")
        expect(p.locator("#rb-screen .workout-seal")).to_have_attribute("data-symbol","majin")
        p.get_by_role("button",name="Go to today’s workout").click()
        p.locator(".nx-session").get_by_role("button",name="Start workout",exact=True).click()
        p.get_by_label("Pause and close workout").click()
        expect(p.get_by_role("button",name="Resume workout").locator(".workout-seal")).to_have_attribute("data-symbol","majin")
        self.main_tab("Nutrition")
        expect(p.locator("#rb-screen .scan-seal")).to_have_attribute("data-symbol","kame")
        p.get_by_role("button",name="Scan food",exact=True).click()
        expect(p.locator(".food-scanner")).to_be_visible()
        p.locator(".food-scanner").get_by_role("button",name="Close").first.click()
        self.main_tab("Friends")
        expect(p.locator(".friends-panel")).to_be_visible()
        expect(p.locator("#rb-dock [aria-current=page]")).to_have_text("Friends")
        self.assertTrue(p.url.endswith("#friends"))
        self.assertTrue(p.locator("#rb-dock button").evaluate_all("buttons=>buttons.length===6 && buttons.every(b=>b.scrollWidth<=b.clientWidth && b.getBoundingClientRect().height>=44)"))
        self.capture("37-friends-tab")
        self.main_tab("Progress")
        expect(p.locator("#rb-dock [aria-current=page]")).to_have_text("Progress")
        expect(p.locator(".friends-panel")).to_have_count(0)
        p.go_back()
        expect(p.locator("#rb-dock [aria-current=page]")).to_have_text("Friends")
        p.go_forward()
        expect(p.locator("#rb-screen")).to_have_attribute("data-page","progress")

    def test_friends_destination_and_theme(self):
        p = self.page
        p.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        self.open("progress/friends")
        expect(p).to_have_url(re.compile(r"#friends$"))
        screen = p.locator("#rb-screen")
        for width in [320,393,430]:
            p.set_viewport_size({"width":width,"height":839})
            expect(screen).to_have_attribute("data-page","friends")
            expect(screen.get_by_role("heading",level=1)).to_have_text("Friends")
            expect(screen.get_by_role("button",name="Enable Friends")).to_be_visible()
            expect(screen.get_by_role("button",name="Trends",exact=True)).to_have_count(0)
            image = screen.locator(".reunion-art img")
            self.assertEqual(image.evaluate("async img=>{await img.decode();return img.naturalWidth}"),1536)
            self.assertTrue(screen.evaluate("""s=>{
                const rect=q=>s.querySelector(q).getBoundingClientRect();
                const art=rect('.reunion-art');
                return Math.abs(art.width/art.height-1.5)<.02 && art.bottom<=rect('.wordmark').top
                    && art.bottom<=rect('.gear').top && art.bottom<=rect('.scene-shortcut').top
            }"""))
            self.fit()
        screen.get_by_role("button",name="Theme Studio").click()
        expect(p.locator(".studio-nav [aria-pressed=true]")).to_have_text("Friends")
        expect(p.locator(".mini-page .reunion-art img")).to_be_visible()
        p.get_by_label("Close Theme Studio").click()
        p.reload()
        expect(screen).to_have_attribute("data-page","friends")
        self.main_tab("Progress")
        expect(screen.get_by_role("button",name="Trends",exact=True)).to_be_visible()
        expect(screen.locator(".friends-panel")).to_have_count(0)
        expect(screen.get_by_role("button",name="Friends",exact=True)).to_have_count(0)
        p.evaluate("S.rbThemes={...S.rbThemes,home:{art:'friends-reunion.webp'}};save()")
        self.main_tab("Home")
        expect(screen.locator(".environment")).to_have_css("background-image",re.compile("highlands-scenery"))
        p.evaluate("S.rbThemes.home.background={art:'highlands-scenery.webp'};save();render()")
        expect(screen.locator(".scene-art")).to_have_css("opacity","1")
        expect(screen.locator(".scene-art")).to_have_attribute("src","friends-reunion.webp")

    def test_account_shortcuts(self):
        p=self.page
        self.open()
        shortcuts=p.get_by_role("group",name="Account shortcuts")
        for width in (320,393,430):
            p.set_viewport_size({"width":width,"height":760})
            for label in ("Profile","Settings","Switch to Simplified"):
                button=shortcuts.get_by_role("button",name=label,exact=True)
                expect(button).to_be_in_viewport()
                self.assertGreaterEqual(button.bounding_box()["height"],44)
            self.assertGreaterEqual(shortcuts.bounding_box()["y"],
                                    p.locator("#rb-screen .wordmark").bounding_box()["y"]+
                                    p.locator("#rb-screen .wordmark").bounding_box()["height"])
        shortcuts.get_by_role("button",name="Profile",exact=True).click()
        expect(p.locator("#personal11").get_by_label("Fitness goal")).to_be_in_viewport()
        shortcuts_settings=p.locator(".hud-settings")
        p.locator("#hudClose").click()
        shortcuts.get_by_role("button",name="Settings",exact=True).click()
        loading=shortcuts_settings.get_by_role("button",name="Loading screens")
        expect(loading).to_be_in_viewport()
        loading.click()
        expect(p.get_by_label("Loading screen",exact=True)).to_be_visible()
        p.get_by_role("button",name="Close",exact=True).click()
        p.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        p.reload()
        shortcuts.get_by_role("button",name="Profile",exact=True).click()
        expect(p.locator(".friend-editor").get_by_label("Nickname")).to_be_in_viewport()
        p.get_by_role("button",name="Training goals",exact=True).click()
        expect(p.locator("#personal11")).to_be_in_viewport()
        p.locator("#hudClose").click()
        self.main_tab("Training")
        p.locator("#rb-screen").get_by_role("button",name="Menu",exact=True).click()
        p.get_by_role("dialog").get_by_role("button",name="Settings",exact=True).click()
        expect(loading).to_be_in_viewport()

    def test_water_quick_receipt_units_and_dismiss(self):
        self.open()
        p=self.page
        p.evaluate("S.units16={...S.units16,water:'fl oz'};save();render()")
        water=p.get_by_role("button",name="Track water",exact=True)
        water.click()
        form=p.get_by_role("dialog",name="Hydration")
        close=form.get_by_role("button",name="Close",exact=True)
        expect(form.locator(".chamber-dialog-head")).to_contain_text("Close")
        expect(close).to_have_css("border-top-color","rgb(255, 212, 135)")
        self.assertGreaterEqual(close.bounding_box()["height"],44)
        receipt=form.get_by_role("status")
        save=form.get_by_role("button",name="Save entry")
        form.get_by_role("button",name="+8 fl oz",exact=True).click()
        expect(save).to_be_enabled()
        expect(save).to_have_css("background-image",re.compile(r"linear-gradient.*rgb\(255, 194, 79\)"))
        expect(receipt).to_contain_text("Pending +8 fl oz")
        form.get_by_role("button",name="Close").click()
        self.assertEqual(p.evaluate("Number(log().water||0)"),0)
        water.click()
        form.get_by_role("button",name="+8 fl oz",exact=True).click()
        form.get_by_role("button",name="+8 fl oz",exact=True).click()
        save.click()
        expect(receipt).to_have_text("Saved +16 fl oz · daily total 16 fl oz")
        expect(save).to_be_disabled()
        expect(save).to_have_css("background-color","rgb(213, 181, 117)")
        expect(save).to_have_css("opacity","1")
        self.capture("hydration-saved")
        form.locator("input").fill("4")
        form.get_by_label("Units").select_option("mL")
        save.click()
        self.assertAlmostEqual(p.evaluate("log().water*33.8140227"),20,places=6)
        form.get_by_role("button",name="Undo last entry").click()
        self.assertAlmostEqual(p.evaluate("log().water*33.8140227"),16,places=6)
        expect(receipt).to_contain_text("Entry undone")
        form.get_by_role("button",name="Close").click()
        p.reload()
        expect(water).to_contain_text("473 mL")

    def test_quick_entries_add_to_existing_day(self):
        self.open()
        p=self.page
        p.evaluate("""() => {
          const id='nexus_quick_intake';
          log().customFoods=[{id,name:'Quick intake',time:'Dashboard',c:240,p:12,f:0,carb:0,fat:0}];
          log()['custom_'+id]=true;save();render();
        }""")
        tracker=p.get_by_role("button",name="Track calories",exact=True)
        amount=p.get_by_label("Amount to add")
        submit=p.get_by_role("button",name="Save entry",exact=True)
        tracker.click()
        expect(amount).to_have_value("")
        expect(p.locator(".tracker-summary")).to_contain_text("240 calories consumed")
        for invalid in ["","0","-1"]:
            amount.fill(invalid)
            expect(submit).to_be_disabled()
        amount.fill("100")
        p.evaluate("window.originalSave=save; save=()=>false; void 0")
        submit.click()
        expect(p.get_by_role("status").filter(has_text="Could not save")).to_be_visible()
        self.assertEqual(p.evaluate("log().customFoods.length"),1)
        p.evaluate("save=window.originalSave; void 0")
        submit.click()
        expect(p.locator(".tracker-receipt")).to_have_text("Added 100 calories · daily total 340 calories")
        self.main_tab("Training")
        tracker.click()
        expect(amount).to_have_value("")
        amount.fill("100")
        submit.click()
        expect(tracker).to_contain_text("440")
        p.get_by_role("button",name="Track protein",exact=True).click()
        amount.fill("7.5")
        submit.click()
        p.reload()
        self.assertEqual(p.evaluate("total201().totals"),[440,19.5,0,0,0])
        self.assertEqual(p.evaluate("new Set(log().customFoods.map(x=>x.id)).size"),4)
        tracker.click()
        expect(amount).to_have_value("")
        self.capture("add-quick-entry")
        p.get_by_role("button",name="View food log").click()
        rows=p.locator('[data-card="Consumed foods"] p')
        expect(rows.filter(has_text="Quick calories · 100 calories")).to_have_count(2)
        expect(rows.filter(has_text="Quick protein · 7.5 g")).to_have_count(1)

    def test_dashboard_and_navigation(self):
        p = self.page
        p.clock.set_system_time("2026-12-07T12:00:00")
        self.open()
        values = [("calories", 100), ("protein", 12), ("fiber", 2), ("carbs", 30), ("fat", 4)]
        for name, value in values:
            p.get_by_role("button", name="Track " + name, exact=True).click()
            p.get_by_label("Amount to add").fill(str(value))
            p.get_by_role("button", name="Save entry").click()
            expect(p.locator(".tracker-receipt")).to_contain_text("Added "+str(value))
        self.assertEqual(p.evaluate("total201().totals"), [100, 12, 2, 30, 4])
        p.get_by_role("button", name="Track water").click()
        p.locator(".asc11-dialog [data-n='0.5']").click()
        self.assertEqual(p.evaluate("Number(log().water||0)"),0)
        expect(p.locator(".water-entry [role=status]")).to_contain_text("Pending")
        p.locator(".water-entry").get_by_role("button",name="Save entry").click()
        expect(p.locator(".water-entry [role=status]")).to_contain_text("Saved")
        p.locator(".asc11-dialog [data-undo]").click()
        p.locator(".asc11-dialog [data-n='0.25']").click()
        p.locator(".water-entry").get_by_role("button",name="Save entry").click()
        p.locator(".asc11-dialog [data-close]").click()
        p.reload()
        self.assertEqual(p.evaluate("log().water"), .25)
        self.assertEqual(p.evaluate("log().customFoods.length"), len(values))
        self.main_tab("Training")
        p.locator(".rb-tabs").get_by_text("Week", exact=True).click()
        p.get_by_text("Edit weekly routine").click()
        expect(p.locator("#main")).to_be_visible()
        p.go_back()
        expect(p.locator(".rb-tabs .rb-selected")).to_have_text("Week")
        p.reload()
        expect(p.locator(".rb-tabs .rb-selected")).to_have_text("Week")
        p.go_back()
        expect(p.locator(".rb-tabs .rb-selected")).to_have_text("Today")

    def test_exercise_tracker_quick_log_undo_and_library(self):
        p=self.page
        p.add_init_script("""window.ChamberNative={friendsProof:()=>'',phoneSteps:()=>JSON.stringify({supported:true,enabled:true,today:2304,total:3100})};""")
        self.open("training/exercises")
        tracker=p.locator(".exercise-cardio-tracker")
        summary=tracker.locator("summary")
        expect(summary).to_contain_text("2,304 steps")
        expect(tracker.get_by_role("button",name="10 min walk")).to_be_hidden()
        for width in [320,393]:
            p.set_viewport_size({"width":width,"height":800})
            self.assertLessEqual(tracker.bounding_box()["height"],52)
            self.assertGreaterEqual(summary.bounding_box()["height"],44)
        self.assertLess(p.get_by_role("button",name="Exercise library",exact=True).bounding_box()["y"], tracker.bounding_box()["y"])
        summary.focus()
        p.keyboard.press("Enter")
        tracker.get_by_role("button",name="10 min walk").click()
        expect(tracker.locator(".linked-cardio")).to_contain_text("Walking")
        self.assertEqual(p.evaluate("S.cardioSessions[0].link.day"),p.evaluate("S.day"))
        tracker.get_by_role("button",name="Undo",exact=True).click()
        expect(tracker.locator(".linked-cardio")).to_be_hidden()
        tracker.get_by_role("button",name="15 min bike").click()
        self.assertEqual(p.evaluate("S.cardioSessions[0].minutes"),15)
        p.get_by_role("button",name="Exercise library",exact=True).click()
        p.get_by_role("button",name="Track cardio & steps").click()
        expect(tracker.get_by_role("button",name="10 min walk")).to_be_visible()
        expect(p).to_have_url(re.compile("#training/exercises$"))
        p.locator(".rb-tabs").get_by_role("button",name="Today",exact=True).click()
        expect(summary).to_contain_text("15 min")
        expect(tracker.get_by_role("button",name="10 min walk")).to_be_hidden()
        exercises=p.locator('[data-card="Exercise list"]')
        self.assertLessEqual(exercises.bounding_box()["y"]+exercises.bounding_box()["height"],tracker.bounding_box()["y"])
        summary.click()
        expect(tracker.locator(".linked-cardio")).to_contain_text("Cycling")
        tracker.get_by_role("button",name="Cardio history").click()
        expect(p.locator(".cardio-history")).to_have_count(1)

    def test_sleep_shortcuts_on_home_in_both_layouts(self):
        self.open()
        p=self.page
        for appearance,custom in [('',False),('dark',True),('light',True),('light',False),('dark',False)]:
            p.evaluate("([a,c])=>{S.clubAppearance=a;S.clubCustomization=c;save();render()}",[appearance,custom])
            row=p.get_by_role("navigation",name="Sleep shortcuts")
            log=row.get_by_role("button",name="Log sleep")
            history=row.get_by_role("button",name="Sleep history")
            expect(row).to_be_visible()
            self.assertTrue(row.evaluate("""e=>{const workout=document.querySelector('.zc-hero')||document.querySelector('#rb-screen [data-card="Today’s workout"]');
                return e.getBoundingClientRect().top>=workout.getBoundingClientRect().bottom;}"""))
            log.click()
            expect(p.get_by_role("dialog",name="Log sleep")).to_be_visible()
            p.get_by_role("dialog",name="Log sleep").get_by_role("button",name="Close").click()
            history.click()
            expect(p).to_have_url(re.compile(r"#progress/sleep$"))
            p.go_back()
            expect(row).to_be_visible()

    def test_new_outfits_in_profile_picker(self):
        p=self.page
        p.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        self.open("friends")
        p.get_by_text("Choose character ·",exact=False).click()
        search=p.get_by_role("searchbox")
        grid=p.locator(".friend-portraits")
        for query,label in [('badman','Vegeta · Pink BADMAN shirt'),('jeice','Ginyu Force · Jeice'),
                            ('frieza torn','Goku · Super Saiyan 1 debut on Namek (Frieza saga, torn gi)'),
                            ('pink tracksuit','Android 18 · Pink tournament tracksuit'),('gero','Android 20 · Dr. Gero')]:
            search.fill(query)
            option=grid.get_by_role("button",name=label,exact=True)
            expect(option).to_be_visible()
            self.assertTrue(option.locator("img").evaluate("async i=>{await i.decode();return i.naturalWidth>0}"))
        option.click()
        expect(p.get_by_text("Choose character · Android 20 · Dr. Gero",exact=True)).to_be_visible()

    def test_sleep_logs_ratings_history_and_home(self):
        p=self.page
        p.clock.set_system_time("2026-12-11T12:00:00")
        self.open()
        p.get_by_role("button",name="Log sleep",exact=True).click()
        dlg=p.get_by_role("dialog",name="Log sleep")
        dlg.get_by_label("Bedtime").fill("2026-12-10T23:15")
        dlg.get_by_label("Wake time").fill("2026-12-11T07:30")
        dlg.get_by_role("radio",name="Good").check()
        dlg.get_by_role("button",name="Save sleep").click()
        expect(p.get_by_role("status").filter(has_text="Sleep saved")).to_be_visible()
        self.main_tab("Progress")
        p.get_by_role("button",name="Sleep",exact=True).click()
        expect(p).to_have_url(re.compile(r"#progress/sleep$"))
        p.reload()
        entry=p.locator(".sleep-entry")
        expect(entry).to_contain_text("Dec 11, 2026 · 8h 15m")
        expect(entry).to_contain_text("Good")
        expect(p.locator(".sleep-average")).to_have_text("8h 15m average per logged day")
        p.get_by_role("button",name="Log sleep").click()
        dlg.get_by_role("button",name="Save sleep").click()
        expect(dlg.get_by_role("status")).to_contain_text("overlaps")
        dlg.get_by_role("button",name="Close").click()
        entry.get_by_role("button",name="Edit").click()
        edit=p.get_by_role("dialog",name="Edit sleep")
        edit.get_by_label("Wake time").fill("2026-12-10T07:30")
        edit.get_by_role("button",name="Save sleep").click()
        expect(edit.get_by_role("status")).to_contain_text("after bedtime")
        edit.get_by_label("Wake time").fill("2026-12-11T06:45")
        edit.get_by_role("radio",name="Bad").check()
        edit.get_by_role("button",name="Save sleep").click()
        expect(entry).to_contain_text("Bad")
        expect(p.locator(".sleep-average")).to_have_text("7h 30m average per logged day")
        p.once("dialog",lambda d:d.accept())
        entry.get_by_role("button",name="Delete").click()
        expect(entry).to_have_count(0)
        self.fit()
        p.evaluate("S.clubAppearance='dark';save();render()")
        p.get_by_role("button",name="Quick log").click()
        p.get_by_role("dialog",name="Quick log").get_by_role("button",name="Log sleep").click()
        expect(dlg.get_by_role("radio",name="Good")).to_be_visible()
        expect(dlg.get_by_role("radio",name="Bad")).to_be_visible()

    def test_health_sleep_import_keeps_user_ratings_and_deletions(self):
        p=self.page
        p.clock.set_system_time("2026-12-11T12:00:00")
        p.add_init_script("""window.testSleep={id:'first',origin:'watch.test',source:'Watch',
                     start:1796943600000,end:1796972400000,day:'2026-12-11'};
           window.ChamberNative={sleepStatus:()=>'connected',cardioRequest:(id,op)=>{
             if(op==='sleep')queueMicrotask(()=>ChamberCardio.receive({id,rows:[testSleep,{...testSleep,id:'duplicate'}]}));
           }}""")
        self.open("progress/sleep")
        imp=p.get_by_role("button",name="Import from Health Connect")
        imp.click()
        entry=p.locator(".sleep-entry")
        expect(entry).to_have_count(1)
        expect(entry).to_contain_text("Unrated")
        entry.get_by_role("button",name="Edit").click()
        edit=p.get_by_role("dialog",name="Edit sleep")
        edit.get_by_role("radio",name="Good").check()
        edit.get_by_role("button",name="Save sleep").click()
        p.evaluate("testSleep.end-=3600000")
        imp.click()
        expect(entry).to_contain_text("7h 0m")
        expect(entry).to_contain_text("Good")
        p.once("dialog",lambda d:d.accept())
        entry.get_by_role("button",name="Delete").click()
        # Deleting a night also suppresses its duplicate source record.
        imp.click()
        expect(entry).to_have_count(0)
        expect(p.get_by_role("status").filter(has_text="No new sleep entries")).to_be_visible()

    def test_progress_activity_trends_and_overlap(self):
        p=self.page
        p.clock.install(time="2026-12-07T12:00:00")
        p.add_init_script("""window.ChamberNative={phoneSteps:()=>JSON.stringify({today:800,enabled:true}),
          phoneStepHistory:()=>JSON.stringify({'2026-12-06':1200})}""")
        self.open("progress")
        p.evaluate("""S.startDate='2026-12-07';S.week=1;S.day=0;
          const start=new Date(2026,11,7,8).getTime();
          S.cardioSessions=[{id:'watch',name:'Walking',source:'health',start,minutes:30,avgHr:120,calories:100,steps:700},
            {id:'phone',name:'Walking',source:'manual',start,minutes:30,avgHr:100,calories:80,estimated:true,steps:600},
            {id:'ride',name:'Cycling',source:'manual',start:start-86400000,minutes:60,avgHr:150,calories:250}];
          dayRoutine(0).forEach((r,i)=>log()['done'+i]=true);log().sets19_0=[{w:50,r:8},{w:50,r:7}];save();render()""")
        expect(p.locator(".activity-week-summary")).to_contain_text("90 min")
        p.get_by_role("button",name="View activity trends").click()
        panel=p.locator('[data-card="Training trends"]')
        value=panel.locator(".activity-trend-summary")
        expect(value).to_contain_text("90 min this period")
        if dest:=os.getenv("NEXUS_SCREENSHOTS"):
            panel.screenshot(path=Path(dest)/"activity-trends.png")
        for key,label in [('calories','350 kcal'),('hr','140 bpm'),('steps','2,000 steps'),('workouts','1 workout'),('sets','2 sets')]:
            panel.get_by_role("combobox",name="Metric",exact=True).select_option(key)
            expect(value).to_contain_text(label+" this period")
        panel.get_by_role("combobox",name="Period",exact=True).select_option("28")
        expect(panel.locator(".activity-trend-chart i")).to_have_count(28)
        panel.get_by_text("Daily values",exact=True).click()
        expect(panel.locator(".activity-trend-values > div")).to_have_count(28)
        panel.get_by_role("combobox",name="Metric",exact=True).select_option("hr")
        self.assertIn("—",panel.locator(".activity-trend-values strong").all_text_contents())

    def test_daily_cardio_glance_on_home_and_training(self):
        p=self.page
        p.clock.install(time="2026-12-07T12:00:00")
        p.add_init_script("""window.demoSteps=167;window.ChamberNative={phoneSteps:()=>JSON.stringify({today:window.demoSteps,supported:true,enabled:true}),
          recordedHeart:()=>JSON.stringify({avgHr:150})}""")
        self.open()
        home=p.locator(".cardio-home-button")
        def values(panel):
            return panel.locator(".cardio-glance-metric b").all_text_contents()
        expect(home).to_be_visible()
        self.assertEqual(values(home),["167","0","—"])
        p.evaluate("""const start=new Date(2026,11,7,8).getTime(),min=60000;
          S.cardioSessions=[{id:'monitor',start,minutes:20,source:'health',name:'Run',calories:120,avgHr:140,steps:600},
          {id:'duplicate',start,minutes:20,source:'manual',name:'Run',calories:160,avgHr:100,estimated:true,steps:602},
          {id:'cycling',start:start+30*min,minutes:10,source:'manual',name:'Bike',calories:30,avgHr:110,estimated:true},
          {id:'past',start:start-86400000,minutes:40,source:'manual',name:'Walking',calories:300,avgHr:90}];save();render()""")
        self.assertEqual(values(home),["167","~150","130 bpm"])
        self.capture("home-cardio-glance")
        home.click();expect(p).to_have_url(re.compile("#training/cardio$"))
        p.locator(".rb-tabs").get_by_role("button",name="Today",exact=True).click()
        row=p.locator(".exercise-cardio-tracker summary")
        self.assertEqual(values(row),["167","~150","130 bpm"])
        row.scroll_into_view_if_needed();self.capture("training-cardio-glance")
        p.evaluate("window.demoSteps=180");p.clock.fast_forward(1700)
        self.assertEqual(values(row)[0],"180")
        p.evaluate("""delete window.ChamberNative.phoneSteps;S.profile14={weight:180};
          S.cardioRecording={id:'live',name:'Running',effort:'Moderate',start:Date.now()-10*60000};save();render()""")
        expect(row).to_contain_text("workout steps")
        self.assertEqual(values(row)[0],"600")
        self.assertEqual(values(row)[2],"135 bpm")
        self.assertGreater(int(values(row)[1].lstrip("~")),150)

    def test_device_calendar_rollover_and_open_editor(self):
        p=self.page
        p.set_default_timeout(20000)
        self.context.new_cdp_session(p).send("Emulation.setTimezoneOverride",{"timezoneId":"America/Los_Angeles"})
        p.clock.install(time="2026-12-07T07:59:30Z")
        self.open("nutrition")
        self.assertEqual(p.evaluate("[S.week,S.day,S.startDate]"),[1,6,"2026-11-30"])
        p.evaluate("log().water=1.5;save()")
        self.main_tab("Home")
        p.get_by_label("Change training week and day").click()
        p.clock.fast_forward(65000)
        self.assertEqual(p.evaluate("[S.week,S.day]"),[1,6])
        p.get_by_role("dialog",name="Training week & day").get_by_label("Close").click()
        p.clock.fast_forward(1200)
        self.assertEqual(p.evaluate("[S.week,S.day,S.logs['1-6'].water]"),[1,0,1.5])
        self.main_tab("Training")
        p.get_by_label("Training day").select_option("4")
        p.evaluate("dispatchEvent(new Event('chamberresume'))")
        self.assertEqual(p.evaluate("S.day"),4)
        p.reload(wait_until="domcontentloaded")
        self.assertEqual(p.evaluate("[S.week,S.day]"),[1,4])
        self.assertEqual(p.get_by_label("Training day").input_value(),"4")
        p.clock.set_system_time("2026-12-09T12:00:00Z")
        p.evaluate("dispatchEvent(new Event('chamberresume'))")
        self.assertEqual(p.get_by_label("Training day").input_value(),"2")
        self.assertEqual(p.evaluate("S.logs['1-6'].water"),1.5)

    def test_pinned_week_repeats_without_losing_last_weeks_exercise(self):
        p=self.page
        p.clock.install(time="2026-12-07T12:00:00")
        self.open("training")
        p.evaluate("S.startDate='2026-11-23';S.week=3;S.day=0;save();render()")
        p.get_by_label("Change training week and day").click()
        dialog=p.get_by_role("dialog",name="Training week & day")
        dialog.get_by_label("Program week").fill("1")
        dialog.get_by_role("button",name="Use this day").click()
        p.evaluate("log().workout14=[['Plank','1 × 60 sec','']];S.profile14={weight:180};save();render()")
        box=p.get_by_label("Complete Plank")
        box.check()
        self.assertEqual(p.evaluate("chamberProgramDate().week"),1)
        p.clock.set_system_time("2026-12-08T12:00:00")
        p.evaluate("dispatchEvent(new Event('chamberresume'))")
        self.assertEqual(p.evaluate("[S.week,S.day]"),[1,1])
        p.reload()
        self.assertEqual(p.evaluate("[S.week,S.day]"),[1,1])
        p.clock.set_system_time("2026-12-14T12:00:00")
        p.reload()
        self.assertEqual(p.evaluate("[S.week,S.day]"),[1,0])
        expect(box).not_to_be_checked()
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),100)
        box.check()
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),200)
        p.locator(".rb-tabs").get_by_role("button",name="Cardio",exact=True).click()
        expect(p.locator(".cardio-lifetime-total")).to_contain_text("2 completed exercises")
        expect(p.locator(".cardio-week-total")).to_contain_text("1 completed exercise")
        p.get_by_label("History week").select_option(index=1)
        expect(p.locator(".cardio-week-total")).to_contain_text("1 completed exercise")
        expect(p.locator(".cardio-day").first).to_contain_text("Plank")

    def test_cardio_archive_backfill_and_daily_step_calories(self):
        p=self.page
        p.clock.install(time="2026-12-09T12:00:00")
        p.add_init_script("""window.ChamberNative={
          phoneSteps:()=>JSON.stringify({today:2000,total:3100,enabled:true,supported:true}),
          phoneStepHistory:()=>JSON.stringify({'2026-12-06':1000,'2026-09-01':100})};""")
        self.open("training/cardio")
        p.evaluate("""S.startDate='2026-11-30';S.week=2;S.day=2;S.profile14={weight:220.462,height:180};
          S.logs={'1-6':{done0:true,workout14:[['Plank','1 × 60 sec','']]}};
          const ts=str=>+new Date(str);
          S.cardioSessions=[{id:'walk',source:'health',name:'Walking',start:ts('2026-12-09T08:00:00'),minutes:30,steps:800,calories:100},
            {id:'bike',source:'manual',name:'Cycling',start:ts('2026-12-06T23:50:00'),minutes:20,calories:100,meters:1000}];save();render()""")
        week=p.locator(".cardio-week-total");life=p.locator(".cardio-lifetime-total")
        # 1,200 uncovered steps × 0.747 m × 100 kg × 0.5 kcal/kg/km.
        expect(p.locator(".cardio-glance-metric b").nth(1)).to_have_text("~145")
        expect(week).to_contain_text("~195 kcal")
        expect(week).to_contain_text("~45 kcal from steps")
        expect(life).to_contain_text("~290 kcal")
        expect(life).to_contain_text("1 completed exercise")
        expect(life).to_contain_text("3,100 steps")
        archive=p.get_by_label("History week")
        self.assertEqual(archive.locator("option").count(),3)
        archive.select_option(index=1)
        expect(week).to_contain_text("11 active min")
        expect(week).to_contain_text("~92 kcal")
        p.get_by_role("button",name="Add burned calories",exact=True).click()
        modal=p.get_by_role("dialog",name="Add burned calories")
        modal.get_by_label("Date",exact=True).fill("2026-12-06")
        modal.get_by_label("Calories to add").fill("20")
        modal.get_by_role("button",name="Add calories").click()
        modal.get_by_role("button",name="Close").click()
        expect(week).to_contain_text("~112 kcal")
        expect(life).to_contain_text("~310 kcal")
        p.locator(".cardio-history summary").click()
        p.once("dialog",lambda d:d.accept())
        p.locator(".cardio-history").get_by_role("button",name="Remove").click()
        expect(week).to_contain_text("~62 kcal")
        expect(life).to_contain_text("~210 kcal")
        p.reload()
        expect(life).to_contain_text("~210 kcal")
        expect(week).to_contain_text("~145 kcal")

    def test_watch_automatic_sync_and_removal(self):
        p=self.page
        p.clock.install(time="2026-12-07T12:00:00")
        p.add_init_script("""window.watchCalls=[];
          const start=new Date(2026,11,7,10).getTime();
          window.workout={id:'paired',origin:'watch.app',title:'Walking',source:'Watch',start,end:start+1200000,modified:1,avgHr:124,calories:110};
          window.ChamberNative={friendsProof:()=>'',cardioStatus:()=>'connected',autoHeart:id=>window.pairedFor=id,
            cardioRequest:(id,op)=>{watchCalls.push(op);setTimeout(()=>ChamberCardio.receive({id,...(op==='list'?{rows:[workout]}:{workout})}),5)}};""")
        self.open()
        p.wait_for_function("window.watchCalls.includes('workout') && S.cardioSessions?.length===1")
        self.assertEqual(p.evaluate("[S.cardioSessions[0].link.day,S.cardioSessions[0].avgHr]"),[0,124])
        p.evaluate("workout.modified=2; workout.calories=140")
        p.clock.fast_forward(20000)
        p.evaluate("dispatchEvent(new Event('chamberresume'))")
        p.wait_for_function("S.cardioSessions.length===1 && S.cardioSessions[0].calories===140")
        p.locator(".cardio-home-button").click()
        entry=p.locator(".cardio-history")
        entry.locator("summary").click()
        p.once("dialog",lambda d:d.accept())
        entry.get_by_role("button",name="Remove").click()
        p.clock.fast_forward(310000)
        p.wait_for_function("watchCalls.filter(op=>op==='list').length>=3")
        self.assertEqual(p.evaluate("S.cardioSessions.length"),0)
        self.assertEqual(p.evaluate("watchCalls.filter(op=>op==='workout').length"),2)
        p.get_by_role("button",name="Start recording").click()
        p.get_by_role("button",name="Start session").click()
        self.assertTrue(p.evaluate("!!S.cardioRecording && pairedFor===S.cardioRecording.id"))

    def test_cardio_quick_log_and_active_lifting(self):
        p=self.page
        self.open("training")
        p.evaluate("S.profile14={weight:180};S.week=2;S.day=0;save();render()")
        p.locator("#rb-screen .rb-cta").click()
        session=p.locator(".nx-session")
        session.get_by_role("button",name="Start workout",exact=True).click()
        session.locator(".nx-set-inputs input").first.fill("47")
        tracker=session.locator(".exercise-cardio-tracker")
        self.assertLess(session.get_by_role("button",name="Finish workout").bounding_box()["y"],tracker.bounding_box()["y"])
        tracker.locator("summary").click()
        session.get_by_role("button",name="Log cardio",exact=True).click()
        form=p.locator("dialog.cardio-dialog")
        form.get_by_label("Activity",exact=True).select_option("Basketball")
        form.get_by_role("button",name="10 min",exact=True).click()
        form.get_by_role("button",name="Save activity").click()
        expect(session).to_contain_text("Basketball")
        expect(session.locator(".nx-set-inputs input").first).to_have_value("47")
        row=p.evaluate("S.cardioSessions[0]")
        self.assertEqual((row["minutes"],row["effort"],row["link"]["week"]),(10,"Moderate",2))
        self.assertTrue(row["estimated"])
        session.get_by_role("button",name="Start recording").click()
        form.get_by_role("button",name="Start session").click()
        tracker.locator("summary").click()
        expect(tracker.locator("summary")).to_contain_text("Recording")
        expect(session.get_by_role("button",name="Finish & save")).to_be_hidden()
        tracker.locator("summary").click()
        expect(session.get_by_role("button",name="Finish & save")).to_be_visible()
        session.get_by_role("button",name="Finish & save").click()
        self.assertIsNone(p.evaluate("S.cardioRecording??null"))
        session.get_by_label("Pause and close workout").click()
        p.locator(".rb-tabs").get_by_role("button",name="Cardio").click()
        expect(p.get_by_text("Cardio history",exact=True)).to_be_visible()
        p.reload()
        expect(p.locator(".cardio-history")).to_have_count(2)

    def test_cardio_device_import_and_step_deduplication(self):
        p=self.page
        p.add_init_script("""window.ChamberNative={friendsProof:()=>'',cardioStatus:()=>'connected',
          phoneSteps:()=>JSON.stringify({enabled:window.stepsOn!==false,supported:true,today:2450,total:3150}),
          setPhoneSteps:on=>window.stepsOn=on,
          cardioRequest:(id,op)=>setTimeout(()=>ChamberCardio.receive({id,...(op==='list'?{rows:[window.w]}:{workout:window.w})}),5)};""")
        self.open("training/cardio")
        p.evaluate("""const start=Date.now()-1800000;
          window.w={id:'aa',origin:'vendor.watch',source:'Watch',title:'Walking',type:53,start,end:start+900000,steps:1450,avgHr:130,maxHr:144,calories:110,meters:1300};
          S.cardioSessions=[{id:'local',source:'recording',name:'Walking',minutes:15,start,calories:82,estimated:true,steps:1370,link:{week:2,day:0,dayName:'Monday'}}];save();render();""")
        for _ in range(2):
            p.get_by_role("button",name="Import watch workout").click()
            p.locator("dialog.cardio-dialog .cardio-choice").first.click()
            expect(p.locator("dialog.cardio-dialog")).to_have_count(0)
        expect(p.locator(".step-total")).to_have_text("2,450")
        row=p.evaluate("S.cardioSessions[0]")
        self.assertEqual((row["steps"],row["calories"],row["avgHr"],row["link"]["week"]),(1450,110,130,2))
        self.assertFalse(row["estimated"])
        self.assertEqual(p.evaluate("S.cardioSessions.length"),1)
        p.get_by_role("button",name="Turn off",exact=True).click()
        expect(p.get_by_role("button",name="Start tracking",exact=True)).to_be_visible()
        p.get_by_role("button",name="Start tracking",exact=True).click()
        expect(p.get_by_role("button",name="Turn off",exact=True)).to_be_visible()
        p.evaluate("w={...w,id:'bb',start:w.end-300000,end:w.end+600000}")
        p.once("dialog",lambda dialog:dialog.dismiss())
        p.get_by_role("button",name="Import watch workout").click()
        p.locator(".cardio-choice").click()
        expect(p.get_by_role("status").filter(has_text="Existing workout kept")).to_be_visible()
        self.assertEqual(p.evaluate("S.cardioSessions.length"),1)

    def test_club_appearance_and_uploaded_background(self):
        p=self.page;self.open()
        p.evaluate("log().water=1.4;save()")
        p.get_by_role("button",name="Settings",exact=True).first.click()
        modal=p.locator(".hud-settings")
        modal.get_by_label("App appearance").select_option("simplified")
        expect(p.locator("html")).to_have_attribute("data-club","light")
        p.reload()
        expect(p.locator("html")).to_have_attribute("data-club","light")
        p.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
        modal=p.locator("#rb-dialog")
        modal.get_by_label("Simplified mode").select_option("dark")
        expect(p.locator("html")).to_have_attribute("data-club","dark")
        p.reload()
        expect(p.locator("html")).to_have_attribute("data-club","dark")
        self.assertEqual(p.evaluate("log().water"),1.4)
        p.get_by_role("button",name="Theme Studio",exact=True).last.click()
        studio=p.locator(".studio")
        studio.locator(".studio-nav button").first.click()
        studio.get_by_text("Background artwork",exact=True).click()
        studio.get_by_label("Upload background",exact=True).set_input_files(ROOT/"battlefield.webp")
        p.wait_for_function("document.querySelector('.mini-page .environment')?.style.backgroundImage.includes('data:image')")
        studio.get_by_role("button",name="Apply theme",exact=True).click()
        expect(studio).to_have_count(0)
        p.reload()
        self.assertTrue(p.evaluate("Boolean(S.rbThemes.home.background.art)"))
        self.assertIn("data:image",p.locator("#rb-screen .environment").evaluate("e=>e.style.backgroundImage"))
        p.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
        modal.get_by_label("Simplified mode").select_option("light")
        self.assertIn("data:image",p.locator("#rb-screen .environment").evaluate("e=>e.style.backgroundImage"))
        modal.get_by_label("App appearance").select_option("chamber")
        expect(p.locator("#rb-screen .scene")).to_be_visible()

    def test_home_nutrition_layouts_share_logs(self):
        p=self.page
        self.open()
        expect(p.locator(".tiles")).to_have_count(1)
        p.get_by_role("button",name="Settings",exact=True).first.click()
        settings=p.locator(".hud-settings")
        expect(settings.get_by_label("Simplified mode")).to_be_hidden()
        settings.get_by_label("Home nutrition").select_option("panel")
        p.reload()
        panel=p.locator("#rb-screen .standalone-intake")
        expect(panel.get_by_role("button",name="Food diary")).to_be_visible()
        self.assertEqual(panel.locator(".zc-macro").count(),4)
        panel.get_by_role("button",name="Track protein").click()
        tracker=p.locator("#rb-dialog")
        tracker.get_by_role("spinbutton").fill("25")
        tracker.get_by_role("button",name="Save entry").click()
        expect(panel.get_by_role("button",name="Track protein")).to_contain_text("25 /")
        panel.get_by_role("button",name="Track water").click()
        expect(p.get_by_text("Hydration",exact=True).last).to_be_visible()
        p.reload()
        p.get_by_role("button",name="Settings",exact=True).first.click()
        settings.get_by_label("App appearance").select_option("simplified")
        settings.get_by_label("Home nutrition").select_option("tiles")
        p.reload()
        expect(p.locator(".tiles").get_by_role("button",name="Track protein")).to_contain_text("25 g")
        p.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
        p.locator("#rb-dialog").get_by_label("Home nutrition").select_option("auto")
        p.reload()
        expect(p.locator(".zc-intake .zc-macro").first).to_contain_text("25 /")
        self.fit()
        expect(p.locator(".zc-mobile-head .zc-brand")).to_have_text("Training Chamber")
        for name in ("Training","Food diary","Groceries","Progress","Overview"):
            self.main_tab(name)
            expect(p.locator(".zc-page-title h1")).to_have_text(name)
            self.fit()
        p.locator(".zc-intake").get_by_role("button",name="Food diary").click()
        expect(p.locator(".zc-page-title h1")).to_have_text("Food diary")
        self.main_tab("Overview")
        p.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
        p.get_by_role("button",name="Switch to Training Chamber").click()
        expect(p.locator(".tiles")).to_have_count(1)
        p.get_by_role("button",name="Switch to Simplified").click()
        expect(p.locator(".zc-intake .zc-macro").first).to_contain_text("25 /")

    def test_simplified_artwork_text_contrast(self):
        self.open()
        p=self.page
        p.evaluate("""() => {
            S.clubAppearance='dark';S.clubCustomization=true;
            window.setInkPhoto=color=>{
                const canvas=document.createElement('canvas');canvas.width=canvas.height=12;
                const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,12,12);
                const art=canvas.toDataURL();
                S.rbThemes={home:{background:{art},all:{fill:'art',picture:art,alpha:100}}};
                render();
            };
            setInkPhoto('#ffffff');
        }""")
        h=p.locator("#rb-screen .zc-intake h2")
        title=p.locator(".zc-page-title h1")
        for bg,ink in [("#ffffff","rgb(0, 0, 0)"),("#000000","rgb(255, 255, 255)")]:
            p.evaluate("color=>setInkPhoto(color)",bg)
            expect(h).to_have_css("color",ink)
            expect(title).to_have_css("color",ink)
            expect(h).to_have_attribute("data-copy-backing","")
        p.evaluate("S.rbThemes.home.all={fill:'solid',background:'#ffffff',alpha:100};render()")
        expect(h).to_have_css("color","rgb(0, 0, 0)")
        expect(h).not_to_have_attribute("data-copy-backing","")
        p.evaluate("S.rbThemes.home.all.textColor='#fefefe';render()")
        expect(h).to_have_css("color","rgb(254, 254, 254)")
        expect(h).to_have_attribute("data-copy-backing","")

    def test_full_simplified_presets_and_panel_text(self):
        p=self.page
        self.open()
        p.evaluate("""() => {
          S.rbThemes={home:{art:'vegeta.jpg',background:{art:'saiyan-highlands.webp'},
            all:{fill:'art',picture:'capsule-lab.webp',rim:'charged'},
            cards:{'Daily intake':{fill:'solid',background:'#010101',alpha:100}}}};
          save();render();
        }""")
        shortcut=p.get_by_role("button",name="Switch to Simplified")
        self.assertEqual(shortcut.locator("xpath=ancestor::header").count(),0)
        box=shortcut.bounding_box();hero=p.locator("#rb-screen .scene").bounding_box()
        self.assertGreaterEqual(box["y"],hero["y"]+hero["height"]-1)
        shortcut.click()
        panel=p.locator("#rb-screen .zc-intake")
        heading=panel.get_by_role("heading",name="Daily nutrition")
        mode_menu=p.locator("#rb-dialog")
        def settings():
            p.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
            return mode_menu.get_by_label("Simplified mode")
        def close():
            mode_menu.get_by_role("button",name="Close",exact=True).click()
        def picker():
            panel.get_by_role("button",name="Food diary").focus()
            p.keyboard.press("Shift+F10")
            return p.locator("dialog.quick-panel-picker")
        for value,color in [("full-light","light"),("dark","dark"),("light","light"),("full-dark","dark")]:
            select=settings()
            self.assertEqual(select.locator("option").all_text_contents(),
                ["Light","Dark","Full Simplified Light","Full Simplified Dark"])
            select.select_option(value);close()
            expect(p.locator("html")).to_have_attribute("data-club",color)
            if value.startswith("full-"):
                expect(p.locator("#rb-screen .environment,#rb-screen .surface-art,#rb-screen .ki-rim")).to_have_count(0)
                expect(p.locator(".zc-hero .scene-art")).to_have_attribute("src",re.compile("battlefield.webp"))
                expect(heading).not_to_have_attribute("data-panel-copy","true")
            else:
                expect(p.locator("#rb-screen .environment")).to_have_count(1)
                expect(heading).to_have_css("color","rgb(255, 255, 255)")
        select=settings();expect(mode_menu.get_by_label("Page background")).to_be_disabled()
        select.select_option("dark")
        background=mode_menu.get_by_label("Page background")
        background.select_option("plain");close()
        p.reload()
        expect(p.locator("#rb-screen .environment")).to_have_count(0)
        expect(p.locator("#rb-screen .zc-rank .surface-art")).to_have_count(1)
        expect(p.locator(".zc-hero .scene-art")).to_have_attribute("src",re.compile("vegeta.jpg"))
        select=settings();select.select_option("light")
        expect(background).to_have_value("plain")
        expect(p.locator("#rb-screen .environment")).to_have_count(0)
        background.select_option("theme")
        expect(p.locator("#rb-screen .environment")).to_have_count(1)
        select.select_option("full-dark");close()
        q=picker();q.get_by_role("button",name="Text color",exact=True).click()
        q.get_by_role("button",name="Gold",exact=True).click()
        expect(heading).to_have_css("color","rgb(255, 208, 120)")
        q.get_by_role("button",name="Cancel").click()
        expect(heading).not_to_have_attribute("data-panel-copy","true")
        self.assertFalse(p.evaluate("S.clubCustomization"))
        q=picker();q.get_by_role("button",name="Text color",exact=True).click()
        field=q.get_by_label("Custom text color")
        field.fill("#82d4e1")
        q.get_by_role("button",name="Apply & use Dark").click()
        p.reload()
        expect(heading).to_have_css("color","rgb(130, 212, 225)")
        select=settings();expect(select).to_have_value("dark")
        select.select_option("full-light")
        mode_menu.get_by_role("button",name="Simplified customization",exact=True).click()
        p.locator(".studio").get_by_role("button",name="Close Theme Studio").click()
        expect(p.locator("#rb-screen .surface-art")).to_have_count(0)
        select=settings();mode_menu.get_by_role("button",name="Switch to Training Chamber").click()
        expect(p.locator("#rb-screen .surface-art").first).to_be_visible()
        shortcut.click()
        expect(settings()).to_have_value("full-light")

    def test_light_training_rows_and_pinned_panel_actions(self):
        p=self.page
        p.set_viewport_size({"width":360,"height":640})
        self.open("training")
        p.evaluate("""S.day=0;S.clubAppearance='light';S.clubCustomization=true;
            S.rbThemes={training:{background:{art:'saiyan-highlands.webp'}}};save();render()""")
        row=p.locator("#rb-screen .rb-exrow").first
        for customized,plain in [(True,False),(True,True),(False,True)]:
            p.evaluate("([custom,plain])=>{S.clubCustomization=custom;S.clubPlainBackground=plain;render()}",[customized,plain])
            expect(row).to_have_css("background-image","none")
            expect(p.locator(".exercise-demo-hint")).to_have_css("background-color","rgba(0, 0, 0, 0)")
            expect(row.locator("xpath=ancestor::*[@data-card][1]")).to_have_css("background-color","rgb(255, 255, 255)")
        row.locator(".exercise-name").press("Shift+F10")
        picker=p.locator("dialog.quick-panel-picker")
        picker.get_by_role("button",name="Borders",exact=True).click()
        scroller=picker.get_by_role("region",name="Panel options")
        expect(picker.get_by_text("More options below",exact=False)).to_be_visible()
        apply=picker.get_by_role("button",name=re.compile("^Apply"))
        before=apply.bounding_box()
        self.assertLessEqual(before["y"]+before["height"],640)
        scroller.evaluate("el=>el.scrollTo(0,el.scrollHeight)")
        expect(picker.locator(".quick-scroll-hint")).to_be_hidden()
        self.assertEqual(before["y"],apply.bounding_box()["y"])
        expect(picker.get_by_role("button",name="Cancel")).to_be_in_viewport()

    def test_studio_text_color_and_restore_scope(self):
        p=self.page
        self.open()
        p.evaluate("""S.rbThemes={home:{all:{textColor:'#91d6ff'}},training:{art:'vegeta.jpg'}};
            S.themes19={home:{art:'goku.jpg'}};log().water=1.25;save();render()""")
        for club in (False,True):
            if club:
                p.get_by_role("button",name="Switch to Simplified").click()
                p.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
                p.get_by_role("button",name="Simplified customization").click()
            else:
                p.get_by_role("button",name="Theme Studio",exact=True).last.click()
            studio=p.locator(".studio")
            studio.get_by_text("Customize · All panels",exact=True).click()
            mode=studio.get_by_label("Text color",exact=True)
            mode.select_option("custom")
            studio.get_by_label("Custom text color",exact=True).fill("#34858a")
            expect(studio.locator(".panel-art-preview b")).to_have_css("color","rgb(52, 133, 138)")
            if club: mode.select_option("#ffd078")
            studio.get_by_role("button",name=re.compile("^Apply theme")).click()
            expect(studio).to_have_count(0)
            self.assertEqual(p.evaluate("S.rbThemes.home.all.textColor"),"#ffd078" if club else "#34858a")
        def restore():
            p.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
            p.get_by_role("button",name="Restore page defaults…").click()
            return p.get_by_role("dialog",name="Restore page defaults")
        restore().get_by_role("button",name="Cancel").click()
        self.assertIn("all",p.evaluate("S.rbThemes.home"))
        restore().get_by_role("button",name="Restore this page · Home").click()
        p.reload()
        self.assertEqual(p.evaluate("S.rbThemes.home"),{})
        self.assertEqual(p.evaluate("S.rbThemes.training.art"),"vegeta.jpg")
        restore().get_by_role("button",name="Restore all pages").click()
        p.reload()
        self.assertEqual(p.evaluate("S.rbThemes.training"),{})
        self.assertEqual(p.evaluate("log().water"),1.25)

    def test_simplified_dark_shortcut_surfaces(self):
        p=self.page
        self.open()
        p.get_by_role("button",name="Switch to Simplified").click()
        p.locator(".zc-mobile-head").get_by_role("button",name="Settings").click()
        p.locator("#rb-dialog").get_by_label("Simplified mode").select_option("dark")
        p.reload()
        for tab,selectors in [
            ("Overview",".zc-shortcuts,.zc-action-row,.zc-mobile-head button,.zc-week-day,#rb-dock"),
            ("Training",".rb-tabs,.rb-tabs button,.zc-schedule>.rb-bar"),
            ("Progress",".rb-statgrid>div,.rb-photos button"),
        ]:
            self.main_tab(tab)
            items=p.locator(selectors)
            self.assertGreater(items.count(),1)
            pale=items.evaluate_all(r"""els=>els.filter(el=>{
                const s=getComputedStyle(el);
                const bright=c=>{const n=c.match(/[\d.]+/g)?.map(Number);return n?.length>=3 && Math.min(...n.slice(0,3))>140 && (n[3]??1)>.65};
                return bright(s.backgroundColor)||(parseFloat(s.borderTopWidth)>0 && bright(s.borderTopColor));
            }).map(el=>el.className)""")
            self.assertEqual(pale,[],tab)

    def test_daily_and_lifetime_phone_steps(self):
        p=self.page
        p.clock.install(time="2026-12-07T23:58:00")
        p.add_init_script("""window.stepDay=2450;window.lifetime=7150;
          window.ChamberNative={friendsProof:()=>'',phoneSteps:()=>JSON.stringify({supported:true,enabled:true,today:stepDay,total:lifetime})};""")
        self.open("training/cardio")
        expect(p.locator(".step-total")).to_have_text("2,450")
        expect(p.locator(".step-lifetime")).to_have_text("7,150")
        p.evaluate("S.cardioReset32={at:Date.now(),steps:2400};render()")
        expect(p.locator(".step-total")).to_have_text("50")
        expect(p.locator(".step-lifetime")).to_have_text("7,150")
        p.evaluate("window.stepDay=0")
        p.clock.fast_forward(125000)
        expect(p.locator(".step-total")).to_have_text("0")
        expect(p.locator(".step-lifetime")).to_have_text("7,150")
        p.evaluate("window.stepDay=15;window.lifetime+=15")
        p.clock.fast_forward(3000)
        expect(p.locator(".step-total")).to_have_text("15")
        expect(p.locator(".step-lifetime")).to_have_text("7,165")

    def test_home_log_next_plan_and_keep_browsed_day(self):
        p=self.page
        p.clock.install(time="2026-12-07T11:30:00")
        self.open()
        p.evaluate("""S.day=0;S.week=1;S.weekPlans201={1:['first','second'].map((id,i)=>({
          id,day:0,slot:'lunchChoice',name:i?'Second lunch':'First lunch',time:i?'12:00':'11:30',
          servings:2,parts:[],nutrition:[300,30,5,40,8],extraNutrition:{sodium:123}}))};save();render()""")
        card=p.locator('[data-card="Recommended meal"]')
        expect(card).to_contain_text("First lunch")
        card.get_by_role("button",name="Log meal",exact=True).click()
        expect(card).to_contain_text("Second lunch")
        self.assertEqual(p.evaluate("log().customFoods.filter(f=>f.id==='plan_first').map(f=>[f.c,f.sodium])"),[[600,246]])
        self.main_tab("Training")
        p.get_by_role("button",name="Change training week and day").click()
        dialog=p.get_by_role("dialog",name="Training week & day")
        dialog.get_by_label("Program week").fill("13")
        dialog.get_by_label("Day",exact=True).select_option("4")
        dialog.get_by_role("button",name="Use this day").click()
        p.reload()
        self.assertEqual(p.evaluate("[S.week,S.day]"),[13,4])
        self.assertTrue(p.evaluate("S.logs['1-0'].custom_plan_first"))

    def test_daily_goal_meter_on_home_and_training(self):
        self.open("training")
        p=self.page
        p.get_by_label("Training day").select_option("0")
        p.evaluate("""() => {
          const record=log(), [calories,protein,fiber]=lows();
          record.workout14=[...dayRoutine(0),['Push-up','2 x 10',''],['Plank','2 x 30s','']];
          for(let i=0;i<4;i++)record['done'+i]=true;
          record.customFoods=[{id:'test',c:calories*2,p:protein/2,f:fiber*10,carb:0,fat:0}];
          record.custom_test=true; record.water=waterGoal();save();render();
        }""")
        meter=p.locator("#rb-screen .meter-hit")
        def check(percent,widths):
            expect(meter.locator(".meter-percent")).to_have_text(percent)
            segments=meter.locator(".goal-segments i")
            self.assertEqual(segments.evaluate_all("ns=>ns.map(n=>parseFloat(n.style.width))"),widths)
        check("80%",[10,20,10,20,20])
        self.assertEqual(meter.locator(".goal-segments i").evaluate_all("ns=>ns.map(n=>getComputedStyle(n).backgroundColor)"),
                         ["rgb(189, 148, 255)","rgb(255, 144, 68)","rgb(255, 187, 66)","rgb(145, 220, 104)","rgb(86, 201, 255)"])
        checks=p.locator(".rb-exrow input[type=checkbox]")
        for i in range(4,8):
            checks.nth(i).check()
        expect(p.locator(".chamber-readouts")).to_contain_text("8 / 8")
        check("90%",[20,20,10,20,20])
        self.main_tab("Home")
        check("90%",[20,20,10,20,20])
        p.get_by_role("button",name="Track protein",exact=True).click()
        p.get_by_label("Amount to add").fill(str(p.evaluate("lows()[1]/2")))
        p.get_by_role("button",name="Save entry",exact=True).click()
        check("100%",[20]*5)
        meter.click()
        check("100%",[20]*5)
        self.capture("completed-training")
        checks.last.uncheck()
        check("98%",[17.5,20,20,20,20])
        checks.last.check()
        p.evaluate("S.units16={...S.units16,water:'fl oz'};log().water=0;save();render()")
        water=p.get_by_role("button",name="Track water",exact=True)
        hydration=p.get_by_role("dialog",name="Hydration")
        def add_water(amount):
            water.click()
            hydration.locator("input").fill(amount)
            hydration.get_by_role("button",name="Save entry").click()
            hydration.get_by_role("button",name="Close").click()
        add_water("101.43")
        expect(water).to_contain_text("Goal 101.44 fl oz")
        expect(meter.locator(".meter-percent")).to_have_text("99%")
        add_water("0.01")
        check("100%",[20]*5)
        self.main_tab("Home")
        check("100%",[20]*5)
        expect(water.locator(".metric-percent")).to_have_text("100%")
        self.main_tab("Training")
        self.capture("training-water-goal")
        p.get_by_label("Training day").select_option("1")
        check("0%",[0]*5)
        p.get_by_label("Training day").select_option("2")
        check("0%",[0]*4)
        p.evaluate("""() => {
          const [c,p,f]=lows();Object.assign(log(),{water:waterGoal(),customFoods:[{id:'rest',c,p,f}],custom_rest:true});save();render();
        }""")
        check("100%",[25]*4)
        p.get_by_label("Training day").select_option("0")
        p.reload()
        expect(meter.locator(".meter-percent")).to_have_text("100%")
        meter.click()
        expect(p.locator(".rb-tabs .rb-selected")).to_have_text("Week")

    def test_explicit_workout_controls_and_rest(self):
        self.open("training")
        p=self.page
        p.get_by_label("Training day").select_option("0")
        p.evaluate("()=>{window.starts=0;ChamberLaunch.playWorkoutSound=async()=>{window.starts++}}")
        plate=p.locator("#rb-screen .action-plate")
        session=p.locator(".nx-session")
        plate.click()
        expect(session.locator(".session-clock")).to_contain_text("Ready to start")
        expect(session.get_by_text("✓ COMPLETE SET")).to_be_disabled()
        self.assertEqual(p.evaluate("S.nxSessions[key()].status"),"ready")
        self.assertEqual(p.evaluate("window.starts"),0)
        rest=session.get_by_label("Rest after Barbell bench press")
        expect(rest).to_have_value("auto")
        expect(rest.locator("option:checked")).to_have_text("Recommended · 120 sec")
        session.get_by_role("button",name="Start workout",exact=True).click()
        p.evaluate("S.nxSessions[key()].started-=5000")
        session.get_by_text("✓ COMPLETE SET").click()
        self.assertTrue(p.evaluate("S.nxSessions[key()].restEnd>Date.now()+110000"))
        session.get_by_role("button",name="Stop workout",exact=True).click()
        stopped=p.evaluate("({...S.nxSessions[key()]})")
        self.assertEqual(stopped["status"],"paused")
        self.assertGreaterEqual(stopped["elapsed"],5)
        self.assertGreater(stopped["restLeft"],100000)
        expect(session.get_by_text("✓ COMPLETE SET")).to_be_disabled()
        session.get_by_role("button",name="Close workout",exact=True).click()
        plate.click()
        expect(session.get_by_role("button",name="Resume workout",exact=True)).to_be_visible()
        self.assertEqual(p.evaluate("window.starts"),1)
        self.assertEqual(p.evaluate("log().sets19_0.length"),1)
        session.get_by_role("button",name="Resume workout",exact=True).click()
        rest.select_option("30")
        session.get_by_text("✓ COMPLETE SET").click()
        self.assertTrue(p.evaluate("0<S.nxSessions[key()].restEnd-Date.now() && S.nxSessions[key()].restEnd-Date.now()<=30000"))
        session.locator(".session-queue summary").click()
        session.locator(".nx-exselect button").filter(has_text="DB curl").click()
        expect(session.get_by_label("Rest after DB curl").locator("option:checked")).to_have_text("Recommended · 60 sec")
        session.locator(".session-queue summary").click()
        session.locator(".nx-exselect button").filter(has_text="Barbell bench press").click()
        expect(rest).to_have_value("30")
        session.get_by_role("button",name="Stop workout",exact=True).click()
        self.capture("workout-controls")

    def test_rest_alert_choices_and_expiry(self):
        p = self.page
        self.open()
        p.evaluate("""() => {
          window.played = [];
          HTMLMediaElement.prototype.play = function() { played.push(this.src); return Promise.resolve(); };
        }""")
        p.get_by_role("button",name="Settings",exact=True).click()
        p.locator(".hud-settings").get_by_role("button",name="Workout start sound").click()
        dialog=p.get_by_role("dialog",name="Workout start sound")
        start=dialog.get_by_role("combobox").nth(0)
        rest=dialog.get_by_role("combobox").nth(1)
        start.select_option("voice")
        dialog.get_by_role("button",name="Preview rest sound").click()
        p.wait_for_function("played.at(-1)?.endsWith('/workout-start-voice.wav')")
        for value,filename in [("beep","rest-double-beep.wav"),("chime","rest-chime.wav")]:
            rest.select_option(value)
            dialog.get_by_role("button",name="Preview rest sound").click()
            p.wait_for_function("file=>played.at(-1)?.endsWith('/'+file)",arg=filename)
        self.capture("rest-alert-settings")
        p.clock.install()
        p.evaluate("played.length=0;ChamberLaunch.setRestDeadline(Date.now()+30000)")
        p.clock.fast_forward(30000)
        p.clock.fast_forward(30000)
        self.assertEqual(len(p.evaluate("played")),1)
        p.evaluate("ChamberLaunch.setRestDeadline(Date.now()+30000)")
        dialog.get_by_label("Sound when rest ends").uncheck()
        p.clock.fast_forward(31000)
        self.assertEqual(len(p.evaluate("played")),1)
        expect(rest).to_be_disabled()
        p.reload()
        self.main_tab("Training")
        p.get_by_label("Training day").select_option("0")
        p.locator(".action-plate").click()
        expect(p.get_by_label("Sound when rest ends")).not_to_be_checked()

    def test_restaurant_portions_and_search(self):
        self.open()
        p=self.page
        p.get_by_role("button",name="Scan food",exact=True).click()
        d=p.locator(".food-scanner")
        d.get_by_role("button",name="Restaurants",exact=True).click()
        brand=d.locator("[data-restaurant]")
        expect(brand.locator("option").filter(has_text="Chipotle")).to_have_count(1)
        self.assertGreater(brand.locator("option").count(),90)
        brand.select_option("McDonald's")
        d.locator("[data-menu-kind]").select_option("meal")
        d.locator("[data-menu-search]").fill("Big Mac and medium fries")
        d.locator("[data-results] button").first.click()
        expect(d.locator("[data-menu-components]")).to_contain_text("1 × Big Mac + 1 × Medium fries")
        self.capture("restaurant-portion")
        d.get_by_role("button",name="Change match").click()
        d.locator("[data-menu-kind]").select_option("")
        d.locator("[data-menu-search]").fill("Big Mac")
        d.locator("[data-results] button").filter(has_text="580 cal").first.click()
        expect(d.locator('input[name=c]')).to_have_value("580")
        d.get_by_role("button",name="Custom amount").click()
        expect(d.locator("[data-portion-unit]")).to_have_value("servings")
        self.assertTrue(d.locator('[data-portion-unit] option[value=g]').evaluate("option=>option.disabled"), d.locator('[data-portion-unit]').inner_html())
        d.locator('[data-grams19]').fill("0.5")
        expect(d.locator('input[name=c]')).to_have_value("290")
        d.get_by_role("button",name="Log portion").click()
        p.wait_for_function("!document.querySelector('.food-scanner')")
        entry=p.evaluate("log().customFoods.at(-1)")
        self.assertEqual(entry['scannerSource']['servings'],.5)
        self.assertEqual(entry['c'],290)
        self.assertIn('Big Mac',entry['name'])
        p.get_by_role("button",name="Scan food",exact=True).click()
        d.get_by_role("button",name="Restaurants",exact=True).click()
        brand.select_option("Starbucks")
        d.locator("[data-menu-category]").select_option("Beverages")
        d.locator("[data-menu-search]").fill("mocha")
        expect(d.locator("[data-results] button").first).to_contain_text("Starbucks")
        d.locator("[data-menu-search]").fill("none-matches-zzzzzz")
        expect(d.locator("[data-status]")).to_have_text("No matching menu choices.")

    def test_native_rest_deadline_and_cancel(self):
        p=self.page
        p.add_init_script("""window.calls=[];
          window.ChamberNative={
            scheduleRestAlert:(ms,sound,volume)=>{calls.push([ms,sound,volume]);return true},
            cancelRestAlert:()=>calls.push('cancel')
          };""")
        self.open("training")
        p.evaluate("chamberStorage.setItem('workout-start-sound','voice')")
        p.get_by_label("Training day").select_option("0")
        p.locator(".action-plate").click()
        session=p.locator(".nx-session")
        session.get_by_role("button",name="Start workout",exact=True).click()
        session.get_by_text("✓ COMPLETE SET").click()
        ms,sound,volume=p.evaluate("calls.at(-1)")
        self.assertTrue(118000 < ms <= 120000)
        self.assertEqual(sound,"voice")
        self.assertGreater(volume,0)
        session.get_by_role("button",name="Stop workout",exact=True).click()
        self.assertEqual(p.evaluate("calls.at(-1)"),"cancel")
        session.get_by_role("button",name="Resume workout",exact=True).click()
        self.assertEqual(p.evaluate("calls.at(-1)[1]"),"voice")
        session.get_by_role("button",name="Skip rest",exact=True).click()
        self.assertEqual(p.evaluate("calls.at(-1)"),"cancel")

    def test_start_sound_upload_and_preview(self):
        self.open()
        p=self.page
        p.evaluate("""() => {
          window.played=[];
          HTMLMediaElement.prototype.play=function(){window.played.push(this.src);return Promise.resolve()};
        }""")
        def settings():
            p.get_by_role("button",name="Settings",exact=True).click()
            p.locator(".hud-settings").get_by_role("button",name="Workout start sound",exact=True).click()
        settings()
        form=p.get_by_role("dialog",name="Workout start sound")
        sound=form.get_by_role("combobox").first
        sound.select_option("voice")
        form.get_by_role("button",name="Preview start sound").click()
        p.wait_for_function("window.played.at(-1)?.endsWith('/workout-start-voice.wav')")
        form.get_by_label("Upload a sound").set_input_files(ROOT/"entry-power.wav")
        expect(form.get_by_role("status")).to_have_text("Saved entry-power.wav")
        custom=sound.input_value()
        self.assertTrue(custom.startswith("file:"))
        form.get_by_role("button",name="Preview start sound").click()
        p.wait_for_function("window.played.at(-1)?.startsWith('blob:')")
        p.reload()
        settings()
        expect(sound).to_have_value(custom)
        expect(sound.locator("option:checked")).to_have_text("entry-power.wav")
        sound.select_option("voice")
        form.get_by_role("button",name="Close",exact=True).click()
        p.evaluate("()=>{window.played=[];HTMLMediaElement.prototype.play=function(){window.played.push(this.src);return Promise.resolve()}}")
        self.main_tab("Training")
        p.get_by_label("Training day").select_option("0")
        p.locator(".action-plate").click()
        self.assertFalse(p.evaluate("window.played.some(x=>x.endsWith('/workout-start-voice.wav'))"))
        p.locator(".nx-session").get_by_role("button",name="Start workout",exact=True).click()
        p.wait_for_function("window.played.some(x=>x.endsWith('/workout-start-voice.wav'))")

    def test_guided_training(self):
        self.open("training")
        p = self.page
        rest_day=p.evaluate("days.findIndex((_,i)=>!dayRoutine(i).length)")
        p.get_by_label("Training day").select_option(str(rest_day))
        p.get_by_role("button",name="View weekly plan",exact=True).click()
        expect(p.locator(".rb-tabs .rb-selected")).to_have_text("Week")
        p.locator(".rb-tabs").get_by_text("Today",exact=True).click()
        p.get_by_label("Training day").select_option("0")
        p.locator(".muscle-btn").first.click()
        frame = p.locator("#rb-dialog .demo-frame")
        expect(frame).to_have_attribute("data-loop", "false")
        p.locator("#rb-dialog").get_by_text("Play loop", exact=True).click()
        expect(frame).to_have_attribute("data-loop", "true")
        positions = p.evaluate("""async () => {
          const node=document.querySelector('#rb-dialog .demo-frame'), seen=new Set();
          for(let i=0;i<12;i++){seen.add(getComputedStyle(node).backgroundPositionX);await new Promise(r=>setTimeout(r,180))}
          return [...seen];
        }""")
        self.assertEqual(set(positions), {"0%", "100%"})
        p.locator("#rb-dialog").get_by_text("Pause loop", exact=True).click()
        x = frame.evaluate("n=>getComputedStyle(n).backgroundPositionX")
        p.locator("#rb-dialog").get_by_text("Next position", exact=True).click()
        self.assertNotEqual(x, frame.evaluate("n=>getComputedStyle(n).backgroundPositionX"))
        expect(p.locator(".anatomy-detail svg")).to_have_count(2)
        self.capture("08-movement")
        p.get_by_label("Close", exact=True).click()
        p.locator(".exercise-name").first.click()
        expect(frame).to_be_visible()
        p.get_by_label("Close",exact=True).click()
        p.locator(".set-count").first.click()
        p.get_by_text("+5", exact=True).click()
        p.get_by_label("Close", exact=True).click()
        self.assertIsNone(p.evaluate("log().lift0 ?? null"))
        p.locator("#rb-screen .rb-cta").click()
        p.locator(".nx-session").get_by_role("button",name="Start workout",exact=True).click()
        p.get_by_label("Weight unit",exact=True).select_option("kg")
        p.locator(".nx-set-inputs input").first.fill("30")
        p.locator(".nx-set-inputs input").last.fill("8")
        p.get_by_text("✓ COMPLETE SET").click()
        self.assertAlmostEqual(p.evaluate("log().sets19_0[0].w"), 30/.45359237, places=5)
        p.get_by_text("Skip rest").click()
        self.capture("07-guided-workout")
        self.main_tab("Nutrition")
        self.assertEqual(p.evaluate("S.nxSessions[key()].status"), "paused")
        self.main_tab("Training")
        p.get_by_role("button", name="Resume workout").click()
        expect(p.locator(".nx-active-set h3")).to_contain_text("Set 2 of 3")
        p.get_by_text("Logged sets (1)").click()
        p.locator(".nx-active-set").get_by_text("Edit", exact=True).click()
        p.get_by_label("Edit set repetitions").fill("10")
        p.get_by_role("button",name="Save edit",exact=True).click()
        self.assertEqual(p.evaluate("log().sets19_0[0].r"), 10)
        p.once("dialog", lambda d: d.accept())
        p.get_by_text("Finish workout").click()
        self.assertEqual(p.evaluate("S.nxSessions[key()].status"), "finished")
        self.assertTrue(p.evaluate("exerciseNames.every(name=>movementDetails[movementId(name)])"))

    def test_meals_shopping_and_pantry(self):
        self.open("groceries/meal-plan")
        p=self.page
        p.evaluate("S.day=0;save();render()")
        form=p.locator("#rb-screen form")
        form.get_by_role("combobox",name="Day",exact=True).select_option("0")
        form.get_by_label("Servings").fill("2")
        form.get_by_role("button", name="Add meal").click()
        self.assertEqual(p.evaluate("total201().totals[0]"), 0)
        p.locator(".rb-tabs").get_by_text("Shopping List").click()
        p.locator("#rb-screen .rb-shoprow input").first.check()
        self.assertGreater(p.evaluate("Object.keys(S.pantry201).length"), 0)
        p.locator(".rb-tabs").get_by_text("Pantry",exact=True).click()
        expect(p.get_by_text("Meals from your pantry")).to_be_visible()
        self.capture("10-pantry")
        self.main_tab("Nutrition")
        p.locator(".rb-tabs").get_by_text("Plan",exact=True).click()
        p.get_by_role("button",name="Log as eaten",exact=True).click()
        calories=p.evaluate("total201().totals[0]")
        self.assertGreater(calories,0)
        expect(p.get_by_role("button",name="Logged",exact=True)).to_be_disabled()
        p.evaluate("logPlan201(currentPlans201()[0])")
        self.assertEqual(p.evaluate("total201().totals[0]"),calories)
        p.locator(".rb-tabs").get_by_text("Today",exact=True).click()
        # A logged plan and its daily row refer to the same serving.
        p.locator(".rb-foodrow").filter(has_text=p.evaluate("currentPlans201()[0].name")).first.click()
        p.get_by_role("button",name="Update food log",exact=True).click()
        self.assertEqual(p.evaluate("total201().totals[0]"),calories)
        p.locator(".rb-foodrow").filter(has_text=p.evaluate("currentPlans201()[0].name")).first.click()
        p.get_by_label("Meal time hour",exact=True).select_option("7")
        p.get_by_label("Meal time minute",exact=True).select_option("15")
        p.get_by_label("Meal time AM or PM",exact=True).select_option("AM")
        p.get_by_role("button",name="Save to plan",exact=True).click()
        expect(p.locator(".rb-foodrow").filter(has_text=p.evaluate("currentPlans201()[0].name")).first).to_contain_text("7:15 AM")
        p.get_by_role("button", name="Scan Food").click()
        self.capture("11-food-scanner")
        p.get_by_role("button",name="Enter label manually").click()
        scanner=p.locator(".asc11-dialog form")
        scanner.locator('[name=name]').fill("Recovery drink")
        for key,amount in {"c":"150","p":"15","f":"0","carb":"20","fat":"1"}.items():
            scanner.locator(f'[name={key}]').fill(amount)
        # Manual entry and photo attachment remain usable when the backend is offline.
        self.context.set_offline(True)
        scanner.locator("[data-label-photo]").set_input_files(ROOT/"r4-food2.jpg")
        scanner.get_by_role("button",name="Use this serving").click()
        scanner.locator('button[type=submit],button:not([type])').last.click()
        p.wait_for_function("log().customFoods.some(x=>x.name==='Recovery drink'&&x.foodPhoto201)")
        self.assertTrue(p.evaluate("""async()=>!!(await foodPhotoStore201('readonly',s=>s.get(log().customFoods.at(-1).foodPhoto201)))"""))

    def test_studio(self):
        self.open()
        p=self.page
        p.locator("#rb-screen .scene-shortcut").click()
        studio=p.locator(".studio")
        self.capture("06-theme-studio")
        studio.get_by_label("Apply to",exact=True).select_option("all")
        studio.locator("[data-preset=training]").click()
        studio.locator(".studio-nav button").nth(1).click()
        studio.get_by_text("Artwork & crop",exact=True).click()
        studio.get_by_label("Upload artwork").set_input_files(ROOT/"battlefield.webp")
        p.wait_for_function("document.querySelector('.crop-preview .scene-art').src.startsWith('data:image')")
        for field,value in [("Zoom","2"),("Horizontal crop","73"),("Vertical crop","29")]:
            studio.get_by_label(field,exact=True).fill(value)
        crop=studio.locator(".crop-preview");crop.scroll_into_view_if_needed()
        box=crop.bounding_box();x,y=box["x"]+box["width"]/2,box["y"]+box["height"]/2
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+22,y,steps=4);p.mouse.up()
        self.assertNotEqual(studio.get_by_label("Horizontal crop").input_value(),"73")
        self.capture("09-studio-crop")
        studio.locator("summary").filter(has_text="Customize").click()
        studio.get_by_label("Element",exact=True).select_option("Exercise list")
        studio.get_by_label("Border",exact=True).select_option("blue")
        studio.get_by_label("Energy",exact=True).select_option("storm")
        studio.get_by_label("Animate energy").check()
        studio.get_by_role("button",name="Full-page preview").click()
        expect(studio.locator('.live-preview [data-card="Exercise list"]')).to_have_attribute("data-energy","storm")
        studio.get_by_role("button",name="Back to editor").click()
        studio.get_by_role("button",name="Apply theme",exact=True).click()
        expect(studio).to_have_count(0)
        self.assertEqual(p.evaluate("Object.keys(S.rbThemes).length"),5)
        self.assertEqual(p.evaluate("Object.keys(S.nexusArtwork14).length"),1)
        p.reload()
        self.assertTrue(p.locator("#rb-screen .scene-art").get_attribute("src").startswith("data:image"))
        p.locator("#rb-screen .scene-shortcut").click()
        studio.locator("[data-preset=progress]").click()
        studio.get_by_label("Close Theme Studio").click()
        self.assertEqual(p.evaluate("S.rbThemes.home.zoom"),2)
        p.locator("#rb-screen .scene-shortcut").click()
        studio.get_by_text("Restore default").click()
        studio.get_by_text("Apply theme",exact=True).click()
        self.assertNotIn("art",p.evaluate("S.rbThemes.home"))
        self.assertIn("art",p.evaluate("S.rbThemes.training"))

    def test_character_roster_and_scan_actions(self):
        self.open()
        p = self.page
        p.wait_for_function("!!navigator.serviceWorker.controller")
        self.context.set_offline(True)
        p.locator("#rb-screen .scene-shortcut").click()
        studio = p.locator(".studio")
        browser=studio.locator(".character-browser")
        grid=browser.locator(".character-roster")
        expect(grid.locator("button")).to_have_count(6)
        self.capture("32-character-picker")
        seen=set()
        while True:
            families=grid.locator("button").all_text_contents()
            for family in families:
                grid.get_by_role("button",name=family,exact=True).click()
                while True:
                    images=grid.locator("img")
                    self.assertLessEqual(images.count(),6)
                    self.assertTrue(images.evaluate_all("async a=>{await Promise.all(a.map(i=>i.decode()));return a.every(i=>i.naturalWidth>0)}"))
                    seen.update(images.evaluate_all("a=>a.map(i=>i.getAttribute('src'))"))
                    next_page=browser.get_by_role("button",name="Next photos")
                    if not next_page.is_visible() or next_page.is_disabled():break
                    next_page.click()
                browser.get_by_role("button",name="All characters").click()
            next_page=browser.get_by_role("button",name="Next photos")
            if next_page.is_disabled():break
            next_page.click()
        self.assertEqual(len(seen),176)
        self.assertEqual(len([f for f in seen if not f.startswith("portraits/")]),21)
        search=browser.get_by_role("searchbox")
        search.fill("Majiin Vegeta")
        grid.get_by_role("button",name="Vegeta",exact=True).click()
        for name,file in [("Vegeta","vegeta.jpg"),("Majin Vegeta","portraits/majin-vegeta.webp")]:
            choice=grid.get_by_role("button",name=name,exact=True)
            choice.click()
            expect(choice).to_have_attribute("aria-pressed","true")
            expect(studio.locator(".live-preview .scene-art")).to_have_attribute("src",file)
        browser.scroll_into_view_if_needed()
        self.capture("25-vegeta-versions")
        studio.get_by_role("button",name="Apply theme",exact=True).click()
        p.reload()
        expect(p.locator("#rb-screen .scene-art")).to_have_attribute("src","portraits/majin-vegeta.webp")
        self.capture("26-majin-home")
        for destination in ["Home", "Nutrition"]:
            self.main_tab(destination)
            panel = p.locator('#rb-screen [data-card="Food scanner"]')
            expect(panel.get_by_role("button")).to_have_count(1)
            scan = panel.get_by_role("button", name="Scan food", exact=True)
            for width in [320,393,430]:
                p.set_viewport_size({"width":width, "height":852})
                box = scan.bounding_box()
                self.assertGreaterEqual(box["width"], width-30)
                self.assertGreaterEqual(box["height"], 44)
            scan.click()
            expect(p.locator(".asc11-dialog [data-manual]")).to_be_visible()
            p.locator(".asc11-dialog [data-close17]").click()
        self.main_tab("Home")
        p.locator(".dashboard-links").get_by_role("button", name="Plan week").click()
        expect(p.locator(".rb-tabs .rb-selected")).to_have_text("Meal Plan")

    def test_worlds_and_feature_navigation(self):
        self.open()
        p=self.page
        screen=p.locator("#rb-screen")
        worlds={"Home":"goku-header.webp","Training":"vegeta-header.webp","Nutrition":"korin-header.webp",
                "Groceries":"bulma-header.webp","Progress":"lookout-terrace.webp"}
        p.wait_for_function("!!navigator.serviceWorker.controller")
        self.context.set_offline(True)
        for page,world in worlds.items():
            self.main_tab(page)
            expect(screen).to_have_attribute("data-world","true")
            expect(screen.locator(".scene-art")).to_have_attribute("src",world)
            badge=screen.locator(".scene .power")
            expect(badge).to_have_count(1)
            self.assertLess(badge.bounding_box()["width"],screen.bounding_box()["width"]*.58)
            paint=screen.locator(".environment")
            self.assertEqual(paint.evaluate("n=>getComputedStyle(n).position"),"fixed")
            self.assertTrue(paint.evaluate("async n=>{const i=new Image();i.src=n.style.backgroundImage.slice(5,-2);await i.decode();return i.naturalHeight>i.naturalWidth}"))
        screen.get_by_role("button",name="View XP and rank details").click()
        expect(p.get_by_role("dialog",name="Power level")).to_contain_text("Completed workouts")
        p.get_by_label("Close",exact=True).click()
        for page,feature,view in [("Training","Full training plan","guide"),("Nutrition","Dinner portions","dinners"),
                                   ("Groceries","Meal rotation","meals"),("Progress","Full progress tools","progress")]:
            self.main_tab(page)
            screen.locator(".rb-tabs").get_by_text("Tools",exact=True).click()
            self.assertTrue(p.url.endswith("/tools"))
            if page=="Nutrition":self.capture("17-nutrition-tools")
            screen.get_by_role("button",name=feature,exact=True).click()
            self.assertTrue(p.url.endswith("/tools/"+view))
            expect(screen.locator("#main")).to_be_visible()
            expect(screen.locator("#rb-back h2")).to_have_text(feature)
            p.reload()
            expect(screen.locator("#main")).to_be_visible()
            self.fit()
            if view in ("guide","dinners","meals"):
                expect(screen.locator("#main > :first-child")).to_have_class("guide")
            if page=="Groceries":self.capture("18-meal-rotation")
            p.go_back()
            expect(screen.locator(".feature-directory")).to_be_visible()
        self.main_tab("Home")
        screen.get_by_label("Change training week and day").click()
        dialog=p.get_by_role("dialog",name="Training week & day")
        dialog.get_by_label("Program week").fill("14")
        dialog.get_by_label("Day",exact=True).select_option("0")
        dialog.get_by_role("button",name="Use this day").click()
        expect(screen.locator(".mission")).to_contain_text("Week 14 · Cycle week 2")
        p.reload()
        self.assertEqual(p.evaluate("[S.week,S.day]"),[14,0])
        screen.get_by_role("button",name="My plan & tools").click()
        screen.get_by_role("button",name="Theme Studio",exact=True).last.click()
        studio=p.locator(".studio")
        expect(studio.locator(".live-preview .mission")).to_have_count(1)
        studio.get_by_label("Close Theme Studio").click()
        expect(screen.locator(".feature-directory")).to_be_visible()
        self.capture("19-plan-and-settings")

    def test_recipient_training_shortcut_and_rename_on_completed_tuesday(self):
        p=self.page
        p.clock.install(time="2026-12-08T12:00:00")
        p.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        self.open()
        p.evaluate("""S.week=1;S.day=1;S.startDate='2026-12-07';
            S.library11=[{id:'tue',name:'Tuesday lunch',slot:'lunchChoice',portion:'1 bowl',c:400,p:30,f:4}];
            const choices=trackerSlots().find(s=>s[1]==='lunchChoice')[3];
            Object.assign(log(),{workout14:[['Cable row','1 × 8','']],done0:true,sets19_0:[{w:30,r:8}],
                lunch:true,lunchChoice:choices.findIndex(r=>r[0]==='Tuesday lunch')});save();render()""")
        before=p.evaluate("JSON.stringify(log())")
        self.main_tab("Training")
        expect(p.get_by_label("Complete Cable row")).to_be_checked()
        p.get_by_role("button",name="Rename Tuesday workout").click()
        dialog=p.get_by_role("dialog",name="Rename Tuesday workout")
        dialog.get_by_label("Workout name").fill("Tuesday pull")
        dialog.get_by_role("button",name="Save name").click()
        for mode in ["regular","simplified"]:
            if mode=="simplified":
                p.evaluate("S.clubAppearance='dark';save()")
            p.reload()
            expect(p.get_by_label("Complete Cable row")).to_be_checked()
            self.assertEqual(p.evaluate("dayName(1,1)"),"Tuesday pull")
            self.assertNotEqual(p.evaluate("dayName(1,2)"),"Tuesday pull")
            self.assertEqual(p.evaluate("JSON.stringify(log())"),before)
            p.locator(".rb-tabs").get_by_role("button",name="Week",exact=True).click()
            p.get_by_role("button",name="Tuesday · Tuesday pull",exact=True).click()
        p.evaluate("delete S.clubAppearance;save();render()")
        p.get_by_role("button",name="Workout details & recommendations").click()
        expect(p.locator("#main .exercise").first).to_be_visible()

    def test_history_edits_and_deletes_only_the_selected_record(self):
        p=self.page
        p.clock.set_system_time("2026-12-08T12:00:00")
        self.open("training/week")
        p.evaluate("""S.startDate='2026-11-30';S.week=2;S.day=1;S.recoveredXp50=150;
            const fields=(name,w)=>({workoutName32:name,workout14:[['Row','1 × 8','']],done0:true,sets19_0:[{w,r:8}]});
            S.logs={'2-1':{...fields('Today pull',40),water:1.5,workoutCalendar45:'2026-12-08',
              savedWorkouts32:{home:{fields:fields('Home pull',30)}},
              pastTrainingDays45:{'2026-12-01':{planId:'program',fields:fields('Earlier pull',55),session:{energyId:'old'},
                plans:{gym:{fields:fields('Gym pull',25)}}}}}};
            S.nxSessions={'2-1':{status:'finished',energyId:'today'}};
            S.liftingIntervals32=['old','today','another'].map(workoutId=>({workoutId,link:{week:2,day:1,planId:'program'},start:Date.now(),minutes:5,calories:20,source:'lifting'}));
            S.cardioSessions=[{name:'Walk',minutes:10,source:'manual',start:Date.now()}];save();render()""")
        p.get_by_role("button",name="Workout history",exact=True).click()
        hist=p.get_by_role("dialog",name="Workout history")
        def detail(name):
            item=hist.locator("details").filter(has=p.locator("summary strong",has_text=name))
            item.locator("summary").click()
            return item
        expect(hist).to_contain_text("550 XP · Base Saiyan")
        detail("Earlier pull").get_by_role("button",name="Edit workout").click()
        editor=p.get_by_role("dialog",name="Edit workout")
        editor.get_by_label("Workout name").fill("Corrected pull")
        editor.get_by_label("Weight (lb)",exact=True).fill("65")
        editor.get_by_label("Reps",exact=True).fill("10")
        editor.get_by_role("button",name="Add set").click()
        editor.get_by_label("Reps",exact=True).nth(1).fill("6")
        editor.get_by_label("Exercise completed").uncheck()
        editor.get_by_role("button",name="Save changes").click()
        expect(hist).to_contain_text("3 completed workouts")
        expect(hist).to_contain_text("450 XP · Base Saiyan")
        item=detail("Corrected pull")
        expect(item).to_contain_text("65 lb × 10 reps · 6 reps")
        item.get_by_role("button",name="Edit workout").click()
        editor.get_by_role("button",name="Remove set 2 for Row").click()
        editor.get_by_label("Exercise completed").check()
        editor.get_by_role("button",name="Save changes").click()
        expect(hist).to_contain_text("550 XP · Base Saiyan")
        for name,remaining in [('Corrected pull',3),('Today pull',2),('Home pull',1),('Gym pull',0)]:
            item=detail(name)
            p.once('dialog',lambda d:d.dismiss())
            item.get_by_role("button",name="Delete workout").click()
            expect(item).to_be_visible()
            p.once('dialog',lambda d:d.accept())
            item.get_by_role("button",name="Delete workout").click()
            expect(hist.locator("details")).to_have_count(remaining)
            expect(hist).to_contain_text(str(remaining)+" completed workouts")
        p.reload()
        self.assertEqual(p.evaluate("[lifetimeRewards().xp,S.logs['2-1'].water,dayRoutine(1,2)[0][0],S.cardioSessions[0].name]"),[150,1.5,'Row','Walk'])
        self.assertEqual(p.evaluate("S.liftingIntervals32.map(r=>r.workoutId)"),['another'])
        self.assertEqual(p.evaluate("Object.keys(S.nxSessions)"),[])
        self.assertEqual(p.evaluate("Object.keys(S.logs['2-1'].pastTrainingDays45)"),[])

    def test_own_profile_history_updates_stats_and_rolls_back_failed_save(self):
        p=self.page
        p.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        self.context.route("**/v1/**",lambda route:route.abort())
        self.open()
        p.evaluate("""S.week=1;S.day=1;S.recoveredXp50=400;
            S.logs={'1-1':{workoutName32:'Profile pull',workout14:[['Pull','1 × 5','']],done0:true}};
            save();chamberStorage.setItem('friends-v1',JSON.stringify({enabled:true,name:'Test',icon:'goku.jpg',
                xpChecked50:true,token:'fixture',roster:{self:{xp:500},friends:[],incoming:[],outgoing:[]}}))""")
        p.goto(self.url+"#friends")
        p.reload()
        p.get_by_role("button",name="View my stats").click()
        mine=p.locator(".friend-profile")
        expect(mine).to_contain_text("Base Saiyan")
        mine.get_by_role("button",name="Workout history").click()
        hist=p.get_by_role("dialog",name="Workout history")
        hist.locator("summary").click()
        hist.get_by_role("button",name="Edit workout").click()
        editor=p.get_by_role("dialog",name="Edit workout")
        editor.get_by_label("Exercise completed").uncheck()
        p.evaluate("window.realHistorySave=save;save=()=>false")
        p.once("dialog",lambda d:d.accept())
        editor.get_by_role("button",name="Save changes").click()
        expect(editor).to_be_visible()
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),500)
        p.evaluate("save=window.realHistorySave")
        editor.get_by_role("button",name="Save changes").click()
        hist.get_by_role("button",name="Close",exact=True).click()
        expect(mine).to_contain_text("Base Saiyan")
        expect(mine.locator(".friend-stats>div").filter(has_text="Completed workouts").locator("strong")).to_have_text("0")
        expect(mine.locator(".friend-stats>div").filter(has_text="Total XP").locator("strong")).to_have_text("400")

    def test_finished_workout_history_includes_previous_plans_and_dates(self):
        p=self.page
        self.open("training/week")
        p.evaluate("""S.week=1;S.day=1;S.logs={'1-1':{workout14:[['Press','1 × 8','']],
          savedWorkouts32:{garage:{fields:{workoutName32:'Garage pull',workout14:[['Row','1 × 8','']],
            done0:true,checkedDate45_0:'2026-12-08',sets19_0:[{w:40,r:8}]}}},
          pastTrainingDays45:{'2026-12-01':{planId:'program',fields:{workoutName32:'Tuesday strength',
            workout14:[['Curl','1 × 6','']],done0:true,sets19_0:[{w:15,r:6}]},
            plans:{program:{fields:{workout14:[['Duplicate','1 × 1','']],done0:true}}}}}},
          '2-2':{workout14:[['Squat','2 × 8','']],sets19_0:[{w:85,r:7}]}};
          S.nxSessions={'2-2':{status:'finished',elapsed:68}};save();render()""")
        original=p.evaluate("JSON.stringify([S.week,S.day,S.logs,S.nxSessions])")
        p.get_by_role("button",name="Workout history",exact=True).click()
        hist=p.get_by_role("dialog",name="Workout history")
        expect(hist.locator("summary")).to_have_count(3)
        for name,details in [("Tuesday strength",["2026-12-01","Curl","15 lb × 6 reps"]),
                             ("Garage pull",["2026-12-08","Row","40 lb × 8 reps"]),
                             ("Week 2",["0 / 1 exercises complete","1:08 elapsed","85 lb × 7 reps"])]:
            entry=hist.locator("details").filter(has_text=name)
            entry.locator("summary").click()
            for value in details:expect(entry).to_contain_text(value)
        hist.get_by_role("button",name="Close",exact=True).click()
        self.assertEqual(p.evaluate("JSON.stringify([S.week,S.day,S.logs,S.nxSessions])"),original)
        self.assertEqual(p.evaluate("lifetimeRewards().workouts"),2)

    def test_daily_step_sleep_and_macro_xp(self):
        p=self.page
        p.clock.set_system_time("2026-12-11T12:00:00")
        p.add_init_script("""window.steps=0;window.ChamberNative={phoneSteps:()=>JSON.stringify({enabled:true,today:steps})}""")
        self.open()
        p.evaluate("""S.dailyStepGoal=4000;S.carbGoal=200;S.fatGoal=50;S.week=1;S.day=0;
          Object.assign(log(),{customFoods:[{id:'test',c:2450,p:180,f:40,carb:200,fat:45}],custom_test:true});
          const end=new Date('2026-12-11T07:00:00').getTime();
          S.sleep53={sessions:[{id:'night',end,start:end-8*3600000,day:'2026-12-11',quality:'bad'}],hidden:[]};
          save();""")
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),25)
        p.evaluate("steps=4100;log().customFoods[0].fat=50;save();save();render()")
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),100)
        p.reload()
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),100)
        p.evaluate("S.sleep53.sessions=[];save()")
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),75)

    def test_lifetime_xp_survives_plan_and_goal_changes(self):
        self.open("training")
        p = self.page
        p.evaluate("""S.week=1; S.day=0;
            S.templates11=[{name:'Garage',values:['Pull','Cable row | 3 × 8 | 40 lb']}];
            Object.assign(log(),{workout14:[['Bench press','1 × 5','']], done0:true,
                customFoods:[{id:'meal',c:2450,p:130,f:27}],custom_meal:true});save();render()""")
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),150)
        p.get_by_role("button",name=re.compile("^Workout plan ·")).click()
        dialog=p.get_by_role("dialog",name="Workout plans")
        dialog.get_by_label("Workout plan",exact=True).select_option(label="Garage")
        dialog.get_by_label("Apply to").select_option("day")
        dialog.get_by_role("button",name="Apply plan").click()
        p.evaluate("S.goalHistory=[{week:1,value:[2800,3100,130,160,30,45,3,2]}];save();render()")
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),150)
        p.get_by_label("Complete Cable row",exact=True).check()
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),250)
        p.reload()
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),250)
        self.assertEqual(p.evaluate("lifetimeRewards().workouts"),2)

    def test_migrate_profile_xp_from_own_history_and_friends(self):
        self.open()
        p = self.page
        p.evaluate("""S.logs={'1-0':{pastTrainingDays45:{'2026-12-01':{
              planId:'program',fields:{workout14:[['Squat','3 × 8','']],done0:true}}}}};
            chamberStorage.setItem('saiyanNexusFitnessV1',JSON.stringify(S));
            chamberStorage.setItem('friends-v1',JSON.stringify({enabled:true,name:'Me',icon:'goku.jpg',token:'fixture',
              lastSent:{xp:500},roster:{self:{id:'self',xp:500},friends:[{id:'other',xp:9900}],incoming:[],outgoing:[]}}));""")
        api="https://training-chamber-friends.opalhake16384.chatgpt.site/v1/**"
        self.context.route(api,lambda r:r.abort())
        p.reload()
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),500)
        p.evaluate("Object.assign(S.logs['2-1']={}, {workout14:[['Curl','1 × 5','']],done0:true});save();render()")
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),600)
        calls=[]
        def friends(route):
            action=route.request.url.rsplit('/',1)[1]
            profile=route.request.post_data_json.get('profile',{'xp':750,'week':1,'workouts':7,'thisWeek':0})
            calls.append((action,profile['xp']))
            route.fulfill(json={'self':dict(profile,id='self',name='Me',icon='goku.jpg'),'friends':[],'incoming':[],'outgoing':[]})
        self.context.unroute(api);self.context.route(api,friends)
        p.evaluate("dispatchEvent(new Event('online'))")
        p.wait_for_function("JSON.parse(chamberStorage.getItem('friends-v1')).lastSent.xp===850")
        self.assertEqual(calls[:2],[('list',750),('sync',850)])
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),850)
        expect(p.locator('.power-values>b').first).to_have_text('850')
        expect(p.locator('.power-values .rank').first).to_contain_text('Lv 8')
        p.reload()
        self.assertEqual(p.evaluate("lifetimeRewards().xp"),850)

    def test_friends_profile_and_ranks(self):
        self.context.add_init_script("window.ChamberNative={friendsProof:()=>JSON.stringify({fake:true}),shareFriendInvite:code=>window.sharedInvite=code}")
        page = self.page
        people = [{"id":"partner","name":"Korin","icon":"korin.jpg","xp":1100,"workouts":9,"thisWeek":3,"week":4,"updated":1796000000000}]
        mine = {}
        def route(request):
            body = request.request.post_data_json
            if "profile" in body:
                mine.update(body["profile"])
            result = {"self":dict(mine, id="mine",updated=1796000000000),"friends":people,"incoming":[],"outgoing":[]}
            if request.request.url.endswith("/invite"):
                result["invite"] = {"code":"TCF-"+"A"*24,"expires":1996000000000}
            request.fulfill(json=result)
        self.context.route("https://training-chamber-friends.opalhake16384.chatgpt.site/v1/**",route)
        self.open()
        thresholds=[0,1152,3027,6083,11060,19168,32374,53885,88924,146000]
        self.assertEqual(page.evaluate("xs=>xs.map(x=>ChamberFriends.rank(x).tier)",thresholds),list(range(1,11)))
        self.assertEqual(page.evaluate("xs=>xs.map(x=>ChamberFriends.rank(x-1).tier)",thresholds[1:]),list(range(1,10)))
        self.assertEqual(page.evaluate("[19168,32374].map(x=>ChamberFriends.rank(x).name)"),["Super Saiyan God","Super Saiyan God Super Saiyan"])
        self.assertEqual(page.evaluate("xs=>xs.map(x=>ChamberFriends.rank(x).level)",thresholds),list(range(1,92,10)))
        self.assertTrue(page.evaluate("""() => {
            let previousCost=0;
            for(let level=1;level<=150;level++){
                const start=ChamberPower.xpForLevel(level),end=ChamberPower.xpForLevel(level+1);
                const low=ChamberPower.rank(start),high=ChamberPower.rank(end-1);
                if(low.level!==level||high.level!==level||low.levelXp!==0||high.remainingXp!==1||
                   low.levelCost!==end-start||low.levelCost<=previousCost)return false;
                previousCost=low.levelCost;
            }return true;
        }"""))
        page.locator(".dashboard-links").get_by_text("Friends",exact=True).click()
        page.get_by_label("Nickname",exact=True).fill("Vegeta")
        page.get_by_text("Choose character ·",exact=False).click()
        page.get_by_label("Find character").fill("Majin Vegeta")
        page.get_by_role("button",name="Majin Vegeta",exact=True).click()
        page.get_by_role("button",name="Enable Friends").click()
        friend=page.get_by_role("button",name="View Korin’s progress")
        expect(friend).to_contain_text("Base Saiyan · Lv 10")
        expect(page.get_by_role("button",name="Zoom Korin’s portrait · Korin").locator("img")).to_have_attribute("src","korin-header.webp")
        expect(friend.locator(".saiyan-badge")).to_have_attribute("data-tier","1")
        page.get_by_role("button",name="Zoom Korin’s portrait · Korin").click()
        expect(page.get_by_role("dialog",name="Korin")).to_be_visible()
        page.get_by_role("button",name="Close",exact=True).click()
        self.capture("34-friends")
        friend.click()
        expect(page.locator(".friend-profile")).to_contain_text("1,100")
        expect(page.locator(".friend-stats")).to_contain_text("Completed workouts")
        self.capture("35-friend-profile")
        # My stats use the workout saved on this device, even before the next sync.
        page.evaluate("""() => {
          S.week=2; S.day=0;
          dayRoutine(0,2).forEach((_,i)=>{log()['done'+i]=true;});save();
        }""")
        self.context.set_offline(True)
        own=page.get_by_role("button",name="View my stats")
        own.locator("img.friend-avatar").click()
        detail=page.locator(".friend-profile")
        expect(detail.get_by_role("heading",name="Vegeta")).to_be_visible()
        self.assertEqual(detail.locator(".friend-stats strong").all_text_contents(),["100","1","2","1"])
        expect(detail).to_contain_text("88 XP to level 3")
        expect(detail.get_by_role("button",name="Remove friend")).to_have_count(0)
        expect(detail.get_by_role("button",name="Zoom Vegeta’s portrait · Majin Vegeta")).to_be_visible()
        detail.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        self.capture("my-training-stats")
        self.context.set_offline(False)
        page.get_by_role("button",name="Back to friends").click()
        own.get_by_text("Vegeta",exact=True).click()
        expect(detail.get_by_role("heading",name="Vegeta")).to_be_visible()
        page.get_by_role("button",name="Back to friends").click()
        people[0]["xp"]=1600
        page.get_by_role("button",name="Refresh",exact=True).click()
        expect(friend).to_contain_text("Kaioken · Lv 13")
        page.get_by_role("button",name="Invite a friend",exact=True).click()
        page.wait_for_function("window.sharedInvite === 'TCF-'+'A'.repeat(24)")
        page.get_by_text("View my invite code",exact=True).click()
        expect(page.get_by_label("Your invite code")).to_have_value("TCF-"+"A"*24)
        page.reload()
        expect(page.get_by_role("button",name="View Korin’s progress")).to_contain_text("Lv 13")
        self.fit()

    def test_shared_message_and_paste_friend_invites(self):
        self.context.add_init_script("""window.inbox='';
            window.ChamberNative={friendsProof:()=>JSON.stringify({fixture:true}),
            pendingFriendInvite:()=>window.inbox, clearFriendInvite:code=>{if(code===window.inbox)window.inbox='';},
            pasteFriendInvite:()=>window.fixtureClipboard||''}""")
        p = self.page
        posted = []
        code = "TCF-"+"B"*24
        invited = {"name":"Korin","icon":"korin.jpg","id":"partner"}
        def service(r):
            body = r.request.post_data_json
            if r.request.url.endswith("/request"):
                posted.append(body["code"])
            r.fulfill(json={"self":{"id":"local","name":"Goku","icon":"goku.jpg","xp":0,"week":1,"workouts":0,"thisWeek":0},
                "friends":[],"incoming":[],"outgoing":[invited] if posted else []})
        self.context.route("**/v1/**", service)
        self.open()
        p.get_by_role("button",name="Theme Studio",exact=True).last.click()
        p.evaluate("code=>{window.inbox=code;dispatchEvent(new Event('chamberfriendinvite'));}",code)
        expect(p.locator("#rb-dialog")).to_be_visible()
        p.get_by_label("Close Theme Studio").click()
        expect(p).to_have_url(re.compile("#friends$"))
        expect(p.get_by_role("button",name="Enable Friends")).to_be_visible()
        p.get_by_label("Nickname",exact=True).fill("Goku")
        p.get_by_role("button",name="Enable Friends").click()
        field=p.get_by_label("Invitation",exact=True)
        expect(field).to_have_value(code)
        self.assertEqual(posted,[])
        p.get_by_role("button",name="Send request").click()
        expect(p.get_by_text("Sent requests",exact=True)).to_be_visible()
        self.assertEqual(posted,[code])
        self.assertEqual(p.evaluate("window.inbox"),"")
        p.get_by_role("button",name="Add friend",exact=True).click()
        message="Train with me! "+code.lower()+" Open Friends and paste this message."
        field.fill(message+" TCF-"+"C"*24)
        p.get_by_role("button",name="Send request").click()
        expect(p.get_by_role("status").filter(has_text="one complete")).to_be_visible()
        self.assertEqual(posted,[code])
        field.fill(message)
        p.get_by_role("button",name="Send request").click()
        expect(field).to_have_count(0)
        self.assertEqual(posted,[code,code])
        p.get_by_role("button",name="Add friend",exact=True).click()
        p.evaluate("code=>window.fixtureClipboard=code",code)
        p.get_by_role("button",name="Paste",exact=True).click()
        expect(field).to_have_value(code)
        self.capture("38-add-friend")
        p.get_by_role("button",name="Cancel",exact=True).click()
        self.assertEqual(posted,[code,code])

    def test_custom_plan_from_training_and_historical_sets(self):
        self.open("training")
        p=self.page
        old=p.evaluate("""()=>{S.week=1;S.day=0;log().sets19_0=[{w:65,r:8}];save();return dayRoutine(0)[0][0]}""")
        p.get_by_role("button",name="Create workout plan",exact=True).click()
        editor=p.locator(".custom-plan-form")
        editor.get_by_label("Plan name",exact=True).fill("Capsule strength")
        expect(editor.get_by_label("Start in program week")).to_have_value("2")
        editor.get_by_label("Day name",exact=True).fill("Push")
        editor.get_by_role("button",name="Add exercise").click()
        editor.get_by_label("Exercise name").fill("Incline press")
        editor.get_by_label("Sets and reps").fill("4 × 8")
        editor.get_by_label("Plan day").select_option("3")
        editor.get_by_label("Day name",exact=True).fill("Pull")
        editor.get_by_role("button",name="Add exercise").click()
        editor.get_by_label("Exercise name").fill("Cable row")
        editor.get_by_role("button",name="Save and use plan").click()
        expect(p.locator(".week-line").first).to_contain_text("Push")
        p.reload()
        self.assertEqual(p.evaluate("dayRoutine(0,1)[0][0]"),old)
        self.assertEqual(p.evaluate("S.logs['1-0'].sets19_0"),[{"w":65,"r":8}])
        self.assertEqual(p.evaluate("[dayRoutine(0,2)[0][1],dayRoutine(3,3)[0][0],dayRoutine(6,2).length]"),["4 × 8","Cable row",0])
        p.get_by_role("button",name="Create workout plan").click()
        editor.get_by_text("Use a saved plan",exact=True).click()
        editor.get_by_label("Start from a saved plan").select_option(label="Capsule strength")
        expect(editor.get_by_label("Exercise name")).to_have_value("Incline press")

    def test_named_plan_assignments_and_logged_sets(self):
        self.open("training")
        p=self.page
        p.evaluate("S.week=1;S.day=0;log().water=1;save();render()")
        p.get_by_role("button",name="Create workout plan",exact=True).click()
        form=p.locator(".custom-plan-form")
        form.get_by_label("Plan name",exact=True).fill("Home dumbbells")
        form.get_by_label("Day name").fill("Push Monday")
        form.get_by_text("Choose exercises by focus and equipment").click()
        form.get_by_label("Training focus").select_option("Chest")
        form.get_by_label("Available equipment").select_option("Dumbbell")
        form.get_by_role("button",name="Dumbbell Floor press",exact=True).click()
        form.get_by_label("Plan day").select_option("1")
        form.get_by_label("Day name").fill("Mobility Tuesday")
        form.locator(".plan-scheduling summary").click()
        form.get_by_label("Apply plan to").select_option("default")
        form.get_by_role("button",name="Save and use plan").click()
        expect(p.locator(".week-line").nth(1)).to_contain_text("Mobility Tuesday")
        p.evaluate("log().sets19_0=[{w:20,r:8}];save()")
        def assign(scope,plan,label=None):
            p.get_by_role("button",name=re.compile("^Workout plan ·")).click()
            dlg=p.get_by_role("dialog",name="Workout plans")
            dlg.get_by_label("Apply to",exact=True).select_option(scope)
            dlg.get_by_label("Workout plan",exact=True).select_option(label=plan)
            if label:dlg.get_by_label("Day name (optional)").fill(label)
            dlg.get_by_role("button",name="Apply plan",exact=True).click()
        assign("week","Original program")
        self.assertIsNone(p.evaluate("log().sets19_0??null"))
        assign("day","Home dumbbells","Monday at home")
        p.reload()
        self.assertEqual(p.evaluate("[dayName(0),dayRoutine(0)[0][0],log().sets19_0[0].w,log().water]"),
                         ["Monday at home","Dumbbell Floor press",20,1])
        self.assertEqual(p.evaluate("dayName(1,2)"),"Mobility Tuesday")
        self.capture("named-training-week")

    def test_delete_scheduled_plan_copy_keeps_history_and_other_plans(self):
        p=self.page
        p.clock.set_system_time("2026-12-08T12:00:00")
        self.open("training/week")
        p.evaluate("""S.week=2;S.day=1;S.startDate='2026-11-30';
            const make=name=>({name,r:days.map(()=>[['Row','2 × 8','']]),n:days.map(()=>'Pull')});
            S.trainingPlans32={plans:{first:make('Garage'),copy:make('Garage · Copy')},defaultId:'first',
                periods:[{week:2,value:'copy'}],weeks:{1:'copy',5:'first'},days:{'2-1':'copy','2-5':'first'},
                labels:{'2-1':'Tuesday pull','2-5':'Legs'}};
            S.logs={'1-0':{done0:true,sets19_0:[{w:70,r:8}]},'2-1':{water:1.5,sets19_0:[{w:55,r:6}]}};
            save();render()""")
        def picker():
            p.get_by_role("button",name=re.compile("^Workout plan ·")).click()
            return p.get_by_role("dialog",name="Workout plans")
        dialog=picker()
        select=dialog.get_by_label("Workout plan",exact=True)
        select.select_option("copy")
        remove=dialog.get_by_role("button",name="Delete selected plan")
        p.once("dialog",lambda d:d.dismiss())
        remove.click()
        self.assertEqual(p.evaluate("scheduledPlanId(2,1)"),"copy")
        p.once("dialog",lambda d:d.accept())
        remove.click()
        expect(select.locator("option")).to_have_count(2)
        select.select_option("program")
        expect(remove).to_be_hidden()
        dialog.get_by_role("button",name="Close",exact=True).click()
        p.reload()
        self.assertEqual(p.evaluate("[scheduledPlanId(1,0),scheduledPlanId(2,1),scheduledPlanId(5,0)]"),["first"]*3)
        self.assertEqual(p.evaluate("Object.keys(S.trainingPlans32.plans)"),["first"])
        self.assertEqual(p.evaluate("S.trainingPlans32.labels"),{'2-5':'Legs'})
        self.assertEqual(p.evaluate("[lifetimeRewards().xp,S.logs['2-1'].water]"),[100,1.5])
        p.get_by_role("button",name="Workout history").click()
        hist=p.get_by_role("dialog",name="Workout history")
        for label,reps in [("Week 1","70 lb × 8 reps"),("Partial workout","55 lb × 6 reps")]:
            entry=hist.locator("details").filter(has_text=label)
            entry.locator("summary").click()
            expect(entry).to_contain_text("Garage · Copy")
            expect(entry).to_contain_text(reps)
        hist.get_by_role("button",name="Close").click()
        dialog=picker()
        select.select_option("first")
        p.once("dialog",lambda d:d.accept())
        remove.click()
        self.assertEqual(p.evaluate("scheduledPlanId(2,1)"),"program")
        expect(select.locator("option")).to_have_count(1)
        expect(remove).to_be_hidden()

    def test_deleted_legacy_plan_stays_deleted_after_another_import(self):
        p=self.page
        self.open("training/week")
        p.evaluate("S.templates11=[{name:'Home',values:['Pull','Row | 3 × 8']},{name:'Gym',values:[]}];save();render()")
        p.get_by_role("button",name=re.compile("^Workout plan ·")).click()
        dialog=p.get_by_role("dialog",name="Workout plans")
        select=dialog.get_by_label("Workout plan",exact=True)
        select.select_option('template-0')
        p.once("dialog",lambda d:d.accept())
        dialog.get_by_role("button",name="Delete selected plan").click()
        p.evaluate("S.templates11.push({name:'Another',values:[]});save()")
        p.reload()
        p.get_by_role("button",name=re.compile("^Workout plan ·")).click()
        self.assertEqual(select.locator("option").all_text_contents(),["Gym","Another","Original program"])
        self.assertEqual(select.locator("option").evaluate_all("a=>a.map(x=>x.value)"),["template-1","template-2","program"])
        self.assertNotIn("Home",p.evaluate("workoutTemplateOptions()"))

    def test_switch_legacy_plan_and_edit_current_week(self):
        self.open("training")
        p=self.page
        p.evaluate("""S.week=1;S.day=0;S.templates11=[{name:'Garage',values:['Pull','Cable row | 3 × 8 | 40 lb']}];save();render()""")
        p.get_by_role("button",name=re.compile("^Workout plan ·")).click()
        dialog=p.get_by_role("dialog",name="Workout plans")
        dialog.get_by_label("Workout plan",exact=True).select_option(label="Garage")
        dialog.get_by_label("Apply to").select_option("default")
        dialog.get_by_role("button",name="Apply plan").click()
        p.get_by_role("button",name=re.compile("^Workout plan · Garage")).click()
        dialog.get_by_role("button",name="Edit current plan").click()
        form=p.locator(".custom-plan-form")
        expect(form.get_by_label("Exercise name")).to_have_value("Cable row")
        p.evaluate("Object.assign(log(),{done0:true,sets19_0:[{w:50,r:8}]});save()")
        original_plan=p.evaluate("scheduledPlanId(1,0)")
        form.get_by_label("Day name",exact=True).fill("Heavy pull")
        form.locator(".plan-scheduling summary").click()
        form.get_by_label("Apply plan to").select_option("week")
        form.get_by_role("button",name="Save and use plan").click()
        self.assertEqual(p.evaluate("[dayName(0,1),dayName(0,2)]"),["Heavy pull","Pull"])
        p.reload();self.assertEqual(p.evaluate("dayRoutine(0,1)[0][2]"),"40 lb")
        self.assertEqual(p.evaluate("scheduledPlanId(1,0)"),original_plan)
        self.assertEqual(p.evaluate("[S.logs['1-0'].done0,S.logs['1-0'].sets19_0[0].w,lifetimeRewards().xp]"),[True,50,100])

    def test_remove_quick_amount_and_undo(self):
        self.open()
        p=self.page
        tile=p.get_by_role("button",name="Track protein",exact=True)
        p.evaluate("log().customFoods=[{id:'meal',name:'Lunch',p:20,c:100,f:1,carb:1,fat:1}];log().custom_meal=true;save();render()")
        tile.click();p.get_by_label("Amount to add").fill("12.5");p.get_by_role("button",name="Save entry").click()
        tile.click();p.get_by_label("Amount to add").fill("20");expect(p.get_by_role("button",name="Remove amount")).to_be_disabled()
        p.get_by_label("Amount to add").fill("2.5");p.get_by_role("button",name="Remove amount").click()
        expect(tile).to_contain_text("30 g")
        tile.click();p.get_by_role("button",name="Undo last entry").click()
        expect(tile).to_contain_text("32.5 g")
        tile.click();p.get_by_role("button",name="Undo last entry").click()
        p.reload();expect(tile).to_contain_text("20 g")

    def test_restaurant_meal_consumed_nutrients(self):
        self.open("nutrition")
        p=self.page
        p.evaluate("S.trackedNutrients=['sodium'];save();render()")
        p.get_by_role("button",name="Custom meal",exact=True).click()
        p.get_by_role("button",name="Browse restaurant menu").click()
        scan=p.locator(".food-scanner")
        scan.locator("[data-restaurant]").select_option("Yard House")
        scan.locator("[data-menu-search]").fill("Poke Nachos")
        scan.locator("[data-results] button").filter(has_text="2026").first.click()
        scan.get_by_role("button",name="Custom amount").click()
        scan.locator("[data-grams19]").fill("0.5")
        scan.get_by_role("button",name="Use this portion in meal").click()
        p.get_by_role("dialog",name="Custom meal").get_by_role("button",name="Add to plan").click()
        plan=p.evaluate("currentPlans201().at(-1)")
        self.assertEqual(plan["extraNutrition"]["sodium"],585)
        self.assertEqual(p.evaluate("dailyExtraNutrients().length"),0)
        p.get_by_role("button",name="Log as eaten").last.click()
        self.assertEqual(p.evaluate("dailyExtraNutrients().map(x=>x.sodium)"),[585])
        p.locator(".rb-tabs").get_by_role("button",name="Consumed",exact=True).click()
        panel=p.locator('[data-card="Nutrient trackers"]')
        panel.locator("summary").click()
        expect(panel).to_contain_text("Yard House · Poke Nachos")
        expect(panel).to_contain_text("585 mg")
        self.capture("consumed-meal-nutrients")

    def test_ingredient_portions_nutrients_and_groceries(self):
        p=self.page
        self.open("nutrition")
        meal=p.evaluate("""() => recipesFor201().find(r=>r.name.toLowerCase()==='steak and potatoes')?.name""")
        self.assertTrue(meal)
        p.evaluate("""() => {const r=recipesFor201().find(r=>r.name.toLowerCase()==='steak and potatoes');
          const plan=createPlan201(r,S.day,1);S.weekPlans201={[S.week]:[plan]};save();render()}""")
        p.get_by_role("button",name="Change "+meal,exact=True).click()
        p.get_by_role("button",name="Edit ingredients & portions").click()
        scanner=p.locator(".food-scanner")
        scanner.get_by_role("button",name="Edit",exact=True).first.click()
        scanner.get_by_label("Steak cut (cooked weight)").select_option(label="Ribeye")
        scanner.get_by_label("Serving ounces").fill("8")
        scanner.get_by_role("button",name="Save ingredient").click()
        scanner.get_by_role("button",name="Review plate").click()
        calories=float(scanner.locator('[name=c]').input_value())
        self.assertGreater(calories,300)
        scanner.get_by_role("button",name="Use this portion in meal").click()
        p.get_by_role("button",name="Save to plan",exact=True).click()
        plan=p.evaluate("currentPlans201()[0]")
        self.assertEqual(plan["nutrition"][0],calories)
        self.assertAlmostEqual(plan["parts"][0]["amount"],226.796,places=2)
        p.get_by_role("button",name="Log as eaten").click()
        result=p.evaluate("""() => {const plan=currentPlans201()[0], food=log().customFoods.find(f=>f.id==='plan_'+plan.id);
          S.trackedNutrients=['sodium'];const sodium=dailyExtraNutrients().reduce((n,f)=>n+(f.sodium||0),0);
          const rib=plan.parts[0];S.pantry201={'ribeye|oz':{name:'Ribeye',amount:4,unit:'oz'}};
          const need=required201([plan,{...plan,servings:2}]).find(p=>p.name==='Ribeye');
          return [food.c,sodium,need.amount-stock201(need)];}""")
        self.assertEqual(result[0],calories)
        self.assertGreater(result[1],0)
        self.assertAlmostEqual(result[2],20*28.349523125,places=2)

    def test_plate_cut_ounces_and_multiple_foods(self):
        p=self.page
        self.open("nutrition")
        p.evaluate("""() => {
          const r=recipesFor201().find(r=>r.name.toLowerCase()==='steak and potatoes');
          S.weekPlans201={[S.week]:[createPlan201(r,S.day,1)]};save();render();
        }""")
        p.get_by_role("button",name=re.compile("Change Steak and potatoes",re.I)).first.click()
        p.get_by_role("button",name="Edit ingredients & portions").click()
        d=p.locator(".food-scanner")
        rows=d.locator("[data-plate-list] > div")
        cut=rows.nth(0).locator("select").first
        for label in ["T-bone steak","New York strip","Filet mignon","Porterhouse"]:
            cut.select_option(label=label)
        rows.nth(0).get_by_label("Unit for ingredient").select_option("oz")
        rows.nth(0).get_by_label("Amount for ingredient").fill("8.5")
        rows.nth(1).locator("select").first.select_option(label="Mashed potatoes")
        rows.nth(1).get_by_label("Amount for ingredient").fill("125")
        d.get_by_label("Add a common ingredient").select_option(label="Chicken thigh")
        rows.last.get_by_label("Amount for ingredient").fill("3")
        review=d.get_by_role("button",name="Review plate")
        review.click()
        d.get_by_role("button",name="Edit plate").click()
        rows.nth(0).get_by_label("Amount for ingredient").fill("")
        expect(review).to_be_disabled()
        expect(d.get_by_role("button",name="Use this portion in meal")).to_be_hidden()
        rows.nth(0).get_by_label("Amount for ingredient").fill("8.5")
        self.capture("meal-cuts-and-ounces")
        review.click()
        macros=[float(d.locator('[name="'+k+'"]').input_value()) for k in ["c","p","f","carb","fat"]]
        d.get_by_role("button",name="Use this portion in meal").click()
        p.get_by_role("button",name="Save to plan",exact=True).click()
        plan=p.evaluate("currentPlans201()[0]")
        self.assertEqual(plan["nutrition"],macros)
        self.assertEqual([x["name"] for x in plan["parts"]],["Porterhouse","Mashed potatoes","Butter","Chicken thigh"])
        self.assertAlmostEqual(plan["parts"][0]["amount"],8.5*28.349523125)
        self.assertAlmostEqual(plan["parts"][1]["amount"],125)
        self.assertAlmostEqual(plan["parts"][3]["amount"],3*28.349523125)
        expected=sum(row["source"]["per100g"]["p"]*row["amount"]/100 for row in plan["parts"])
        self.assertAlmostEqual(macros[1],expected,delta=.2)
        self.assertEqual(p.evaluate("dailyExtraNutrients().length"),0)
        p.get_by_role("button",name="Log as eaten").click()
        p.reload()
        values=p.evaluate("""() => {const f=dailyExtraNutrients()[0];return [f.c,f.p,f.sodium,f.satFat,f.sugar]}""")
        self.assertEqual(values[:2],macros[:2])
        for i,key in enumerate(["sodium","satFat","sugar"]):
            self.assertAlmostEqual(values[i+2],plan["extraNutrition"][key])
        p.get_by_role("button",name=re.compile("Change Steak and potatoes",re.I)).first.click()
        p.get_by_role("button",name="Remove from food log").click()
        self.assertEqual(p.evaluate("dailyExtraNutrients().length"),0)

    def test_mixed_plate_keeps_reported_nutrients_and_zero(self):
        self.open("nutrition")
        self.page.evaluate("""() => {
          scan19({mode:'ingredients',recipe:{name:'Turkey and house sauce',parts201:[
            {name:'Turkey breast',amount:100,unit:'g'},
            {name:'House sauce',amount:1,unit:'servings',source:{name:'House sauce',
              basis:'serving',source:'Your label',perServing:{c:10,sodium:25,sugar:0}}}
          ]}});
        }""")
        d=self.page.locator(".food-scanner")
        d.get_by_role("button",name="Review plate").click()
        d.get_by_text("Nutrients per portion",exact=True).click()
        values=d.locator("[data-tracker-values]")
        expect(values).to_contain_text("492 mg")
        expect(values).to_contain_text("≥ 0.59 g")
        d.get_by_role("button",name="Log plate").click()
        self.page.reload()
        totals=self.page.evaluate("""() => {const rows=dailyExtraNutrients();
          return ['sodium','sugar','satFat'].map(key=>nutrientTotal(rows,key));}""")
        self.assertEqual(totals,["492 mg","0 g","≥ 0.59 g · 1 partial"])

    def test_checked_in_drinks_update_nutrients_automatically(self):
        self.open("nutrition")
        p=self.page
        p.evaluate("""() => {
          S.trackedNutrients=['caffeine','sodium','satFat','alcohol'];
          const l=log();l.customFoods=[
            {id:'coke',name:'Coca-Cola',portion:'1 serving · 12 US fl oz · whole package',
             scannerSource:{id:2678649,ml:355},sodium:46.15,fat:0},
            {id:'pepsi',name:'Pepsi · Cola',portion:'1 serving · 12.2 US fl oz',
             scannerSource:{ml:360},sodium:28.8,fat:0}];
          l.custom_coke=true;l.custom_pepsi=true;save();render();
        }""")
        totals=p.locator('.consumed-nutrient')
        expect(totals.nth(0)).to_contain_text('72.54 mg')
        expect(totals.nth(1)).to_contain_text('74.95 mg')
        expect(totals.nth(2)).to_contain_text('0 g')
        expect(totals.nth(3)).to_contain_text('0 g')
        totals.first.locator('summary').click()
        self.capture('logger-nutrients')
        p.evaluate("""() => {log().custom_pepsi=false;save();render();}""")
        expect(totals.first).to_contain_text('34 mg')
        p.reload()
        expect(totals.first).to_contain_text('34 mg')
        recipe=p.evaluate("""() => {
          const coke=productLibrary.search('Caffeine Free Coca-Cola')[0],
            drink={name:'House lunch',parts201:[{name:coke.name,source:coke,unit:'ml',amount:355},
            {name:'Turkey breast',unit:'g',amount:100}]};
          const plan=createPlan201(drink,S.day,2);logPlan201(plan);logPlan201(plan);
          return dailyExtraNutrients().filter(x=>x.name==='House lunch').map(x=>[x.caffeine,x.sodium,x.alcohol]);
        }""")
        self.assertEqual(len(recipe),1)
        self.assertEqual(recipe[0][0],0)
        self.assertGreater(recipe[0][1],80)
        self.assertEqual(recipe[0][2],0)

    def test_condiment_servings_photos_and_plate_log(self):
        self.open("nutrition")
        p=self.page
        p.evaluate("""() => { S.trackedNutrients=['sodium','sugar','satFat'];scan19({mode:'search'}); }""")
        d=p.locator('.food-scanner')
        d.get_by_role('button',name='Sauces & condiments',exact=True).click()
        results=d.locator('[data-results]')
        expect(results.get_by_role('button')).to_have_count(24)
        ketchup=results.get_by_role('button',name='Heinz Tomato Ketchup',exact=True)
        expect(ketchup.locator('img')).to_have_attribute('src','meal-art/product-heinz-tomato-ketchup.webp')
        self.assertEqual(ketchup.locator('img').evaluate("img=>getComputedStyle(img).objectFit"),'contain')
        self.capture("sauces-and-condiments")
        ketchup.click()
        expect(d.locator('[data-selected-portion]')).to_contain_text("17 g")
        d.get_by_role('button',name='Custom amount').click()
        d.get_by_label('Serving unit').select_option('servings')
        d.locator('[data-grams19]').fill('0.5')
        expect(d.locator('[name=sodium]')).to_have_value('79.99')
        d.get_by_role('button',name='Add to meal',exact=True).click()
        d.get_by_role('button',name='Sauces & condiments',exact=True).click()
        results.get_by_role('button',name='Kikkoman Soy Sauce',exact=True).click()
        expect(d.locator('[data-selected-portion]')).to_contain_text('15 ml')
        expect(d.locator('[data-selected-portion]')).to_contain_text('1 tbsp')
        d.get_by_role('button',name='Add ingredient',exact=True).click()
        d.get_by_role('button',name='Review plate').click()
        expect(d.locator('[name=sodium]')).to_have_value('969.94')
        d.get_by_role('button',name='Log plate',exact=True).click()
        p.wait_for_selector('.food-scanner',state='detached')
        p.reload()
        result=p.evaluate("dailyExtraNutrients().map(f=>[f.sodium,f.sugar,f.p,f.parts201.length])")
        self.assertEqual(result,[[969.94,3,2,2]])

    def test_drink_shortcuts_match_beverage_identity(self):
        self.open("nutrition")
        p=self.page
        foods=["Coffee, brewed, prepared with tap water", "Energy Drink with carbonated water",
               "Water, tap", "Hard seltzer made with sparkling water", "Root beer", "Beer, lager",
               "Starbucks espresso", "Carbonated water"]
        sample=[{"id":"fixture-"+str(i),"name":name,"group":"drink","basis":"ml",
                 "servingMl":250,"per100g":{"c":0}} for i,name in enumerate(foods)]
        p.route("**/api/foods?*",lambda route:route.fulfill(json={"foods":sample}))
        p.evaluate("scan19({mode:'drinks'})")
        d=p.locator(".food-scanner")
        results=d.locator('[data-results]')
        def browse(label,yes,no):
            d.locator('[data-drink-choices]').get_by_role("button",name=label,exact=True).click()
            for title in yes:
                expect(results.get_by_role("button",name=title,exact=True)).not_to_have_count(0)
            for title in no:
                expect(results.get_by_role("button",name=title,exact=True)).to_have_count(0)
        browse("Water",[foods[2],foods[7]],[*foods[:2],foods[3],"White Claw Mango",foods[6]])
        browse("Beer",[foods[5],"Heineken Original"],[foods[4],"A&W Root Beer"])
        browse("Hard seltzer",["White Claw Mango",foods[3]],[foods[2]])
        browse("Soda",["A&W Root Beer",foods[4]],[foods[5]])
        browse("Energy drink",["Red Bull Original",foods[1]],[foods[0],foods[6]])
        browse("Coffee",[foods[0],foods[6]],[foods[1],foods[2]])
        espresso=results.get_by_role("button",name=re.compile(r"Starbucks · Espresso",re.I)).first
        if not espresso.count():
            results.get_by_role("button",name="Show more drinks").click()
        espresso.scroll_into_view_if_needed()
        expect(espresso).to_be_visible()
        self.capture("coffee-category")

    def test_official_burger_king_photos(self):
        self.open("nutrition")
        p=self.page
        names=["Original Chicken Sandwich","Whopper with cheese","Double Whopper Sandwich",
               "Big Fish Sandwich","Crispy Chicken Jr"]
        matches=p.evaluate("""async names=>Promise.all(names.map(async title=>{
            const image=nexusMealPicture({name:'Burger King · '+title});
            document.body.append(image);
            await image.decode();
            const data=[image.getAttribute('src'),getComputedStyle(image).objectFit];
            image.remove();return data;
        }))""",names)
        self.assertEqual(len({m[0] for m in matches}),len(names))
        for src,fit in matches:
            self.assertRegex(src,r"^meal-art/menu-photo-[a-f0-9]+\.webp$")
            self.assertEqual(fit,"contain")
        p.evaluate("scan19({mode:'restaurants'})")
        d=p.locator(".food-scanner")
        d.locator("[data-restaurant]").select_option(label="Burger King",timeout=45000)
        d.locator("[data-menu-search]").fill("whopper")
        entries=d.locator("[data-results] button")
        expect(entries.first).to_contain_text("Whopper",ignore_case=True)
        photo=d.locator("[data-results] img[src*='menu-photo-']").first
        photo.scroll_into_view_if_needed()
        expect(photo).to_be_visible()
        self.capture("burger-king-photos")

    def test_branded_photos_match_item_and_fit(self):
        self.open('nutrition')
        result=self.page.evaluate("""async() => {
          const foods=['McDonald’s · McDouble','Culver’s · ButterBurger Cheese, Double',
            'Chick-fil-A · Grilled Chicken Sandwich','White Claw Mango','Celsius Sparkling Orange',
            'Ocean Spray Cran-Grape','Diet Coke','Chili’s · Corona Extra, 12 fl oz'];
          return Promise.all(foods.map(async name=>{
            const img=window.nexusMealPicture({name});document.body.append(img);
            await img.decode();const data=[img.getAttribute('src'),getComputedStyle(img).objectFit];
            img.remove();return data;
          }));
        }""")
        self.assertEqual([r[1] for r in result],['contain']*8)
        self.assertEqual([r[0] for r in result],['meal-art/product-'+s+'.webp' for s in [
            'mcd-mcdouble','culvers-cheese-double','cfa-grilled-chicken-sandwich','white-claw-mango',
            'celsius-sparkling-orange','ocean-spray-cran-grape','diet-coke','beer-corona-extra']])
        self.assertIsNone(self.page.evaluate("productLibrary.picture({name:'Plain burger'})"))
        self.assertIsNone(self.page.evaluate("productLibrary.picture({name:'Chili’s · Corona Extra Margarita'})"))

    def test_drink_library_and_automatic_meal_checkin(self):
        self.open("nutrition")
        p=self.page
        p.route("**/api/foods?*",lambda r:r.fulfill(json={"foods":[],"total":0}))
        p.evaluate("() => {S.trackedNutrients=['caffeine','sugar','sodium'];scan19({mode:'drinks'});}")
        d=p.locator('.food-scanner')
        d.get_by_role('button',name='Energy drink',exact=True).click()
        expect(d.get_by_role('button',name='Red Bull Original',exact=True)).to_be_visible()
        expect(d.get_by_role('button',name='Celsius Sparkling Orange',exact=True)).to_be_visible()
        self.capture('soda-energy-library')
        d.get_by_role('button',name='Soda',exact=True).click()
        cola=d.get_by_role('button',name='Coca-Cola Original',exact=True)
        expect(cola.locator('img')).to_have_attribute('src','meal-art/product-coke.webp')
        cola.click()
        expect(d.locator('[name=caffeine]')).to_have_value('34')
        d.get_by_role('button',name='Log portion').click()
        p.wait_for_selector('.food-scanner',state='detached')
        expect(p.locator('.consumed-nutrient').first).to_contain_text('34 mg')
        self.assertGreater(p.evaluate("dailyExtraNutrients()[0].sugar"),38)
        self.assertEqual(p.evaluate("dailyExtraNutrients()[0].satFat"),0)

    def test_barcode_product_first_save_and_offline_rescan(self):
        self.open("nutrition")
        p=self.page
        code='012345678905'
        lookups=[]
        # The scanner treats an unsuccessful product request as an unlisted code.
        p.route("**/api/barcode/*",lambda route:(lookups.append(route.request.url),
            route.fulfill(status=404,content_type="application/json",body='{"error":"Unknown product"}')))
        def scan(digits):
            p.evaluate("scan19({mode:'barcode'})")
            d=p.locator('.food-scanner')
            d.get_by_label('Packaged food barcode').fill(digits)
            d.get_by_role('button',name='Look up barcode').click()
            return d
        d=scan(code)
        d.get_by_role('button',name='Add product to library',exact=True).click()
        d.get_by_label('Food name on label').fill('Test citrus can')
        d.get_by_label('Serving unit').select_option('ml')
        d.locator('[data-grams19]').fill('250')
        for nutrient,value in [('c','50'),('caffeine','70'),('sodium','25'),('sugar','12'),('alcohol','0')]:
            d.locator('[name='+nutrient+']').fill(value)
        d.locator('[data-label-photo]').set_input_files(ROOT/'tests/fixtures/doritos-flamin-hot-limon.jpg')
        d.get_by_role('button',name='Use this serving').click()
        d.get_by_role('button',name='Save product to library').click()
        expect(d.get_by_role('button',name='Saved in food library')).to_be_disabled()
        self.assertEqual(p.evaluate("dailyExtraNutrients().length"),0)
        self.assertTrue(p.evaluate("async()=>!!await foodPhotoStore201('readonly',s=>s.get(S.library11.at(-1).foodPhoto201))"))
        self.capture('barcode-library')
        p.reload()
        d=scan('0'+code)
        expect(d.locator('[data-food-title]')).to_have_text('Test citrus can')
        d.get_by_role('button',name='Custom amount').click()
        d.get_by_label('Serving unit').select_option('ml')
        d.locator('[data-grams19]').fill('125')
        d.get_by_role('button',name='Log portion').click()
        p.wait_for_selector('.food-scanner',state='detached')
        self.assertEqual(len(lookups),1)
        self.assertEqual(p.evaluate("S.library11.filter(x=>x.barcode==='012345678905').length"),1)
        self.assertEqual(p.evaluate("dailyExtraNutrients().map(f=>[f.caffeine,f.sodium,f.sugar,f.alcohol])"),[[35,12.5,6,0]])
        self.errors[:]=[e for e in self.errors if not e.startswith('404 '+self.url+'api/barcode/')]

    def test_food_photo_with_scanned_label_and_saved_library(self):
        self.open('nutrition')
        p=self.page
        p.route("**/api/foods?*",lambda r:r.fulfill(json={'foods':[]}))
        p.route("**/api/nutrition-label",lambda r:r.fulfill(json={'blocks':[{'x':40,'y':10,'h':14,'text':'Calories 125'}]}))
        p.evaluate("scan19({mode:'label'})")
        d=p.locator('.food-scanner')
        d.get_by_text('Food photo (optional)',exact=True).click()
        camera=d.get_by_label('Take photo',exact=True)
        expect(camera).to_have_attribute('capture','environment')
        camera.set_input_files(ROOT/'r4-food0.jpg')
        expect(d.get_by_alt_text('Selected food photo')).to_be_visible()
        d.get_by_role('button',name='Remove selected photo').click()
        expect(d.get_by_alt_text('Selected food photo')).to_have_count(0)
        camera.set_input_files(ROOT/'r4-food1.jpg')
        d.get_by_label('Upload label photo').set_input_files(ROOT/'r4-food2.jpg')
        expect(d.locator('[name=c]')).to_have_value('125')
        d.get_by_label('Food name on label').fill('Photo library test')
        d.get_by_role('button',name='Save food to library').click()
        expect(d.locator('[data-save-status]')).to_contain_text('Saved')
        check=p.evaluate("""async()=>{const row=S.library11.at(-1);
          const pic=await foodPhotoStore201('readonly',s=>s.get(row.foodPhoto201));
          const source=await(await fetch('r4-food1.jpg')).blob();
          return [pic===await compactPhoto201(source,1100),row.foodPhoto201===row.scanProduct.foodPhoto201,dailyExtraNutrients().length];
        }""")
        self.assertEqual(check,[True,True,0])
        p.reload()
        p.evaluate("showLibrary17('food')")
        library=p.locator('.asc11-dialog').last
        library.locator('[data-search]').fill('Photo library test')
        image=library.get_by_alt_text('Saved photo of photo library test')
        expect(image).to_be_visible()
        expect(image).to_have_attribute('src',re.compile('^data:image/jpeg'))
        library.get_by_role('button',name='Close',exact=True).click()
        p.evaluate("scan19({mode:'label'})")
        d.get_by_label('Upload label photo').set_input_files(ROOT/'r4-food2.jpg')
        expect(d.locator('[name=c]')).to_have_value('125')
        d.get_by_label('Food name on label').fill('Food without picture')
        d.get_by_role('button',name='Save food to library').click()
        expect(d.locator('[data-save-status]')).to_contain_text('Saved')
        self.assertIsNone(p.evaluate("S.library11.at(-1).foodPhoto201"))

    def test_custom_meal_photo_carries_to_consumed_and_library(self):
        self.open('nutrition')
        p=self.page
        p.get_by_role('button',name='Custom meal',exact=True).click()
        d=p.get_by_role('dialog',name='Custom meal',exact=True)
        d.get_by_label('Meal name',exact=True).fill('Family rice bowl')
        d.get_by_label('Calories',exact=True).fill('210')
        d.get_by_text('Food photo (optional)',exact=True).click()
        d.get_by_label('Choose photo',exact=True).set_input_files(ROOT/'r4-food0.jpg')
        d.get_by_role('button',name='Log meal',exact=True).click()
        expect(d).to_have_count(0)
        p.reload()
        self.assertTrue(p.evaluate("""async()=>{const row=S.meals11.at(-1),logged=log().customFoods.at(-1);
          return row.foodPhoto201===logged.foodPhoto201 && !!await foodPhotoStore201('readonly',s=>s.get(row.foodPhoto201));}"""))

    def test_nutrition_label_save_search_and_consumed_portion(self):
        self.open("nutrition")
        p=self.page
        lines=[('Serving size 1 bar (40g)',10),('Calories',30),('180',30),
               ('Dietary Fiber 3g 11%',50),('Total Sugars 7g',70),('Sodium',90),('80 mg 3%',90),('Protein 4g',110)]
        blocks=[{'text':t,'x':200 if t in ('180','80 mg 3%') else 50,'y':y,'h':13} for t,y in lines]
        p.route("**/api/nutrition-label",lambda route:route.fulfill(json={'blocks':blocks}))
        p.route("**/api/foods?*",lambda route:route.fulfill(json={'foods':[]}))
        p.evaluate("scan19()")
        d=p.locator('.food-scanner')
        d.get_by_role('button',name='Nutrition label',exact=True).click()
        from PIL import Image
        image=io.BytesIO()
        Image.new('RGB',(320,480),'white').save(image,'PNG')
        d.get_by_label('Upload label photo').set_input_files({'name':'label.png','mimeType':'image/png','buffer':image.getvalue()})
        expect(d.locator('[name=sodium]')).to_have_value('80')
        expect(d.locator('[name=caffeine]')).to_have_value('')
        expect(d.locator('[name=c]')).to_have_value('180')
        expect(d.get_by_label('Serving size on label')).to_have_value('1 bar (40g)')
        d.get_by_label('Food name on label').fill('My homemade oat bar')
        d.locator('[name=sugar]').fill('8')
        d.get_by_role('button',name='Save food to library').click()
        expect(d.locator('[data-save-status]')).to_contain_text('Saved')
        self.assertEqual(p.evaluate("[S.library11.filter(f=>f.name==='My homemade oat bar').length, dailyExtraNutrients().length]"),[1,0])
        p.reload()
        p.evaluate("scan19({mode:'search'})")
        d.get_by_role('searchbox',name='Food name',exact=True).fill('My homemade oat')
        d.get_by_role('button',name='Search foods',exact=True).click()
        expect(d.locator('[data-food-title]')).to_have_text('My homemade oat bar')
        d.get_by_role('button',name='Custom amount').click()
        d.get_by_label('Serving unit').select_option('g')
        d.locator('[data-grams19]').fill('20')
        d.get_by_role('button',name='Log portion').click()
        p.wait_for_selector('.food-scanner',state='detached')
        self.assertEqual(p.evaluate('dailyExtraNutrients().map(x=>[x.c,x.p,x.f,x.sodium,x.sugar,x.caffeine])'),
                         [[90,2,1.5,40,4,None]])

    def test_nutrient_breakdown_includes_only_foods_with_amounts(self):
        self.open('nutrition')
        p=self.page
        p.evaluate("""() => {
          S.trackedNutrients=Object.keys(extraNutrients);
          const record=log(),rows=[
            {id:'label',name:'Smart food white chedar 1⅞ z bag',portion:'1 serving · 1package',sodium:370},
            {id:'drink',name:'House drink',caffeine:12,sugar:4,satFat:0},
            {id:'food',name:'Other food'},
            {id:'later',name:'Planned snack',alcohol:9}];
          record.customFoods=rows;rows.slice(0,3).forEach(row=>record['custom_'+row.id]=true);
          save();render();
        }""")
        p.reload()
        card=p.locator('[data-card="Nutrient trackers"]')
        expect(card).not_to_contain_text('unreported',ignore_case=True)
        expected={'Caffeine':('~12 mg',2),'Total sugar':('4 g',1),'Sodium':('370 mg',1),
                  'Saturated fat':('0 g',1),'Alcohol':('~0 g',1)}
        for label,(total,count) in expected.items():
            group=card.locator('details').filter(has=p.get_by_text(label,exact=True))
            expect(group.locator('summary strong')).to_have_text(total)
            expect(group.locator('p')).to_have_count(count)
        explicit=p.evaluate("""() => foodPortions.completeSource({name:'White cheddar popcorn',
          basis:'serving',perServing:{caffeine:8,alcohol:0,sodium:370}}).perServing""")
        self.assertEqual(explicit,{'caffeine':8,'alcohol':0,'sodium':370})
        self.assertIsNone(p.evaluate("""foodPortions.enrich({name:'White cheddar popcorn with espresso'}).caffeine"""))

    def test_two_column_label_selects_declared_package_and_preserves_missing_cells(self):
        self.open('nutrition')
        p=self.page
        # Cup first, package second. Every row slopes down to the right.
        blocks=[]
        for y,cells in enumerate([
            [(65,'Serving size'),(290,'1 package (53 g)')],
            [(155,'Per cup'),(310,'Per package')],
            [(60,'Calories'),(150,'70'),(300,'300')],
            [(60,'Total Carb.'),(150,'6g 2%'),(300,'28g 10%')],
            [(60,'Dietary Fiber'),(150,'<1g 2%'),(300,'3g 11%')],
            [(60,'Sodium'),(300,'370mg 16%')],
            [(60,'Protein'),(150,'1g'),(300,'5g')]]):
            for x,t in cells:
                blocks.append({'x':x,'y':y*30+x*.075,'text':t,'h':12,'w':max(22,len(t)*6),'slope':.075})
        p.route("**/api/nutrition-label",lambda r:r.fulfill(json={'blocks':blocks}))
        p.evaluate("scan19({mode:'label'})")
        from PIL import Image
        image=io.BytesIO()
        Image.new('RGB',(90,180),'white').save(image,'PNG')
        d=p.locator('.food-scanner')
        d.get_by_label('Upload label photo').set_input_files({'name':'two.png','mimeType':'image/png','buffer':image.getvalue()})
        expect(d.locator('[name=c]')).to_have_value('300')
        expect(d.locator('[name=carb]')).to_have_value('28')
        expect(d.get_by_label('Serving size on label')).to_have_value('1 package (53 g)')
        select=d.get_by_label('Amount column')
        select.select_option(label='Per cup')
        expect(d.locator('[name=c]')).to_have_value('70')
        expect(d.locator('[name=sodium]')).to_have_value('')
        expect(d.locator('[name=f]')).to_have_value('')
        expect(d.locator('[data-status]')).to_contain_text('Fiber <1 g')
        expect(d.get_by_label('Serving size on label')).to_have_value('1 cup')
        select.select_option(label='Per package')
        expect(d.locator('[name=sodium]')).to_have_value('370')
        expect(d.locator('[name=f]')).to_have_value('3')

    def test_legacy_packaged_nutrients_and_saved_per_serving_label(self):
        self.open('nutrition')
        result=self.page.evaluate("""() => {
          const rows=[
            {id:'a',name:'Gatorade Thirst Quencher Cool Blue Sports Drink 20 Fluid Ounce Plastic Bottle',scannerSource:{id:1458977,ml:600},sodium:264},
            {id:'b',name:'Clif Bar · Crunchy Peanut Butter Energy Bar',scannerSource:{grams:68},sodium:229.84},
            {id:'c',name:'Mtn Dew Soda 12 Fluid Ounce Can',barcode:'00012000000850',scannerSource:{ml:360},sodium:61.2},
            {id:'d',name:'Triple pepperoni',portion:'1 × 1',c:282},
            {id:'e',name:'House stew',portion:'2 servings'},
            {id:'f',name:'Unknown item',portion:'1',c:300}];
          S.library11=[{name:'House stew',scanProduct:{id:'stew',name:'House stew',labelScan:true,basis:'serving',perServing:{sodium:35,caffeine:0}}}];
          const data=log();data.customFoods=rows;rows.forEach(row=>data['custom_'+row.id]=true);
          return dailyExtraNutrients().map(x=>[x.caffeine,x.sodium,x.alcohol]);
        }""")
        self.assertEqual(result,[[0,264,0],[0,229.84,0],[54,61.2,0],[0,620,0],[0,70,None],[None,None,None]])

    def test_step_goal_uses_size_goal_and_todays_steps(self):
        p=self.page
        p.add_init_script("window.ChamberNative={phoneSteps:()=>JSON.stringify({today:2100,total:40000,supported:true,enabled:true})}")
        self.open()
        def target(height,weight,goals):
            p.evaluate("([height,weight,goals])=>{S.profile14={height,weight,goals};save();render()}",[height,weight,goals])
            return p.get_by_role('progressbar',name='Daily step goal').evaluate('e=>[e.value,e.max]')
        basic=target(175,165,['Maintenance'])
        self.assertEqual(basic,[2100,7500])
        self.assertGreater(target(175,165,['Fat loss'])[1],basic[1])
        self.assertLess(target(195,165,['Maintenance'])[1],basic[1])
        target_after_size=target(175,200,['Maintenance'])[1]
        self.assertLess(target_after_size,basic[1])
        self.main_tab('Training')
        track=p.get_by_role('progressbar',name='Daily step goal')
        self.assertEqual(track.evaluate('e=>e.value'),2100)
        p.locator('.cardio-glance').first.click()
        change=p.get_by_role('button',name='Change step goal')
        change.click()
        goal=p.get_by_role('dialog',name='Daily step goal')
        for value in (14000,1500):
            goal.get_by_label('Daily steps',exact=True).fill(str(value))
            goal.get_by_role('button',name='Save step goal').click()
            self.assertEqual(track.evaluate('e=>e.max'),value)
            change.click()
        goal.get_by_role('button',name='Close').click()
        p.reload()
        self.assertEqual(track.evaluate('e=>e.max'),1500)
        self.main_tab('Home')
        p.locator('.cardio-home-button').click()
        change.click()
        goal.get_by_role('button',name='Use calculated goal').click()
        self.assertEqual(track.evaluate('e=>e.max'),target_after_size)


    def test_daily_nutrients_from_consumed_servings(self):
        self.open("nutrition")
        results=self.page.evaluate("""() => {
          const slot=trackerSlots().find(s=>s[1]==='breakfastChoice'),l=log();
          l[slot[1]]=slot[4];l[slot[2]]=true;
          const first=dailyExtraNutrients().find(f=>f.name===slot[3][0][0]);
          l.labelNutrients={[slot[2]]:{sodium:0}};
          l.customFoods=[{id:'coffee',name:'Coffee',portion:'8 fl oz'},{id:'later',name:'Coffee',portion:'16 fl oz'}];
          l.custom_coffee=true;S.trackedNutrients=['sodium','caffeine'];
          const rows=dailyExtraNutrients();
          return [first.sodium,rows.map(f=>[f.name,f.sodium,f.caffeine]),nutrientTotal(rows,'caffeine')];
        }""")
        self.assertGreater(results[0],0)
        self.assertEqual(len(results[1]),2)
        self.assertEqual(results[1][0][1],0)
        self.assertGreater(results[1][1][2],30)
        self.assertNotIn('unreported',results[2])

    def test_filter_meal_suggestions_by_multiple_nutrients(self):
        p=self.page;self.open("nutrition")
        p.locator(".rb-foodrow").first.click()
        box=p.locator(".meal-picker")
        box.get_by_text("Search by nutrition",exact=True).click()
        box.get_by_label("Protein (g)").fill("25")
        box.get_by_label("Fiber (g)").fill("5")
        options=p.get_by_label("Meal choice",exact=True).locator("option").all_text_contents()
        self.assertTrue(options)
        import re
        for text in options:
            self.assertGreaterEqual(float(re.search(r"([\d.]+) g protein",text)[1]),25)
            self.assertGreaterEqual(float(re.search(r"([\d.]+) g fiber",text)[1]),5)
        box.get_by_label("Protein (g)").fill("9999")
        expect(p.get_by_label("Meal choice",exact=True)).to_contain_text("No meals meet")

    def test_burned_calorie_entries_add_to_workouts_and_survive_reload(self):
        p=self.page
        p.clock.install(time="2026-12-07T12:00:00")
        self.open("training/cardio")
        p.evaluate("""() => {const start=Date.now()-60*60000;S.cardioSessions=[
          {id:'a',source:'manual',name:'Walking',minutes:10,start,calories:70},
          {id:'b',source:'manual',name:'Cycling',minutes:10,start,calories:30}];save();render()}""")
        p.get_by_role("button",name="Add burned calories",exact=True).click()
        dialog=p.get_by_role("dialog",name="Add burned calories")
        expect(dialog).to_contain_text("Burned today · 100 cal")
        for amount,total in [(100,200),(50,250)]:
            dialog.get_by_label("Calories to add").fill(str(amount))
            dialog.get_by_role("button",name="Add calories",exact=True).click()
            expect(dialog).to_contain_text(f"Burned today · {total} cal")
            expect(dialog.get_by_label("Calories to add")).to_have_value("")
        dialog.get_by_role("button",name="Close",exact=True).click()
        p.reload()
        self.main_tab("Home")
        expect(p.locator('[data-card="Activity today"]')).to_contain_text("250")
        p.locator('[data-card="Activity today"] button').click()
        p.get_by_role("button",name="Add burned calories",exact=True).click()
        dialog.get_by_role("button",name="Remove",exact=True).first.click()
        expect(dialog).to_contain_text("Burned today · 200 cal")
        if dest:=os.getenv("NEXUS_SCREENSHOTS"):
            dialog.screenshot(path=Path(dest)/"add-burned-calories.png")
        dialog.get_by_role("button",name="Close",exact=True).click()
        p.clock.fast_forward(86400000)
        p.reload()
        p.get_by_role("button",name="Add burned calories",exact=True).click()
        expect(dialog).to_contain_text("Burned today · 0 cal")

    def test_training_checkoff_keeps_scroll_and_live_values(self):
        p=self.page
        p.clock.install(time="2026-12-07T12:00:00")
        self.open("training")
        p.evaluate("""() => {
          S.startDate='2026-11-30';S.week=2;S.day=0;S.profile14={...S.profile14,weight:160};
          const l=log();l.workout14=Array.from({length:14},(_,i)=>['Bench press '+(i+1),'3 × 10','65 lb']);
          for(let i=0;i<13;i++)markExerciseDone(l,i,true);
          save();render();
        }""")
        box=p.get_by_role("checkbox",name="Complete Bench press 14",exact=True)
        details=p.locator(".exercise-cardio-tracker details").first
        details.evaluate("el=>el.open=true")
        box.evaluate("""el=>{el.scrollIntoView({block:'center'});el.focus({preventScroll:true});window.originalCheck=el;}""")
        pos=p.evaluate("scrollY")
        self.assertGreater(pos,300)
        count=p.locator("[data-workout-count]")
        expect(count).to_have_text("13 / 14")
        meter=p.locator(".training-mission .meter-hit")
        xp=p.locator(".scene .power .power-values>b")
        calories=p.locator(".exercise-cardio-summary .cardio-glance-metric b").nth(1)
        before=(meter.get_attribute("title"),xp.inner_text(),calories.inner_text())
        for checked in [True,False]:
            box.set_checked(checked)
            p.clock.fast_forward(1700)
            self.assertTrue(p.evaluate("originalCheck.isConnected && document.activeElement===originalCheck"))
            self.assertAlmostEqual(pos,p.evaluate("scrollY"),delta=1)
            self.assertTrue(details.evaluate("el=>el.open"))
            expect(count).to_have_text("14 / 14" if checked else "13 / 14")
            current=(meter.get_attribute("title"),xp.inner_text(),calories.inner_text())
            if checked:
                self.assertIn("Workout 100%",current[0])
                self.assertEqual(int(current[1]),int(before[1])+100)
                self.assertGreater(float(current[2].strip('~')),float(before[2].strip('~')))
                self.capture("training-checkoff")
            else:
                self.assertEqual(current,before)
        p.reload()
        expect(box).not_to_be_checked()
        expect(count).to_have_text("13 / 14")

    def test_checked_workouts_update_cardio_without_doubling_timer(self):
        p=self.page
        p.clock.install(time="2026-12-07T12:00:00")
        self.open("training")
        p.evaluate("""S.startDate='2026-11-30';S.week=2;S.day=0;S.profile14={...S.profile14,weight:160};
          log().workout14=[['Dumbbell Bench press','3 × 10','15 lb'],['Dumbbell Fly','3 × 10',''],['Dumbbell Incline press','3 × 10','']];
          save();render()""")
        check=p.locator(".rb-exrow input[type=checkbox]")
        calories=p.locator(".exercise-cardio-summary .cardio-glance-metric b").nth(1)
        check.nth(0).check()
        expect(calories).to_have_text("~17")
        check.nth(1).check();check.nth(2).check()
        expect(calories).to_have_text("~46")
        self.capture("checked-workout-calories")
        p.evaluate("""const end=Date.now();const id='fixture-timer';
          S.nxSessions={[key()]:{status:'paused',names:dayRoutine(S.day).map(r=>r[0]),energyId:id,elapsed:28}};
          S.liftingIntervals32=[{source:'lifting',workoutId:id,name:'Weight lifting',start:end-28000,minutes:28/60,calories:1.48,estimated:true}];
          save();render()""")
        expect(calories).to_have_text("~46")
        p.locator(".rb-tabs").get_by_role("button",name="Cardio",exact=True).click()
        card=p.locator('[data-card="Cardio & sports"]')
        expect(card.locator(".cardio-glance-metric b").nth(1)).to_have_text("~46")
        self.capture("cardio-today-calories")
        self.main_tab("Home")
        expect(p.locator(".cardio-home-button .cardio-glance-metric b").nth(1)).to_have_text("~46")
        self.main_tab("Training")
        p.locator(".rb-tabs").get_by_role("button",name="Today",exact=True).click()
        check.nth(2).uncheck()
        expect(calories).to_have_text("~29")
        p.reload();expect(calories).to_have_text("~29")
        p.evaluate("""S.cardioSessions=[{id:'watch',source:'health',name:'Strength training',type:45,
         start:Date.now()-20*60000,minutes:20,calories:100,link:{week:2,day:0}}];save();render()""")
        expect(calories).to_have_text("100")
        p.locator(".action-plate").filter(has_text="workout").first.click()
        expect(p.locator("[data-lifting-calories]")).to_have_text("100 burned calories")

    def test_checked_exercise_archive_dates_and_reset(self):
        p=self.page
        p.clock.install(time="2026-12-07T12:00:00")
        self.open("training")
        p.evaluate("""S.startDate='2026-11-30';S.week=2;S.day=0;S.profile14={...S.profile14,weight:160};
          S.logs={'2-0':{workout14:[['Plank','2 × 30 sec','']],done0:true,savedWorkouts32:{other:{fields:{workout14:[['Bench press','3 × 10','']],done0:true}}}},
          '1-6':{workout14:[['Bench press','3 × 10','']],done0:true}};save();render()""")
        tracker=p.locator(".exercise-cardio-summary .cardio-glance-metric b").nth(1)
        expect(tracker).to_have_text("~24")
        self.main_tab("Home");p.get_by_role("button",name="Settings",exact=True).click()
        p.once("dialog",lambda dialog:dialog.accept());p.get_by_role("button",name="Reset cardio",exact=True).click()
        p.reload();self.main_tab("Training")
        expect(tracker).to_have_text("0")
        check=p.locator(".rb-exrow input[type=checkbox]").first
        check.uncheck();p.clock.fast_forward(1000);check.check()
        expect(tracker).to_have_text("~6")

    def test_lifting_energy_and_cardio_reset(self):
        self.open("training")
        p=self.page
        p.evaluate("S.profile14={...S.profile14,weight:160};S.day=0;save();render()")
        p.locator(".action-plate").filter(has_text="workout").first.click()
        session=p.locator(".nx-session")
        session.get_by_role("button",name="Start workout",exact=True).click()
        p.evaluate("S.nxSessions[key()].started-=20*60000")
        session.get_by_role("button",name="Stop workout",exact=True).click()
        expect(session.locator("[data-lifting-calories]")).to_contain_text("burned calories")
        session.get_by_role("button",name="Close workout",exact=True).click()
        self.main_tab("Home")
        glance=p.locator(".cardio-home-button .cardio-glance-metric b").nth(1)
        expect(glance).to_have_text(re.compile("~[1-9][0-9]+"))
        p.evaluate("const r=S.liftingIntervals32[0];S.cardioSessions=[{...r,source:'health',calories:100,estimated:false}];save();render()")
        expect(glance).to_have_text("100")
        p.get_by_role("button",name="Settings",exact=True).click()
        p.once("dialog",lambda dialog:dialog.dismiss())
        p.get_by_role("button",name="Reset cardio",exact=True).click()
        self.assertEqual(p.evaluate("S.cardioSessions.length"),1)
        p.once("dialog",lambda dialog:dialog.accept())
        p.get_by_role("button",name="Reset cardio",exact=True).click()
        self.assertEqual(p.evaluate("[S.cardioSessions.length,S.liftingIntervals32.length,S.nxSessions[key()].status]"),[0,0,"paused"])
        p.reload();expect(glance).to_have_text("0")

    def test_panel_center_fit_and_aura(self):
        self.open()
        p=self.page
        panel=p.locator('#rb-screen [data-card="Today’s workout"]')
        panel.locator("button").first.press("Shift+F10")
        picker=p.locator("dialog.quick-panel-picker")
        picker.get_by_role("button",name="Clips",exact=True).click()
        picker.get_by_role("button",name="Destructo Disc",exact=True).click()
        picker.get_by_role("button",name="Position",exact=True).click()
        picker.get_by_label("Panel artwork fit").select_option("contain")
        picker.get_by_label("Panel artwork zoom").fill("1.5")
        stage=picker.locator(".panel-framing-stage");stage.focus();stage.press("ArrowRight")
        media=panel.locator(".panel-picture")
        self.assertIn("2%",media.evaluate("n=>n.style.transform"))
        picker.get_by_role("button",name="Center artwork").click()
        self.assertEqual(media.evaluate("n=>[n.style.objectFit,n.style.objectPosition,n.style.transform]"),["contain","50% 50%","translate(0%, 0%) scale(1.5)"])
        picker.get_by_role("button",name="Borders",exact=True).click()
        picker.get_by_role("button",name="Violet aura").click()
        picker.get_by_role("button",name="Apply",exact=True).click()
        p.reload()
        saved=p.evaluate("S.rbThemes.home.cards['Today’s workout']")
        self.assertEqual([saved[k] for k in ['picture','pictureFit','pictureZoom','picturePanX','picturePanY','rimColor']],['motion-art/destructo-disc.webm','contain',1.5,0,0,'violet'])

    def test_motion_panel_artwork_and_borders(self):
        self.open()
        p=self.page
        p.emulate_media(reduced_motion="no-preference")
        studio=p.locator(".studio")
        p.locator("#rb-screen .scene-shortcut").click()
        studio.locator("summary").filter(has_text="Customize").click()
        studio.get_by_label("Element",exact=True).select_option("Today’s workout")
        fill=studio.get_by_label("Background",exact=True)
        rim=studio.get_by_label("Border effect",exact=True)
        for name,slug in [("Goku","goku"),("Buu","buu"),("Masenko","masenko"),("Fei","fei"),("Special Beam Cannon","pico"),("Final Flash","final-flash"),("Destructo Disc","destructo-disc"),("Teste","teste")]:
            studio.get_by_label("Panel clips search").fill(name)
            studio.get_by_role("button",name=name,exact=True).filter(visible=True).last.click()
            expect(fill).to_have_value("motion-art/"+slug+".webm")
        studio.get_by_label("Artwork horizontal position",exact=True).fill("72")
        for edge in ["lightning","aura","charged"]:
            rim.select_option(edge)
            expect(studio.locator('.mini-page [data-card="Today’s workout"]')).to_have_attribute("data-rim",edge)
        if dest:=os.getenv("NEXUS_SCREENSHOTS"):
            cfg=studio.locator("details").filter(has=p.locator("select[aria-label=Element]"))
            cfg.locator(".character-gallery").screenshot(path=str(Path(dest)/"50-panel-clip-options.png"))
        studio.get_by_role("button",name="Apply theme",exact=True).click()
        panel=p.locator('#rb-screen [data-card="Today’s workout"]')
        video=panel.locator("chamber-motion video")
        expect(video).to_be_visible()
        p.wait_for_function("document.querySelector('#rb-screen .panel-picture').shadowRoot.querySelector('video').currentTime>0")
        self.assertTrue(video.evaluate("v=>v.loop && v.muted && v.playsInline && v.currentTime>0"))
        self.assertEqual(panel.locator("chamber-motion").evaluate("n=>n.style.objectPosition"),"72% 50%")
        if dest:
            self.capture("51-motion-border-home")
        p.emulate_media(reduced_motion="reduce")
        expect(video).to_have_js_property("paused",True)
        self.assertIn("rim-charged-still.webp",panel.locator(".ki-rim").evaluate("n=>getComputedStyle(n).borderImageSource"))
        p.reload()
        expect(panel).to_have_attribute("data-rim","charged")
        self.assertEqual(p.evaluate("S.rbThemes.home.cards['Today’s workout'].picture"),"motion-art/teste.webm")

        p.locator("#rb-screen .scene-shortcut").click()
        studio.get_by_text("Artwork & crop",exact=True).click()
        # Two frames with different colors. The saved upload must remain a GIF.
        from PIL import Image
        gif=io.BytesIO()
        Image.new("RGB",(40,24),"red").save(gif,format="GIF",save_all=True,append_images=[Image.new("RGB",(40,24),"blue")],duration=120,loop=0)
        studio.get_by_label("Upload artwork",exact=True).set_input_files({"name":"training.gif","mimeType":"image/gif","buffer":gif.getvalue()})
        expect(studio.locator(".crop-preview chamber-motion.scene-art")).to_have_attribute("data-source",re.compile("^nx-media:gif:"))
        studio.get_by_text("Background artwork",exact=True).click()
        studio.get_by_label("Upload background",exact=True).set_input_files(ROOT/"motion-art"/"goku.webm")
        expect(studio.locator(".mini-page .backdrop-media")).to_have_attribute("data-source",re.compile("^nx-media:video:"))
        studio.get_by_role("button",name="Apply theme",exact=True).click()
        expect(studio).to_have_count(0)
        p.reload()
        expect(p.locator("#rb-screen .scene-art img")).to_be_visible()
        result=p.evaluate("""async() => {
          const snapshot=await ChamberArt.withBackup(structuredClone(S));
          const files=Object.values(snapshot.themeMediaFiles);
          await ChamberArt.restoreFiles(snapshot);
          const restored=await ChamberArt.withBackup(snapshot);
          return [files.some(x=>x.startsWith('data:image/gif;')),files.some(x=>x.startsWith('data:video/webm;')),
            files.sort().join()===Object.values(restored.themeMediaFiles).sort().join(),snapshot.rbThemes.home.art!==S.rbThemes.home.art];
        }""")
        self.assertEqual(result,[True]*4)
        p.wait_for_function("!!navigator.serviceWorker.controller")
        self.context.set_offline(True)
        p.reload()
        p.emulate_media(reduced_motion="no-preference")
        panel.scroll_into_view_if_needed()
        expect(panel.locator("video")).to_be_visible()
        p.wait_for_function("document.querySelector('#rb-screen .panel-picture').shadowRoot.querySelector('video').currentTime>0")

    def test_panel_background_colors_and_cardio_contrast(self):
        self.open()
        p=self.page
        p.evaluate("""S.rbThemes.home={all:{fill:'art',picture:'motion-art/goku.webm',rim:'charged',alpha:100}};save();render()""")
        panel=p.locator(".cardio-home-panel")
        picker=p.locator("dialog.quick-panel-picker")
        def open_colors():
            panel.locator("button").press("Shift+F10")
            expect(picker.get_by_role("button",name="Colors",exact=True)).to_have_attribute("aria-pressed","true")
        def choose(label):
            picker.get_by_role("button",name=label,exact=True).click()
        expect(panel.locator(".panel-picture")).to_have_count(1)
        self.assertNotEqual(panel.locator(".surface-art").evaluate("e=>getComputedStyle(e,'::after').backgroundColor"),"rgba(4, 12, 23, 0.76)")
        slider=picker.get_by_role("slider",name="Background opacity")
        open_colors()
        slider.fill("37")
        expect(panel.locator(".surface-art")).to_have_css("opacity","0.37")
        expect(panel.locator(".cardio-glance-metric b").first).to_have_css("opacity","1")
        choose("Photos");choose("Highlands")
        expect(slider).to_have_value("37")
        choose("Colors");choose("Default");slider.fill("0")
        expect(panel.locator("chamber-panel-fill")).to_have_css("opacity","0")
        self.assertNotEqual(panel.locator("chamber-panel-fill").evaluate("n=>getComputedStyle(n).backgroundImage"),"none")
        choose("Cancel")
        expect(panel.locator(".surface-art")).to_have_css("opacity","1")
        open_colors();choose("Clips");choose("Buu");slider.fill("65");choose("Apply");p.reload()
        expect(panel.locator(".surface-art")).to_have_css("opacity","0.65")
        open_colors();choose("Navy")
        expect(panel.locator(".surface-art")).to_have_count(0)
        self.capture("panel-colors")
        choose("Cancel");expect(panel.locator(".panel-picture")).to_have_count(1)
        open_colors();choose("Default");choose("Apply");p.reload()
        expect(panel.locator(".surface-art")).to_have_count(0)
        expect(panel).to_have_attribute("data-rim","charged")
        expect(p.locator(".mission .surface-art")).to_have_count(1)
        open_colors()
        picker.get_by_label("Custom color").fill("#eeeeee");slider.fill("100");choose("Apply");p.reload()
        self.assertEqual(panel.evaluate("e=>getComputedStyle(e.querySelector('.cardio-glance-metric b')).color"),"rgb(5, 7, 11)")
        open_colors();choose("Teal");choose("Apply");p.reload()
        self.assertEqual(p.evaluate("S.rbThemes.home.cards['Activity today'].background"),"#114349")
        self.capture("cardio-panel")
        open_colors();choose("Page style");choose("Apply");p.reload()
        expect(panel.locator(".panel-picture")).to_have_count(1)
        self.assertNotIn("fill",p.evaluate("S.rbThemes.home.cards['Activity today']"))

    def test_all_panels_replaces_earlier_customizations(self):
        self.open()
        p=self.page
        p.evaluate("""S.rbThemes.home={all:{fill:'solid',background:'#142b46',alpha:60},cards:{
          'Activity today':{fill:'default',alpha:0,rim:'charged'},
          'Recommended meal':{fill:'art',picture:'motion-art/goku.webm',pictureZoom:2},
          'Daily intake / Protein':{fill:'solid',background:'#331122',alpha:10},
          'home / Page title':{alpha:25}}};
          S.rbThemes.training={all:{fill:'solid',background:'#442233',rim:'lightning'}};
          S.rbThemes.nutrition={all:{fill:'art',picture:'motion-art/goku.webm'}};save();render()""")
        studio=p.locator(".studio")
        def open_global():
            p.locator("#rb-screen .scene-shortcut").click()
            studio.locator("summary").filter(has_text="Customize").click()
        open_global()
        studio.get_by_label("Background",exact=True).select_option("motion-art/masenko.webm")
        studio.get_by_label("Background opacity",exact=True).fill("73")
        studio.locator(".studio-head .gear").click()
        self.assertEqual(p.evaluate("S.rbThemes.home.cards['Activity today'].alpha"),0)
        open_global()
        studio.get_by_label("Background",exact=True).select_option("motion-art/masenko.webm")
        studio.get_by_label("Background opacity",exact=True).fill("73")
        studio.get_by_role("button",name="Apply theme",exact=True).click()
        p.reload()
        for label in ["Activity today","Recommended meal","Daily intake"]:
            art=p.locator('#rb-screen [data-card="'+label+'"] > .surface-art')
            expect(art).to_have_css("opacity","0.73")
            expect(art.locator(".panel-picture")).to_have_attribute("data-source","motion-art/masenko.webm")
        self.assertEqual(p.evaluate("S.rbThemes.home.cards['Activity today']"),{"rim":"charged"})
        protein_style={"fill":"solid","background":"#331122","alpha":10}
        self.assertEqual(p.evaluate("S.rbThemes.home.cards['Daily intake / Protein']"),protein_style)
        tiles=p.locator("#rb-screen .tiles button")
        expect(tiles.locator(":scope > .surface-art")).to_have_count(0)
        expect(p.locator("#rb-screen .tiles button.styled-element")).to_have_count(1)
        self.assertEqual(p.evaluate("S.rbThemes.home.cards['home / Page title'].alpha"),25)
        self.assertEqual(p.evaluate("S.rbThemes.training.all.background"),"#442233")
        cardio=p.locator(".cardio-home-panel")
        cardio.locator("button").press("Shift+F10")
        picker=p.locator(".quick-panel-picker")
        picker.get_by_role("button",name="Forest",exact=True).click()
        picker.get_by_role("button",name="Apply",exact=True).click()
        expect(cardio.locator(".surface-art")).to_have_count(0)
        open_global()
        studio.get_by_role("button",name="Reapply all panel settings").click()
        studio.get_by_role("button",name="Apply theme",exact=True).click()
        expect(cardio.locator(".panel-picture")).to_have_attribute("data-source","motion-art/masenko.webm")
        self.assertEqual(p.evaluate("S.rbThemes.home.cards['Daily intake / Protein']"),protein_style)
        carbs=p.get_by_role("button",name="Track carbs",exact=True)
        carbs.press("Shift+F10")
        picker.get_by_role("button",name="Colors",exact=True).click()
        picker.get_by_role("button",name="Forest",exact=True).click()
        picker.get_by_role("button",name="Apply",exact=True).click()
        p.reload()
        self.assertEqual(p.evaluate("S.rbThemes.home.cards['Daily intake / Carbs'].fill"),"solid")
        expect(p.locator('#rb-screen [data-card="Daily intake"] > .surface-art')).to_have_count(1)
        for tab in ["Home","Training","Nutrition"]:
            self.main_tab(tab)
            plate=p.locator("#rb-screen .action-plate")
            expect(plate).to_have_css("background-image",re.compile("energy-plate.webp"))
            expect(plate.locator(":scope > .surface-art, :scope > .ki-rim")).to_have_count(0)
            if tab=="Training":
                expect(tiles.locator(":scope > .ki-rim")).to_have_count(0)
                expect(p.locator('#rb-screen [data-card="Daily intake"]')).to_have_attribute("data-rim","lightning")
            if tab in ("Home","Training"):
                plate.scroll_into_view_if_needed()
                self.capture("original-bars-"+tab.lower())

    def test_exercise_shortcut_and_reference_groups(self):
        self.open("training")
        p=self.page
        shortcut=p.locator("#rb-screen").get_by_role("button",name="Exercise library",exact=True)
        heading=p.locator('[data-card="Exercise list"] .exercise-heading')
        expect(heading.get_by_role("button",name="Exercise library",exact=True)).to_have_count(1)
        for width in (320,393):
            p.set_viewport_size({"width":width,"height":830})
            title=heading.locator("h2").bounding_box()
            link=shortcut.bounding_box()
            add=heading.get_by_role("button",name="Add exercise",exact=True).bounding_box()
            self.assertLessEqual(title["x"]+title["width"],link["x"]+1)
            self.assertLessEqual(link["x"]+link["width"],add["x"]+1)
            self.assertLessEqual(add["x"]+add["width"],width)
            self.assertAlmostEqual(link["y"]+link["height"]/2,add["y"]+add["height"]/2,delta=2)
        heading.scroll_into_view_if_needed()
        self.capture("exercise-library-shortcut")
        shortcut.click()
        library=p.locator(".asc11-dialog").filter(has=p.get_by_role("heading",name=re.compile("Exercise library")))
        library.get_by_placeholder("Search").fill("leg press")
        expect(library.locator(".lib16row").first).to_contain_text(re.compile("leg press",re.I))
        library.get_by_role("button",name="Close",exact=True).click()
        p.get_by_role("button",name="Workout details & recommendations").click()
        expect(p.locator("#main > :first-child")).to_have_attribute("data-exercise-library","")
        ref=p.locator("#main details").filter(has=p.get_by_text("Visual reference",exact=True)).first
        ref.locator("summary").first.click()
        groups=ref.locator("[data-workout-reference]")
        expect(groups).to_have_count(3)
        for label,name in [('Lower body','Leg press'),('Core','Side plank'),('Upper body','Barbell bench press')]:
            group=groups.filter(has=p.locator("summary").filter(has_text=label))
            group.locator("summary").click()
            example=group.locator('exercise-demo[name="'+name+'"]')
            frame=example.locator('.demo-frame')
            expect(frame).to_be_visible()
            self.assertTrue(frame.evaluate("""async el=>{const src=getComputedStyle(el).backgroundImage.slice(5,-2);const im=new Image();im.src=src;await im.decode();return im.naturalWidth>0}"""))
            example.get_by_role("button",name="Next position").click()
            group.locator("summary").click()

    def test_hold_panel_inline_picker(self):
        self.open()
        p=self.page
        panel=p.locator('#rb-screen [data-card="Today’s workout"]')
        picker=p.locator("dialog.quick-panel-picker")
        box=panel.bounding_box();x=box["x"]+box["width"]/2;y=box["y"]+box["height"]/2
        p.mouse.move(x,y);p.mouse.down()
        p.wait_for_timeout(1500)
        expect(picker).to_have_count(0)
        expect(picker).to_be_visible(timeout=1200)
        p.mouse.up()
        expect(picker.get_by_role("heading")).to_have_text("Today’s workout")
        expect(p.locator(".studio")).to_have_count(0)
        self.assertTrue(p.url.endswith("#home"))
        picker.get_by_role("button",name="Clips",exact=True).click()
        picker.get_by_role("button",name="Buu",exact=True).click()
        expect(panel.locator(".panel-picture")).to_have_attribute("data-source","motion-art/buu.webm")
        self.assertFalse(p.evaluate("Boolean(S.rbThemes.home?.cards?.['Today’s workout']?.picture)"))
        picker.get_by_role("button",name="Borders",exact=True).click()
        picker.get_by_role("button",name="Aura + lightning",exact=True).click()
        expect(panel).to_have_attribute("data-rim","charged")
        if os.getenv("NEXUS_SCREENSHOTS"):
            self.capture("55-panel-hold-borders")
        picker.get_by_role("button",name="Cancel",exact=True).click()
        expect(panel.locator(".ki-rim,.panel-picture")).to_have_count(0)
        # Hold a real touchscreen contact. The release must leave the picker open.
        cdp=self.context.new_cdp_session(p)
        def touch(kind,points):cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":points})
        touch("touchStart",[{"x":x,"y":y}])
        expect(picker).to_be_visible(timeout=4500)
        touch("touchEnd",[])
        expect(picker).to_be_visible()
        picker.get_by_role("button",name="Clips",exact=True).click()
        picker.get_by_role("button",name="Goku",exact=True).click()
        if os.getenv("NEXUS_SCREENSHOTS"):
            self.capture("54-panel-hold-clips")
        picker.get_by_role("button",name="Photos",exact=True).click()
        picker.get_by_role("button",name="Capsule Corp",exact=True).click()
        picker.get_by_role("button",name="Apply",exact=True).click()
        expect(picker).to_have_count(0)
        expect(panel.locator(".panel-picture")).to_have_attribute("src","capsule-lab.webp")
        p.reload()
        expect(panel.locator(".panel-picture")).to_have_attribute("src","capsule-lab.webp")
        # Moving before the two-second threshold cancels the hold.
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+29,y+5,steps=3)
        p.wait_for_timeout(2250);expect(picker).to_have_count(0);p.mouse.up()
        panel.get_by_role("button",name="Change training week and day").click()
        expect(p.get_by_role("dialog",name="Training week & day")).to_be_visible()
        p.get_by_label("Close",exact=True).click()
        self.main_tab("Nutrition")
        # A keyboard context request on a panel control opens the same compact picker.
        panel=p.locator('#rb-screen [data-card]').filter(has=p.get_by_role("button",name="Add or edit food")).first
        p.get_by_role("button",name="Add or edit food").focus()
        p.keyboard.press("Shift+F10")
        expect(picker).to_be_visible()
        picker.get_by_role("button",name="Borders",exact=True).click()
        picker.get_by_role("button",name="Golden aura",exact=True).click()
        picker.get_by_role("button",name="Apply",exact=True).click()
        expect(panel).to_have_attribute("data-rim","aura")
        self.assertTrue(p.url.endswith("#nutrition"))

    def test_native_panel_contact_and_menu_fallback(self):
        self.open()
        p = self.page
        panel = p.locator('[data-card="Today’s workout"]').first
        x,y = panel.evaluate("n=>{const r=n.getBoundingClientRect();return [(r.x+r.width/2)/innerWidth,(r.y+r.height/2)/innerHeight]}")
        p.evaluate("([x,y])=>window.chamberPanelContact(x,y,false)", [x,y])
        p.evaluate("([x,y])=>window.chamberPanelContact(x,y,true)", [x,y])
        picker=p.locator("dialog.quick-panel-picker")
        expect(picker.get_by_role("heading")).to_have_text("Today’s workout")
        picker.get_by_role("button",name="Cancel").click()
        p.get_by_role("button",name="Menu",exact=True).click()
        p.get_by_role("button",name="Customize a panel",exact=True).click()
        p.get_by_role("dialog",name="Customize a panel").get_by_role("button",name="Today’s workout",exact=True).click()
        expect(picker.get_by_role("heading")).to_have_text("Today’s workout")
        picker.get_by_role("button",name="Borders",exact=True).click()
        picker.get_by_role("button",name="SSJ2 lightning",exact=True).click()
        for color in ("Red","White","Green"):
            picker.get_by_role("button",name=color,exact=True).click()
            expect(panel).to_have_attribute("data-border",color.lower())
            expect(panel).to_have_attribute("data-rim","lightning")
        picker.get_by_role("button",name="Apply",exact=True).click()
        p.reload()
        expect(panel).to_have_attribute("data-border","green")
        p.get_by_role("button",name="Theme Studio",exact=True).last.click()
        studio=p.locator(".studio")
        studio.locator("summary").filter(has_text="Customize").click()
        studio.get_by_label("Element",exact=True).select_option("Today’s workout")
        for color in ("Green","White","Red"):
            studio.get_by_role("group",name="Border colors").get_by_role("button",name=color,exact=True).click()
            expect(studio.get_by_label("Border",exact=True)).to_have_value(color.lower())
            expect(studio.locator('.mini-page [data-card="Today’s workout"]')).to_have_attribute("data-border",color.lower())


    def test_friends_portrait_families_and_zoom(self):
        p=self.page
        p.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        self.open()
        self.main_tab("Friends")
        p.get_by_text("Choose character ·",exact=False).click()
        grid=p.locator(".friend-portraits")
        expect(grid.get_by_role("button",name="Vegeta",exact=True)).to_be_visible()
        self.assertLessEqual(grid.get_by_role("button").count(),6)
        grid.get_by_role("button",name="Vegeta",exact=True).click()
        expect(p.locator(".friend-picker-path")).to_contain_text("Vegeta versions")
        expect(grid.get_by_role("button",name="Majin Vegeta",exact=True)).to_be_visible()
        if os.getenv("NEXUS_SCREENSHOTS"):
            self.capture("52-friend-versions")
        grid.get_by_role("button",name="Preview Majin Vegeta portrait",exact=True).click()
        viewer=p.get_by_role("dialog",name="Majin Vegeta")
        expect(viewer).to_be_visible()
        stage=viewer.locator(".friend-art-stage")
        expect(stage.locator("img")).to_have_attribute("alt","Majin Vegeta")
        viewer.get_by_role("button",name="Zoom in").click()
        expect(viewer.locator("output")).to_have_text("150%")
        rect=stage.bounding_box();x=rect["x"]+rect["width"]/2;y=rect["y"]+rect["height"]/2
        cdp=self.context.new_cdp_session(p)
        def pinch(kind,distance):
            points=[] if kind=="touchEnd" else [{"x":x-distance,"y":y},{"x":x+distance,"y":y}]
            cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":points})
        pinch("touchStart",30);pinch("touchMove",65);pinch("touchEnd",0)
        self.assertGreater(int(viewer.locator("output").text_content().strip("%")),200)
        viewer.get_by_role("button",name="Fit",exact=True).click()
        expect(viewer.locator("output")).to_have_text("100%")
        viewer.get_by_role("button",name="Zoom in").click()
        if os.getenv("NEXUS_SCREENSHOTS"):
            self.capture("53-friend-zoom")
        viewer.get_by_role("button",name="Close").click()
        expect(p.locator(".friend-picker-path")).to_contain_text("Vegeta versions")
        p.get_by_role("button",name="‹ All characters").click()
        p.get_by_label("Find character").fill("majiin vegeta")
        grid.get_by_role("button",name="Majin Vegeta",exact=True).click()
        expect(p.locator(".friend-picker summary")).to_contain_text("Majin Vegeta")
        p.get_by_role("button",name="Crop selected portrait").click()
        expect(viewer).to_be_visible()
        self.assertEqual(stage.evaluate("el => getComputedStyle(el).borderTopLeftRadius"),"50%")
        viewer.get_by_role("button",name="Zoom in").click()
        viewer.get_by_role("button",name="Done").click()
        expect(viewer).to_have_count(0)
        stored = p.evaluate("JSON.parse(chamberStorage.getItem('friends-v1'))")
        self.assertEqual(stored["crop"]["zoom"],1.5)
        p.reload()
        expect(p.locator(".friend-picker summary")).to_contain_text("Majin Vegeta")
        avatar = p.locator(".friend-picker summary img")
        expect(avatar).to_have_css("border-top-left-radius","50%")
        self.assertTrue(avatar.evaluate("i=>i.style.objectViewBox.startsWith('inset(')"))
        p.get_by_role("button",name="Crop selected portrait").click()
        expect(viewer.locator("output")).to_have_text("150%")
        viewer.get_by_role("button",name="Zoom out").click()
        viewer.get_by_role("button",name="Close").click()
        self.assertEqual(p.evaluate("JSON.parse(chamberStorage.getItem('friends-v1')).crop"),stored["crop"])
        p.get_by_role("button",name="Zoom Friends group artwork").click()
        expect(p.get_by_role("dialog",name="Z Fighters reunion")).to_be_visible()
        p.keyboard.press("Escape")
        expect(p.locator("dialog.friend-art-viewer")).to_have_count(0)

    def test_friends_keeps_panel_art_when_roster_renders(self):
        self.page.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        self.open()
        self.main_tab("Friends")
        p=self.page
        p.evaluate("""() => {
            S.rbThemes.friends={cards:{Friends:{fill:'art',picture:'motion-art/pico.webm',rim:'lightning'}}};
            save();render();
        }""")
        panel=p.locator('#rb-screen [data-card=Friends]')
        expect(panel.locator(".surface-art video")).to_have_count(1)
        expect(panel.locator(".ki-rim")).to_have_count(1)
        expect(panel.get_by_role("button",name="Enable Friends")).to_be_visible()

    def test_android_edge_to_edge_artwork(self):
        self.context.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        self.open()
        p=self.page
        p.evaluate("""() => {
            document.documentElement.dataset.android='';
            S.rbThemes={...S.rbThemes,home:{art:'gohan-ssj2.jpg',x:65,y:18,zoom:1,
                background:{art:'highlands-scenery.webp',fit:'width'}}};
            save();render();
        }""")
        saved=p.evaluate("JSON.stringify(S.rbThemes)")
        scene=p.locator("#rb-screen > .scene")
        for width,height in [(320,740),(393,852),(430,932)]:
            p.set_viewport_size({"width":width,"height":height})
            for name in ["Home","Training","Nutrition","Groceries","Progress","Friends"]:
                self.main_tab(name)
                p.evaluate("document.documentElement.style.setProperty('--chamber-cutout-top','0px')")
                p.evaluate("document.fonts.ready")
                image=scene.locator(".scene-art")
                image.evaluate("img=>img.decode()")
                if name=="Friends":
                    strip={"x":0,"y":0,"width":width,"height":64}
                    expected=p.screenshot(clip=strip)
                for inset in [36,52]:
                    with self.subTest(screen=name,width=width,inset=inset):
                        p.evaluate("n=>document.documentElement.style.setProperty('--chamber-cutout-top',n+'px')",inset)
                        self.assertEqual(scene.bounding_box()["y"],0)
                        self.assertGreaterEqual(scene.locator(".gear").bounding_box()["y"],inset)
                        if name=="Home":
                            self.assertEqual(image.bounding_box()["y"],0)
                            expect(image).to_have_attribute("src","gohan-ssj2.jpg")
                        elif name=="Friends":
                            art=scene.locator(".reunion-art").bounding_box()
                            self.assertEqual(art["y"],0)
                            self.assertAlmostEqual(art["width"]/art["height"],1.5,places=2)
                            self.assertEqual(p.screenshot(clip=strip),expected)
                        else:
                            self.assertEqual(p.locator("#rb-screen > .environment").bounding_box()["y"],0)
                        if width==393 and inset==36:
                            self.capture("49-edge-"+name.lower())
        self.assertEqual(p.evaluate("JSON.stringify(S.rbThemes)"),saved)

    def test_android_header_clearance(self):
        self.open()
        page = self.page
        page.evaluate("document.documentElement.dataset.android = ''")
        header = page.locator("#rb-screen > .scene")
        for width in (320, 360, 393, 430):
            page.set_viewport_size({"width": width, "height": 852})
            for name in ("Home", "Training", "Nutrition", "Groceries", "Progress"):
                self.main_tab(name)
                for inset in (0, 36, 48):
                    with self.subTest(width=width, screen=name, inset=inset):
                        page.evaluate("(n) => document.documentElement.style.setProperty('--chamber-cutout-top', n + 'px')", inset)
                        boxes = header.evaluate("""async scene => {
                            await document.fonts.ready;
                            const boxes = {};
                            for (const cls of ['gear', 'scene-shortcut', 'wordmark', 'power', 'chamber-readouts']) {
                                const item = scene.querySelector('.' + cls);
                                if (item) boxes[cls] = item.getBoundingClientRect().toJSON();
                            }
                            return boxes;
                        }""")
                        for control in ("gear", "scene-shortcut"):
                            self.assertGreaterEqual(boxes[control]["top"], inset)
                            self.assertGreaterEqual(boxes["wordmark"]["top"] - boxes[control]["bottom"], 4)
                        if name == "Training":
                            self.assertGreaterEqual(boxes["chamber-readouts"]["top"] - boxes["power"]["bottom"], 4)
                        else:
                            self.assertGreaterEqual(boxes["power"]["top"] - boxes["wordmark"]["bottom"], 4)
        self.main_tab("Home")
        header.get_by_role("button", name="Theme Studio").click()
        expect(page.locator(".studio")).to_be_visible()

    def test_character_framing(self):
        self.open()
        page = self.page
        # Pixel bounds of the complete head (including hair, ears or bow) and a
        # lower chest landmark on each default portrait, in intrinsic image pixels.
        landmarks = {
            "Home": ([125, 64, 370, 263], [233, 357]),
            "Training": ([208, 110, 476, 285], [315, 425]),
            "Nutrition": ([125, 77, 334, 248], [246, 321]),
            "Groceries": ([104, 69, 358, 280], [253, 365]),
        }
        for width, height in [(320, 740), (393, 852), (430, 932)]:
            page.set_viewport_size({"width": width, "height": height})
            for name, region in landmarks.items():
                with self.subTest(page=name, width=width):
                    self.main_tab(name)
                    header = page.locator("#rb-screen .framed-portrait")
                    problems = header.evaluate("""async (scene, [head, chest]) => {
                      const art = scene.querySelector('.portrait-window img');
                      await Promise.all([art.decode(), document.fonts.ready]);
                      const box = art.getBoundingClientRect();
                      const scale = Math.min(box.width/art.naturalWidth, box.height/art.naturalHeight);
                      const left = box.left + (box.width - art.naturalWidth*scale)/2;
                      const x = pixel => left + pixel*scale;
                      const y = pixel => box.top + pixel*scale;
                      const bounds = scene.getBoundingClientRect();
                      const next = scene.nextElementSibling.getBoundingClientRect();
                      const errors = [];
                      if (getComputedStyle(art).opacity !== '1') errors.push('hidden portrait');
                      if (x(chest[0]) < bounds.left || x(chest[0]) > bounds.right ||
                          x(head[0]) < bounds.left || x(head[2]) > bounds.right ||
                          y(head[1]) < bounds.top + 4 || y(head[3]) >= next.top ||
                          y(chest[1]) >= Math.min(bounds.bottom, next.top)) errors.push('crop');
                      for (const control of scene.querySelectorAll('.wordmark > *, .gear, .scene-shortcut, .power, .chamber-readouts')) {
                        let rect = control.getBoundingClientRect();
                        if (control.parentElement.matches('.wordmark')) {
                          const text = document.createRange();
                          text.selectNodeContents(control);
                          rect = text.getBoundingClientRect();
                        }
                        if (rect.left < x(head[2]) && rect.right > x(head[0]) &&
                            rect.top < y(head[3]) && rect.bottom > y(head[1])) {
                          errors.push(control.textContent);
                        }
                      }
                      return errors;
                    }""", region)
                    self.assertEqual(problems, [])

        self.main_tab("Home")
        # A crop saved before framed portraits must retain its old source and coordinates.
        theme = {"art": "saiyan-highlands.webp", "x": 33, "y": 24, "zoom": 1.4}
        page.evaluate("(theme) => {S.rbThemes.home=theme;save()}", theme)
        page.reload()
        expect(page.locator("#rb-screen .framed-portrait")).to_have_count(0)
        art = page.locator("#rb-screen .scene-art")
        expect(art).to_have_attribute("src", theme["art"])
        self.assertEqual(art.evaluate("i => i.style.objectPosition"), "33% 24%")
        self.assertEqual(page.evaluate("S.rbThemes.home"), theme)
        page.locator("#rb-screen .scene-shortcut").click()
        studio = page.locator(".studio")
        studio.locator("[data-preset=home]").click()
        studio.get_by_text("Artwork & crop", exact=True).click()
        studio.get_by_label("Zoom", exact=True).fill("1.25")
        studio.get_by_label("Vertical crop", exact=True).fill("20")
        studio.get_by_label("Scene visibility", exact=True).fill("75")
        for selector in [".live-preview", ".crop-preview"]:
            scenery = studio.locator(selector + " .environment")
            self.assertEqual(scenery.evaluate("n => n.style.opacity"), "0.75")
            preview = studio.locator(selector + " .portrait-window img")
            expect(preview).to_have_attribute("src", "goku-header.webp")
            self.assertEqual(preview.evaluate("i => i.style.transform"), "scale(1.25)")
        studio.get_by_text("Apply theme", exact=True).click()
        page.reload()
        art = page.locator("#rb-screen .portrait-window img")
        self.assertEqual(art.evaluate("i => [i.style.transform, i.style.objectPosition]"),
                         ["scale(1.25)", "50% 20%"])

    def test_background_artwork(self):
        self.open("progress")
        p=self.page
        bg=p.locator("#rb-screen > .environment")
        expect(bg).to_have_css("background-size","cover")
        self.main_tab("Home")
        p.locator("#rb-screen .scene-shortcut").click()
        studio=p.locator(".studio")
        studio.get_by_text("Background artwork",exact=True).click()
        gallery=studio.locator(".character-gallery").filter(has=p.get_by_role("heading",name="Background image",exact=True))
        gallery.get_by_role("button",name="Browse").click()
        for query in ["Bulma","Goku","Home portrait","Z Fighters"]:
            gallery.get_by_role("searchbox").fill(query)
            expect(gallery.locator(".character-option")).to_have_count(0)
        preview = studio.locator(".live-preview .environment")
        for name,file in [("Cell Games Arena","cell-games-arena.webp"),("Planet Namek","planet-namek.webp"),("King Kai","king-kai-planet.webp"),("Snake Run","snake-way.webp"),("Gravity chamber","theme-red.jpg"),("Time Chamber","chamber.jpg"),("Capsule sunset","capsule-horizon.webp"),("Dragon Ball landscape","r4-world.jpg"),("Lookout terrace","lookout-terrace.webp")]:
            gallery.get_by_role("searchbox").fill(name)
            gallery.locator(f'[data-file="{file}"]').click()
            expected = file if file=="lookout-terrace.webp" else "page-scenes/"+Path(file).stem+".webp"
            expect(preview).to_have_css("background-image",re.compile(re.escape(expected)))
            self.assertTrue(preview.evaluate("""async e=>{
                const img=new Image(); img.src=getComputedStyle(e).backgroundImage.slice(5,-2);
                await img.decode(); return img.naturalHeight>img.naturalWidth;
            }"""))
            expect(studio.locator(".live-preview .scene-art")).to_have_attribute("src","goku-header.webp")
        studio.get_by_label("Background size",exact=True).fill("1.25")
        studio.get_by_label("Background horizontal position").fill("61")
        studio.get_by_label("Background vertical position").fill("8")
        original=studio.locator(".live-preview .environment").evaluate("n=>n.style.transform")
        self.capture("22-theme-background")
        studio.get_by_text("Artwork & crop",exact=True).click()
        studio.get_by_label("Zoom",exact=True).fill("0.7")
        studio.get_by_label("Horizontal crop",exact=True).fill("58")
        self.assertEqual(studio.locator(".live-preview .environment").evaluate("n=>n.style.transform"),original)
        studio.get_by_text("Apply theme",exact=True).click()
        p.reload()
        self.assertEqual(bg.evaluate("n=>n.style.transform"),original)
        art=p.locator("#rb-screen .portrait-window img")
        self.assertEqual(art.evaluate("n=>n.style.transform"),"scale(0.7)")
        self.assertNotEqual(art.evaluate("n=>n.style.translate"),"0% 0%")
        self.assertEqual(p.evaluate("S.rbThemes.home.background.art"),"lookout-terrace.webp")

    def test_full_page_scenery_and_legacy_character_backgrounds(self):
        self.open()
        p=self.page
        bg=p.locator("#rb-screen > .environment")
        for layout in ["chamber","light","dark"]:
            p.evaluate("""layout=>{
                S.clubAppearance=layout;S.clubCustomization=true;
                S.rbThemes={home:{art:'portraits/goku-yardrat.webp',background:{art:'planet-namek.webp',fit:'width',zoom:.5,y:100}}};save();render();
            }""",layout)
            for width,height in [(393,852),(852,393),(1080,800)]:
                p.set_viewport_size({"width":width,"height":height})
                p.evaluate("window.scrollTo(0,document.body.scrollHeight)")
                expect(bg).to_have_css("position","fixed")
                chosen = "page-scenes/planet-namek.webp" if height>=width else "saiyan-nexus/planet-namek.webp"
                expect(bg).to_have_css("background-image",re.compile(re.escape(chosen)))
                self.assertEqual(p.evaluate("S.rbThemes.home.background.art"),"planet-namek.webp")
                expect(bg).to_have_css("background-size","cover")
                expect(bg).to_have_css("mask-image","none")
                self.assertEqual(bg.bounding_box(),dict(x=0,y=0,width=width,height=height))
            for old in ["portraits/goku-yardrat.webp","portrait-scenes/goku-yardrat.webp","bulma.jpg","motion-art/goku.webm"]:
                p.evaluate("file=>{S.rbThemes.home.background.art=file;render()}",old)
                expect(bg).to_have_css("background-image",re.compile("highlands-scenery"))
                expect(bg.locator(".backdrop-media")).to_have_count(0)
            expect(p.locator("#rb-screen .scene-art")).to_have_attribute("src","portrait-scenes/goku-yardrat.webp")

    def test_fight_gallery_in_studio_and_profile(self):
        self.page.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        self.open()
        p=self.page
        p.locator("#rb-screen .scene-shortcut").click()
        studio=p.locator(".studio")
        gallery=studio.locator(".character-browser")
        gallery.get_by_role("button",name="Fights",exact=True).click()
        expect(gallery.get_by_role("heading",name="Fight scenes")).to_be_visible()
        options=gallery.locator(".character-option")
        self.assertTrue(options.evaluate_all("async a=>{await Promise.all(a.map(b=>b.querySelector('img').decode()));return a.length===6}"))
        gallery.get_by_role("button",name="Next photos").click()
        options.filter(has_text="Ultra Instinct Goku vs. Jiren").click()
        studio.get_by_role("button",name="Apply theme",exact=True).click()
        p.reload()
        expect(p.locator("#rb-screen .scene-art")).to_have_attribute("src","portraits/fight-goku-jiren.webp")
        expect(p.locator("#rb-screen .environment")).to_have_css("background-image",re.compile("highlands-scenery"))
        self.main_tab("Friends")
        p.get_by_text("Choose character ·",exact=False).click()
        grid=p.locator(".friend-portraits")
        grid.get_by_role("button",name="Fights",exact=True).click()
        expect(p.locator(".friend-picker-path")).to_contain_text("Fight scenes")
        grid.get_by_role("button",name="Father-Son Kamehameha · Cell Games",exact=True).click()
        expect(p.get_by_text("Choose character · Father-Son Kamehameha",exact=False)).to_be_visible()

    def test_quick_add_uses_day_and_full_catalog(self):
        self.open("training")
        p=self.page
        p.get_by_label("Training day").select_option("1")
        p.get_by_role("button",name=re.compile("Add exercise$")).click()
        dialog=p.get_by_role("dialog",name="Add exercise")
        category=dialog.get_by_label("Exercise category")
        results=dialog.locator(".today-choices button")
        expect(category.locator("option:checked")).to_have_text("Suggested for Lower A")
        self.assertGreater(results.count(),5)
        self.assertEqual(set(results.locator("small").all_text_contents()),{"Legs","Glutes"})
        self.capture("quick-add-exercise")
        category.select_option("all")
        self.assertGreater(results.count(),150)
        names=results.locator("span").all_text_contents()
        self.assertEqual(len(names),len(set(n.casefold() for n in names)))
        category.select_option("Mobility")
        self.assertEqual(set(results.locator("small").all_text_contents()),{"Mobility"})
        category.select_option("suggested")
        search=dialog.get_by_label("Exercise name")
        search.fill("db bench press")
        expect(results.locator("span").first).to_have_text(re.compile("Dumbbell Bench press",re.I))
        results.first.click()
        dialog.get_by_role("button",name="Add to this workout").click()
        self.assertIn("dumbbell bench press",p.evaluate("dayRoutine(1).at(-1)[0].toLowerCase()"))
        p.get_by_label("Training day").select_option("6")
        p.get_by_role("button",name=re.compile("Add exercise$")).click()
        expect(category.locator("option:checked")).to_have_text("Suggested for Rest")
        self.assertEqual(set(results.locator("small").all_text_contents()),{"Cardio","Mobility"})

    def test_add_remove_restore_today(self):
        self.open("training")
        p=self.page
        p.evaluate("""() => {S.week=1;S.day=0;Object.assign(log(),{done0:true,lift0:'40',lift1:'70',sets19_0:[{w:40,r:8}]});S.nxSessions={'1-0':{status:'paused',index:1,drafts:{0:[{w:40,r:8}],1:[{w:70,r:5}]}}};save();render()}""")
        initial=p.evaluate("dayRoutine(0).map(r=>r[0])")
        p.get_by_role("button",name="Remove "+initial[0],exact=True).click()
        p.get_by_role("button",name="Remove from this workout").click()
        self.assertEqual(p.evaluate("dayRoutine(0).map(r=>r[0])"),initial[1:])
        self.assertEqual(p.evaluate("[log().lift0,S.nxSessions[key()].drafts[0][0].w]"),["70",70])
        self.assertEqual(p.evaluate("dayRoutine(0,2).map(r=>r[0])"),initial)
        p.reload()
        p.get_by_role("button",name="Restore "+initial[0],exact=True).click()
        self.assertEqual(p.evaluate("[log().done0,log().sets19_0[0].w,log().lift1]"),[True,40,"70"])
        p.get_by_label("Training day").select_option("6")
        before=p.evaluate("dayRoutine(6).length")
        p.get_by_role("button",name="Add exercise").click()
        form=p.locator(".today-editor")
        form.get_by_label("Exercise name").fill("Supported cable curl")
        form.get_by_label("Sets",exact=True).fill("4")
        form.get_by_label("Reps or duration").fill("8–12")
        form.get_by_role("button",name="Add to this workout").click()
        p.reload()
        self.assertEqual(p.evaluate("dayRoutine(6).at(-1).slice(0,2)"),["Supported cable curl","4 × 8–12"])
        p.get_by_label("Training day").select_option("6")
        self.capture("27-edit-today")
        p.evaluate("S.nxSessions[key()]={status:'paused',index:0,elapsed:115,drafts:{0:[{w:22,r:6}]}};save()")
        p.get_by_role("button",name="Remove Supported cable curl").click()
        p.get_by_role("button",name="Remove from this workout").click()
        self.assertEqual(p.evaluate("dayRoutine(6).length"),before)
        p.reload()
        p.get_by_label("Training day").select_option("6")
        p.get_by_role("button",name="Restore Supported cable curl").click()
        self.assertEqual(p.evaluate("[S.nxSessions[key()].elapsed,S.nxSessions[key()].drafts[0][0].w]"),[115,22])

    def test_home_next_meal_and_smart_planner(self):
        p=self.page
        p.clock.install(time="2026-12-07T11:35:00")
        self.open()
        p.evaluate("""S.day=0;S.week=1;S.times11={dinner:'13:05 · Dinner',am:'21:55 · Morning snack'};
          S.weekPlans201={1:[{id:'lunch',day:0,slot:'lunchChoice',name:'Capsule bowl',servings:1.5,
            parts:[],nutrition:[400,20,4,50,12],extraNutrition:{caffeine:40}}]};save();render()""")
        card=p.locator('#rb-screen [data-card="Recommended meal"]')
        expect(card).to_contain_text("11:30 AM")
        expect(card).to_contain_text("600 calories · 30 g protein · 6 g fiber")
        card.locator("h2").evaluate("(n)=>{const r=n.getBoundingClientRect();document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).click()}")
        dialog=p.get_by_role("dialog",name="Meal suggestions",exact=True)
        options=dialog.get_by_label("Meal suggestions",exact=True)
        expect(options.locator("option:checked")).to_contain_text("Capsule bowl (planned)")
        self.assertGreater(options.locator("option").count(),1)
        options.select_option(index=1)
        expect(dialog.locator(".nx-meal-preview strong")).not_to_have_text("Capsule bowl")
        options.select_option(index=0)
        dialog.get_by_role("button",name="Log meal",exact=True).click()
        self.assertEqual(p.evaluate("total201().totals"),[600,30,6,75,18])
        expect(card).to_contain_text("Dinner · 1:05 PM")
        card.get_by_role("button").click()
        dinner=p.evaluate("trackerSlots().find(s=>s[1]==='dinner')[3][1][0]")
        dialog.get_by_role("searchbox",name="Search meal suggestions").fill(dinner)
        dialog.locator(".meal-search-results button").first.click()
        name=dialog.locator(".nx-meal-preview strong").inner_text()
        dialog.get_by_role("button",name="Log meal",exact=True).click()
        self.assertEqual(p.evaluate("trackerSlots().find(s=>s[1]==='dinner')[3][log().dinner][0]"),name)
        expect(card).to_contain_text("Afternoon snack")
        p.evaluate("""log().hiddenMealSlots=['pm'];log().customFoods.push({id:'smoothie',slot17:'shake'});
          log().custom_smoothie=true;save();render()""")
        expect(card).to_contain_text("Morning snack · 9:55 PM")
        p.reload()
        expect(card).to_contain_text("Morning snack · 9:55 PM")
        self.main_tab("Nutrition")
        p.get_by_role("button",name="Smart meal planner",exact=True).click()
        expect(p).to_have_url(re.compile("#nutrition/tools/nutritionlog$"))
        expect(p.locator("#main .smartnote")).to_be_visible()
        expect(p.locator("#main .foodslot select").first.locator("option").nth(1)).to_have_text(re.compile("fit|aligned"))
        p.go_back()
        expect(p.get_by_role("button",name="Smart meal planner",exact=True)).to_be_visible()
        self.main_tab("Home")
        p.evaluate("log().amEaten=true;save();render()")
        expect(card).to_contain_text("No upcoming meals")
        card.get_by_role("button",name="View plan").click()
        expect(p).to_have_url(re.compile("#nutrition/plan$"))

    def test_search_meals_for_plan_and_log(self):
        p=self.page
        self.open("groceries/meal-plan")
        form=p.locator("#rb-screen form")
        search=form.get_by_role("searchbox",name="Search meals")
        search.fill("zz-no-food")
        expect(form.get_by_text("No meals found.",exact=False)).to_be_visible()
        form.get_by_role("button",name="Add meal").click()
        self.assertEqual(p.evaluate("currentPlans201().length"),0)
        search.fill("french toast")
        result=form.locator(".meal-search-results button").first
        chosen=result.inner_text().splitlines()[0]
        result.click()
        expect(form.get_by_role("combobox",name="Meal",exact=True).locator("option:checked")).to_contain_text(chosen)
        form.get_by_label("Servings").fill("2")
        form.get_by_role("button",name="Add meal").click()
        self.assertEqual(p.evaluate("currentPlans201().map(p=>[p.name,p.servings])"),[[chosen,2]])
        self.main_tab("Nutrition")
        meals=p.locator('#rb-screen [data-card="Meals today"]')
        meals.get_by_role("searchbox",name="Search meals").fill("FrEnCh")
        meals.get_by_role("button",name=chosen,exact=True).first.click()
        dialog=p.get_by_role("dialog")
        expect(dialog).to_be_visible()
        expect(dialog).to_contain_text(chosen)
        self.assertEqual(p.evaluate("total201().totals[0]"),0)
        dialog.get_by_role("button",name="Close",exact=True).click()
        p.get_by_role("button",name="Custom meal",exact=True).click()
        box=p.get_by_role("dialog",name="Custom meal")
        box.get_by_role("searchbox").fill("french toast")
        box.locator(".meal-search-results button").first.click()
        expect(box.get_by_label("Meal name",exact=True)).to_have_value(chosen)
        box.get_by_role("button",name="Log meal",exact=True).click()
        self.assertEqual(p.evaluate("log().customFoods.at(-1).name"),chosen)
        self.main_tab("Home")
        card=p.locator('#rb-screen [data-card="Recommended meal"]')
        card.get_by_role("button").click()
        dialog=p.get_by_role("dialog",name="Meal suggestions")
        opt=dialog.get_by_label("Meal suggestions",exact=True).locator("option").first.inner_text()
        dialog.get_by_role("searchbox").fill(opt)
        dialog.locator(".meal-search-results button").first.click()
        expect(dialog.get_by_label("Meal suggestions",exact=True).locator("option:checked")).to_have_text(opt)

    def test_daily_meal_planning_recommendations_and_replacement(self):
        self.page.clock.install(time="2026-12-07T09:00:00")
        self.open("nutrition")
        p=self.page;p.evaluate("S.day=0;S.week=1;save();render()")
        today=p.locator('[data-card="Meals today"]')
        row=today.locator(".rb-foodrow").filter(has_text="Breakfast")
        planned=p.locator('#rb-screen [data-card="Planned meals"]')
        row.click()
        dialog=p.get_by_role("dialog")
        choice=dialog.get_by_role("combobox",name="Meal choice",exact=True)
        self.assertTrue(choice.input_value())
        rec=dialog.locator(".slot-recs");rec.locator("summary").click()
        expect(rec.locator(".meal-good-match").first).to_contain_text("Good match")
        rec.get_by_role("button").first.click()
        search=dialog.get_by_role("searchbox",name="Search meals")
        search.fill("french toast")
        dialog.locator(".meal-search-results button").first.click()
        dialog.get_by_label("Servings",exact=True).fill("2")
        dialog.get_by_role("button",name="Save to plan",exact=True).click()
        expect(row).to_contain_text("French toast and eggs")
        expect(row).to_contain_text("2 servings")
        expect(row).to_contain_text("Planned")
        expect(planned).to_contain_text("French toast and eggs")
        self.assertEqual(p.evaluate("total201().totals[0]"),0)
        row.click()
        expect(choice.locator("option:checked")).to_contain_text("French toast and eggs (planned)")
        dialog.get_by_role("button",name="Log meal",exact=True).click()
        expect(row).to_contain_text("Logged")
        before=p.evaluate("total201().totals")
        self.assertGreater(before[0],0)
        planned.get_by_role("button",name="Change French toast and eggs").click()
        search.fill("pancake")
        dialog.locator(".meal-search-results button").first.click()
        dialog.get_by_role("button",name="Save to plan",exact=True).click()
        expect(row).to_contain_text("pancakes")
        expect(row).to_contain_text("Logged · French toast and eggs")
        self.assertEqual(p.evaluate("total201().totals"),before)
        self.assertEqual(p.evaluate("currentPlans201().length"),1)
        row.click()
        dialog.get_by_role("button",name="Update food log",exact=True).click()
        self.assertEqual(p.evaluate("log().customFoods.length"),1)
        self.assertEqual(p.evaluate("total201().totals[0]"),p.evaluate("currentPlans201()[0].nutrition[0]*2"))
        p.reload()
        expect(row).to_contain_text("pancakes")
        expect(planned.get_by_role("button",name="Logged",exact=True)).to_be_disabled()

    def test_planned_meal_rows_fit_phone_screens(self):
        self.page.set_default_navigation_timeout(30000)
        self.open("nutrition")
        p=self.page
        p.evaluate("""() => {
          const dishes=[
            ['Chicken tenders and fries','6 oz chicken, ¼ cup breadcrumbs, 1 egg, 250 g potatoes, oil','06:30'],
            ['Black beans and Quinoa lunch','100 g black beans and 1 serving of quinoa','11:30'],
            ['Chicken quesadillas','6 oz chicken, 2 flour tortillas, 1 oz cheese','13:05']
          ];
          S.weekPlans201={[S.week]:dishes.map(([name,portion,time],i)=>({
            id:'meal'+i,name,portion,time,day:S.day,slot:['breakfastChoice','lunchChoice','dinner'][i],
            parts:[],servings:1,nutrition:[400,25,4,50,12]
          }))};save();render();
        }""")
        card=p.locator('[data-card="Planned meals"]')
        rows=card.locator(".planned-meal-row")
        for width,size in [(320,20),(393,16),(430,16)]:
            p.set_viewport_size({"width":width,"height":820})
            p.evaluate("(size)=>document.documentElement.style.fontSize=size+'px'",size)
            expect(rows).to_have_count(3)
            for row in rows.all():
                info=row.locator(".planned-meal-info").bounding_box()
                actions=row.locator(".planned-meal-actions").bounding_box()
                self.assertGreaterEqual(info["width"],width*.5)
                self.assertGreaterEqual(actions["y"],info["y"]+info["height"]-1)
                self.assertLessEqual(actions["x"]+actions["width"],width)
                self.assertTrue(row.evaluate("r=>r.scrollWidth<=r.clientWidth+1"))
                for button in row.get_by_role("button").all():
                    self.assertGreaterEqual(button.bounding_box()["height"],44)
                self.assertTrue(row.locator("strong").evaluate("""el=>{
                  const text=el.firstChild;
                  return [...text.textContent.matchAll(/\\S+/g)].every(m=>{
                    const r=document.createRange();r.setStart(text,m.index);r.setEnd(text,m.index+m[0].length);
                    return r.getClientRects().length===1;
                  });
                }"""))
            if width==393:
                card.evaluate("el=>el.scrollIntoView({block:'start',behavior:'instant'})")
                self.capture("planned-meals-layout")
        first=rows.first
        expect(first).to_contain_text("6:30 AM")
        first.get_by_role("button",name="Log as eaten").click()
        expect(first.get_by_role("button",name="Logged")).to_be_disabled()
        self.main_tab("Groceries")
        p.locator(".rb-tabs").get_by_text("Meal Plan",exact=True).click()
        expect(p.locator(".week-day-meals .planned-meal-row")).to_have_count(3)

    def test_weekly_meal_plan_filters_and_keeps_day(self):
        self.open("groceries/meal-plan")
        p=self.page
        p.evaluate("""S.week=1;S.day=0;const recipe=recipesFor201()[0];
          S.weekPlans201={1:[{...createPlan201(recipe,5,1),name:'Saturday bowl'},
            {...createPlan201(recipe,0,1),name:'Monday soup'}]};save();render()""")
        days=p.get_by_role("combobox",name="Day",exact=True)
        group=p.locator(".week-day-meals")
        expect(group).to_contain_text("Monday soup")
        expect(group).not_to_contain_text("Saturday bowl")
        days.select_option("5")
        expect(group).to_contain_text("Saturday bowl")
        expect(group).not_to_contain_text("Monday soup")
        group.get_by_role("button",name="Change Saturday bowl").click()
        editor=p.get_by_role("dialog")
        editor.get_by_label("Servings",exact=True).fill("2")
        editor.get_by_role("button",name="Save to plan",exact=True).click()
        expect(days).to_have_value("5")
        expect(group).to_contain_text("2 servings")
        self.assertEqual(p.evaluate("S.day"),0)
        group.get_by_role("button",name="Remove Saturday bowl").click()
        expect(days).to_have_value("5")
        expect(group).to_contain_text("No meals planned for Saturday")
        p.get_by_role("button",name="Add meal",exact=True).click()
        expect(days).to_have_value("5")
        expect(days.locator("option:checked")).to_have_text("Saturday · 1 meal")
        days.select_option("0")
        expect(group).to_contain_text("Monday soup")
        self.assertEqual(p.evaluate("currentPlans201().length"),2)

    def test_setup_likes_shape_the_week_and_suggested_meals(self):
        self.open()
        p=self.page
        p.evaluate("window.nexusFirstSetup()")
        setup=p.locator("#setup13")
        for name,value in [("age","30"),("height","170"),("weight","150")]:
            setup.locator(f"[name={name}]").fill(value)
        setup.get_by_role("button",name="Continue").click()
        setup.get_by_role("button",name="Continue").click()
        setup.locator("[name=likes]").fill("chicken, brown rice")
        setup.locator("[name=exclude]").fill("beans")
        setup.get_by_role("button",name="Generate my plan").click()
        expect(setup).to_contain_text("Based on your liked foods · chicken, brown rice")
        expect(setup.locator('label:has([name=food])').first).to_contain_text(re.compile(r"chicken.*brown rice",re.I))
        setup.get_by_role("button",name="Save personalized plan").click()
        mains=p.evaluate("currentPlans201().filter(r=>['lunchChoice','dinner'].includes(r.slot)).map(r=>recipePreferenceText(r).toLowerCase())")
        self.assertEqual(len(mains),14)
        self.assertTrue(all("chicken" in name and "brown rice" in name for name in mains))
        # Read an older profile-only preference after a reload, with the default menu hidden.
        p.evaluate("delete S.likedFoods;S.profile14.likes='pizza';S.profile14.exclude='chicken';save()")
        p.reload()
        self.main_tab("Nutrition")
        p.locator('[data-card="Meals today"] .rb-foodrow').filter(has_text="Dinner").first.click()
        options=p.get_by_label("Meal choice",exact=True).locator('optgroup[label="Recommended for you"]')
        expect(options.locator("option").first).to_contain_text("Pizza night")
        expect(options).not_to_contain_text(re.compile("chicken",re.I))
        p.get_by_label("Meal choice",exact=True).select_option(options.locator("option").first.get_attribute("value"))
        self.capture("suggested-from-likes")
        p.get_by_role("button",name="Close",exact=True).click()
        p.get_by_role("button",name="Smart meal planner",exact=True).click()
        p.get_by_role("button",name="Recommend remaining meals").click()
        result=p.locator("#recommendResult")
        expect(result).to_contain_text("Pizza night")
        expect(result).not_to_contain_text(re.compile("chicken",re.I))
        result.get_by_role("button",name="Log suggested foods as eaten").click()
        logged=p.evaluate("log().customFoods.filter(r=>log()['custom_'+r.id]).map(r=>r.name)")
        self.assertIn("Pizza night",logged)
        self.assertFalse(any("chicken" in name.lower() for name in logged))

    def test_dinner_suggestions_prioritize_personal_foods(self):
        self.open("nutrition")
        p=self.page
        p.evaluate("""S.likedFoods='tacos, pizza';S.profile14={...S.profile14,exclude:'lentils'};
            const pizza=recipesFor201().find(r=>r.slot==='dinner'&&r.name==='Pizza night');
            S.weekPlans201={[S.week]:[createPlan201(pizza,S.day,1)]};save();render()""")
        choice=p.get_by_label("Meal choice",exact=True)
        p.locator('[data-card="Meals today"] .rb-foodrow').filter(has_text="Pizza night").first.click()
        suggested=choice.locator('optgroup[label="Recommended for you"]')
        expect(suggested).to_contain_text(re.compile('taco',re.I))
        expect(suggested).not_to_contain_text(re.compile('lentils',re.I))
        expanded=p.locator(".slot-recs")
        expanded.locator("summary").click()
        expect(expanded).to_contain_text(re.compile("taco",re.I))
        expect(expanded).not_to_contain_text(re.compile("lentils",re.I))
        expect(expanded.locator(".meal-good-match").first).to_be_visible()
        dialog=p.get_by_role("dialog")
        dialog.get_by_role("searchbox",name="Search meals").fill("Chickpeas")
        expect(dialog.locator(".meal-search-results button").first).to_be_visible()
        dialog.get_by_role("button",name="Close",exact=True).click()
        p.evaluate("""S.likedFoods='';S.weekPlans201={};
            S.logs['12-6']={customFoods:[{id:'fixture',name:'Hard-shell beef tacos'}],custom_fixture:true};save();render()""")
        p.locator('[data-card="Meals today"] .rb-foodrow').filter(has_text="Dinner").first.click()
        expect(suggested.locator("option").first).to_contain_text("Hard-shell beef tacos")
        expect(suggested.locator("option").first).to_contain_text("Previously logged")

    def test_meal_preferences_outside_options_and_portions(self):
        p=self.page;p.clock.install(time="2026-12-07T06:45:00")
        self.open("nutrition")
        p.evaluate("""S.week=1;S.day=0;S.blankFood13=true;S.library11=['Berry oats','Mango oats','Peanut oats'].map((name,i)=>({id:'break'+i,slot:'breakfastChoice',name,portion:'1 cup oats and fruit',c:300,p:11,f:8}));
          S.library11.push({id:'outside',slot:'dinner',name:'Beef rice plate',portion:'4 oz beef and 1 cup rice',c:420,p:28,f:4});
          save();render()""")
        p.get_by_role("button",name="Food preferences",exact=True).click()
        d=p.get_by_role("dialog",name="Food preferences",exact=True)
        d.get_by_label("Foods you like (comma separated)").fill("mango")
        d.get_by_label("Leave out of suggestions (comma separated)").fill("peanut")
        d.get_by_label("Diet preference").select_option("Vegetarian")
        d.get_by_role("button",name="Save preferences").click()
        self.main_tab("Home")
        card=p.locator('#rb-screen [data-card="Recommended meal"]')
        card.get_by_role("button").click()
        opts=p.get_by_role("combobox",name="Meal suggestions",exact=True).locator("optgroup").first
        ranked=opts.locator("option").all_text_contents()
        self.assertLess(next(i for i,v in enumerate(ranked) if "Mango oats" in v),next(i for i,v in enumerate(ranked) if "Berry oats" in v))
        expect(opts).to_contain_text("Foods you like")
        expect(opts).not_to_contain_text("Peanut oats")
        search=p.get_by_role("searchbox",name="Search meal suggestions")
        search.fill("beef rice plate")
        p.locator(".meal-search-results button").first.click()
        expect(p.locator(".nx-meal-preview")).to_contain_text("4 oz beef and 1 cup rice")
        p.get_by_role("dialog").get_by_role("button",name="Log meal",exact=True).click()
        self.main_tab("Nutrition")
        row=p.locator('[data-card="Meals today"] .rb-foodrow').filter(has_text="Breakfast")
        expect(row).to_contain_text("4 oz beef and 1 cup rice")
        expect(row).to_contain_text("420 calories")
        p.reload()
        expect(row).to_contain_text("4 oz beef and 1 cup rice")

    def test_full_planner_suggests_planned_servings_and_logs_once(self):
        p=self.page;self.open("nutrition")
        p.evaluate("""S.day=0;S.week=1;S.weekPlans201={1:[{id:'testbowl',day:0,slot:'lunchChoice',
          name:'Rice bowl',portion:'1 cup rice',servings:2,parts:[],nutrition:[360,22,3,42,7]}]};save();render()""")
        p.get_by_role("button",name="Smart meal planner",exact=True).click()
        p.get_by_role("button",name="Recommend remaining meals").click()
        result=p.locator("#recommendResult")
        expect(result).to_contain_text("Rice bowl")
        expect(result).to_contain_text("2 servings · 1 cup rice per serving")
        self.assertEqual(p.evaluate("snapshot().total[0]"),0)
        result.get_by_role("button",name="Log suggested foods as eaten").click()
        self.assertTrue(p.evaluate("log().custom_plan_testbowl"))
        self.assertEqual(p.evaluate("log().customFoods.find(x=>x.id==='plan_testbowl').c"),720)
        p.get_by_role("button",name="Recommend remaining meals").click()
        expect(result).to_contain_text("No remaining suggestions")
        expect(result.get_by_role("button")).to_have_count(0)

    def test_meal_pictures_and_original_pizza(self):
        p=self.page;self.open("nutrition")
        p.evaluate("""S.day=0;S.week=1;
          const names=['Cheerios and Fairlife','Eggs, toast and banana','Cheeseburger','Hard-shell beef tacos','Pizza night','Pretzels','Original Cheerios (1.5 cups)','Honey Nut Cheerios'];
          const times=['06:30','06:30','11:30','13:05','18:00','21:55','21:55','21:55'];const slots=['breakfastChoice','breakfastChoice','lunchChoice','dinner','dinner','am','am','am'];
          S.weekPlans201={1:names.map((name,i)=>({...createPlan201({...recipesFor201().find(r=>r.name.split(' · ')[0]===name),name},0,1),slot:slots[i],time:times[i]}))};
          save();render()""")
        meals=p.locator('[data-card="Meals today"]')
        for name,file in [('Cheerios and Fairlife','cereal-milk-hd.webp'),('Eggs, toast and banana','r4-food0.jpg'),('Cheeseburger','cheeseburger.webp'),('Hard-shell beef tacos','tacos.webp')]:
            row=meals.locator('.rb-foodrow').filter(has_text=name).first
            expect(row.locator('img').first).to_have_attribute('src',re.compile(re.escape(file)+'$'))
        self.assertTrue(p.evaluate("nexusMealPicture({name:'Eggs, toast and banana'}).srcset.includes('classic-breakfast-hd.webp')"))
        self.assertNotEqual(p.evaluate("nexusMealPicture({name:'Original Cheerios (1.5 cups)'}).src"),p.evaluate("nexusMealPicture({name:'Honey Nut Cheerios'}).src"))
        pizza=meals.locator('.rb-foodrow').filter(has_text='Pizza night').locator('img').first
        self.assertEqual(pizza.get_attribute('src'),p.evaluate("photoAssets[D.names.indexOf('Pizza night')]"))
        self.assertTrue(p.evaluate("nexusMealPicture({name:'Pepperoni pizza'}).src===photoAssets[D.names.indexOf('Pizza night')]"))
        p.evaluate("""const panel=document.querySelector('[data-card="Meals today"]');panel.scrollIntoView({block:'start'})""")
        if dest:=os.getenv("NEXUS_SCREENSHOTS"):
            meals.screenshot(path=Path(dest)/"selected-meals.png")
        egg=meals.locator(".rb-foodrow").filter(has_text="Eggs, toast and banana").first
        egg.click()
        preview=p.get_by_role("dialog").locator(".nx-meal-preview img").first
        expect(preview).to_be_visible()
        self.assertGreaterEqual(preview.evaluate("(img)=>img.naturalWidth * devicePixelRatio"),69)
        self.capture("breakfast-photo")

    def test_home_and_smart_save_without_logging(self):
        p=self.page;p.clock.install(time="2026-12-07T06:40:00")
        self.open();p.evaluate("S.week=1;S.day=0;save();render()")
        card=p.locator('[data-card="Recommended meal"]')
        card.get_by_role("button").click()
        d=p.get_by_role("dialog",name="Meal suggestions")
        d.get_by_role('searchbox').fill('French toast and eggs')
        d.locator('.meal-search-results button').first.click()
        expect(d.locator('.nx-meal-preview')).to_contain_text('French toast and eggs')
        self.capture("save-meal")
        d.get_by_role("button",name="Save to plan",exact=True).click()
        p.reload();expect(card).to_contain_text("French toast and eggs")
        self.assertEqual(p.evaluate("snapshot().total"),[0,0,0])
        self.main_tab("Nutrition")
        p.get_by_role("button",name="Smart meal planner",exact=True).click()
        field=p.locator('#main .foodslot').first
        save_plan=field.get_by_role('button',name='Save to plan',exact=True)
        expect(save_plan).to_be_enabled()
        select=field.locator('select').first
        self.assertLessEqual(select.locator('option').count(),10)
        select.select_option(index=2)
        self.assertEqual(p.evaluate("snapshot().total"),[0,0,0])
        save_plan.click()
        self.assertEqual(p.evaluate("currentPlans201().filter(p=>p.slot==='breakfastChoice').length"),1)
        self.assertNotEqual(p.evaluate("currentPlans201()[0].name"),"French toast and eggs")
        self.assertEqual(p.evaluate("snapshot().total"),[0,0,0])
        field.scroll_into_view_if_needed();self.capture("smart-planner")
        field.get_by_role('button',name='Log meal',exact=True).click()
        logged=p.evaluate("snapshot().total")
        self.assertGreater(logged[0],0)
        field.get_by_role('button',name='Log meal',exact=True).click()
        self.assertEqual(p.evaluate("snapshot().total"),logged)
        p.get_by_role("button",name="Recommend remaining meals").click()
        p.get_by_role("button",name="Save suggestions to plan").click()
        self.assertGreater(p.evaluate("currentPlans201().length"),1)
        self.assertEqual(p.evaluate("snapshot().total"),logged)

    def test_visual_library_and_category_browse(self):
        p=self.page;self.open("nutrition")
        p.route("**/api/foods?*",lambda route:route.fulfill(json={"foods":[]}))
        meals=p.locator('[data-card="Meals today"]')
        meals.locator('.rb-foodrow').filter(has_text='Breakfast').first.click()
        d=p.get_by_role("dialog");fil=d.get_by_label('Browse meals by type')
        fil.select_option(label='Snacks')
        choices=d.get_by_label('Meal choice',exact=True)
        self.assertLessEqual(choices.locator('option').count(),11)
        first=choices.input_value()
        d.get_by_role('button',name='Next',exact=True).click()
        self.assertNotEqual(choices.input_value(),first)
        self.assertIn(d.locator('.nx-meal-preview strong').first.inner_text(),choices.locator('option:checked').inner_text())
        d.get_by_role('button',name='Previous',exact=True).click()
        self.assertEqual(choices.input_value(),first)
        d.get_by_role('searchbox').fill('eggs banana')
        self.assertGreater(d.locator('.meal-search-results button').count(),0)
        d.get_by_role('button',name='Close',exact=True).click()
        p.get_by_role("button",name="Tools",exact=True).click()
        p.get_by_role("button",name="Food & meal library",exact=True).click()
        lib=p.locator('.asc11-dialog')
        first=lib.locator('.lib16row b').first.inner_text()
        lib.get_by_role('button',name='Next',exact=True).click()
        self.assertNotEqual(first,lib.locator('.lib16row b').first.inner_text())
        lib.get_by_role('button',name='Previous',exact=True).click()
        expect(lib.locator('.lib16row b').first).to_have_text(first)
        lib.locator('[data-search]').fill('Eggs with Banana')
        expect(lib.locator('.lib16row .meal-pair img').first).to_have_attribute('src',re.compile('eggs.webp$'))
        expect(lib.locator('.lib16row .meal-pair img').last).to_have_attribute('src',re.compile('banana.webp$'))
        lib.get_by_role('button',name='Close',exact=True).click()
        for name,file in [('Brewed black coffee','coffee'),('Orange juice','orange-juice'),('Vodka','vodka'),('Lay’s · Classic Potato Chips','chips'),('Cranberry juice','cranberry-juice'),('Chocolate chip cookies','cookies'),('White wine','white-wine')]:
            src=p.evaluate("(name)=>nexusMealPicture({name}).getAttribute('src')",name)
            self.assertEqual(src,'meal-art/'+file+'.webp')
        self.main_tab("Home");p.get_by_role("button",name="Scan food",exact=True).click()
        scanner=p.locator('.food-scanner')
        scanner.get_by_role('button',name='Drinks & alcohol').click()
        expect(scanner.get_by_role('button',name='Coffee',exact=True).locator('img')).to_have_attribute('src','meal-art/coffee.webp')
        self.capture("drink-library")

    def test_home_meal_changes_at_scheduled_time(self):
        p=self.page
        p.clock.install(time="2026-12-07T06:00:00")
        self.open()
        p.evaluate("S.day=0;save();render()")
        card=p.locator('#rb-screen [data-card="Recommended meal"]')
        expect(card).to_contain_text("Breakfast")
        p.clock.fast_forward(3*3600000+1000)
        expect(card).to_contain_text("Morning snack")
        p.clock.fast_forward(3*3600000)
        expect(card).to_contain_text("Lunch")

    def test_existing_custom_food_shows_as_eaten_once(self):
        self.open("nutrition")
        p = self.page
        before = p.evaluate("total201().totals[0]")
        p.evaluate("""const today=log();
            today.customFoods=[...(today.customFoods||[]), {id:'pepperoni',name:'Triple pepperoni',
                c:370,p:17,f:2,carb:33,fat:22,portion:'1 × 1'}];
            today.custom_pepperoni=true;save();""")
        p.reload()
        meals = p.locator('#rb-screen [data-card="Meals today"]')
        row = meals.get_by_role("button").filter(has_text="Triple pepperoni")
        expect(row).to_have_count(1)
        expect(row).to_contain_text("Logged")
        expect(row).to_contain_text("✓")
        self.assertEqual(p.evaluate("total201().totals[0]"), before + 370)
        row.click()
        dialog = p.get_by_role("dialog", name="Triple pepperoni")
        dialog.get_by_role("button", name="Update food log").click()
        expect(row).to_have_count(1)
        self.assertEqual(p.evaluate("total201().totals[0]"), before + 370)
        row.click()
        dialog.get_by_role("button", name="Remove from food log").click()
        expect(row).to_have_count(0)
        self.assertEqual(p.evaluate("total201().totals[0]"), before)

    def test_custom_meals_plan_macros_and_fasting(self):
        self.open("nutrition")
        p=self.page
        p.evaluate("S.times11={lunchChoice:'21:55 · Lunch'};save();render()")
        expect(p.locator("#rb-screen")).to_contain_text("9:55 PM · Lunch")
        self.assertEqual(p.evaluate("[mealClockLabel('00:05'),mealClockLabel('12:00'),mealClockLabel('9 AM · Snack')]"),["12:05 AM","12:00 PM","9:00 AM · Snack"])
        p.get_by_role("button",name="Nutrient trackers",exact=True).click()
        p.get_by_role("checkbox",name="Caffeine (mg)",exact=True).check()
        p.get_by_role("button",name="Save trackers",exact=True).click()
        p.get_by_role("button",name="Custom meal",exact=True).click()
        panel=p.get_by_role("dialog",name="Custom meal",exact=True)
        panel.get_by_label("Meal name",exact=True).fill("Capsule rice bowl")
        for label,n in [("Calories","400"),("Protein (g)","20"),("Carbs (g)","55"),("Fat (g)","10"),("Fiber (g)","4"),("Caffeine · mg","40"),("Servings","1.5")]:
            panel.get_by_role("spinbutton",name=label,exact=True).fill(n)
        panel.get_by_label("Meal time hour").select_option("9")
        panel.get_by_label("Meal time minute").select_option("05")
        panel.get_by_label("Meal time AM or PM").select_option("PM")
        before=p.evaluate("total201().totals")
        panel.get_by_role("button",name="Add to plan",exact=True).click()
        self.assertEqual(p.evaluate("total201().totals"),before)
        p.goto(self.url+"#nutrition/plan")
        card=p.locator('#rb-screen [data-card="Planned meals"]')
        expect(card).to_contain_text("9:05 PM")
        for macro in ("Calories 600","Protein 30 g","Carbs 82.5 g","Fat 15 g","Fiber 6 g","Caffeine 60 mg"):
            expect(card).to_contain_text(macro)
        card.get_by_role("button",name="Log as eaten").click()
        self.assertEqual(p.evaluate("total201().totals"),[v+n for v,n in zip(before,[600,30,6,82.5,15])])
        self.assertEqual(p.evaluate("log().customFoods.at(-1).caffeine"),60)
        expect(card.get_by_role("button",name="Logged")).to_be_disabled()
        card.get_by_role("button",name="Remove Capsule rice bowl from plan").click()
        p.get_by_role("button",name="Remove from plan",exact=True).click()
        expect(card).to_contain_text("Calories 0")
        p.reload()
        self.assertEqual(p.evaluate("[currentPlans201().length,S.meals11.length,total201().totals[0]]"),[0,1,before[0]+600])
        p.goto(self.url+"#nutrition")
        p.get_by_role("button",name="Fasting",exact=True).click()
        p.get_by_role("button",name="Start fast",exact=True).click()
        p.reload()
        p.get_by_role("button",name="Fasting · in progress").click()
        p.get_by_role("button",name="End fast",exact=True).click()
        p.get_by_text("Past fasts (1)",exact=True).click()
        expect(p.locator(".fast-history")).to_have_text(re.compile(r"(AM|PM).*0h 0m"))
        self.assertGreaterEqual(p.evaluate("S.fasting.history[0].end-S.fasting.history[0].start"),0)

    def test_setup_height_units_and_kg_round_trip(self):
        self.open()
        p=self.page
        p.locator("#rb-screen").get_by_label("Menu",exact=True).click()
        p.get_by_role("button",name="Preview new-user setup").click()
        setup=p.locator("#setup13")
        height=setup.get_by_label("Height unit",exact=True)
        height.select_option("ft-in")
        setup.get_by_label("Feet",exact=True).fill("5")
        setup.get_by_label("Inches",exact=True).fill("10")
        get=lambda key:float(setup.locator("form").evaluate("(f,k)=>new FormData(f).get(k)",key))
        self.assertAlmostEqual(get("height"),177.8)
        height.select_option("in")
        expect(setup.get_by_label("Height (inches)",exact=True)).to_have_value("70")
        height.select_option("cm")
        expect(setup.get_by_label("Height (cm)",exact=True)).to_have_value("177.8")
        height.select_option("ft-in")
        expect(setup.get_by_label("Inches",exact=True)).to_have_value("10")
        setup.get_by_label("Inches",exact=True).fill("12")
        self.assertFalse(setup.get_by_label("Inches",exact=True).evaluate("i=>i.checkValidity()"))
        setup.get_by_label("Inches",exact=True).fill("10")
        mass=setup.get_by_label("Weight unit",exact=True)
        mass.select_option("kg")
        setup.get_by_label("Weight (kg)",exact=True).fill("75")
        self.assertAlmostEqual(get("weight"),75/.45359237,places=5)
        mass.select_option("lb")
        self.assertAlmostEqual(float(setup.get_by_label("Weight (lb)",exact=True).input_value()),75/.45359237,places=5)
        self.assertAlmostEqual(get("weight"),75/.45359237,places=5)

    def test_new_user_setup_and_preview(self):
        self.open()
        p=self.page
        p.add_script_tag(url=self.url+"android/native-ui.js")
        p.locator("#rb-screen").get_by_label("Menu",exact=True).click()
        p.get_by_role("button",name="Preview new-user setup").click()
        snapshot=p.evaluate("JSON.stringify(S)")
        def complete(preview):
            dialog=p.locator("#setup13")
            expect(dialog).to_contain_text("Your profile")
            for name,value in [("age","30"),("height","170"),("weight","150")]:dialog.locator(f"[name={name}]").fill(value)
            dialog.get_by_label("Strength",exact=True).check()
            if not preview:self.capture("28-setup-profile")
            dialog.get_by_role("button",name="Continue").click()
            expect(dialog).to_contain_text("Your training")
            dialog.get_by_label("Bodyweight",exact=True).uncheck()
            dialog.get_by_label("Dumbbells",exact=True).check()
            dialog.get_by_label("Resistance bands",exact=True).check()
            if not preview:self.capture("29-setup-training")
            dialog.get_by_role("button",name="Continue").click()
            expect(dialog).to_contain_text("Your meals")
            dialog.locator("[name=diet]").select_option("Vegetarian")
            dialog.get_by_label("Foods you like (comma separated)").fill("tacos, banana")
            dialog.get_by_label("Foods to avoid (comma separated)").fill("beans, pastas")
            if not preview:self.capture("30-setup-meals")
            dialog.get_by_role("button",name="Generate my plan").click()
            expect(dialog.get_by_role("heading",name="Review your plan")).to_be_visible()
            if preview:
                dialog.locator('[name=g0]').fill("1900")
                self.assertTrue(p.evaluate("chamberBack()"))
                expect(dialog.locator("[name=likes]")).to_have_value("tacos, banana")
                dialog.get_by_role("button",name="Generate my plan").click()
                expect(dialog.locator('[name=g0]')).to_have_value("1900")
                back=dialog.get_by_role("button",name="Back",exact=True)
                back.click()
                back.click()
                expect(dialog.get_by_label("Resistance bands",exact=True)).to_be_checked()
                back.click()
                expect(dialog.locator("[name=age]")).to_have_value("30")
                expect(dialog.get_by_label("Strength",exact=True)).to_be_checked()
                dialog.get_by_role("button",name="Continue").click()
                dialog.get_by_role("button",name="Continue").click()
                dialog.locator("[name=likes]").fill("banana")
                dialog.get_by_role("button",name="Generate my plan").click()
                expect(dialog.locator('[name=g0]')).not_to_have_value("1900")
                back.click()
                self.capture("plan-builder-back")
                dialog.get_by_role("button",name="Generate my plan").click()
            expect(dialog).to_contain_text("Muscle gain, Strength")
            self.assertGreater(dialog.locator('label').filter(has_text="Foods you like").count(),0)
            self.assertFalse(any("bean" in label.lower() for label in dialog.locator('label:has([name=food])').all_text_contents()))
            if not preview:self.capture("31-setup-review")
            dialog.get_by_role("button",name="Finish preview" if preview else "Save personalized plan").click()
            expect(dialog).to_have_count(0)
        complete(True)
        self.assertEqual(p.evaluate("JSON.stringify(S)"),snapshot)
        p.evaluate("window.nexusFirstSetup()")
        complete(False)
        self.assertEqual(p.evaluate("[S.setup13,S.profile14.diet,dayRoutine(0)[0][0]]"),[True,"Vegetarian","Goblet squat"])
        p.reload()
        self.assertTrue(p.evaluate("S.setup13"))
        self.assertEqual(p.evaluate("S.profile14.goals"),["Muscle gain","Strength"])
        self.assertEqual(p.evaluate("S.profile14.equipmentChoices"),["Dumbbells","Resistance bands"])
        self.assertIn("Resistance band",p.evaluate("dayRoutine(0).map(r=>r[0]).join(' ')"))
        self.assertEqual(p.evaluate("S.likedFoods"),"tacos, banana")
        self.assertTrue(p.evaluate("Object.values(S.weekPlans201).flat().some(p=>/banana/i.test(p.name))"))
        self.assertEqual(p.evaluate("total201().totals[0]"),0)

    def test_mobile_screens(self):
        self.page.add_init_script("window.ChamberNative={friendsProof:()=>''}")
        self.open()
        p=self.page
        # Representative saved fitness records, confined to this test browser.
        p.evaluate("""() => {
          S.week=3; S.day=0; S.carbGoal=260; S.fatGoal=75;
          Object.assign(log(),{breakfast:true,breakfastChoice:0,lunch:true,lunchChoice:0,shake:true,shakeChoice:1,dinnerDone:true,dinner:2,water:1.75,done0:true,sets19_0:[{w:75,r:8}]});
          for(const week of [1,2]) for(const day of [0,1,3,4]){
            const l=S.logs[week+'-'+day]??={};dayRoutine(day,week).forEach((r,i)=>l['done'+i]=true);
          }
          const recipes=recipesFor201();
          S.weekPlans201={3:[0,3,11].map((i,d)=>createPlan201(recipes[i],d,2))};
          S.measure17=[];
          for(const [part,start,change] of [['Body weight',154,-.8],['Body fat %',16,-.3],['Waist',32,-.1],['Chest',39,.1],['Left biceps',13.5,.1],['Left thigh',22,.1],['Neck',15,0],['Hips / glutes',37,0]]){
            for(let i=0;i<4;i++)S.measure17.push({part,date:'2026-11-'+[2,9,16,23][i].toString().padStart(2,'0'),v:start+i*change});
          }
          save();render();
        }""")
        for width in [320,393,430]:
            p.set_viewport_size({"width":width,"height":852})
            for i,name in enumerate(["Home","Training","Nutrition","Groceries","Progress"]):
                self.main_tab(name)
                self.fit()
                if name=="Training":
                    page=p.locator("#rb-screen")
                    expect(page.locator(".chamber-readouts")).to_contain_text("1 / 6")
                    expect(page.locator(".training-console .tiles button")).to_have_count(4)
                if width==393:self.capture(f"0{i+1}-{name.lower()}")
        p.set_viewport_size(MOBILE)
        for name,tabs in [("Training",["Week","Exercises"]),("Nutrition",["Plan","Consumed"]),
                          ("Groceries",["Pantry","Meal Plan"]),("Progress",["Photos","Trends"])]:
            self.main_tab(name)
            for tab in tabs:
                p.locator(".rb-tabs").get_by_text(tab,exact=True).click()
                expect(p.locator(".rb-tabs .rb-selected")).to_have_text(tab)
                self.fit()
                if tab in {"Week","Meal Plan","Trends"}:
                    self.capture({"Week":"12-training-week","Meal Plan":"13-meal-plan","Trends":"14-trends"}[tab])
        self.main_tab("Progress")
        p.locator(".rb-trend circle").first.click()
        expect(p.locator('.rb-panel').filter(has=p.locator('.rb-trend')).first).to_contain_text("lb")

    def test_library_custom_video_and_backups(self):
        self.open("training/exercises")
        p=self.page
        p.get_by_role("button",name="Exercise library",exact=True).click()
        library=p.locator(".asc11-dialog:visible").last
        library.locator("[data-search]").fill("Dumbbell bench press")
        library.get_by_text("☆ Favorite",exact=True).click()
        library.get_by_role("button",name="Movement",exact=True).click()
        expect(p.locator(".movement-overlay .demo-frame")).to_be_visible()
        p.get_by_label("Close",exact=True).click()
        library.locator("[data-search]").fill("Cat cow")
        library.get_by_role("button",name="Movement",exact=True).click()
        upload=p.get_by_label("Exercise video on this device")
        expect(upload).to_be_visible()
        # Produce a short, playable test clip in the browser itself.
        video=p.evaluate("""async()=>{
          const canvas=document.createElement('canvas');canvas.width=canvas.height=40;
          const stream=canvas.captureStream(10), chunks=[];
          const recorder=new MediaRecorder(stream,{mimeType:'video/webm'});
          const ready=new Promise(resolve=>{recorder.onstop=async()=>resolve(Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer())))});
          recorder.ondataavailable=e=>chunks.push(e.data);recorder.start();
          for(let i=0;i<4;i++){canvas.getContext('2d').fillRect(i*5,3,4,4);await new Promise(r=>setTimeout(r,105))}
          recorder.stop();stream.getTracks().forEach(t=>t.stop());return await ready;
        }""")
        upload.set_input_files({"name":"fixture.webm","mimeType":"video/webm","buffer":bytes(video)})
        expect(p.get_by_text("Video saved on this device.")).to_be_visible()
        p.get_by_label("Close",exact=True).click()
        library.get_by_role("button",name="Movement",exact=True).click()
        expect(p.locator("#rb-dialog video")).to_be_visible()
        self.assertTrue(p.locator("#rb-dialog video").evaluate("v=>v.loop && v.controls"))
        p.get_by_label("Close",exact=True).click()
        library.get_by_role("button",name="Close",exact=True).click()
        p.get_by_role("button",name="Menu",exact=True).click()
        with p.expect_download() as download:
            p.get_by_role("button",name="Export backup",exact=True).click()
        data=json.loads(download.value.path().read_text())
        self.assertTrue(data["fav16"])
        p.evaluate("S.carbGoal=321;save()")
        p.get_by_role("button",name="Menu",exact=True).click()
        p.once("dialog",lambda d:d.accept())
        p.get_by_label("Restore JSON backup").set_input_files({
            "name":"backup.json","mimeType":"application/json","buffer":json.dumps(data).encode()
        })
        p.wait_for_function("S.carbGoal !== 321")
        self.assertEqual(p.evaluate("S.fav16"),data["fav16"])

    def test_gallery_measurements_and_settings(self):
        self.open("progress")
        p=self.page
        p.locator('#rb-screen [data-card="Body measurements"]').get_by_role("button",name="Edit").click()
        form=p.locator(".asc11-dialog form").first
        form.locator("[name=part]").select_option("Body weight")
        form.locator("[name=unit]").select_option("kg")
        form.locator("[name=value]").fill("70")
        form.get_by_role("button",name="Save measurement").click()
        expect(p.locator(".asc11-dialog")).to_contain_text("70")
        p.locator(".asc11-dialog [data-close17]").click()
        expect(p.locator("#rb-screen .rb-statgrid").first).to_contain_text("154.3 lb")
        p.evaluate("S.units16={weight:'kg',length:'cm',water:'L'};save();render()")
        expect(p.locator("#rb-screen .rb-statgrid").first).to_contain_text("70 kg")
        p.get_by_role("button",name="View all").click()
        gallery=p.locator(".asc11-dialog")
        gallery.locator("input[name=photo]").set_input_files(ROOT/"icon-192.png")
        gallery.get_by_role("button",name="Save photo").click()
        expect(gallery.get_by_role("status")).to_have_text("Photo saved")
        gallery.locator("[data-compare]").first.select_option(index=1)
        self.assertTrue(gallery.locator("[data-img]").first.get_attribute("src").startswith("data:image"))
        with p.expect_download() as download:
            gallery.get_by_role("button",name="Export photo backup").click()
        self.assertEqual(len(json.loads(download.value.path().read_text())),1)
        gallery.locator("[data-close17]").click()
        p.reload()
        expect(p.get_by_role("button",name="Open Front progress photo")).to_be_visible()
        p.get_by_role("button",name="Menu",exact=True).click()
        p.get_by_role("button",name="Screen effects & sound").click()
        p.locator("#rb-dialog input[type=range]").fill("27")
        p.locator("#rb-dialog input[type=range]").dispatch_event("change")
        self.assertEqual(p.evaluate("JSON.parse(localStorage.getItem('saiyan-nexus-power94')).volume"),27)

    def test_studio_gestures_presets_and_storage_failure(self):
        self.open()
        p=self.page
        p.locator("#rb-screen .scene-shortcut").click()
        studio=p.locator(".studio")
        studio.locator("[data-preset=progress]").click()
        studio.get_by_text("Artwork & crop",exact=True).click()
        crop=studio.locator(".crop-preview");crop.scroll_into_view_if_needed()
        rect=crop.bounding_box();cx=rect["x"]+rect["width"]/2;cy=rect["y"]+rect["height"]/2
        cdp=self.context.new_cdp_session(p)
        def touch(kind, distance):
            points=[] if kind=="touchEnd" else [{"x":cx-distance,"y":cy,"id":1},{"x":cx+distance,"y":cy,"id":2}]
            cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":points})
        touch("touchStart",25);touch("touchMove",47);touch("touchEnd",0)
        self.assertGreater(float(studio.get_by_label("Zoom",exact=True).input_value()),1.5)
        studio.get_by_text("Full-page preview",exact=True).click()
        studio.locator(".live-preview .mission h2").click()
        expect(studio.get_by_label("Element",exact=True)).to_have_value("Today’s workout")
        studio.get_by_label("Border",exact=True).select_option("blue")
        studio.get_by_text("Saved presets",exact=True).click()
        studio.get_by_placeholder("Preset name").fill("Chamber crop")
        studio.get_by_role("button",name="Save preset",exact=True).click()
        studio.get_by_text("Sound effects & volume",exact=True).click()
        p.locator("#rb-dialog .close-dialog").click()
        expect(studio).to_be_visible()
        p.evaluate("""() => {
          window.originalWrite=Storage.prototype.setItem;
          Storage.prototype.setItem=function(){throw new DOMException('Test quota','QuotaExceededError')};
        }""")
        studio.get_by_text("Apply theme",exact=True).click()
        expect(studio.get_by_role("status")).to_contain_text("Unable to save")
        self.assertNotIn("home",p.evaluate("S.rbThemes"))
        p.evaluate("() => { Storage.prototype.setItem=window.originalWrite }")
        studio.get_by_text("Apply theme",exact=True).click()
        p.reload()
        self.assertGreater(p.evaluate("S.rbThemes.home.zoom"),1.5)
        self.assertEqual(p.evaluate("S.rbThemes.home.cards['Today’s workout'].border"),"blue")
        self.assertEqual(p.evaluate("S.nexusPresets.at(-1).name"),"Chamber crop")

    def test_offline_asset_inventory(self):
        self.open()
        p=self.page
        p.wait_for_function("!!navigator.serviceWorker.controller")
        self.context.set_offline(True)
        failed=p.evaluate("""async () => {
          const ids=Object.keys(movementDetails);
          return (await Promise.all(ids.map(async id=>{
            const img=new Image();img.src='demos/'+id+'.webp';
            try{await img.decode();return img.naturalWidth===640&&img.naturalHeight===210?null:id}catch{return id}
          }))).filter(Boolean);
        }""")
        self.assertEqual(failed,[])
        cache=p.evaluate("""async()=>{const name=(await caches.keys()).find(n=>n.includes('@')&&n.includes('1.4-'));
          return (await (await caches.open(name)).keys()).map(r=>r.url.split('/saiyan-nexus/')[1])}""")
        self.assertIn("movement14.js",cache)
        self.assertIn("nexus14.css",cache)
        self.assertEqual(len(cache),len(set(cache)))
        self.assertTrue(p.evaluate("document.fonts.check('italic 700 20px \"Barlow Condensed\"')"))

    def test_v14_update_with_open_workout(self):
        old=self.folder/"previous-v14";old.mkdir()
        archive=subprocess.check_output(["git","archive","33a3429"],cwd=ROOT)
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            tar.extractall(old,filter="data")
        site=self.folder/"saiyan-nexus"
        site.unlink();site.symlink_to(old,target_is_directory=True)
        self.addCleanup(lambda:(site.unlink(),site.symlink_to(ROOT,target_is_directory=True)))
        self.page.goto(self.url+"#training")
        p=self.page
        p.wait_for_function("!!navigator.serviceWorker.controller")
        p.get_by_label("Training day").select_option("0")
        p.locator("#rb-screen .rb-cta").click()
        p.locator(".nx-set-inputs input").first.fill("47")
        site.unlink();site.symlink_to(ROOT,target_is_directory=True)
        p.evaluate("""async () => {
          const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
          const registration=await navigator.serviceWorker.ready;
          await registration.update();await changed;
        }""")
        expect(p.locator(".nx-set-inputs input").first).to_have_value("47")
        p.get_by_role("button",name="Pause / save").click()
        self.context.set_offline(True)
        p.reload()
        expect(p.locator("#rb-screen .scene-art")).to_have_attribute("src","vegeta-header.webp")
        p.get_by_role("button",name="Resume workout").click()
        expect(p.locator(".nx-set-inputs input").first).to_have_value("47")

    def test_v131_upgrade_offline(self):
        old=self.folder/"original";old.mkdir(exist_ok=True)
        archive=subprocess.check_output(["git","archive",BASELINE],cwd=ROOT)
        with tarfile.open(fileobj=io.BytesIO(archive)) as tar:
            tar.extractall(old,filter="data")
        site=self.folder/"saiyan-nexus"
        site.unlink();site.symlink_to(old,target_is_directory=True)
        self.addCleanup(lambda:(site.unlink(),site.symlink_to(ROOT,target_is_directory=True)))
        p=self.page;p.goto(self.url)
        expect(p).to_have_title("Saiyan Nexus · V1.3.1")
        p.wait_for_function("!!navigator.serviceWorker.controller")
        p.evaluate("""async () => {
          S.week=4;S.day=1;Object.assign(log(),{water:2.25,sets19_1:[{w:95,r:8}],done1:true});
          S.templates11=[{name:'Saved routine',r:routine(),n:days}];S.carbGoal=288;
          S.rbThemes={home:{art:'art/battlefield.webp',x:38,zoom:1.3}};
          S.weekPlans201={4:[createPlan201(recipesFor201()[0],1,2)]};
          S.measure17=[{part:'Waist',date:'2026-11-21',v:32}];S.units16={water:'cups',length:'cm',weight:'kg'};
          save();localStorage.setItem('saiyan-nexus-audio',JSON.stringify({sv:23}));
          await foodPhotoStore201('readwrite',s=>s.put('saved food photo','saved-id'));
          const foreign=await caches.open('other-application');await foreign.put('/other-app/item',new Response('kept'));
        }""")
        fields=["logs","templates11","carbGoal","rbThemes","weekPlans201","measure17","units16"]
        before=p.evaluate("(keys)=>Object.fromEntries(keys.map(k=>[k,S[k]]))",fields)
        site.unlink();site.symlink_to(ROOT,target_is_directory=True)
        p.evaluate("""async () => {
          const changed = new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(true), {once:true}));
          const reg=await navigator.serviceWorker.ready; await reg.update(); await changed;
        }""")
        self.context.set_offline(True)
        p.reload()
        expect(p).to_have_title("Saiyan Training Chamber · V1.4")
        expect(p.locator("#rb-dock button")).to_have_count(5)
        self.assertEqual(p.evaluate("(keys)=>Object.fromEntries(keys.map(k=>[k,S[k]]))",fields),before)
        self.assertEqual(p.evaluate("localStorage.getItem('saiyan-nexus-audio')"),'{"sv":23}')
        self.assertEqual(p.evaluate("foodPhotoStore201('readonly',s=>s.get('saved-id'))"),"saved food photo")
        self.assertTrue(p.evaluate("caches.has('other-application')"))
        for i in range(5):
            p.locator("#rb-dock button").nth(i).click()
            p.locator("#rb-screen .scene-art").evaluate("img=>img.decode()")
        p.locator("#rb-dock button").nth(1).click()
        p.locator(".muscle-btn").first.click()
        self.assertTrue(p.evaluate("""async()=>{const id=movementId(dayRoutine(S.day)[0][0]);const r=await fetch('demos/'+id+'.webp');return r.ok && (await r.blob()).size>100}"""))
        self.assertEqual(p.evaluate("S.logs['4-1'].sets19_1[0].w"),95)


if __name__ == "__main__":
    unittest.main(verbosity=2)
