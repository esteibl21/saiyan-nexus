"""Build the compact packaged-food catalog from the April 2025 USDA branded CSV ZIP."""
import argparse
import csv
import gzip
import io
import json
import re
from pathlib import Path
from zipfile import ZipFile
from zlib import crc32

# Keep the full ranges of these common brands, plus a stable cross-brand sample.
brands = set("""doritos|cheetos|fritos|ruffles|tostitos|lay's|lays|sunchips|pringles|oreo|ritz|triscuit|wheat thins|cheez-it|goldfish|nature valley|clif bar|kind|quest|quest nutrition|chobani|fage|yoplait|oikos|quaker|cheerios|kashi|special k|kellogg's|post|barilla|kroger|campbell's|progresso|stouffer's|amy's|lean cuisine|healthy choice|nutella|jif|skippy|rxbar|silk|fairlife|premier protein|tyson|morningstar farms|tate's bake shop|ben & jerry's""".split("|"))
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("usda_zip", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]


def rows(archive, table):
    name = next(n for n in archive.namelist() if n.endswith("/" + table + ".csv"))
    with archive.open(name) as stream:
        yield from csv.reader(io.TextIOWrapper(stream, encoding="utf-8-sig", newline=""))


def drink_group(category):
    if re.search(r"beer|wine|liquor|alcoholic beverage", category, re.I):
        return "drink" if "non-alcohol" in category.lower() else "alcohol"
    if re.search(r"beverage|drink|juice|soda|water|coffee|tea\b|milk\b|cocktail|kombucha|smoothie", category, re.I):
        return "drink"
    return None


def package_amount(text, liquid):
    # A net weight may contain both customary and metric measures. Use the
    # explicit total; ambiguous multipacks and ranges stay unspecified.
    if not text or re.search(r"(?:[0-9]\s*[x×-]\s*[0-9]|per (?:can|bottle|pack|bar))", text, re.I):
        return None
    for pattern, factor in ([(r"ml",1),(r"l",1000),(r"fl\.?\s*oz",29.5735295625)] if liquid else
                            [(r"g",1),(r"kg",1000),(r"oz",28.349523125),(r"lb",453.59237)]):
        matches=re.findall(r"(?<![\d.])(\d+(?:\.\d+)?)\s*"+pattern+r"\b",text,re.I)
        if len(set(matches))==1:
            value=float(matches[0])*factor
            return round(value,3) if value>0 else None
    return None


def display(text):
    return text.title() if text.isupper() else text

with ZipFile(args.usda_zip) as archive:
    latest = {}
    branded = rows(archive, "branded_food")
    next(branded)
    for row in branded:
        code = row[4].lstrip("0")
        if not code or not code.isdigit() or row[15] != "United States":
            continue
        brand = row[2].strip() or row[1].strip()
        owner = row[1].casefold().replace("-", " ")
        frito_lay = "frito lay" in owner or code.startswith("28400")
        unit = row[8].lower()
        if unit not in ("ml","mlt") and not frito_lay and brand.lower() not in brands and crc32(code.encode()) % 8:
            continue
        fdc = int(row[0])
        if code not in latest or latest[code][0] < fdc:
            grams = float(row[7]) if row[8].lower() in ("g","grm","ml","mlt") and row[7] else None
            latest[code] = (fdc, display(brand), row[4], grams, bool(row[16]), row[8].lower(), drink_group(row[10]), package_amount(row[12],unit in ("ml","mlt")))
    foods = {fdc: [fdc, brand, "", code, grams, *([None] * 10), "ml" if unit in ("ml","mlt") else "g", group, package]
             for fdc,brand,code,grams,discontinued,unit,group,package in latest.values()
             if not discontinued and unit in ("g", "grm", "ml", "mlt") and grams and grams > 0}
    del latest
    names = rows(archive, "food"); next(names)
    for row in names:
        food = foods.get(int(row[0]))
        if food is not None:
            name = display(row[2].strip())
            # USDA often appends the same flavor after a comma.
            base, sep, suffix = name.partition(", ")
            food[2] = base if sep and suffix.casefold() in base.casefold() else name
    nutrients = rows(archive, "food_nutrient"); next(nutrients)
    columns = {"1008":5, "1003":6, "1079":7, "1005":8, "1004":9, "1057":10, "2000":11, "1063":11, "1093":12, "1258":13, "1018":14}
    for row in nutrients:
        col = columns.get(row[2])
        if col is not None and row[3]:
            food = foods.get(int(row[1]))
            if food is not None:
                food[col] = float(row[3])
records = sorted((r for r in foods.values() if r[2] and r[5] is not None), key=lambda r:r[0])
out = root/"scanner"/"branded.json.gz"
with out.open("wb") as raw, gzip.GzipFile(filename="",mode="wb",fileobj=raw,mtime=0) as gz:
    gz.write(json.dumps(records,ensure_ascii=False,separators=(",",":")).encode("utf-8"))
print(f"{len(records):,} packaged foods in {out.name} ({out.stat().st_size:,} bytes)")
