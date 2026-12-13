# Saiyan Training Chamber V1.4

Saiyan Training Chamber is a device-local fitness app for training, meals, grocery planning and progress tracking. Home, Training, Nutrition, Groceries and Progress each have a full-height illustrated environment, a compact power badge and a shared dock. On Home, tap **Themes**, choose a character portrait, then choose a version and tap **Apply theme**. Search by character or form, or page through six photos at a time. All 21 original portraits and their saved crops still work. The full-width Scan Food bar opens the scanner on Home and Nutrition. Choose Tools on a destination to open its detailed editors. Home → My plan & tools contains setup, settings, plan transfer and backups. Tap the week on the Home workout card to change the active week and day.

Theme Studio → **Background artwork** selects original page illustrations, characters or an upload. Adjust background size and horizontal or vertical position independently of the foreground portrait. **Artwork & crop** adjusts the foreground and includes the original illustrations under **Choose a scene**.

## Standalone Android editions

For an existing installation, open the matching update APK and tap **Update** to retain its device data. The personal update contains no backup. For a new phone, open the fresh-install personal APK or the recipient APK and tap **Install**. Android 10 and newer are supported. The app hides the status and navigation bars, including after returning from other apps. Swipe from the edge to reveal system controls temporarily. If Android asks, allow the app you used to open the file to install it. Both editions appear in the launcher and store their fitness records separately. The personal edition imports the supplied backup on first launch. The recipient edition starts with a new profile and opens its setup after activation.

Give each person their own installer, **Codi** (formerly Recipient 1), **Kyle** (Recipient 2) or **Danielle** (Recipient 3). Each edition accepts one approved installation. Each person opens the app and taps **Share device request**. Recipient 2’s request starts with `R2-` and requires version 1.4.4 or newer of the personal app. Recipient 3 requests start with `R3-` and require personal version 1.4.40 or newer. In your personal app, open **Menu → Approve a recipient**, select the private owner key when prompted, and paste the request. Return the approval code to that person. The code is bound to their app installation. Keep the owner key and personal APK private. An uninstall removes that installation’s device key. Use in-place updates to retain access and records.

Open **Menu → Preview new-user setup** for a walkthrough using sample inputs. Previewing the plan leaves your profile alone. On **Training → Today**, **Add exercise** adds a catalog movement or a custom entry for that day. Tap **×** beside an exercise to remove it. **Restore** brings back its sets and logged weights.

For a local APK build, install the Android 35 platform and Build Tools 35.0.0, a JDK, and the pinned model in the scanner directory. Build the first recipient with `--edition shared`, the second with `--edition shared2` and the third with `--edition shared3`. Keep that package ID for each person’s future updates. Run `python3 scripts/build-android.py --help` for the edition, credentials and cache arguments. The app bundles the workout and nutrition UI, portraits, barcode catalog, OCR and meal model. Open Food Facts provides an online fallback for barcodes outside the local catalog.

### Publishing recipient updates

Install version 1.4.49 once over each recipient’s existing app. After that, opening an approved app checks its own update channel. Tap **Install** when a newer version is available. Android may ask the recipient to allow installs from Training Chamber, then confirm the update.

To publish a release, build the three signed APKs with a higher Android version code. Name them `Saiyan-Training-Chamber-Codi-VERSION.apk`, `Saiyan-Training-Chamber-Kyle-VERSION.apk` and `Saiyan-Training-Chamber-Danielle-VERSION.apk`. Run `python3 scripts/publish-recipient-updates.py APK_DIRECTORY VERSION --sdk ANDROID_SDK --publisher-file PRIVATE_PUBLISHER_JSON`. The command verifies the signed packages, uploads and checks all three, then updates the in-app feeds and existing recipient download pages together.

## Friends on Android

Tap the Potara earrings labeled **Friends** in the Android bottom navigation. This opens the Z Fighters group portrait and your training partners. The star beside the Friends title opens Theme Studio for that page. On your first visit, choose a nickname and character portrait, then tap **Enable Friends**. The personal edition uses your existing owner key. A recipient uses their activated installation.

Tap **Invite a friend**, choose Messages and send the invitation. Your partner can share that message to **Saiyan Training Chamber**, or copy it and choose **Friends → Add friend → Paste**. They tap **Send request**. You tap **Accept** under **Friend requests**. A code from an older version also works. Each invite is valid for one request and expires after seven days.

The list shows each partner’s portrait, current transformation badge and level. Tap a partner to see XP, completed workouts, program week and completed workouts in that week. Badges follow the same 500-XP levels as the dashboard. Changes sync while the app is open and connected. **Refresh** checks immediately, and **Last checked** identifies cached results when offline. **Remove friend** ends mutual access. **Turn off sharing** deletes the online profile and its connections.

The Friends API authenticates activated installations and stores only the displayed profile, device identifiers, a credential hash and connection records. Workout logs, body measurements, photos, meals and backups stay on the phone. [Friends screenshots](review/friends.jpg)

## Run locally

Scan Food → Food photo automatically reads a package front or estimates a prepared meal. Barcode opens the live rear camera. Nutrition → Tools → Food & meal library searches 63,536 catalog records and your existing meals.

For automatic photo recognition, catalog search and barcode lookup, follow the [scanner setup](scanner/README.md).

For the static app, run `python3 -m http.server 3000` and open `http://localhost:3000/`. There is no application build step. The service worker installs the shell, fonts, sounds, artwork and movement references for offline use. Barcode product lookup requires connectivity.

## Saved data

Use the same browser profile, site origin and repository path when upgrading an existing installation. The fitness storage key, photo databases, manifest ID and worker scope carry forward from V1.3.1.

Menu → Export backup downloads fitness records, plans and saved themes. Progress → Photos → View all has a separate photo backup. Food photos, imported sounds and personal exercise videos use device-local media stores. A separate development origin has its own storage.

## Web editions and installation

A recipient opens the approved review link in their phone browser and taps **Install app**. Safari uses **Share → Add to Home Screen**. The review installation requires a connection when opening so its host can check viewer access. A separate phone or browser profile keeps its own progress.

Build an existing-site upgrade with `python3 scripts/build.py upgrade.zip`. Use `--edition shared` for a clean archive. Use `--edition personal --backup /path/to/export.json` with an archive destination outside the checkout to create a private installation. The personal archive contains the supplied backup and initializes its local profile once. Keep it private. A standard fitness JSON export does not include separately stored photos, audio or videos.

For a clean static host with device-side recognition, run `python3 scripts/build-review.py /path/to/empty-output --asset-cache /path/to/asset-cache`. Apply the host’s viewer allowlist to the whole site. The build packages the public USDA catalogs, PP-OCRv4 package reader and ONNX Runtime Web. The first prepared-meal scan downloads the pinned Food-101 model from its publisher and verifies its checksum. The Python release uses its same-origin scanner service.

## Development

Edit the active presentation in `nexus14.js` and `nexus14.css`. Movement references and playback controls live in `movement14.js`. The original plan, nutrition and advanced-tool engines run from `index.html`. The V1.3 text documents describe the historical release.

Run `python3 scripts/update-cache.py` after changing application code or offline assets. The file is committed so a static host can serve the release directly. Use `--check` to verify the cache revision.

[Changelog](CHANGELOG.md) · [Verification and mobile screenshots](review/README.md)
