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

- **Meal photo** accepts a camera capture or uploaded image. **Identify food** sends a resized JPEG to the same-origin service. The service returns three dish suggestions from 101 classes. Choose a suggestion, then a matching USDA preparation, or search for another food. The server processes photos in memory. Confirming a photo-backed entry saves the photo in the device’s existing food-photo store.
- **Barcode** accepts typed GTIN digits or a barcode image. The server looks up the product in Open Food Facts. The browser reads barcode pixels locally. Missing nutrient values stay blank and can be filled from the label.
- **Food search** searches 5,431 foods from the USDA 2021–2023 Food and Nutrient Database for Dietary Studies. Enter a food name and select the preparation you ate. Photo identification and USDA search work without upstream internet once the backend and model are running. Open Food Facts lookups for new products require internet access.

All nutrient values come from the selected database record, scaled to the grams entered. The initial serving is 100 g. Users can edit the serving and nutrient values before confirming. The classifier does not measure portions or identify individual ingredients in mixed dishes.

## API

| Method | Path | Response |
| --- | --- | --- |
| POST | `api/recognize` | Up to 2 MiB of JPEG, PNG or WebP yields three dish suggestions. |
| GET | `api/foods?q=tacos` | Up to 12 matching USDA foods, their FoodData Central IDs and nutrients per 100 g. |
| GET | `api/barcode/3017620422003` | Packaged product name, GTIN and per-100-g values. |

The response keys `c`, `p`, `f`, `carb` and `fat` represent kcal, protein, fiber, carbohydrate and fat. Macro amounts are in grams. A null nutrient is unreported.

## Sources

- The Swin Food-101 classifier uses the Apache-2.0 model from aspis and the quantized ONNX conversion from onnx-community. The class labels and image preprocessing follow the pinned conversion. [Model](https://huggingface.co/aspis/swin-finetuned-food101) · [ONNX files and configuration](https://huggingface.co/onnx-community/swin-finetuned-food101-ONNX/tree/e5e50bfc6425aa546f3b4421ca8bd79d0dd610b8)
- The compact USDA catalog contains the FDC ID, description and five per-100-g nutrients from the October 2024 survey-food download. The source record without nutrition data is omitted. [USDA FoodData Central downloads](https://fdc.nal.usda.gov/download-datasets/) · [Source ZIP](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_json_2024-10-31.zip)
- Barcode results are attributed to Open Food Facts. Its database is available under ODbL. [Open Food Facts](https://world.openfoodfacts.org/data)
