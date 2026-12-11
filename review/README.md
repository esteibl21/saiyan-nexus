# V1.4 review

## Android 1.4.13

Open **Nutrition → Today** to log a custom meal or track a fast. Use **Nutrition → Plan** to add or remove meals for a day and see how servings affect each nutrient. **Training → Create workout plan** starts a weekly routine. [Nutrition and fasting](1.4.13-nutrition.jpg) · [Workout setup, height and panel framing](1.4.13-mobile-tools.jpg)

Choose an intro under **Profile & settings → Loading screens**. Goku’s red energy turns gold. Majin Vegeta and teen Gohan gain intermittent electrical arcs. Future Trunks transforms on the supplied recording. [Watch Goku on a phone-sized frame](1.4.13-aura-preview.mp4) · [All four transformations](1.4.13-transformations.jpg) · [Majin forehead mark](1.4.13-majin-mark.jpg) · [Portrait variants and round crops](1.4.13-majin-portraits.jpg) · [Live Training and its preview](1.4.13-training-preview.jpg)

## Android 1.4.12

Goku, Majin Vegeta and teen Gohan each have an edge-to-edge transformation with matching audio. The motion fills the display in either orientation. **Menu → Screen effects & sound → Loading screen** selects a fighter or rotates through all three.

After the intro, a blue-white arc accompanies the original power-up sound. Bottom tabs play Instant Transmission when switching pages. Adjust either under **Menu → Screen effects & sound**.

Hold a card for three seconds or use **Menu → Customize a panel**. Red, white and green metallic frames work alongside lightning and aura. In Friends, **Done** saves the circular crop to your device. [All six mobile screens](1.4.12-mobile.jpg) · [Portrait loading screens](1.4.12-loading-screens.jpg) · [Landscape](1.4.12-landscape.jpg) · [Border choices](1.4.12-border-colors.jpg) · [Circular portrait crop](1.4.12-portrait-crop.jpg)

## Android 1.4.11

Hold a panel for three seconds to open a small thumbnail picker on the current screen. Choose **Clips**, **Photos** or **Borders**. Tap a thumbnail to preview it on that panel, then **Apply** or **Cancel**. **Upload artwork** accepts a local image, GIF or video. [The inline picker](1.4.11-panel-picker.jpg) · [All six screens](1.4.11-mobile.jpg)

## Android 1.4.10

Open **Themes → Customize** and choose the panel under **Element**. Tap one of the six **Panel clips**, or use **Card artwork** for a local image, animated GIF or video. **Border effect** offers SSJ2 lightning, Golden aura, or Golden aura + lightning. **Animate border** switches the selected effect between moving and still. **Apply theme** saves it.

In **Friends → Edit profile → Choose character**, tap a character to browse their forms. The expand control on each form previews it before selection. Friend portraits and the group illustration also support pinch, drag, **+**, **−** and **Fit**. [Friends portrait picker and zoom](1.4.10-friend-portraits.jpg)

[Animated panel preview](1.4.10-panel-preview.webp) · [Three border treatments](1.4.10-border-options.jpg) · [All six screens](1.4.10-mobile.jpg)

## Android 1.4.9

Home and Friends now draw their artwork from the top edge on Android phones with a camera cutout. The comparison shows the same Gohan portrait and Friends illustration at 393 × 852 with a simulated 36-pixel inset. The menu and theme buttons keep their clearance. Friends displays the full group illustration at its original 3:2 ratio.

[Before and after](1.4.9-header-comparison.jpg) · [All six screens](1.4.9-mobile.jpg)

## Android 1.4.8

Tap **Invite a friend** to share an invitation. The other person can share the message to Training Chamber or use **Add friend → Paste**. Both paths open a request for review. The inviting person accepts it in Friends. [Mobile invitation screens](1.4.8-invitations.jpg)

## Android 1.4.7

The Friends tab opens the Z Fighters reunion illustration and the roster. The illustration uses a landscape crop, with the title, Menu and Theme Studio in a strip below it. At 320, 393 and 430 CSS pixels, the artwork retained its full frame and the controls cleared the cast. All screenshots use sample data.

[Friends on a phone](1.4.7-friends.jpg) · [All six Android destinations](1.4.7-mobile.jpg)

## Android 1.4.6

[Android 1.4.6 launch, button symbols and Friends](1.4.6-android.jpg) · [Five mobile screens](1.4.6-pages.jpg)


## Friends and transformation badges

The mobile review shows a sample accepted friend and their training profile. The rectangular portrait is selected by the member. The round badge shows the form earned from XP, with the numeric level alongside it. [Friends list and profile](friends.jpg)

## Android header on phones with a camera cutout

At 393 CSS pixels wide with a 36-pixel top inset, the previous Home shortcut covered the Saiyan label and the start of Training. Android 1.4.3 reserves the inset for the entire header. [Compare the Home header before and after](android-header-comparison.jpg)

## Android editions and character artwork

The Home Themes button opens a gallery of 37 characters. Each portrait opens its versions. The 87 original and new pictures are available offline. At 393 × 852, the gallery shows six thumbnails at a time. Majin Vegeta has clearance above his hair and appears with the compact power panel. [Character picker, versions and applied theme](character-gallery.jpg)

Both release installers passed Android signature and package checks and installed on an Android 15 emulator. The device-approval instrumentation test used a disposable authority to verify first activation, persistence, denial on a second phone, and rejection of a forwarded code. See [test results](test-results.txt).

The clean Android edition first asks the owner to approve this phone. The recipient then chooses their profile, training and meal preferences and reviews the plan. [Walk through activation and setup](recipient-setup.html). These screenshots use synthetic inputs. The personal edition offers the same flow under **Menu → Preview new-user setup**. [New-user setup](new-user-setup.jpg)

Today’s exercise list exposes Add, Remove and Restore. Regression checks cover set history, paused workout entries, empty days and persistence after reopening the app. [Today’s exercise list](mobile/27-edit-today.png)


## Automatic food recognition

![Photo match, live barcode camera and expanded food library](food-scanner.jpg)

The preview matched three different front-of-pack photographs to Doritos Flamin’ Hot Limón. Each returned the USDA 28 g serving with 150 kcal, 2 g protein, 18 g carbohydrate, 8 g fat and 1 g fiber. A browser test changed the portion and reopened the confirmed entry. [Automatic photo result](mobile/23-package-photo.png) · [Photo credit](../tests/fixtures/README.md) · [USDA record](https://fdc.nal.usda.gov/food-details/2672118/nutrients)

The camera test used a Chromium virtual video device. It presented a package front followed by its barcode. The app decoded the frames, loaded the product and stopped the camera. Other checks covered denied permission, a late permission response after switching tabs, and a product lookup outage. The expanded catalog contains 62,753 USDA records and supports saving a food independently of logging it. [Live camera](mobile/26-barcode-camera.png) · [Barcode result](mobile/24-live-barcode-result.png) · [Food library](mobile/25-expanded-food-library.png)

## Lookout

![Previous and updated Progress at 393 × 852](lookout-comparison.jpg)

The Lookout now fits the phone width, revealing more of the approach to the tower. Theme Studio includes the original scenes and character artwork, independent foreground and background sizing, and horizontal and vertical positioning. [Background controls](mobile/22-theme-background.png)

The bundled taco photo automatically filled a USDA estimate. The test selected a different preparation, changed the serving to 150 g and reopened the saved log. [Prepared-meal estimate](mobile/20-food-photo-suggestions.png) · [Serving review](mobile/21-scanner-serving.png) · [Service setup](../scanner/README.md)

## Character framing

![Upper-body crops on Home, Training, Nutrition and Groceries](character-framing.jpg)

The two supplied character renders place the face beside the title and the chest above the first card. The four default portraits use this framing. The mobile checks cover the top of Goku’s hair, Vegeta’s hair, Korin’s ears and Bulma’s bow, including clearance from the power badge and readouts. Progress uses the Lookout landscape.

## Dashboard comparison

![Previous and updated Home at the same mobile viewport](dashboard-comparison.jpg)

The latest Home render places the power badge inside the illustration and keeps four primary nutrition trackers together. The updated build uses the saved XP, rank, intake values and program day in that layout. All five pages share the badge and illustrated dock. Each page has its own setting, including Korin’s tower, the Capsule Corp lab and the Lookout terrace.

## Gravity Room comparison

![Supplied render, earlier V1.4 and updated V1.4](gravity-room-comparison.jpg)

The chamber scene now runs behind the live controls. Day selection, weekly progress and four editable intake tiles sit together above the illustrated workout button. The two smaller badges show the selected routine’s exercise count and completions. Both app screenshots use the same representative saved records.

## Mobile screenshots

These are Chromium viewport captures from the running app. The primary screens use a synthetic workout and nutrition history. The gallery shows the upload controls for an empty photo collection. Test data is created inside isolated browser profiles.

![Home, Training, Nutrition, Groceries and Progress at 393 × 852](main-screens.jpg)

| Screen | Full-size capture | Related views |
| --- | --- | --- |
| Dashboard | [Home](mobile/01-home.png) | [Food scanner](mobile/11-food-scanner.png) · [My plan & settings](mobile/19-plan-and-settings.png) |
| Gravity Room | [Training](mobile/02-training.png) | [Week](mobile/12-training-week.png) · [Guided workout](mobile/07-guided-workout.png) · [Movement and anatomy](mobile/08-movement.png) |
| Senzu Bean Station | [Nutrition](mobile/03-nutrition.png) | [Meal plan](mobile/13-meal-plan.png) · [Nutrition tools](mobile/17-nutrition-tools.png) |
| Capsule Corp | [Groceries](mobile/04-groceries.png) | [Pantry](mobile/10-pantry.png) · [Integrated meal rotation](mobile/18-meal-rotation.png) |
| Training Progress | [Overview](mobile/05-progress.png) | [Trends](mobile/14-trends.png) |
| Theme Studio | [Theme selection and live preview](mobile/06-theme-studio.png) | [Character roster](mobile/15-character-roster.png) · [Applied Broly scene](mobile/16-broly-theme.png) · [Artwork positioning and crop](mobile/09-studio-crop.png) |

## Comparison with the four references

| Supplied reference | Comparison with the browser captures |
| --- | --- |
| [01 · Dashboard and destinations](../design-references/01-dashboard-reference.webp) | Character artwork leads each screen. The dashboard pairs a workout action with six editable intake tiles and the continuous highlands illustration. The three secondary destinations retain tabs and dense, editable records. |
| [02 · Gravity Room](../design-references/02-gravity-room-reference.webp) | Vegeta appears beside the live power badge in the red chamber. Weekly progress, four intake tiles, a gold workout action and anatomy-led exercise rows follow. The day selector and weekly view work with saved routines. |
| [03 · Full app](../design-references/03-full-app-reference.webp) | The same illustrated dock and metal frame geometry carry across the five screens. Nutrition pairs the calorie ring, macro bars and framed meal rows with one full-width scan action, Groceries groups ingredient quantities, and Progress plots recorded measurements. The Capsule Corp lab illustration features Bulma. |
| [04 · Theme Studio](../design-references/04-theme-studio-reference.webp) | Three illustrated theme choices, a selected-state indicator, a themed dock preview and an Apply control follow the reference. The character picker shows four portraits immediately and expands to all 21. The editor includes a working page preview, crop canvas and per-component editing. |

## Browser checks

**22 of 22 tests passed** against the extracted ZIP from application commit `6cf9ac4`. Chromium 156.0.8078.79 ran the 15 app tests in 128.070 seconds and the seven scanner integration tests in 74.571 seconds. The offline cache revision check passed. Node parsed the 31 inline scripts, all three active JavaScript files and the service worker. [Test output](test-results.txt)

The suite launches Chromium against a local HTTP server at a repository subpath. The five primary screens were checked at 320, 393 and 430 CSS pixels wide. All 26 saved captures use 393 × 852.

| Area | Checks |
| --- | --- |
| Dashboard and navigation | Open each full-width Scan Food action at mobile widths, edit all five macro entries, add and undo water, reload and follow browser Back through weekly training and legacy tools. |
| Integrated tools | Open the weekly plan, dinner portions, meal rotation and full progress editor offline. Check reload and Back, change the selected day in week 14, reopen the app, and return from Theme Studio to the tools directory. |
| Guided training | Check both loop positions, reduced-motion startup, manual stepping, front/back diagrams, cancelled quick weights, kg set logging, pause, resume, set editing and finish. |
| Library and backups | Open a library movement, save a favorite, upload and reopen a custom looping video, then export and restore a fitness JSON backup. |
| Meals and shopping | Plan two servings, purchase an ingredient into pantry, log the meal once, change a meal time, and save a scanned food with a local photo. |
| Progress and settings | Enter a measurement in kg, switch display units, save a photo, compare it, export the gallery backup, reload the thumbnail and persist an effect volume change. |
| Portrait framing | Check the head and chest landmarks at 320 × 740, 393 × 852 and 430 × 932. Reload a saved crop from the earlier build, edit a new portrait in Theme Studio and check the crop canvas, live preview and applied result. |
| Theme Studio | Select the supplied Vegeta and Android 18 portraits and all three new banners. Exercise page and app scope, preset selection, upload, zoom, drag, two-touch pinch, live component selection, panel effects, sound settings, named presets, cancel, reload, reset and a simulated storage failure. |
| Offline and upgrade | Install V1.3.1 from commit `0f78ec9`, save records through its engine, update its worker at the same origin, switch offline immediately, reopen all five screens and load a local demo. Check saved logs, routine template, meal plan, measurement, goals, units, theme, audio preference and food-photo store. Decode the local movement strips and all 21 character images offline. Upgrade an open earlier V1.4 session, keep a partially entered workout weight and resume it after an offline reload at `#training`. |

### Reproduce

Use Python 3.12 with the `playwright` package and a compatible Chromium browser. Set `CHROMIUM_PATH` if the executable is outside the normal search path. The upgrade tests read the V1.3.1 and earlier V1.4 baselines from Git history.

```sh
python3 scripts/update-cache.py --check
node --check nexus14.js
node --check movement14.js
node --check food-scanner.js
node --check sw.js
NEXUS_SCREENSHOTS=review/mobile python3 tests/browser.py
# After scanner setup, run with Playwright and the scanner dependencies in the same environment.
NEXUS_SCREENSHOTS=review/mobile python3 tests/food_service.py
```

Physical iOS and Android installation, hardware camera capture and audible playback remain unverified. Photo tests used prepared-meal and product-front images. Live barcode tests used camera permission and a virtual video stream. The gesture test used Chromium touch input.

[Regression suite](../tests/browser.py)

## Training Chamber editions

The five updated phone captures retain the compact Power Level plaque, upper-body character crops and continuous environments from the four references. The neutral backgrounds in the exercise library keep the illustrated movement and active muscles legible at thumbnail size.

[Five main screens](main-screens.jpg) · [Inline exercise previews](mobile/27-exercise-library.png) · [Clean installation](mobile/28-clean-install.png)

The edition tests compare complete synthetic source fields on first launch, preserve edits across reloads, and check storage isolation when both editions run on the same origin. Chromium checks the clean manifest and service worker in a persistent browser profile. The scanner tests decode a tilted Lay’s Classic barcode and verify three UPC/GTIN representations against one label. Mobile screenshots use test fixtures.

The invite-only review site checks authorization on a new launch. Signed-out requests to its HTML and profile script were denied. A restricted installation requires the host’s approved viewer sign-in.
