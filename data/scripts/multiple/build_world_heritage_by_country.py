"""
Derives data/processed/multiple/world_heritage_by_country.json from
data/processed/multiple/world_heritage_sites.json (built by
fetch_world_heritage_sites.py -- run that first).

Regroups the flat site list into { iso2_code: [sites] }. A transboundary site
appears under EACH of its countries -- see `transboundary` on each site. A
site with no country code (the Old City of Jerusalem, whose sovereignty is
disputed) is listed under `unassigned_sites` instead of being dropped or
forced into a country.

Usage:
    python build_world_heritage_by_country.py
"""

import json
from datetime import datetime, timezone
from pathlib import Path

# ---------------------------------------------------------------------------
# Config -- the only section you should need to edit.
# ---------------------------------------------------------------------------

PROCESSED_DIR = Path(__file__).resolve().parent.parent.parent / "processed" / "multiple"
INPUT_PATH = PROCESSED_DIR / "world_heritage_sites.json"
OUTPUT_PATH = PROCESSED_DIR / "world_heritage_by_country.json"

# ---------------------------------------------------------------------------


def load_sites(input_path: Path) -> list[dict]:
    if not input_path.exists():
        raise FileNotFoundError(
            f"{input_path} not found -- run fetch_world_heritage_sites.py first."
        )
    with open(input_path, "r", encoding="utf-8") as f:
        return json.load(f)["sites"]


def site_summary(site: dict) -> dict:
    """The per-site record kept under each country: everything except
    `iso_codes`, which is redundant once grouped by country."""
    return {k: v for k, v in site.items() if k != "iso_codes"}


def group_by_country(sites: list[dict]) -> tuple[dict[str, list[dict]], list[dict]]:
    by_country: dict[str, list[dict]] = {}
    unassigned: list[dict] = []

    for site in sites:
        codes = site["iso_codes"]
        if not codes:
            unassigned.append({"whc_id": site["whc_id"], "name_en": site["name_en"], "reason": "no country"})
            continue
        summary = site_summary(site)
        for code in codes:
            by_country.setdefault(code, []).append(summary)

    # Sort each country's sites by inscription year (oldest first; None sorts last), then name.
    for code, country_sites in by_country.items():
        country_sites.sort(key=lambda s: (s.get("date_inscribed") or "9999", s.get("name_en") or ""))

    return by_country, unassigned


def build_dataset(sites: list[dict]) -> dict:
    by_country, unassigned = group_by_country(sites)
    site_country_pairs = sum(len(v) for v in by_country.values())

    return {
        "source": "Derived from world_heritage_sites.json -- see that file's own `source`/`license`.",
        "generated": datetime.now(timezone.utc).date().isoformat(),
        "total_countries": len(by_country),
        "total_sites": len(sites),
        "total_site_country_pairs": site_country_pairs,
        "note": (
            "total_site_country_pairs > total_sites because transboundary sites "
            "(see the `transboundary` field on each site) are listed once under "
            "EVERY country they span, not just one."
        ),
        "unassigned_sites": unassigned,
        "sites_by_country": dict(sorted(by_country.items())),
    }


def write_output(dataset: dict) -> Path:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(dataset, f, indent=1, ensure_ascii=False)
    return OUTPUT_PATH


def main():
    sites = load_sites(INPUT_PATH)
    dataset = build_dataset(sites)
    out_path = write_output(dataset)
    print(
        f"[world_heritage_by_country] {dataset['total_countries']} countries, "
        f"{dataset['total_sites']} sites ({dataset['total_site_country_pairs']} site-country pairs, "
        f"{len(dataset['unassigned_sites'])} unassigned) -> {out_path}"
    )


if __name__ == "__main__":
    main()
