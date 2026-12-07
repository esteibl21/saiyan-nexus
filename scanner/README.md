# Food scanner service

From the repository or extracted release, run the following commands with Python 3.11 or 3.12.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r scanner/requirements.txt
.venv/bin/python scanner/prepare_model.py
.venv/bin/python scanner/server.py --port 3000
```

Open `http://localhost:3000/` and choose **Scan food** on Home or Nutrition. The server serves the app and API on the same origin. The model setup downloads a pinned 93 MB ONNX file and checks its SHA-256. The model stays on the server. A static-only host supports manual logging and direct barcode lookup.

## Scan methods

- **Food photo** starts recognition as soon as a photo is taken or selected. The scanner checks for a readable barcode, then reads package lettering with RapidOCR. It matches the brand and distinguishing product words against USDA branded records. For prepared meals, a Food-101 classifier proposes a dish. A confident match fills all available nutrients. Ambiguous results offer other matches, food search or a barcode scan.
- **Barcode** opens the rear camera and reads live frames until a valid code is found. Camera frames stay in the browser. Typed digits work when camera access is unavailable. The service checks its local USDA records, then queries Open Food Facts for other UPCs. Changing tabs or closing the dialog releases the camera.
- **Drinks & alcohol** searches beverage records and offers pour sizes in mL and US fl oz. Generic drinks use their USDA weight per fluid ounce when available. For a packaged drink the scanner uses the label basis. You can enter a label ABV to calculate grams of ethanol.
- **Food search** and **Nutrition → Tools → Food & meal library** search 120,924 catalog records. The library can save an entry independently or open it for portion review and logging. Existing saved meals, favorites and manual entry remain available.

Branded matches use the reference label’s serving weight when available. Prepared meals start with the USDA portion when available and otherwise show a 100 g reference portion. Choose Full serving, Whole package when a net quantity is available, or Custom amount. Fractional servings, grams, weight ounces and drink volumes scale the nutrition before logging. The scanner does not infer how much someone ate. Photos sent to the recognition service are processed in memory. Confirming a photo entry saves the original in the existing device-local food-photo store.

Camera access requires HTTPS or localhost and camera permission. Recognition and catalog search require a connection to the app’s backend. Its OCR, classifier and local catalogs run without upstream internet after setup.

## API

| Method | Path | Response |
| --- | --- | --- |
| POST | `api/recognize` | Up to 2 MiB of JPEG, PNG or WebP returns the match, alternatives and recognition type. |
| GET | `api/foods?q=tacos` | Up to 12 matches across prepared and packaged foods, catalog size, source IDs, nutrients per 100 g and label serving weights where available. |
| GET | `api/barcode/3017620422003` | Packaged product name, GTIN and per-100-g values. |

The response keys `c`, `p`, `f`, `carb` and `fat` represent kcal, protein, fiber, carbohydrate and fat. Caffeine and sodium are in mg. Total sugar, saturated fat and ethanol are in grams. The per100g field carries per-100-mL values when basis is ml. A null nutrient is unreported.

## Sources

- The bundled branded catalog contains 115,493 US packaged-food records from the USDA April 2025 download. It includes Frito-Lay manufacturer records and the 028400 UPC range. It takes the latest record per selected UPC, excludes discontinued records, and keeps common brands plus a deterministic sample across the remaining brands. The import script records the selection and nutrient columns. [USDA source ZIP](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_branded_food_csv_2025-04-24.zip) · [Importer](../scripts/import-branded-foods.py)
- RapidOCR reads package text on the server, using ONNX models delivered with the Python dependency. [RapidOCR](https://github.com/RapidAI/RapidOCR)

- The Swin Food-101 classifier uses the Apache-2.0 model from aspis and the quantized ONNX conversion from onnx-community. The class labels and image preprocessing follow the pinned conversion. [Model](https://huggingface.co/aspis/swin-finetuned-food101) · [ONNX files and configuration](https://huggingface.co/onnx-community/swin-finetuned-food101-ONNX/tree/e5e50bfc6425aa546f3b4421ca8bd79d0dd610b8)
- The compact USDA catalog contains the FDC ID, description and ten per-100-g nutrients from the October 2024 survey-food download. The source record without nutrition data is omitted. [USDA FoodData Central downloads](https://fdc.nal.usda.gov/download-datasets/) · [Source ZIP](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_json_2024-10-31.zip)
- Barcode results are attributed to Open Food Facts. Its database is available under ODbL. [Open Food Facts](https://world.openfoodfacts.org/data)

The ingredient recognizer uses the MIT-licensed TinyCLIP ViT-8M/16 model and 152 text labels for ingredients, prepared dishes and non-food controls. The quantized image branch and normalized text embeddings originate from onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX, revision 9463a9c508a344c837ffefe9d724f3827bf2dc79. 32 bundled ingredient pictures supply additional image embeddings for close visual matches. The source ONNX SHA-256 is 10921310ddef06557ec1598d1260470a0a4db53f70ffe0deb60b946dcad6d27a. See TinyCLIP-LICENSE.txt. The scanner requests portion confirmation and allows a photo to be corrected by name or combined with entered ingredients.

The additional name-search catalog comes from USDA FoodData Central SR Legacy, April 2018. Rebuild legacy-foods.json with scripts/import-legacy-foods.py and the USDA SR Legacy CSV archive. These records provide reference nutrient values per 100 g. Branded records describe the product version in the source dataset.
