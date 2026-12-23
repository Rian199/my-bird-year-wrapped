import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  history,
  levelName,
  nextLevel,
  photoFirsts,
  personalBest,
} from "./achievements.ts";
import { deck, printCard, publicStory, secondsFor } from "./recap.ts";
import { defaults } from "./library.ts";
import { parseCsv } from "./import.ts";
import { summarize, yearPeriod } from "./metrics.ts";
import { demoReference, regionalCard } from "./rarity.ts";
import { reconcile, sinceImport } from "./changes.ts";
const csv = (name: string) => parseCsv(readFileSync(name, "utf8"), name);
const sample = csv("tests/fixtures/perth/MyEBirdData.csv"),
  media = csv("tests/fixtures/perth/Macaulay.csv");
if (sample.kind !== "journal" || media.kind !== "media")
  throw Error("Invalid sample");
const d = sample.data,
  m = media.assets,
  p = yearPeriod(2026),
  s = summarize(d, p, m);
const result = deck(
  d,
  s,
  m,
  defaults(),
  {},
  "year",
  regionalCard(d, p, demoReference),
  undefined,
  true,
);
test("Perth journal, both threshold dates, merged outing and media attribution", () => {
  assert.deepEqual(
    [
      s.species,
      s.birdingDays,
      s.firstRecordedSpecies,
      s.durationMinutes,
      s.distanceKilometres,
    ],
    [35, 47, 12, 2020, 47.6],
  );
  assert.deepEqual(
    result.highlights.map((c) => c.key),
    [
      "cover",
      "milestone",
      "firsts-day",
      "regional-rarity",
      "photography",
      "effort",
      "keepsake",
    ],
  );
  assert.deepEqual(
    result.eligible.map((e) => [e.level, e.date, e.scope]),
    [
      [25, "2026-01-13", "life"],
      [25, "2026-02-09", "year"],
    ],
  );
  assert.equal(result.highlights[1].photoSpecies, undefined);
  assert.deepEqual(result.highlights[2].dates, ["2026-04-21"]);
  assert.deepEqual(
    new Set(result.highlights[2].rows),
    new Set(["Striated Pardalote", "Western Gerygone"]),
  );
  assert.equal(result.highlights[2].figure, "10 species");
  assert.equal(
    result.all.some((c) =>
      ["big-day", "thanks", "top", "places", "streak"].includes(c.key),
    ),
    false,
  );
  assert.equal(photoFirsts(d, [...m, ...m], s).length, 4);
  assert.equal(result.highlights[4].figure, "7 species");
  assert.equal(personalBest(d, s, "2026-12-19")?.count, 23);
  assert.equal(personalBest(d, s, "2026-01-01"), undefined);
});
test("recaps close on a recorded bird or the birder’s own choice", () => {
  const end = result.all.at(-1)!;
  assert.equal(end.title, "Until next time");
  assert.equal(end, result.highlights.at(-1));
  assert.ok(s.birds.some((b) => b.name === end.photoSpecies));
  assert.notEqual(end.photoSpecies, result.all[0].photoSpecies);
  assert.equal(end.stats, undefined);
  assert.equal(end.detail, "");
  assert.equal(secondsFor(end), 4);
  const bird = s.birds[0];
  const own = deck(
    d,
    s,
    m,
    defaults(),
    { favourite: bird.key, caption: "Looking up on the way home." },
    "year",
  );
  for (const deck of [own.all, own.highlights]) {
    assert.equal(deck.at(-1)?.id, end.id);
    assert.equal(deck.at(-1)?.key, "favourite");
    assert.equal(deck.at(-1)?.detail, "Looking up on the way home.");
    assert.equal(deck.filter((c) => c.id === "closing").length, 1);
  }
  const shared = publicStory([end], 2026, "Poster").cards[0];
  assert.equal(shared.photoSpecies, end.photoSpecies);
  assert.ok(!("id" in shared || "why" in shared || "dates" in shared));
});
test("all named boundaries and subsequent hundreds, multiple additions and uncertainty", () => {
  const levels = [
    25, 50, 75, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200,
    2000, 10100,
  ];
  for (const level of levels) {
    assert.equal(nextLevel(level - 1), level);
    assert.equal(nextLevel(level + 1), nextLevel(level));
    assert(nextLevel(level) > level);
    assert(levelName(level).length > 3);
  }
  assert.equal(levelName(2000), "2 Thousand Club");
  assert.equal(levelName(10100), "The 10,100 Club");
  const list = {
    ...d.lists[0],
    date: "2026-02-02",
    observations: Array.from({ length: 1254 }, (_, i) => ({
      ...d.lists[0].observations[0],
      species: "S" + i,
    })),
  };
  const both = history({ ...d, lists: [list, list] });
  assert.equal(both.total, 1254);
  assert.equal(both.events.length, 15);
  assert(both.events.every((e) => e.scope === "both"));
  const uncertain = history({ ...d, lists: [list, { ...list, date: null }] });
  assert(
    uncertain.events
      .filter((e) => e.scope === "life")
      .every((e) => !e.date && !e.birds.length),
  );
  const first = { ...list, observations: list.observations.slice(0, 24) },
    last = {
      ...list,
      date: "2026-03-01",
      observations: list.observations.slice(24, 25),
    };
  assert.deepEqual(history({ ...d, lists: [last, first] }).events[0].birds, [
    "S24",
  ]);
});
test("empty period, one bird and optional dated rank", () => {
  const one = {
    ...d,
    lists: [{ ...d.lists[0], observations: [d.lists[0].observations[0]] }],
  };
  assert.equal(
    deck(one, summarize(one, yearPeriod(1900)), [], defaults(), {}, "year").all
      .length,
    0,
  );
  assert.equal(
    deck(
      one,
      summarize(one, yearPeriod(Number(one.lists[0].date!.slice(0, 4)))),
      [],
      defaults(),
      {},
      "year",
    ).highlights.length,
    1,
  );
  const prefs = defaults();
  prefs.ranks = [8, 14].map((position, i) => ({
    region: "Example region",
    basis: "species",
    source: "https://ebird.org/region/AU-WA",
    asOf: "2025-0" + (i + 1) + "-04",
    position,
    year: 2025,
  }));
  const ranked = deck(d, summarize(d, yearPeriod(2025)), [], prefs, {}, "year");
  assert(!ranked.highlights.some((c) => c.key === "rank"));
  const rank = ranked.all.find((c) => c.key === "rank")!;
  assert.equal(rank.figure, "#14");
  assert.equal(rank.stats?.[0].value, "#8");
  assert.deepEqual(printCard(rank, false).rows, [
    "Ranked by species",
    "Feb 2025",
    "Jan 2025",
  ]);
});
test("public output has only print fields and private exports cannot reveal daily activity", () => {
  const cal = result.all.find((c) => c.key === "calendar")!;
  assert.equal(cal.days?.flat().length, 47);
  assert.equal(printCard(cal, false).days, undefined);
  assert.equal(secondsFor(cal), 8);
  assert.equal(secondsFor(result.highlights[0]), 6);
  const output = publicStory(
    result.all.map((c) =>
      printCard(
        { ...c, id: "PRIVATE", memoryId: "PRIVATE", placeLabel: "PRIVATE" },
        false,
      ),
    ),
    2026,
    "Poster",
  );
  assert.equal(output.version, 2);
  assert.doesNotMatch(
    JSON.stringify(output),
    /PRIVATE|2026-0|firstDates|"days":|why|memoryId/,
  );
  assert.equal(output.cards[1].periodLabel, "Jan 2026");
});
test("replacement imports preserve memories and flag changed observations", () => {
  const memory = {
    id: "m",
    date: d.lists[0].date!,
    lists: [d.lists[0].id],
    bird: d.lists[0].observations[0].species!,
    note: "private",
  };
  const prefs = { ...defaults(), memories: [memory] };
  assert.equal(reconcile(d, d, prefs).memories?.[0].review, false);
  const changed = { ...d, lists: d.lists.slice(1) };
  assert.equal(reconcile(d, changed, prefs).memories?.[0].review, true);
  assert.equal(sinceImport(d, d).newBirds, 0);
  assert.equal(sinceImport(changed, d).backfills, 1);
});

test("only genuinely new achievements are announced on replacement", () => {
  const before = {
    ...d,
    lists: d.lists.filter((l) => l.date && l.date < "2026-01-01"),
  };
  assert.deepEqual(
    sinceImport(before, d).milestones.map((m) => m.scope),
    ["life", "year"],
  );
  assert.deepEqual(sinceImport(d, d).milestones, []);
  const undated = { ...d, lists: d.lists.map((l) => ({ ...l, date: null })) };
  const only = deck(undated, summarize(undated, p), [], defaults(), {}, "year");
  assert.equal(only.highlights[0].title, "First Flock");
  assert.equal(only.highlights[0].dates, undefined);
  assert.equal(only.highlights[0].photoSpecies, undefined);
  assert.equal(only.highlights[0].periodLabel, "My records");
});
test("calendar dates appear by default and can be hidden, while private evidence stays local", () => {
  const prefs = defaults();
  prefs.patches = [
    { id: "p", places: [d.places[0].key], name: "Private garden" },
  ];
  const patch = deck(d, s, m, prefs, { patch: "p" }, "year").all.find(
    (c) => c.key === "patch",
  )!;
  assert.ok(patch.evidencePeriod?.places?.length);
  assert.equal(printCard(patch, false).caption, undefined);
  assert.equal(printCard(patch, false, true).caption, "Private garden");
  assert.doesNotMatch(
    JSON.stringify(publicStory([printCard(patch, false)], 2026, "Poster")),
    /evidencePeriod|Private garden/,
  );
  const calendar = result.all.find((c) => c.key === "calendar")!;
  assert.ok(calendar.days?.length);
  assert.deepEqual(printCard(calendar).days, calendar.days);
  assert.equal(printCard(calendar, false).days, undefined);
});

test("clubs build up in order and a single addition identifies the milestone species", () => {
  const species = Array.from({ length: 100 }, (_, i) => ({
    key: "bird-" + i,
    name: i === 99 ? "Galah" : "Species " + (i + 1),
    scientificName: "Example " + i,
  }));
  const list = (date: string, from: number, to: number) => ({
    ...d.lists[0],
    id: date,
    date,
    observations: species.slice(from, to).map((b) => ({
      ...d.lists[0].observations[0],
      species: b.key,
      media: [],
    })),
  });
  const data = {
    ...d,
    species,
    lists: [list("2026-05-05", 98, 100), list("2026-01-01", 0, 99)],
  };
  const stats = summarize(data, p);
  const recap = deck(data, stats, [], defaults(), {}, "year");
  const clubs = recap.all.filter((c) => c.key === "milestone");
  assert.deepEqual(
    clubs.map((c) => c.title),
    ["First Flock", "Half Century", "High Flyer", "Century Club"],
  );
  assert.deepEqual(
    clubs.slice(0, 3).map((c) => c.figure),
    ["25 species", "50 species", "75 species"],
  );
  assert.ok(
    clubs.slice(0, 3).every((c) => !c.photoSpecies && c.rows?.length === 3),
  );
  const century = clubs[3];
  assert.equal(century.photoSpecies, "Galah");
  assert.equal(century.figure, "My 100th species");
  assert.equal(century.detail, "My life list and my 2026 list");
  assert.match(century.why!, /99 to 100/);
  assert.equal(printCard(century, true).periodLabel, "5 May 2026");
  assert.equal(printCard(century, false).periodLabel, "May 2026");
  assert.deepEqual(
    recap.highlights.filter((c) => c.key === "milestone"),
    [century],
  );
  const selected = deck(
    data,
    stats,
    [],
    defaults(),
    { milestoneBirds: { "milestone-both-50": species[12].key } },
    "year",
  );
  const confirmed = selected.all.find((c) => c.title === "Half Century")!;
  assert.equal(confirmed.figure, "My 50th species");
  assert.equal(confirmed.photoSpecies, species[12].name);
  assert.match(confirmed.why!, /You confirmed/);
  const later = { ...data, lists: [list("2025-12-01", 0, 100), ...data.lists] };
  const annual = deck(later, summarize(later, p), [], defaults(), {}, "year");
  assert.equal(
    annual.highlights.find((c) => c.key === "milestone")?.id,
    "milestone-year-100",
  );
  const different = {
    ...data,
    lists: [
      list("2025-12-01", 98, 99),
      list("2026-01-01", 0, 98),
      list("2026-05-05", 98, 100),
    ],
  };
  const split = deck(
    different,
    summarize(different, p),
    [],
    defaults(),
    {},
    "year",
  );
  assert.equal(
    split.all.find((c) => c.id === "milestone-year-100")?.photoSpecies,
    undefined,
  );
  assert.equal(
    split.all.find((c) => c.id === "milestone-life-100")?.photoSpecies,
    "Galah",
  );
  assert.equal(
    split.highlights.find((c) => c.key === "milestone")?.id,
    "milestone-life-100",
  );
});

test("Highlights includes recorded effort exactly once and omits missing effort", () => {
  assert.equal(result.highlights.filter((c) => c.key === "effort").length, 1);
  const noEffort = {
    ...d,
    lists: d.lists.map((l) => ({ ...l, duration: null, distance: null })),
  };
  const recap = deck(
    noEffort,
    summarize(noEffort, p),
    [],
    defaults(),
    {},
    "year",
  );
  assert.ok(!recap.highlights.some((c) => c.key === "effort"));
});
