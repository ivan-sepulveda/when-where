"""
Data Source: Wikidata (query.wikidata.org), structured data released under CC0
URL: https://query.wikidata.org/sparql
Tables Referenced: items with a World Heritage Site ID (property P757)

Writes data/processed/multiple/world_heritage_sites.json: one record per site
currently on the World Heritage List, with its name, category, countries and
every location it occupies.

This replaced a direct download from UNESCO on 2026-12-30. UNESCO asks for
written permission before its data is republished; Wikidata's structured data
is CC0. Do not fill gaps here by copying values from UNESCO's own export --
fix them on Wikidata, or add a documented entry to the tables below.

How a site is put together:
  - P757 values look like "1321rev" (a site) or "1321rev-003" (one component
    of it). The leading number is the site, so all values sharing it are
    grouped. Extensions ("bis", "ter") keep the number.
  - Several items can share a site's number. The site's own item is the one
    with a current World Heritage designation (P1435), and among those the one
    with the fewest Wikipedia articles: "Pantanal Conservation Area" is the
    listed site, "Pantanal" is the whole wetland, in three countries.
  - Locations are the coordinates of its numbered components. Without those,
    the site's own coordinates and the ones of its parts (P527). Without
    either, the coordinates of another item sharing the number.
  - Category comes from the criteria (P2614): (i)-(vi) are cultural,
    (vii)-(x) natural, and a site with both is mixed.

Usage:
    python fetch_world_heritage_sites.py
    python fetch_world_heritage_sites.py --force-download   # re-query even if cached
"""

import argparse
import csv
import json
import re
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

import requests

# ---------------------------------------------------------------------------
# Config -- the only section you should need to edit.
# ---------------------------------------------------------------------------

SPARQL_URL = "https://query.wikidata.org/sparql"
USER_AGENT = "when-where-data/1.0 (https://github.com/ivan-sepulveda/when-where)"

QUERIES = {
    "ids": """
SELECT ?item ?whc ?links ?label ?mul WHERE {
  ?item p:P757 ?st ; wikibase:sitelinks ?links .
  ?st ps:P757 ?whc ; wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank)
  OPTIONAL { ?item rdfs:label ?label FILTER(LANG(?label) = "en") }
  OPTIONAL { ?item rdfs:label ?mul FILTER(LANG(?mul) = "mul") }
}""",
    "coordinates": """
SELECT ?item ?coord WHERE { ?item wdt:P757 [] ; wdt:P625 ?coord }""",
    "countries": """
SELECT DISTINCT ?item ?country ?iso WHERE {
  ?item wdt:P757 [] ; wdt:P17 ?country . OPTIONAL { ?country wdt:P297 ?iso }
}""",
    "criteria": """
SELECT DISTINCT ?item ?criterion WHERE {
  ?item wdt:P757 [] ; wdt:P2614 ?c . ?c rdfs:label ?criterion FILTER(LANG(?criterion) = "en")
}""",
    "designations": """
SELECT ?item ?start ?end WHERE {
  ?item wdt:P757 [] ; p:P1435 ?st . ?st ps:P1435 wd:Q9259 .
  OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end }
}""",
    "parts": """
SELECT DISTINCT ?item ?part ?coord WHERE {
  ?item wdt:P757 [] ; wdt:P527 ?part . ?part wdt:P625 ?coord
}""",
}

# One site that carries two numbers: extra number -> the number to file it under.
SAME_SITE = {"291": "275"}  # Jesuit Missions of the Guaranis (Argentina, Brazil)

# Former sites that no longer count on their own.
NOT_LISTED = {
    "133": "Burgess Shale, now part of the Canadian Rocky Mountain Parks (304)",
    "161": "Chambord, now part of the Loire Valley (933)",
    "654": "Arabian Oryx Sanctuary, removed from the list in 2007",
    "790": "Panama Viejo, now part of the Colonial Transisthmian Route of Panama",
    "1150": "Liverpool, removed from the list in 2021",
    "1156": "Dresden Elbe Valley, removed from the list in 2009",
}

# Where the rule for picking the site's own item (see above) picks a part of it.
MAIN_ITEM = {
    "914": "Q310719",  # iSimangaliso and Maputo, not Maputo alone
    "951": "Q23513",  # Phong Nha-Ke Bang and Hin Nam No, not Hin Nam No alone
    "1110": "Q2601433",  # Historic Centre of Macau, not one of its churches
    "1127": "Q156308",  # both halves of Muskau Park, not the German one
    "1338": "Q508634",  # the Jantar Mantar in Jaipur, not all five of them
}

# Parts (P527) that are whole ecosystems the site lies in, not places inside it.
IGNORED_PARTS = {"Q278512", "Q477047"}  # Cerrado, Atlantic Forest
# Sites whose parts reach beyond what is listed.
IGNORE_PARTS_OF = {"1594"}  # Jodrell Bank: its telescopes elsewhere in England

# Items carrying a site's number by mistake.
IGNORED_ITEMS = {"Q10332511"}  # Morro do Moreno near Vitoria, a namesake of the one in Paraty
# No criteria on Wikidata yet.
CATEGORY_OVERRIDES = {"1708": "Cultural"}  # Via Appia, the Roman road

# Coordinates that are wrong on Wikidata (as of 2026-12-30), corrected by hand.
# Better fixed there; then drop the entry here.
POINT_OVERRIDES = {
    "102": [(35.82, 4.79)],  # Beni Hammad Fort, Algeria (was in Kazakhstan)
    "1270": [(21.38, -77.92)],  # Camaguey, Cuba (was in Cienfuegos)
    "1575": [(-25.95, 31.0)],  # Barberton Makhonjwa Mountains (was in the Karoo)
}
# The Grand Canal runs 1,800 km but has almost no components on Wikidata. These
# are the centres of the main cities it passes, so that they count as near it.
EXTRA_POINTS = {
    "1591": [(36.05, 126.61)],  # Seocheon, the Getbol component without a number
    "1443": [
        (39.90, 116.40),  # Beijing
        (39.13, 117.20),  # Tianjin
        (38.30, 116.84),  # Cangzhou
        (37.44, 116.36),  # Dezhou
        (36.46, 115.99),  # Liaocheng
        (35.41, 116.59),  # Jining
        (34.21, 117.28),  # Xuzhou
        (33.96, 118.28),  # Suqian
        (33.61, 119.02),  # Huai'an
        (32.39, 119.41),  # Yangzhou
        (32.19, 119.42),  # Zhenjiang
        (31.81, 119.97),  # Changzhou
        (31.49, 120.31),  # Wuxi
        (31.30, 120.59),  # Suzhou
        (30.75, 120.76),  # Jiaxing
        (30.27, 120.16),  # Hangzhou
        (30.00, 120.58),  # Shaoxing
        (29.87, 121.54),  # Ningbo
        (34.62, 112.45),  # Luoyang
        (34.75, 113.63),  # Zhengzhou
        (34.80, 114.31),  # Kaifeng
        (34.41, 115.66),  # Shangqiu
        (33.65, 116.96),  # Suzhou, Anhui
    ],
}

# Countries as Wikidata records them, where that isn't the country that has the
# site on the list. An empty list means "assign to no country".
COUNTRY_OVERRIDES = {
    "148": [],  # Old City of Jerusalem: disputed, so filed under no country
    "409": ["US"],  # Hawaii Volcanoes: wrong country on the item
    "588": ["RO"],  # Danube Delta: the item covers the Ukrainian side too
    "1351": ["MX"],  # Camino Real: the item covers the US trail too
    "1411": ["UA"],  # Tauric Chersonese, listed by Ukraine
}

# Countries whose Wikidata item has no plain ISO alpha-2 value.
COUNTRY_ITEM_ISO2 = {"Q55": "NL", "Q29999": "NL"}
# Territories are counted under the country that lists their sites.
TERRITORY_TO_COUNTRY = {"GL": "DK", "CW": "NL"}
FORMER_COUNTRIES = {"DD", "SU", "YU", "CS"}

RAW_DIR = Path(__file__).resolve().parent.parent.parent / "raw" / "wikidata_world_heritage"
PROCESSED_DIR = Path(__file__).resolve().parent.parent.parent / "processed" / "multiple"
OUTPUT_PATH = PROCESSED_DIR / "world_heritage_sites.json"

# ---------------------------------------------------------------------------

NATURAL = {"vii", "viii", "ix", "x"}
ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"]


def run_query(name: str, force: bool) -> list[dict]:
    path = RAW_DIR / f"{name}.csv"
    if force or not path.exists():
        print(f"[world_heritage] querying Wikidata: {name} ...")
        resp = requests.post(
            SPARQL_URL,
            data={"query": QUERIES[name]},
            headers={"User-Agent": USER_AGENT, "Accept": "text/csv"},
            timeout=120,
        )
        resp.raise_for_status()
        RAW_DIR.mkdir(parents=True, exist_ok=True)
        lines = resp.content.decode("utf-8").splitlines()
        # Sorted, so a refresh shows up in git as only what really changed.
        path.write_text("\n".join([lines[0], *sorted(set(lines[1:]))]) + "\n", encoding="utf-8")
    with open(path, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def qid(uri: str) -> str:
    return uri.rsplit("/", 1)[-1]


def site_number(whc_id: str) -> str | None:
    match = re.match(r"0*(\d+)", whc_id)
    return SAME_SITE.get(match[1], match[1]) if match else None


def parse_point(wkt: str) -> tuple[float, float] | None:
    """"Point(lng lat)" -> (lat, lng)."""
    match = re.match(r"Point\((-?[\d.]+(?:E-?\d+)?) (-?[\d.]+(?:E-?\d+)?)\)", wkt)
    return (round(float(match[2]), 6), round(float(match[1]), 6)) if match else None


def points_by_item(rows: list[dict]) -> dict[str, list]:
    out = defaultdict(list)
    for row in rows:
        point = parse_point(row["coord"])
        if point and point not in out[qid(row["item"])]:
            out[qid(row["item"])].append(point)
    return out


def countries_by_item(rows: list[dict]) -> dict[str, list[str]]:
    out = defaultdict(set)
    for row in rows:
        iso = row["iso"] or COUNTRY_ITEM_ISO2.get(qid(row["country"]))
        if iso and iso not in FORMER_COUNTRIES:
            out[qid(row["item"])].add(TERRITORY_TO_COUNTRY.get(iso, iso))
    return {item: sorted(codes) for item, codes in out.items()}


def criteria_by_item(rows: list[dict]) -> dict[str, list[str]]:
    out = defaultdict(set)
    for row in rows:
        match = re.search(r"\(([ivx]+)\)", row["criterion"])
        if match:
            out[qid(row["item"])].add(match[1])
    return {item: sorted(found, key=ROMAN.index) for item, found in out.items()}


def category(criteria: list[str]) -> str | None:
    if not criteria:
        return None
    natural = any(c in NATURAL for c in criteria)
    cultural = any(c not in NATURAL for c in criteria)
    return "Mixed" if natural and cultural else "Natural" if natural else "Cultural"


def build_sites(raw: dict[str, list[dict]]) -> list[dict]:
    points = points_by_item(raw["coordinates"])
    part_points = points_by_item([r for r in raw["parts"] if qid(r["part"]) not in IGNORED_PARTS])
    countries = countries_by_item(raw["countries"])
    criteria = criteria_by_item(raw["criteria"])

    listed, starts = set(), defaultdict(list)
    for row in raw["designations"]:
        if not row["end"]:
            listed.add(qid(row["item"]))
        if row["start"]:
            starts[qid(row["item"])].append(row["start"][:4])

    labels, links = {}, {}
    site_items, component_items = defaultdict(set), defaultdict(set)
    for row in raw["ids"]:
        item, number = qid(row["item"]), site_number(row["whc"])
        if number is None or number in NOT_LISTED or item in IGNORED_ITEMS:
            continue
        labels[item] = row["label"] or row["mul"] or None
        links[item] = int(row["links"])
        (component_items if "-" in row["whc"] else site_items)[number].add(item)

    sites = []
    for number in sorted(site_items.keys() | component_items.keys(), key=int):
        candidates = site_items[number] or component_items[number]
        main = MAIN_ITEM.get(number) or min(
            candidates, key=lambda i: (i not in listed, labels[i] is None, links[i], i)
        )
        found = [p for i in sorted(component_items[number]) for p in points.get(i, [])]
        if not found:
            found += points.get(main, [])
            if number not in IGNORE_PARTS_OF:
                found += part_points.get(main, [])
        if not found:
            found = [p for i in sorted(candidates) for p in points.get(i, [])]
        found = POINT_OVERRIDES.get(number, found) + EXTRA_POINTS.get(number, [])
        locations = list(dict.fromkeys(found))
        iso_codes = COUNTRY_OVERRIDES.get(number, countries.get(main, []))
        sites.append(
            {
                "whc_id": number,
                "wikidata_id": main,
                "name_en": labels[main],
                "date_inscribed": min(starts[main], default=None),
                "criteria": criteria.get(main, []),
                "category": category(criteria.get(main, [])) or CATEGORY_OVERRIDES.get(number),
                "iso_codes": iso_codes,
                "transboundary": len(iso_codes) > 1,
                "points": locations,
            }
        )
    return sites


def write_output(sites: list[dict]) -> None:
    dataset = {
        "source": "Wikidata (https://www.wikidata.org), items with a World Heritage Site ID (P757)",
        "license": "CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/)",
        "generated": datetime.now(timezone.utc).date().isoformat(),
        "total_sites": len(sites),
        "sites_missing_coordinates": sum(not s["points"] for s in sites),
        "points_note": "points are [lat, lng] pairs: one per component of the site where Wikidata has them.",
        "sites": sites,
    }
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    # One site per line: small, and a refresh diffs site by site.
    head = json.dumps({**dataset, "sites": []}, indent=1, ensure_ascii=False)
    body = ",\n".join("  " + json.dumps(s, ensure_ascii=False) for s in sites)
    OUTPUT_PATH.write_text(head.replace('"sites": []', f'"sites": [\n{body}\n ]') + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--force-download", action="store_true", help="Query Wikidata again even if cached.")
    args = parser.parse_args()

    sites = build_sites({name: run_query(name, args.force_download) for name in QUERIES})
    write_output(sites)

    print(f"[world_heritage] {len(sites)} sites, {sum(len(s['points']) for s in sites)} locations -> {OUTPUT_PATH}")
    for problem, found in {
        "no name": [s for s in sites if not s["name_en"]],
        "no coordinates": [s for s in sites if not s["points"]],
        "no category": [s for s in sites if not s["category"]],
        "no country": [s for s in sites if not s["iso_codes"]],
        "no year": [s for s in sites if not s["date_inscribed"]],
    }.items():
        if found:
            print(f"[world_heritage] {problem}: {[(s['whc_id'], s['name_en']) for s in found]}")


if __name__ == "__main__":
    main()
