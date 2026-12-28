import { BlobWriter, ZipWriter, TextReader } from "@zip.js/zip.js";
import { makeCards } from "./stories.ts";
import { sightingsCards } from "./sightings-list.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import expected from "../../tests/fixtures/expected.json" with { type: "json" };
import { parseFile, parseCsv, mergeMedia } from "./import.ts";
import {
  availableYears,
  previousYear,
  summarize,
  yearPeriod,
} from "./metrics.ts";
import type { Dataset } from "./types.ts";

async function fixture(name: string, demo = false) {
  const path = new URL(
    (demo ? "../../tests/fixtures/perth/" : "../../tests/fixtures/") + name,
    import.meta.url,
  );
  return parseFile(new Blob([new Uint8Array(await readFile(path))]), name);
}
async function journal(name: string, demo = false): Promise<Dataset> {
  const entry = await fixture(name, demo);
  assert.equal(entry.kind, "journal");
  return entry.data;
}
test("CSV and ZIP produce identical records, provenance, and deduplicated observations", async () => {
  const data = await journal("mixed.csv");
  assert.deepEqual(data, await journal("MyEBirdData.zip"));
  assert.equal(data.manifest.sourceRows, 8);
  assert.equal(data.report.duplicates, 1);
  assert.equal(data.lists.length, 5);
  assert.equal(data.lists[0].time, "06:30");
  assert.equal(data.lists[1].time, "15:15");
  assert.equal(data.lists[2].time, null);
  assert.match(data.lists[0].observations[0].note ?? "", /FIELD_PRIVATE/);
  assert.deepEqual(availableYears(data), [2026, 2025]);
  const stats = summarize(data, yearPeriod(2026)),
    e = expected.mixed.years["2026"];
  for (const key of [
    "species",
    "firstRecordedSpecies",
    "checklists",
    "completeChecklists",
    "birdingDays",
    "places",
    "placesFirstVisited",
    "durationMinutes",
    "checklistsWithDuration",
    "distanceKilometres",
    "checklistsWithDistance",
  ] as const)
    assert.equal(stats[key], e[key], key);
  assert.equal(stats.individuals, e.reportedIndividualsWithNumericCount);
  assert.equal(stats.presenceOnly, e.presenceOnlyPairs);
  assert.deepEqual(
    stats.lifers.map((s) => s.name).sort(),
    e.firstRecordedNames,
  );
  assert.equal(
    stats.birds.find((b) => b.name === "Black Swan")?.completeLists,
    2,
  );
  assert.equal(
    stats.birds.find((b) => b.name === "Splendid Fairywren")?.completeLists,
    1,
  );
  assert.deepEqual(
    stats.birds
      .filter((b) => b.lists === stats.birds[0].lists)
      .map((b) => b.name),
    e.mostReportedNamesTied,
  );
});
test("replacement import removes a checklist and corrects counts", async () => {
  const stats = summarize(await journal("replacement.csv"), yearPeriod(2026));
  assert.equal(stats.checklists, 3);
  assert.equal(stats.birdingDays, 2);
  assert.equal(stats.individuals, 9);
  assert.equal(stats.presenceOnly, 1);
});
test("all three Perth fixture years independently reconcile", async () => {
  const data = await journal("MyEBirdData.csv", true);
  assert.equal(data.manifest.sourceRows, expected.demo.sourceRows);
  assert.equal(data.lists.length, expected.demo.totalChecklists);
  for (const [year, metrics] of Object.entries(expected.demo.years)) {
    const stats = summarize(data, yearPeriod(Number(year)));
    for (const key of Object.keys(metrics) as (keyof typeof metrics)[])
      assert.equal(stats[key], metrics[key], year + " " + key);
  }
});
test("overlapping supplemental spreadsheets join only once and WAV has no inferred date", async () => {
  const a = await fixture("media.csv"),
    b = await fixture("media-overlap.csv"),
    w = await fixture("sample.wav");
  assert.equal(a.kind, "media");
  assert.equal(b.kind, "media");
  assert.equal(w.kind, "recording");
  const assets = mergeMedia(a.assets, b.assets);
  assert.equal(assets.length, 4);
  assert.equal(assets.filter((a) => a.format === "photo").length, 2);
  const stats = summarize(
    await journal("mixed.csv"),
    yearPeriod(2026),
    a.assets,
    [{ ...w.recording, year: 2026, yearSource: "assigned" }],
  );
  assert.deepEqual(stats.media, { photo: 1, audio: 1, video: 1 });
  assert.equal(stats.matchedAssets, 3);
  assert.equal(w.recording.year, null);
  assert.equal(w.recording.seconds, 1.5);
  assert.equal(stats.recordingSeconds, 1.5);
});
test("header-only observation, media and list exports cannot activate an empty import", async () => {
  for (const example of ["mixed.csv", "media.csv", "sightings-list.csv"]) {
    const csv = await readFile(
      new URL("../../tests/fixtures/" + example, import.meta.url),
      "utf8",
    );
    const empty = csv.split(/\r?\n/)[0] + "\r\n , , \r\n";
    assert.throws(() => parseCsv(empty, "empty"), /no records/);
    await assert.rejects(parseFile(new Blob([empty]), example), /no records/);
  }
});

test("partial export offers full-export recovery", async () => {
  await assert.rejects(fixture("partial-life-list.csv"), /Download My Data/);
});
test("personal exports may omit empty annotations at the end of observation rows", async () => {
  const header =
    "Submission ID,Common Name,Scientific Name,Count,Date,Location,Protocol,All Obs Reported,Breeding Code,Observation Details,Checklist Comments,ML Catalog Numbers";
  const base = "S1,Black Swan,Cygnus atratus,2,2025-01-01,Park,Stationary,1";
  const parse = (row: string) => parseCsv(header + "\n" + row, "test");
  assert.deepEqual(parse(base), parse(base + ",,,,"));
  const withNote = base + ",,Synthetic bird note";
  const file = await parseFile(
    new Blob([header + "\n" + withNote]),
    "observations.csv",
  );
  assert.equal(file.kind, "journal");
  assert.deepEqual(
    file,
    parseCsv(header + "\n" + withNote + ",,", file.data.manifest.hash),
  );
  assert.equal(file.data.lists[0].observations[0].note, "Synthetic bird note");
  assert.throws(() => parse(base.slice(0, -2)), /unexpected number of fields/);
  assert.throws(() => parse(base + ",,,,,"), /unexpected number of fields/);
});
test("undated history suppresses later lifers; zero is absent; malformed dates stop import", () => {
  const header =
    "Submission ID,Common Name,Scientific Name,Count,Date,Location,Protocol,All Obs Reported";
  const rows = [
    "S1,Black Swan,Cygnus atratus,1,1900-01-01,Park,Historical,0",
    "S2,Black Swan,Cygnus atratus,X,2026-02-01,Park,Stationary,1",
    "S2,Galah,Eolophus roseicapilla,0,2026-02-01,Park,Stationary,1",
  ];
  const csv = [header, ...rows].join("\n"),
    result = parseCsv(csv, "test");
  assert.equal(result.kind, "journal");
  assert.deepEqual(availableYears(result.data), [2026]);
  const stats = summarize(result.data, yearPeriod(2026));
  assert.equal(stats.species, 1);
  assert.equal(stats.firstRecordedSpecies, 0);
  assert.equal(stats.placesFirstVisited, 0);
  assert.throws(
    () => parseCsv(csv.replace("2026-02-01", "2026-02-30"), "test"),
    /date/,
  );
  assert.equal(
    previousYear({ start: "2024-01-01", end: "2024-02-29" }).end,
    "2023-02-28",
  );
});

test("file parsing spans multibyte characters, escaped quotes and CRLF inside a long note", async () => {
  const csv = await readFile(
    new URL("../../tests/fixtures/mixed.csv", import.meta.url),
    "utf8",
  );
  const note = "Łąka, ".repeat(58000) + '""field note""\r\nlast line';
  const large = csv.replace("FIELD_PRIVATE", note);
  const file = await parseFile(new Blob([large]), "mixed.csv");
  assert.equal(file.kind, "journal");
  assert.deepEqual(file, parseCsv(large, file.data.manifest.hash));
  assert.match(
    file.data.lists[0].observations[0].note ?? "",
    /"field note"\r\nlast line/,
  );
});

test("replacement changes match checklist content independently of row order", async () => {
  const { checklistChanges } = await import("./changes.ts");
  const before = await journal("mixed.csv");
  const after = structuredClone(before);
  after.lists.reverse();
  for (const list of after.lists) list.observations.reverse();
  assert.deepEqual(checklistChanges(before, after), {
    added: 0,
    changed: 0,
    removed: 0,
  });
  after.lists.pop();
  after.lists[0].duration = 900;
  after.lists.push({ ...structuredClone(after.lists[0]), id: "new" });
  assert.deepEqual(checklistChanges(before, after), {
    added: 1,
    changed: 1,
    removed: 1,
  });
});

test("checklist area and group outings use the available effort once per submission", () => {
  const header =
    "Submission ID,Common Name,Scientific Name,Count,Date,Location,Protocol,All Obs Reported,Area Covered (ha),Number of Observers";
  const sample = [
    header,
    "S1,Black Swan,Cygnus atratus,2,2026-02-04,Marsh,Area,1,12.5,3",
    "S1,Australian Magpie,Gymnorhina tibicen,X,2026-02-04,Marsh,Area,1,12.5,3",
    "S2,Black Swan,Cygnus atratus,1,2026-02-05,Marsh,Stationary,1,,1",
  ].join("\n");
  const result = parseCsv(sample, "fixture");
  assert.equal(result.kind, "journal");
  const stats = summarize(result.data, yearPeriod(2026));
  assert.equal(stats.areaHectares, 12.5);
  assert.equal(stats.checklistsWithArea, 1);
  assert.equal(stats.groupChecklists, 1);
  assert.equal(stats.checklistsWithObservers, 2);
});

test("sightings lists respect source countability, years and shared-region choice", async () => {
  const list = await fixture("sightings-list.csv");
  assert.equal(list.kind, "sightings-list");
  assert.equal(list.excluded, 2);
  assert.equal(list.sightings.length, 3);
  const cards = sightingsCards(list.sightings, 2023, false);
  assert.equal(cards[0].detail, "2 species on my list");
  assert.ok(!JSON.stringify(cards).includes("AU-"));
  assert.deepEqual(cards.find((c) => c.key === "list-birds")?.rows, [
    "Black Swan",
    "Sacred Kingfisher",
  ]);
  const expanded = sightingsCards(
    [...list.sightings, list.sightings[0]],
    2023,
    true,
  );
  assert.deepEqual(expanded.find((c) => c.key === "list-regions")?.rows, [
    "AU-QLD · 1",
    "AU-SA · 1",
  ]);
  assert.equal(expanded.find((c) => c.key === "list-day")?.figure, "2");
  assert.equal(
    sightingsCards(list.sightings, 2021, false)[0].detail,
    "1 species on my list",
  );
});

test("standalone media years follow the same checklist and date rules as the recap", async () => {
  const data = await journal("mixed.csv");
  const linked = {
    id: "900",
    format: "photo" as const,
    checklist: data.lists[0].id,
    species: null,
    date: "1987-02-03",
  };
  const dated = {
    ...linked,
    id: "901",
    format: "audio" as const,
    checklist: null,
    date: "2018-09-07",
  };
  assert.deepEqual(availableYears(data, [linked, dated]), [2026, 2025, 2018]);
  const stats = summarize(data, yearPeriod(2018), [linked, dated]);
  assert.equal(stats.media.audio, 1);
  assert.deepEqual(
    makeCards(stats, yearPeriod(2018)).map((c) => c.key),
    ["cover", "media", "thanks"],
  );
});

test("a research sample points back to the personal eBird export", async () => {
  const zip = new ZipWriter(new BlobWriter(), { useWebWorkers: false });
  await zip.add(
    "dataset/ebd_example_sampling.txt",
    new TextReader("SAMPLING EVENT IDENTIFIER"),
  );
  const file = await zip.close();
  await assert.rejects(
    parseFile(file, "renamed.zip"),
    /community records.*Download My Data.*Request My Observations/,
  );
});
