"""Build the published survey references. Run from the repository root.

Rscript scripts/reference-months.R global_mean_abundance_from_ebird monthly-tsv
python3 scripts/build-encounter-reference.py monthly-tsv supplemental-material-1.docx
See public/licenses/encounter-data.txt for original datasets and licence.
"""
import argparse
import csv
import json
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from xml.etree import ElementTree


# Genus-only changes verified against the Cornell 2023 checklist update.
# Never map by common name alone; a split can reuse its former common name.
renamed_species = {"Charadrius ruficapillus": "Anarhynchus ruficapillus"}


def build_atlas(months):
    taxonomy = json.loads(Path("packages/taxonomy/lookup.json").read_text())
    names = sorted(row[0] for row in taxonomy["entries"] if row[2] == "species")
    identifiers = {name: index for index, name in enumerate(names)}
    totals = Counter()
    observations = defaultdict(Counter)
    for month in range(1, 13):
        denominators = {}
        with (months / f"ref-{month:02}.tsv").open() as source:
            for row in csv.DictReader(source, delimiter="\t"):
                cell, count = int(row["cell"]), int(row["n"])
                if denominators.setdefault(cell, count) != count:
                    raise ValueError("Inconsistent checklist denominator")
                identifier = identifiers.get(renamed_species.get(row["sci"], row["sci"]))
                if identifier is not None:
                    observations[cell][identifier] += int(row["observed"])
        totals.update(denominators)
    ranges = defaultdict(lambda: [0, 0])
    grids = {}
    for cell, total in totals.items():
        counts = {}
        for identifier, count in observations[cell].items():
            if 0 < count <= total:
                counts[identifier] = count
                ranges[identifier][0] += count
                ranges[identifier][1] += total
        grids[cell] = [total, counts]
    names = {name: i for name, i in identifiers.items() if i in ranges}
    atlas = {"species": names, "grids": grids, "rangeTotals": ranges}
    path = Path("public/reference/encounters-2019.json")
    path.write_text(json.dumps(atlas, sort_keys=True, separators=(",", ":")) + "\n")


def build_australian_rates(document):
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    with zipfile.ZipFile(document) as source:
        root = ElementTree.fromstring(source.read("word/document.xml"))
    rates = {}
    for row in root.findall(".//w:tr", ns)[1:]:
        fields = ["".join(node.text or "" for node in cell.findall(".//w:t", ns)).strip()
                  for cell in row.findall("w:tc", ns)]
        name, rate = renamed_species.get(fields[1], fields[1]), float(fields[7])
        if name in rates or not 0 < rate <= 1:
            raise ValueError(f"Invalid reporting rate for {name}")
        rates[name] = rate
    if len(rates) != 581:
        raise ValueError("Expected 581 published reporting rates")
    Path("packages/core/australian-encounters.json").write_text(
        json.dumps(rates, ensure_ascii=False, sort_keys=True, indent=2) + "\n")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("monthly_tsvs", type=Path)
    cli.add_argument("australian_supplement", type=Path)
    args = cli.parse_args()
    build_atlas(args.monthly_tsvs)
    build_australian_rates(args.australian_supplement)
