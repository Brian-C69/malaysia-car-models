"""Build data/ from JPJ's car registration records on data.gov.my.

    python -m pip install -r scripts/requirements.txt
    python scripts/build.py            # downloads anything missing into raw/, then rebuilds data/
    python scripts/build.py --refresh  # downloads every year again (use after data.gov.my updates)

Source: "Car Registrations" (registration_transactions_car), Road Transport Department (JPJ),
published on data.gov.my under CC BY 4.0. One parquet file per year, 2000 onwards.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import pathlib
import urllib.error
import urllib.request

import duckdb

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "raw"
DATA = ROOT / "data"
URL = "https://storage.data.gov.my/transportation/cars_{year}.parquet"
FIRST_YEAR = 2000

# A model needs at least this many registrations to be listed: one-off typos in the registry
# (a Honda "Odyssey" filed under Toyota, say) fall below it, while rare real cars stay in.
MIN_REGISTRATIONS = 10

# JPJ's vehicle categories and the body type each implies. "motokar" covers sedans, hatchbacks,
# coupes and convertibles alike, so those models get their body type from curation/body-types.json.
JPJ_TYPES = {
    "motokar": {"label": "Car (motokar)", "bodyType": None},
    "jip": {"label": "Jeep / SUV (jip)", "bodyType": "SUV"},
    "motokar_pelbagai_utiliti": {"label": "Multi-purpose vehicle (motokar pelbagai utiliti)", "bodyType": "MPV"},
    "pick_up": {"label": "Pick-up", "bodyType": "Pickup"},
    "window_van": {"label": "Window van", "bodyType": "Van"},
}
BODY_TYPES = ["Sedan", "Hatchback", "SUV", "MPV", "Pickup", "Van", "Coupe", "Convertible", "Wagon"]

# JPJ's colour words, with an English name and a swatch colour for forms.
COLOURS = {
    "white": ("White", "#ffffff"), "grey": ("Grey", "#808080"), "silver": ("Silver", "#c0c0c0"),
    "red": ("Red", "#c62828"), "black": ("Black", "#111111"), "blue": ("Blue", "#1e40af"),
    "brown": ("Brown", "#7b4a2a"), "maroon": ("Maroon", "#800000"), "green": ("Green", "#2e7d32"),
    "orange": ("Orange", "#ef6c00"), "gold": ("Gold", "#d4af37"), "purple": ("Purple", "#6a1b9a"),
    "yellow": ("Yellow", "#f9c80e"), "pink": ("Pink", "#e91e63"), "beige": ("Beige", "#e8dcc0"),
    "titanium": ("Titanium", "#878681"),
}


def download(refresh: bool) -> list[pathlib.Path]:
    RAW.mkdir(exist_ok=True)
    files = []
    for year in range(FIRST_YEAR, dt.date.today().year + 1):
        path = RAW / f"cars_{year}.parquet"
        if refresh or not path.exists():
            try:
                with urllib.request.urlopen(URL.format(year=year), timeout=120) as res:
                    path.write_bytes(res.read())
                print(f"downloaded {path.name}")
            except urllib.error.HTTPError as e:
                if e.code in (403, 404):
                    print(f"no file for {year} yet")
                    continue
                raise
        files.append(path)
    return files


def build(files: list[pathlib.Path]) -> None:
    curated = json.loads((ROOT / "curation" / "body-types.json").read_text(encoding="utf-8"))
    curated.pop("_about", None)
    for key, body in curated.items():
        if body not in BODY_TYPES:
            raise SystemExit(f"curation/body-types.json: {key} has unknown body type {body!r}")

    con = duckdb.connect()
    src = "read_parquet([" + ",".join(f"'{f.as_posix()}'" for f in files) + "])"
    con.sql(f"""
        create table reg as
        select trim(maker) as maker, trim(model) as model, type, lower(trim(colour)) as colour, date_reg
        from {src}
        where maker is not null and model is not null and trim(model) not in ('', 'Unknown')
    """)
    total, first, last = con.sql("select count(*), min(date_reg), max(date_reg) from reg").fetchall()[0]
    rows = con.sql(f"""
        select maker, model, count(*) as n, mode(type) as jpj, min(year(date_reg)) as y0, max(year(date_reg)) as y1
        from reg group by 1, 2 having count(*) >= {MIN_REGISTRATIONS}
        order by maker, n desc, model
    """).fetchall()
    colours = con.sql("select colour, count(*) from reg group by 1 order by 2 desc").fetchall()

    makes: dict[str, list[dict]] = {}
    used = set()
    for maker, model, n, jpj, y0, y1 in rows:
        key = f"{maker}|{model}"
        body = curated.get(key) or JPJ_TYPES.get(jpj, {}).get("bodyType")
        if key in curated:
            used.add(key)
        makes.setdefault(maker, []).append({
            "model": model,
            "bodyType": body,
            "bodyTypeSource": "curated" if key in curated else ("jpj" if body else None),
            "jpjType": jpj,
            "registrations": n,
            "firstYear": y0,
            "lastYear": y1,
        })
    unused = sorted(set(curated) - used)
    if unused:
        print("note: curated entries with no matching model:", ", ".join(unused))

    ordered = sorted(makes.items(), key=lambda kv: -sum(m["registrations"] for m in kv[1]))
    out = {
        "source": {
            "name": "Car Registrations, Road Transport Department Malaysia (JPJ)",
            "url": "https://data.gov.my/data-catalogue/registration_transactions_car",
            "licence": "CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)",
            "registrationsFrom": first.date().isoformat(),
            "registrationsTo": last.date().isoformat(),
            "registrationsCounted": total,
        },
        "bodyTypes": BODY_TYPES,
        "makes": [
            {"make": maker, "registrations": sum(m["registrations"] for m in models), "models": models}
            for maker, models in ordered
        ],
    }
    DATA.mkdir(exist_ok=True)
    (DATA / "cars.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (DATA / "cars.min.json").write_text(
        json.dumps({m["make"]: {x["model"]: x["bodyType"] for x in m["models"]} for m in out["makes"]},
                   ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    with (DATA / "cars.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["make", "model", "body_type", "body_type_source", "jpj_type", "registrations", "first_year", "last_year"])
        for m in out["makes"]:
            for x in m["models"]:
                w.writerow([m["make"], x["model"], x["bodyType"] or "", x["bodyTypeSource"] or "", x["jpjType"],
                            x["registrations"], x["firstYear"], x["lastYear"]])
    known = [(c, n) for c, n in colours if c in COLOURS]
    (DATA / "colours.json").write_text(json.dumps([
        {"jpj": c, "name": COLOURS[c][0], "hex": COLOURS[c][1], "share": round(n / total, 4)} for c, n in known
    ], ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (DATA / "body-types.json").write_text(json.dumps({
        "bodyTypes": BODY_TYPES, "jpjTypes": JPJ_TYPES,
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    n_models = sum(len(m["models"]) for m in out["makes"])
    n_typed = sum(1 for m in out["makes"] for x in m["models"] if x["bodyType"])
    print(f"{len(out['makes'])} makes, {n_models} models ({n_typed} with a body type), "
          f"{total:,} registrations {first:%Y-%m-%d} to {last:%Y-%m-%d}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--refresh", action="store_true", help="download every year again")
    build(download(parser.parse_args().refresh))
