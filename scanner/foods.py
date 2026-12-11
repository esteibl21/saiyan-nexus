"""Serving-independent nutrient lookups and local Food-101 inference."""
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from threading import Lock
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import json
import math
import re
import unicodedata

from ingredient_vision import ingredient_scores
from package_foods import KEYS, products

ROOT = Path(__file__).resolve().parent



def tokens(name):
    name = unicodedata.normalize("NFKD", name.lower()).encode("ascii", "ignore").decode()
    return tuple(word.removesuffix("s") for word in re.findall(r"[a-z0-9]+", name) if word not in {"and", "with", "of", "the"})


@lru_cache(maxsize=1)
def catalog():
    return [(row, tokens(row[1])) for filename in ("foods.json","legacy-foods.json") for row in json.loads((ROOT / filename).read_text())]


def reference_food(row):
    food = {"id":row[0],"name":row[1],"source":"USDA FoodData Central","per100g":dict(zip(KEYS,row[2:12]))}
    if len(row)>12:
        food.update(group=row[12],gramsPerFlOz=row[13],portionGrams=row[14],servingGrams=row[14] if row[12] else None)
    return food


def dishes(query, group=None):
    terms = set(tokens(query))
    if not terms:
        return []
    matches = []
    for row, words in catalog():
        if group == "drinks" and (len(row) <= 12 or not row[12]):
            continue
        if terms.issubset(words):
            # Prefer the dish itself over a sauce, filling or side mentioning it.
            base = set(tokens(row[1].split(",")[0]))
            matches.append(((base != terms, words[0] not in terms, not ({"nfs","ns"} & set(words)), len(words), row[1]), row))
    return [reference_food(row) for _,row in sorted(matches)[:12]]


@lru_cache(maxsize=1)
def drink_rules():
    return [(kind,re.compile(expr,re.I)) for kind,expr in json.loads((ROOT.parent/"drink-types.json").read_text())]


def drink_type(name):
    identity = unicodedata.normalize("NFKD",name).encode("ascii","ignore").decode()
    identity = re.split(r"\b(?:made with|prepared with|prepared from|with)\s+",identity,1,flags=re.I)[0].strip()
    return next((kind for kind,pattern in drink_rules() if pattern.search(identity)), "")


@lru_cache(maxsize=24)
def browse_drinks(category):
    kinds={category}
    if category=="coffee":kinds.add("latte")
    if category=="tea":kinds.add("iced tea")
    if not any(kind in kinds for kind,_ in drink_rules()):return []
    items=[]
    seen=set()
    def include(name):
        if name in seen or drink_type(name) not in kinds:return False
        seen.add(name)
        return True
    rows=(row for row,_ in catalog() if len(row)>12 and row[12])
    for row in sorted(rows,key=lambda row: row[1].casefold()!=category):
        if include(row[1]):
            items.append(reference_food(row))
            if len(items)==12:break
    index=products()
    packaged=0
    for i,row in enumerate(index.rows):
        if row[16] and include(row[2]):
            items.append(index.product(i))
            packaged+=1
            if packaged==12:break
    return items


def search(query, group=None, minimum=None, category=None):
    if group=="drinks" and category:
        return browse_drinks(category)
    if minimum:
        from heapq import nsmallest
        terms = set(tokens(query))
        offsets = [(KEYS.index(k),v) for k,v in minimum.items()]
        def score(row, start, portion):
            differences=[]
            for index,target in offsets:
                value=row[start+index]
                if value is None or value*portion/100 < target:
                    return None
                differences.append(value*portion/100/target-1)
            return sum(differences)
        def candidates():
            for row,labels in catalog():
                if terms and not terms.issubset(labels):continue
                size = row[14] if len(row)>14 and row[14] else 100
                distance = score(row,2,size)
                if distance is not None:yield distance,len(row[1]),0,row[0],row
            for i,row in enumerate(products().rows):
                if terms and not terms.issubset(tokens(row[1]+' '+row[2])):continue
                distance = score(row,5,row[4] or 100)
                if distance is not None:yield distance,len(row[2]),1,i,row
        return [products().product(i) if brand else reference_food(row)
                for _,_,brand,i,row in nsmallest(24,candidates())]
    packaged = products().search(query, group=group)
    prepared = dishes(query,group)
    if not packaged or not prepared:
        return prepared or packaged
    # Leave room for both a generic preparation and named products.
    return prepared[:8] + packaged[:max(4,12-len(prepared))]


class ScanError(Exception):
    def __init__(self, status, message):
        self.status = status
        super().__init__(message)


def barcode(code):
    if not re.fullmatch(r"(?:[0-9]{8}|[0-9]{12,14})", code) or sum(
            int(digit) * (3 if i % 2 else 1) for i, digit in enumerate(reversed(code))) % 10:
        raise ScanError(400, "Check the barcode digits and try again.")
    index = products()
    local = index.by_code.get(code.lstrip("0"))
    if local is not None:
        return index.product(local)
    return lookup_product(code)


@lru_cache(maxsize=512)
def lookup_product(code):
    url = "https://world.openfoodfacts.org/api/v2/product/" + code + ".json?fields=code,product_name,product_name_en,brands,image_front_small_url,nutriments,serving_quantity,serving_quantity_unit,serving_size,nutrition_data_per,product_quantity,product_quantity_unit"
    try:
        req = Request(url, headers={"User-Agent": "SaiyanNexus/1.4 (https://github.com/esteibl21/saiyan-nexus)"})
        with urlopen(req, timeout=9) as response:
            data = json.load(response)
    except HTTPError as error:
        if error.code == 404:
            raise ScanError(404, "Product not found. Search by name or use the label.") from error
        raise ScanError(503, "Product lookup is temporarily unavailable. Try again or use the label.") from error
    except (OSError, ValueError) as error:
        raise ScanError(503, "Product lookup is temporarily unavailable. Try again or use the label.") from error
    if not isinstance(data, dict) or data.get("status") != 1:
        raise ScanError(404, "Product not found. Search by name or use the label.")
    product = data["product"]
    if product.get("code") and str(product["code"]).zfill(14)!=code.zfill(14):
        raise ScanError(404, "The returned product has a different barcode. Check the package label.")
    values = product.get("nutriments") or {}
    def numeric(value):
        try:
            result=float(value)
            return result if math.isfinite(result) and result>=0 else None
        except (TypeError,ValueError):
            return None
    serving=str(product.get("serving_size") or "")
    def size(unit):
        match=re.search(r"(\d+(?:[.,]\d+)?)\s*"+unit+r"\b",serving,re.I)
        return numeric(match[1].replace(",",".")) if match else None
    unit=str(product.get("serving_quantity_unit") or "").lower().strip()
    listed=numeric(product.get("serving_quantity"))
    grams=size(r"g(?:rams?)?") or (listed if unit=="g" else None)
    fl_oz=size(r"(?:US\s*)?fl\.?\s*oz")
    ml=size("ml") or (listed if unit=="ml" else None) or (fl_oz*29.5735295625 if fl_oz else None)
    liquid=product.get("nutrition_data_per")=="100ml" or bool(ml and not grams) or (not ml and not grams and str(product.get("product_quantity_unit")).lower() in {"ml","cl","l"})
    ounces=size("oz")
    grams=None if liquid else grams or (ounces*28.349523125 if ounces else None)
    ml=ml if liquid else None
    portion=ml or grams
    def number(key):
        reference=numeric(values.get(key+"_100g"))
        if reference is not None:return reference
        per_serving=numeric(values.get(key+"_serving"))
        return per_serving*100/portion if portion and per_serving is not None else None
    nutrients = dict(zip(KEYS, map(number, ["energy-kcal", "proteins", "fiber", "carbohydrates", "fat"])))
    kj=number("energy-kj")
    if kj is None:kj=number("energy")
    if nutrients["c"] is None and kj is not None:nutrients["c"]=kj/4.184
    for key, field, factor in (("sugar","sugars",1),("caffeine","caffeine",1000),("sodium","sodium",1000),("satFat","saturated-fat",1)):
        n = number(field)
        nutrients[key] = n * factor if n is not None else None
    if nutrients["sodium"] is None:
        salt = number("salt")
        nutrients["sodium"] = salt * 400 if salt is not None else None
    abv = number("alcohol")
    if abv is not None and abv > 100:
        abv = None
    nutrients["alcohol"] = abv * .789 if liquid and abv is not None else None
    package = None
    unit = str(product.get("product_quantity_unit") or "").lower()
    factors = {"ml":1,"cl":10,"l":1000} if liquid else {"g":1,"kg":1000}
    try:
        package = float(product["product_quantity"]) * factors[unit]
        if not math.isfinite(package) or package <= 0:
            package = None
    except (KeyError, ValueError, TypeError):
        pass
    return {"packageAmount":package,"servingMl":ml,"basis":"ml" if liquid else "g","abv":abv,"id": code,"barcode":code,"brand":product.get("brands"),"imageUrl":product.get("image_front_small_url"), "name": product.get("product_name") or product.get("product_name_en") or product.get("brands") or code, "servingGrams":grams,
            "source": "Open Food Facts", "per100g": nutrients}


_model_lock = Lock()


@lru_cache(maxsize=1)
def model():
    import onnxruntime as ort
    path = ROOT / "food101.onnx"
    if not path.is_file():
        raise ScanError(503, "Photo recognition is unavailable. Search by name or scan a barcode.")
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    return ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])


@lru_cache(maxsize=1)
def text_reader():
    from rapidocr_onnxruntime import RapidOCR
    return RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1)


def recognize(content, label_only=False):
    import numpy as np
    from PIL import Image, ImageOps
    try:
        with Image.open(BytesIO(content)) as image:
            if image.format not in ("JPEG", "PNG", "WEBP") or min(image.size) < 32 or image.width * image.height > 12_000_000:
                raise ValueError()
            image = ImageOps.exif_transpose(image).convert("RGB")
            image.thumbnail((1200,1200), Image.Resampling.LANCZOS)
            with _model_lock:
                # RapidOCR's ndarray input expects OpenCV BGR channel order.
                text, _ = text_reader()(np.asarray(image)[:,:,::-1].copy())
            if label_only:
                blocks = []
                for bounds, value, confidence in text or []:
                    if confidence < .55:
                        continue
                    xs, ys = zip(*bounds)
                    dx = bounds[1][0] - bounds[0][0]
                    slope = float((bounds[1][1]-bounds[0][1])/dx) if dx else 0
                    blocks.append({"text": value, "x": float(sum(xs)/4), "y": float(sum(ys)/4),
                                   "h": float(abs(ys[3]-ys[0])), "w": float(max(xs)-min(xs)), "slope": slope})
                return {"blocks": blocks}
            lines = [line[1] for line in text or [] if line[2]>=.55]
            match, options, branded = products().match_text(lines) if lines else (None, [], False)
            drink = re.search(r"\b(?:beer|lager|wine|whisk(?:e)?y|vodka|tequila|rum|cider|coffee|tea|cola|juice|lemonade|energy drink|sports drink|seltzer)\b", " ".join(lines), re.I)
            if drink and not match:
                query = "beer" if drink[0].lower()=="lager" else drink[0]
                return {"kind":"beverage", "match":None, "alternatives":options[:3]+dishes(query, "drinks")[:5], "suggestions":[]}
            substantial_text = len(lines)>=3 and sum(len(line) for line in lines)>=24
            if branded or substantial_text or any(re.search(r"nutrition facts|serving size|ingredients|net w[et]|flavo[u]?red",line,re.I) for line in lines):
                return {"kind":"package", "match":match, "alternatives":options, "suggestions":[]}
            with _model_lock:
                candidates = ingredient_scores(image)
            image = image.resize((224, 224), Image.Resampling.BICUBIC)
            pixels = np.asarray(image, dtype=np.float32) / 255
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        raise ScanError(422, "Use a clear JPEG, PNG or WebP photo of the food.") from error
    pixels = (pixels - np.array([.485, .456, .406], dtype=np.float32)) / np.array([.229, .224, .225], dtype=np.float32)
    with _model_lock:
        session = model()
        scores = session.run(None, {session.get_inputs()[0].name: pixels.transpose(2,0,1)[None]})[0][0]
    labels = json.loads((ROOT / "labels.json").read_text())
    order = np.argsort(scores)[-3:][::-1]
    suggestions = [labels[index].replace("_"," ") for index in order]
    prob = np.exp(scores-scores.max())
    prob /= prob.sum()
    best = suggestions[0]
    # Confirm prepared dishes across models. Plain ingredients remain reviewable
    # suggestions because appearance alone cannot establish a cut or preparation.
    agreement = any(name == best for name, _ in candidates[:3])
    if agreement and prob[order[0]] >= .65 and prob[order[0]]-prob[order[1]] >= .2:
        options = dishes(best)
        return {"kind":"dish","match":options[0] if options else None,"alternatives":options[:5],"suggestions":[best]}
    suggestions = [name for name,score in candidates[:3] if score >= .39 and candidates[0][1]-score <= .023
                   and name not in {"food package","empty bowl"}]
    return {"kind":"dish","match":None,"alternatives":[],"suggestions":suggestions}
