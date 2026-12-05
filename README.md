# Saiyan Nexus V1.4

Saiyan Nexus is a device-local fitness app for training, meals, grocery planning and progress tracking. Home, Training, Nutrition, Groceries and Progress each have a full-height illustrated environment, a compact power badge and a shared dock. On Home, open the star → Character artwork → View all 21 to choose a character. Apply Theme saves the selection. The full-width Scan Food bar opens the scanner on Home and Nutrition. Choose Tools on a destination to open its detailed editors. Home → My plan & tools contains setup, settings, plan transfer and backups. Tap the week on the Home workout card to change the active week and day.

Theme Studio → **Background artwork** selects original page illustrations, characters or an upload. Adjust background size and horizontal or vertical position independently of the foreground portrait. **Artwork & crop** adjusts the foreground and includes the original illustrations under **Choose a scene**.

## Run locally

Scan Food → Food photo automatically reads a package front or estimates a prepared meal. Barcode opens the live rear camera. Nutrition → Tools → Food & meal library searches 62,753 catalog records and your existing meals.

For automatic photo recognition, catalog search and barcode lookup, follow the [scanner setup](scanner/README.md).

For the static app, run `python3 -m http.server 3000` and open `http://localhost:3000/`. There is no application build step. The service worker installs the shell, fonts, sounds, artwork and movement references for offline use. Barcode product lookup requires connectivity.

## Saved data

Use the same browser profile, site origin and repository path when upgrading an existing installation. The fitness storage key, photo databases, manifest ID and worker scope carry forward from V1.3.1.

Menu → Export backup downloads fitness records, plans and saved themes. Progress → Photos → View all has a separate photo backup. Food photos, imported sounds and personal exercise videos use device-local media stores. A separate development origin has its own storage.

## Development

Edit the active presentation in `nexus14.js` and `nexus14.css`. Movement references and playback controls live in `movement14.js`. The original plan, nutrition and advanced-tool engines run from `index.html`. The V1.3 text documents describe the historical release.

Run `python3 scripts/update-cache.py` after changing application code or offline assets. The file is committed so a static host can serve the release directly. Use `--check` to verify the cache revision.

[Changelog](CHANGELOG.md) · [Verification and mobile screenshots](review/README.md)
