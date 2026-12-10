"""Rebuild the synthetic Perth journal and parser regression files using Python 3."""
import csv
import random
import wave
import zipfile
from datetime import date, timedelta
from pathlib import Path

FIXTURES = Path(__file__).resolve().parent
DEMO = FIXTURES.parent.parent / "public" / "demo"
CHECKLIST_FIELDS = (
    "Submission ID|Common Name|Scientific Name|Taxonomic Order|Count|State/Province|"
    "County|Location ID|Location|Latitude|Longitude|Date|Time|Protocol|Duration (Min)|"
    "All Obs Reported|Distance Traveled (km)|Area Covered (ha)|Number of Observers|"
    "Breeding Code|Observation Details|Checklist Comments|ML Catalog Numbers"
).split("|")
MEDIA_FIELDS = (
    "ML Catalog Number|Format|Common Name|Scientific Name|Background Species|Caption|Recordist|"
    "Date|Year|Month|Day|Time|Country|Country-State-County|State|County|Locality|Latitude|"
    "Longitude|Age/Sex|Behaviors|Playback|Captive|Collected|Specimen ID|Home Archive Catalog Number|"
    "Recorder|Microphone|Accessory|Partner Institution|eBird Checklist ID|Unconfirmed|Air Temp(°C)|"
    "Water Temp(°C)|Media notes|Observation Details|Parent Species|eBird Species Code|Taxon Category|"
    "Taxonomic Sort|Recordist 2|Average Community Rating|Number of Ratings|Asset Tags|"
    "Original Image Height|Original Image Width"
).split("|")

# Taxa are real. The sightings, IDs, patch names and observations are invented.
BIRDS = [
    ("Australian Magpie", "Gymnorhina tibicen", "all"),
    ("Willie-wagtail", "Rhipidura leucophrys", "all"),
    ("Australian Raven", "Corvus coronoides", "all"),
    ("Galah", "Eolophus roseicapilla", "woods"),
    ("Australian Ringneck", "Barnardius zonarius", "woods"),
    ("Red Wattlebird", "Anthochaera carunculata", "woods"),
    ("Pacific Black Duck", "Anas superciliosa", "lake"),
    ("Black Swan", "Cygnus atratus", "lake"),
    ("Australian Pelican", "Pelecanus conspicillatus", "water"),
    ("Silver Gull", "Chroicocephalus novaehollandiae", "water"),
    ("Little Pied Cormorant", "Microcarbo melanoleucos", "water"),
    ("New Holland Honeyeater", "Phylidonyris novaehollandiae", "woods"),
    ("Splendid Fairywren", "Malurus splendens", "bush"),
    ("White-cheeked Honeyeater", "Phylidonyris niger", "bush"),
    ("Gray Teal", "Anas gracilis", "lake"),
    ("Crested Tern", "Thalasseus bergii", "coast"),
    ("Laughing Kookaburra", "Dacelo novaeguineae", "woods"),
    ("Brown Honeyeater", "Lichmera indistincta", "bush"),
    ("Australasian Grebe", "Tachybaptus novaehollandiae", "lake"),
    ("Australian Pied Oystercatcher", "Haematopus longirostris", "coast"),
    ("Australian Wood Duck", "Chenonetta jubata", "lake"),
    ("Red-capped Parrot", "Purpureicephalus spurius", "bush"),
    ("Singing Honeyeater", "Gavicalis virescens", "all"),
    ("White-faced Heron", "Egretta novaehollandiae", "water"),
    ("Sacred Kingfisher", "Todiramphus sanctus", "lake"),
    ("Western Spinebill", "Acanthorhynchus superciliosus", "bush"),
    ("Striated Pardalote", "Pardalotus striatus", "woods"),
    ("Sooty Oystercatcher", "Haematopus fuliginosus", "coast"),
    ("Blue-billed Duck", "Oxyura australis", "lake"),
    ("Australian Shelduck", "Tadorna tadornoides", "lake"),
    ("Yellow-rumped Thornbill", "Acanthiza chrysorrhoa", "woods"),
    ("Red-capped Plover", "Anarhynchus ruficapillus", "coast"),
    ("Western Gerygone", "Gerygone fusca", "bush"),
    ("Western Rosella", "Platycercus icterotis", "bush"),
    ("Rufous Whistler", "Pachycephala rufiventris", "bush"),
]
PLACES = [
    ("Banksia Loop", "bush", -31.88, 115.79), ("Paperbark Lagoon", "lake", -31.91, 115.80),
    ("Saltwater Beach", "coast", -31.86, 115.75), ("Wandoo Walk", "bush", -31.90, 116.11),
    ("Reedbed Lookout", "lake", -32.11, 115.85), ("Limestone Headland", "coast", -32.02, 115.75),
]


def write_csv(path, fields, rows, bom=False):
    with path.open("w", encoding="utf-8-sig" if bom else "utf-8", newline="") as dest:
        writer = csv.DictWriter(dest, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def sighting(check, place, when, bird, count, protocol, duration, complete, clock, distance=""):
    label, _, lat, lon = PLACES[place]
    common, scientific, _ = BIRDS[bird]
    return {
        "Submission ID": check, "Common Name": common, "Scientific Name": scientific,
        "Count": count, "State/Province": "AU-WA", "Location ID": f"L97000000{place}",
        "Location": label, "Latitude": lat, "Longitude": lon, "Date": when,
        "Time": clock, "Protocol": protocol, "Duration (Min)": duration,
        "All Obs Reported": complete, "Distance Traveled (km)": distance,
        "Number of Observers": 1 if protocol != "Historical" else "",
    }


def media(row, catalog, kind):
    when = row["Date"]
    return {"ML Catalog Number": catalog, "Format": kind, "Common Name": row["Common Name"],
            "Scientific Name": row["Scientific Name"], "Date": when, "Year": when[:4],
            "Month": int(when[5:7]), "Day": int(when[8:]), "Country": "Australia",
            "Locality": row["Location"], "eBird Checklist ID": row["Submission ID"]}


def demo():
    rng = random.Random(1776)
    records, assets = [], []
    for year, checks, places, taxa in [(2024, 21, 3, 12), (2025, 32, 5, 23), (2026, 47, 6, 35)]:
        day_offsets = sorted(rng.sample(range(340), checks - 1)) + [341]
        for i, offset in enumerate(day_offsets):
            when = str(date(year, 1, 1) + timedelta(days=offset))
            place = rng.randrange(places)
            habitat = PLACES[place][1]
            eligible = [j for j, (_, _, use) in enumerate(BIRDS[:taxa]) if use in
                        {"all", habitat, "water" if habitat in ("lake", "coast") else "", "woods" if habitat == "bush" else ""}]
            protocol = ["Traveling", "Stationary", "Traveling", "Incidental"][i % 4]
            samples = rng.sample(eligible, min(len(eligible), rng.randint(3, 10))) if protocol != "Incidental" else [rng.choice(eligible)]
            duration = rng.choice((20, 35, 45, 60, 75, 90)) if protocol != "Incidental" else ""
            distance = rng.choice((0.7, 1.2, 1.8, 2.6, 3.1)) if protocol == "Traveling" else ""
            clock = rng.choice(("6:10 AM", "7:35 AM", "9:20 AM", "3:45 PM", "5:10 PM"))
            for n, bird in enumerate(samples):
                row = sighting(f"S9{year}{i:04}", place, when, bird,
                               rng.choice((1, 2, 2, 3, 4, 5, 7)) if protocol != "Incidental" else "X",
                               protocol, duration, int(protocol != "Incidental"), clock, distance)
                if i % 3 == 0 and n == 0:
                    cat = str(970000000 + len(assets))
                    row["ML Catalog Numbers"] = cat
                    assets.append(media(row, cat, ("Photo", "Photo", "Audio", "Video")[len(assets) % 4]))
                records.append(row)
    write_csv(DEMO / "MyEBirdData.csv", CHECKLIST_FIELDS, records)
    write_csv(DEMO / "Macaulay.csv", MEDIA_FIELDS, assets)


def cases():
    # Put the prior-year record last to catch file-order-based lifer calculations.
    a = sighting("S990000001", 0, "2026-01-03", 0, 2, "Traveling", 45, 1, "6:30 AM", 1.5)
    a.update({"ML Catalog Numbers": "980000001 980000002", "Observation Details": 'FIELD_PRIVATE, "near the gate"\nsecond line'})
    b = sighting("S990000001", 0, "2026-01-03", 12, "X", "Traveling", 45, 1, "6:30 AM", 1.5)
    c = sighting("S990000002", 1, "2026-01-03", 7, 3, "Stationary", 30, 1, "3:15 PM")
    c["ML Catalog Numbers"] = "980000003"
    d = sighting("S990000003", 0, "2026-02-04", 12, "X", "Incidental", "", 0, "")
    d["Checklist Comments"] = "CHECKLIST_PRIVATE"
    e = sighting("S990000004", 1, "2026-02-12", 7, 1, "Traveling", 20, 1, "8:00 AM", 0.5)
    f = sighting("S990000004", 1, "2026-02-12", 6, 4, "Traveling", 20, 1, "8:00 AM", 0.5)
    old = sighting("S990000000", 0, "2025-11-28", 0, 1, "Historical", "", 0, "")
    rows = [a, b, a.copy(), c, d, e, f, old]
    write_csv(FIXTURES / "mixed.csv", CHECKLIST_FIELDS, rows, bom=True)
    with zipfile.ZipFile(FIXTURES / "MyEBirdData.zip", "w", compression=zipfile.ZIP_DEFLATED) as z:
        info = zipfile.ZipInfo("MyEBirdData.csv", (2025, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(info, (FIXTURES / "mixed.csv").read_bytes())
    # Authoritative replacement removes S990000003, corrects c's count, omits the duplicate.
    write_csv(FIXTURES / "replacement.csv", CHECKLIST_FIELDS, [a, b, {**c, "Count": 2}, e, f, old])
    m = [media(a, "980000001", "Photo"), media(a, "980000002", "Audio"), media(c, "980000003", "Video")]
    m[0]["Caption"] = "MEDIA_PRIVATE"
    write_csv(FIXTURES / "media.csv", MEDIA_FIELDS, m)
    write_csv(FIXTURES / "media-overlap.csv", MEDIA_FIELDS, [m[1], media(f, "980000004", "Photo")])
    write_csv(FIXTURES / "partial-life-list.csv", ["Species", "Date", "Location"],
              [{"Species": a["Common Name"], "Date": a["Date"], "Location": a["Location"]}])
    with wave.open(str(FIXTURES / "sample.wav"), "wb") as wav:
        wav.setparams((1, 1, 8000, 0, "NONE", "not compressed"))
        wav.writeframes(bytes([128]) * 12000)


if __name__ == "__main__":
    demo()
    cases()
