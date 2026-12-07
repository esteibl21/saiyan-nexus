"""Search USDA packaged foods by UPC, brand, flavor or visible package text."""
from collections import defaultdict
from difflib import get_close_matches
from functools import lru_cache
from pathlib import Path
import gzip
import json
import math
import re
import unicodedata

COMMON = set("a an and as at by for in of on or the to with brand brands company corporation inc llc food foods co".split())
DESCRIPTORS = set("artificial natural naturally original flavor flavored flavour flavoured new net weight serving snack snacks tortilla tortillas chip chips cracker crackers cereal cookie cookies".split())
KEYS = ("c","p","f","carb","fat","caffeine","sugar","sodium","satFat","alcohol")


def words(text):
    plain = unicodedata.normalize("NFKD", re.sub(r"['’]s\b", "s", text.casefold())).encode("ascii", "ignore").decode()
    return {w for w in re.findall(r"[a-z0-9]+", plain) if len(w)>1 and w not in COMMON}


class ProductIndex:
    def __init__(self):
        with gzip.open(Path(__file__).with_name("branded.json.gz"), "rt") as stream:
            self.rows = json.load(stream)
        self.terms = []
        self.brand_terms = []
        self.by_word = defaultdict(set)
        self.by_brand = defaultdict(set)
        self.by_code = {}
        for i,row in enumerate(self.rows):
            brand = words(row[1])
            terms = words(row[2]) | brand
            self.terms.append(terms)
            self.brand_terms.append(brand)
            self.by_code[row[3].lstrip("0")] = i
            for word in terms:
                self.by_word[word].add(i)
            for word in brand:
                self.by_brand[word].add(i)

    def product(self, i):
        row = self.rows[i]
        fdc, brand, name, code, grams, *values = row
        title = name if words(brand).issubset(words(name)) else brand + " · " + name
        liquid = len(row) > 15 and row[15] == "ml"
        return {"packageAmount":row[17] if len(row)>17 else None, "group":row[16] if len(row)>16 else None, "basis":"ml" if liquid else "g", "servingMl": grams if liquid else None, "name":title, "id":fdc, "source":"USDA Branded Foods", "barcode":code,
                "servingGrams":None if liquid else grams, "per100g":dict(zip(KEYS,values))}

    def search(self, query, limit=12, group=None):
        terms = words(query)
        if not terms:
            return []
        lists = [self.by_word.get(word,set()) for word in terms]
        ids = set.intersection(*sorted(lists,key=len))
        if group == "drinks":
            ids = [i for i in ids if len(self.rows[i])>16 and self.rows[i][16]]
        ranked = sorted(ids,key=lambda i:(not bool(terms & self.brand_terms[i]), len(self.terms[i]), -self.rows[i][0]))
        return self.distinct(ranked, limit)

    def distinct(self, indexes, limit):
        results, seen = [], set()
        for i in indexes:
            row = self.rows[i]
            signature = (row[1].casefold(), frozenset(self.terms[i]-DESCRIPTORS), row[4], tuple(row[5:]))
            if signature in seen:
                continue
            seen.add(signature)
            results.append(self.product(i))
            if len(results)==limit:
                break
        return results

    def match_text(self, lines):
        tokens = words(" ".join(lines))
        brands = tokens & self.by_brand.keys()
        # A curved logo can lose a letter. Only repair a close, unambiguous brand.
        if not brands:
            for token in sorted(tokens):
                if len(token)>=5 and token not in self.by_word:
                    close = get_close_matches(token, self.by_brand, n=2, cutoff=.85)
                    if len(close)==1:
                        brands.add(close[0]); tokens.add(close[0]); break
        if not brands:
            return None, [], False
        candidates = set.union(*(self.by_brand[b] for b in brands))
        ranked = []
        def weight(w):
            return min(7, math.log1p(len(self.rows)/(1+len(self.by_word.get(w,())))))
        for i in candidates:
            brand = self.brand_terms[i]
            if not brand or not brand.issubset(tokens):
                continue
            detail = self.terms[i]-brand-DESCRIPTORS
            hits = detail & tokens
            if not hits:
                continue
            covered = sum(weight(w) for w in hits)
            total = sum(weight(w) for w in detail)
            rank = covered * (.6+.4*covered/total)
            ranked.append((rank,len(hits),covered/total,i))
        ranked.sort(reverse=True)
        if not ranked:
            # A lone everyday word can also be a brand (e.g. "Good").
            strong = any(len(b)>=4 and b not in DESCRIPTORS and len(self.by_word[b])<len(self.rows)*.08 for b in brands)
            return None, [], strong
        score, hits, coverage, best = ranked[0]
        options = self.distinct((entry[3] for entry in ranked),5)
        # Equivalent package sizes can share a flavor and per-serving nutrition.
        # Keep a variant ambiguous if its closest rival has different label values.
        identity = self.terms[best] - DESCRIPTORS
        rival=next((s for s,_,_,i in ranked[1:] if self.rows[i][4:]!=self.rows[best][4:]
                    and self.terms[i]-DESCRIPTORS!=identity),0)
        reliable = coverage >= .64 and (hits>=2 or coverage==1) and score>=3 and (score-rival>=.65 or not rival)
        return (self.product(best) if reliable else None), options, True


@lru_cache(maxsize=1)
def products():
    return ProductIndex()
