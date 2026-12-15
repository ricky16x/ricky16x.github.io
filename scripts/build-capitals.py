"""Builds src/data/capitals.json from GeoNames (https://www.geonames.org/, CC BY 4.0).

Usage: python3 scripts/build-capitals.py cities500.zip
Get the file from https://download.geonames.org/export/dump/cities500.zip
"""
import io
import json
import pathlib
import sys
import zipfile

capitals, largest = {}, {}
with zipfile.ZipFile(sys.argv[1]).open("cities500.txt") as raw:
    for line in io.TextIOWrapper(raw, encoding="utf-8"):
        row = line.rstrip("\n").split("\t")
        name, lat, lon, kind, country, people = row[1], float(row[4]), float(row[5]), row[7], row[8], int(row[14] or 0)
        spot = [name, round(lat, 2), round(lon, 2)]
        if kind == "PPLC":
            capitals[country] = spot
        if people > largest.get(country, (None, -1))[1]:
            largest[country] = (spot, people)

# Where GeoNames marks no capital, the largest city stands in, with a 1 to say so
rows = {code: capitals.get(code) or [*spot, 1] for code, (spot, _) in largest.items()} | capitals
out = pathlib.Path(__file__).parent.parent / "src/data/capitals.json"
out.write_text("{\n" + ",\n".join(f"{json.dumps(c)}: {json.dumps(r, ensure_ascii=False)}" for c, r in sorted(rows.items())) + "\n}\n", encoding="utf-8")
print(len(rows), "countries;", [c for c, r in rows.items() if len(r) > 3], "without a marked capital")
