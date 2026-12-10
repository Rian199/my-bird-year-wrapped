"""Build the offline species index from the pinned Cornell Lab auk distribution."""
import argparse
import csv
import gzip
import hashlib
import io
import json
from pathlib import Path
from urllib.request import urlopen

DIRECTORY = Path(__file__).resolve().parent
COMMIT = "b9677ff196bf785a7efe16411d376221feb6f743"
SHA256 = "4dc6121e3767b965188da1db0383a5867c905f6128830a4d96bfc0e8a851aedc"
VERSION = "eBird/Clements v2026"
SOURCE = f"https://raw.githubusercontent.com/CornellLabofOrnithology/auk/{COMMIT}/data-raw/ebird-taxonomy.csv"
CATEGORIES = {"species", "issf", "form", "intergrade", "hybrid", "spuh", "slash", "domestic"}


def project(source):
    if hashlib.sha256(source).hexdigest() != SHA256:
        raise ValueError("The input differs from the pinned source. Review the release before updating the checksum.")
    rows = list(csv.DictReader(io.StringIO(source.decode("utf-8-sig"))))
    species = {r["species_code"]: r["taxon_concept_id"] for r in rows if r["category"] == "species"}
    if len(set(species.values())) != len(species) or "" in species.values():
        raise ValueError("A species is missing a unique concept ID.")
    if {r["category"] for r in rows} != CATEGORIES:
        raise ValueError("Taxonomic categories changed. Review counting rules.")
    entries = []
    for row in rows:
        category = row["category"]
        concept = ""
        if category == "species":
            concept = species[row["species_code"]]
        elif category in {"issf", "intergrade", "form"} and row["report_as"]:
            # An intergrade within a species counts. A domestic bird can have
            # an identical parent in the source but is excluded from lists.
            concept = species[row["report_as"]]
        entries.append([row["scientific_name"], row["common_name"], category, concept])
    # One entry per line keeps updates reviewable without duplicating JSON keys.
    encoded = [json.dumps(entry, ensure_ascii=False, separators=(",", ":")) for entry in entries]
    return '{"version":' + json.dumps(VERSION) + ',"entries":[\n' + ",\n".join(encoded) + '\n]}\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--fetch", action="store_true", help="Read the pinned source from Cornell Lab's repository.")
    source.add_argument("--input", type=Path, help="Use a previously downloaded copy of the pinned CSV.")
    parser.add_argument("--check", action="store_true", help="Compare with the committed lookup without modifying it.")
    args = parser.parse_args()
    if args.input:
        data = args.input.read_bytes()
    elif args.fetch:
        with urlopen(SOURCE, timeout=60) as response:
            data = response.read()
    else:
        with gzip.open(DIRECTORY / "auk-source.csv.gz", "rb") as source_file:
            data = source_file.read()
    expected = project(data)
    output = DIRECTORY / "lookup.json"
    if args.check:
        if output.read_text(encoding="utf-8") != expected:
            raise SystemExit("The checked-in taxonomy differs from the pinned input.")
        print(f"Verified {VERSION} from {COMMIT}.")
    else:
        output.write_text(expected, encoding="utf-8")


if __name__ == "__main__":
    main()
