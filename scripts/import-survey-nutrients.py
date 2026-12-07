"""Add label nutrients and liquid measures from USDA's October 2024 FNDDS CSV ZIP."""
import csv
import io
import json
import sys
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

catalog = Path(__file__).resolve().parents[1] / "scanner/foods.json"
rows = json.loads(catalog.read_text())
extras = defaultdict(dict)
measures = defaultdict(dict)
with ZipFile(sys.argv[1]) as archive:
    def table(name):
        member = next(n for n in archive.namelist() if n.endswith("/" + name + ".csv"))
        with archive.open(member) as stream:
            yield from csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8-sig"))

    groups = {int(r["fdc_id"]): int(r["wweia_category_number"]) for r in table("survey_fndds_food")}
    # The survey file uses USDA nutrient numbers. Caffeine and sodium are in mg.
    codes = ("262", "269", "307", "606", "221")
    for r in table("food_nutrient"):
        if r["nutrient_id"] in codes and r["amount"]:
            extras[int(r["fdc_id"])][r["nutrient_id"]] = float(r["amount"])
    for r in table("food_portion"):
        desc = r["portion_description"].lower()
        if desc == "1 fl oz (no ice)":
            desc = "1 fl oz"
        if desc in {"1 fl oz", "1 cup", "quantity not specified"}:
            measures[int(r["fdc_id"])][desc] = float(r["gram_weight"])

for row in rows:
    fid = row[0]
    del row[7:]
    row.extend(extras[fid].get(code) for code in codes)
    category = groups[fid]
    if 7000 <= category < 7900 or category in {1002,1004,1006,1008,1202,1204,1206,1208,1402,1902}:
        m = measures[fid]
        grams_per_oz = m.get("1 fl oz") or m.get("1 cup", 0) / 8 or None
        row.extend(["alcohol" if 7502 <= category <= 7506 else "drink", grams_per_oz, m.get("quantity not specified")])
    elif measures[fid].get("quantity not specified"):
        row.extend([None,None,measures[fid]["quantity not specified"]])

catalog.write_text("[\n" + ",\n".join(json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in rows) + "\n]\n")
