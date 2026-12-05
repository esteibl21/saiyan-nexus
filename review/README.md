# V1.4 review

## Mobile screenshots

These are Chromium viewport captures from the running app. The primary screens use a synthetic workout and nutrition history. The gallery shows the upload controls for an empty photo collection. Test data is created inside isolated browser profiles.

![Home, Training, Nutrition, Groceries and Progress at 393 × 852](main-screens.jpg)

| Screen | Full-size capture | Related views |
| --- | --- | --- |
| Dashboard | [Home](mobile/01-home.png) | [Food scanner](mobile/11-food-scanner.png) |
| Gravity Room | [Training](mobile/02-training.png) | [Week](mobile/12-training-week.png) · [Guided workout](mobile/07-guided-workout.png) · [Movement and anatomy](mobile/08-movement.png) |
| Senzu Bean Station | [Nutrition](mobile/03-nutrition.png) | [Meal plan](mobile/13-meal-plan.png) |
| Capsule Corp | [Groceries](mobile/04-groceries.png) | [Pantry](mobile/10-pantry.png) |
| Training Progress | [Overview](mobile/05-progress.png) | [Trends](mobile/14-trends.png) |
| Theme Studio | [Theme selection and live preview](mobile/06-theme-studio.png) | [Artwork positioning and crop](mobile/09-studio-crop.png) |

## Comparison with the four references

| Supplied reference | Comparison with the browser captures |
| --- | --- |
| [01 · Dashboard and destinations](../design-references/01-dashboard-reference.webp) | Character artwork leads each screen. The dashboard pairs a workout action with six editable intake tiles and the supplied sunset panorama. The three secondary destinations retain tabs and dense, editable records. |
| [02 · Gravity Room](../design-references/02-gravity-room-reference.webp) | The red chamber and Vegeta sit above a live power badge, weekly progress, four intake tiles, a gold workout action and anatomy-led exercise rows. The day selector and weekly view work with saved routines. |
| [03 · Full app](../design-references/03-full-app-reference.webp) | The same illustrated dock and metal frame geometry carry across the five screens. Nutrition uses a calorie ring and macro bars, Groceries groups ingredient quantities, and Progress plots recorded measurements. The supplied Bulma illustration represents Capsule Corp. |
| [04 · Theme Studio](../design-references/04-theme-studio-reference.webp) | Three illustrated theme choices, a selected-state indicator, a themed dock preview and an Apply control follow the reference. The scrollable editor adds a working page preview, crop canvas and per-component editing below the choices. |

## Browser checks

**10 of 10 tests passed** in 45.668 seconds on Chromium 156.0.8078.79 (Linux), using application commit `24f0e56`. The offline cache revision check passed. Node parsed the 31 inline scripts, both active JavaScript files and the service worker. [Test output](test-results.txt)

The suite launches Chromium against a local HTTP server at a repository subpath. The five primary screens were checked at 320, 393 and 430 CSS pixels wide. All fourteen saved captures use 393 × 852.

| Area | Checks |
| --- | --- |
| Dashboard and navigation | Edit all five macro entries, add and undo water, reload and follow browser Back through weekly training and legacy tools. |
| Guided training | Check both loop positions, reduced-motion startup, manual stepping, front/back diagrams, cancelled quick weights, kg set logging, pause, resume, set editing and finish. |
| Library and backups | Open a library movement, save a favorite, upload and reopen a custom looping video, then export and restore a fitness JSON backup. |
| Meals and shopping | Plan two servings, purchase an ingredient into pantry, log the meal once, change a meal time, and save a scanned food with a local photo. |
| Progress and settings | Enter a measurement in kg, switch display units, save a photo, compare it, export the gallery backup, reload the thumbnail and persist an effect volume change. |
| Theme Studio | Exercise page and app scope, preset selection, upload, zoom, drag, two-touch pinch, live component selection, panel effects, sound settings, named presets, cancel, reload, reset and a simulated storage failure. |
| Offline and upgrade | Install V1.3.1 from commit `0f78ec9`, save records through its engine, update its worker at the same origin, switch offline immediately, reopen all five screens and load a local demo. Check saved logs, routine template, meal plan, measurement, goals, units, theme, audio preference and food-photo store. Decode the local movement strips offline. |

### Reproduce

Use Python 3.12 with the `playwright` package and a compatible Chromium browser. Set `CHROMIUM_PATH` if the executable is outside the normal search path. The upgrade test reads the V1.3.1 baseline from Git history.

```sh
python3 scripts/update-cache.py --check
node --check nexus14.js
node --check movement14.js
node --check sw.js
NEXUS_SCREENSHOTS=review/mobile python3 tests/browser.py
```

Physical iOS and Android installation, hardware camera capture, audible playback and a live Open Food Facts response remain unverified. The scanner test used an uploaded image. The gesture test used Chromium touch input.

[Regression suite](../tests/browser.py)
