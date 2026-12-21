import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCsv } from "./import.ts";
import { packDemo, unpackDemo, samplePreferences, sampleYear } from "./demo.ts";
import { summarize, yearPeriod } from "./metrics.ts";
import { journalEncounterRates } from "./rarity.ts";
import { deck } from "./recap.ts";

const read = (file: string) =>
  parseCsv(readFileSync("public/demo/" + file, "utf8"), file);
const data = read("MyEBirdData.csv"),
  photos = read("Macaulay.csv");
if (data.kind !== "journal" || photos.kind !== "media")
  throw Error("Sample CSV format");
const journal = data.data,
  assets = photos.assets;
const prefs = samplePreferences(journal);

test("the bundled south-west WA sample preserves every checklist and media reference", () => {
  assert.deepEqual(
    unpackDemo(JSON.parse(JSON.stringify(packDemo(journal)))),
    journal,
  );
  assert.equal(journal.report.unresolved, 0);
  const links = new Map(
    journal.lists.flatMap((l) =>
      l.observations.flatMap((o) =>
        o.media.map((id) => [id, [l.id, l.date, o.species]] as const),
      ),
    ),
  );
  assert.equal(links.size, assets.length);
  for (const photo of assets)
    assert.deepEqual(links.get(photo.id), [
      photo.checklist,
      photo.date,
      photo.species,
    ]);
});

test("annual sample matches the advertised recap and the 200th bird", () => {
  const period = yearPeriod(sampleYear),
    stats = summarize(journal, period, assets);
  assert.deepEqual(
    [
      stats.species,
      stats.checklists,
      stats.birdingDays,
      stats.firstRecordedSpecies,
      stats.durationMinutes,
      stats.distanceKilometres,
    ],
    [218, 149, 111, 42, 10265, 303.6],
  );
  const chart = journalEncounterRates(journal, period).card;
  const { all, highlights } = deck(
    journal,
    stats,
    assets,
    prefs,
    prefs.choices![sampleYear],
    "year",
    chart,
    undefined,
    true,
  );
  assert.equal(all.length, 17);
  assert.ok(all.every((c) => c.sample));
  assert.equal(all[0].photoSpecies, "Sacred Kingfisher");
  assert.equal(all.at(-1)?.photoSpecies, "Red-tailed Black-Cockatoo");
  assert.equal(highlights[1].id, "milestone-life-200");
  assert.equal(highlights[1].photoSpecies, "Scarlet Robin");
  assert.deepEqual(highlights[1].dates, ["2026-08-06"]);
  assert.deepEqual(highlights[2].rows, [
    "Red-eared Firetail",
    "Red-winged Fairywren",
    "Western Rosella",
  ]);
  assert.equal(all.find((c) => c.key === "photography")?.figure, "126 species");
});
test("September matches the monthly sample with its own bird choices", () => {
  const stats = summarize(
    journal,
    { start: "2026-09-01", end: "2026-09-30" },
    assets,
  );
  assert.deepEqual(
    [
      stats.species,
      stats.birdingDays,
      stats.checklists,
      stats.firstRecordedSpecies,
    ],
    [121, 15, 20, 6],
  );
  const { all } = deck(
    journal,
    stats,
    assets,
    prefs,
    prefs.choices!["2026-09"],
    "month",
    undefined,
    undefined,
    true,
  );
  assert.equal(all[0].photoSpecies, "Little Penguin");
  assert.equal(all.at(-1)?.photoSpecies, "Osprey");
  assert.equal(
    all.find((c) => c.key === "photography")?.photoSpecies,
    "Western Spinebill",
  );
});
