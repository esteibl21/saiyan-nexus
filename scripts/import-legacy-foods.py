"""Add USDA FoodData Central SR Legacy foods to the searchable food catalog."""
import csv
import io
import json
from pathlib import Path
import sys
from zipfile import ZipFile

codes = [1008, 1003, 1079, 1005, 1004, 1057, 2000, 1093, 1258, 1018]
with ZipFile(sys.argv[1]) as archive:
    def table(name):
        member = next(n for n in archive.namelist() if n.endswith("/" + name + ".csv"))
        with archive.open(member) as stream:
            yield from csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8-sig"))

    rows = {r["fdc_id"]: [int(r["fdc_id"]), r["description"]] + [None]*10 for r in table("food")}
    for r in table("food_nutrient"):
        code = int(r["nutrient_id"])
        if code in codes and r["amount"]:
            rows[r["fdc_id"]][2+codes.index(code)] = float(r["amount"])
output = Path(__file__).resolve().parents[1] / "scanner/legacy-foods.json"
output.write_text(json.dumps([r for r in rows.values() if r[2] is not None], separators=(",", ":")))
