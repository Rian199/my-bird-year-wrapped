import test from "node:test";
import assert from "node:assert/strict";
import { readBarChart, regionalFinds } from "./rarity.ts";
import { parseCsv } from "./import.ts";
import { yearPeriod, summarize } from "./metrics.ts";
import { makeCards, shareStory } from "./stories.ts";
import { speciesFeather, birdArtwork } from "./photos.ts";
const row = (label: string, first: number, rest = 0) =>
  [label, first, ...Array(47).fill(rest)].join("\t");
const source = [
  row("Sample Size:", 1000, 100),
  row('Black Swan (<em class="sci">Cygnus atratus</em>)', 0.01),
  row("Australian Raven (Corvus coronoides)", 0),
  row("Galah (Eolophus roseicapilla)", 0.1, 0.1),
].join("\n");
const csv =
  "Submission ID,Common Name,Scientific Name,Count,Date,Location,State/Province,Protocol,All Obs Reported\nS1,Black Swan,Cygnus atratus,1,2025-01-01,Lake,AU-WA,Stationary,1\nS2,Australian Raven,Corvus coronoides,1,2025-01-02,Hill,AU-VIC,Stationary,1\nS3,Galah,Eolophus roseicapilla,2,2025-01-02,Hill,AU-VIC,Stationary,1";
test("regional rarity uses complete checklist sample sizes and matching geography", () => {
  const ref = readBarChart(source, "AU-WA", "2016–2025");
  const entry = parseCsv(csv, "test");
  assert.equal(entry.kind, "journal");
  assert.equal(ref.samples, 5700);
  const finds = regionalFinds(entry.data, yearPeriod(2025), ref);
  assert.deepEqual(
    finds.map((b) => b.name),
    ["Black Swan"],
  );
  assert.equal(finds[0].rate, 10 / 5700);
  assert.deepEqual(regionalFinds(entry.data, yearPeriod(2024), ref), []);
  assert.deepEqual(
    regionalFinds(entry.data, yearPeriod(2025), { ...ref, region: "AU-VIC" }),
    [],
  );
  assert.throws(
    () =>
      readBarChart(
        source.replace(
          row("Sample Size:", 1000, 100),
          row("Sample Size:", 1, 1),
        ),
        "AU-WA",
        "",
      ),
    /1,000/,
  );
  assert.throws(
    () => readBarChart(source.replace("0.01", "garbled"), "AU-WA", ""),
    /invalid/,
  );
});
test("personal highlights use species on the journal and documented artwork identities", () => {
  const entry = parseCsv(csv, "test");
  assert.equal(entry.kind, "journal");
  const stats = summarize(entry.data, yearPeriod(2025));
  const cards = makeCards(stats, yearPeriod(2025));
  assert.equal(stats.longestStreak, 2);
  assert.equal(stats.richestCount, 2);
  assert.equal(stats.richestDay, "2025-01-02");
  assert.equal(cards.find((c) => c.key === "top")?.rows?.length, 3);
  assert(
    !cards.some((c) => c.key === "least"),
    "A complete tie cannot identify a distinct bottom group",
  );
  const partial = makeCards(
    {
      ...stats,
      birds: stats.birds.map((b, i) => (i === 0 ? { ...b, lists: 2 } : b)),
    },
    yearPeriod(2025),
  );
  assert(
    !partial.some((c) => c.key === "least" || c.key === "regional-rarity"),
    "Personal counts cannot establish difficulty",
  );
  for (const c of cards) {
    if (c.photoSpecies) {
      assert(stats.birds.some((b) => b.name === c.photoSpecies));
      assert(birdArtwork(c.photoSpecies));
    }
    if (c.featherSpecies) {
      assert(stats.birds.some((b) => b.name === c.featherSpecies));
      assert(speciesFeather(c.featherSpecies));
    }
  }
  const empty = makeCards(
    summarize(entry.data, yearPeriod(2024)),
    yearPeriod(2024),
  );
  assert(empty.every((c) => !c.photoSpecies && !c.featherSpecies && !c.art));
  assert.deepEqual(
    shareStory(cards, 2025, "Poster").cards.map((c) => c.featherSpecies),
    cards.filter((c) => !c.sensitive).map((c) => c.featherSpecies),
  );
});

test("every bundled bird and feather resolves to its documented species", async () => {
  const { photos, feathers } = await import("./photos.ts");
  const { resolveTaxon } = await import("../taxonomy/index.ts");
  const { readdir, readFile } = await import("node:fs/promises");
  for (const [directory, registry] of [
    ["cutouts", photos],
    ["feathers", feathers],
  ] as const) {
    for (const [name, photo] of Object.entries(registry)) {
      assert.equal(resolveTaxon(photo.scientific).commonName, name);
      assert(["CC0-1.0", "Public domain"].includes(photo.license));
      assert(
        /^https:\/\/(www.inaturalist.org|commons.wikimedia.org)\//.test(
          photo.photo,
        ),
      );
      assert(Math.max(photo.sourceHeight, photo.sourceWidth) >= 1000);
      assert.match(photo.sourceSha256, /^[a-f0-9]{64}$/);
      const image = await readFile(
        new URL(
          "../../public/art/" + directory + "/" + photo.file + ".webp",
          import.meta.url,
        ),
      );
      assert.equal(image.toString("ascii", 8, 12), "WEBP");
      assert(
        image.includes(Buffer.from("ALPH")),
        "A released photograph requires transparent edges",
      );
    }
    const files = await readdir(
      new URL("../../public/art/" + directory + "/", import.meta.url),
    );
    assert.deepEqual(
      files.sort(),
      Object.values(registry)
        .map((p) => p.file + ".webp")
        .sort(),
    );
  }
});

test("generated illustrations have matched identities, documented references and intact files", async () => {
  const { illustrations, birdArtwork } = await import("./photos.ts");
  const { resolveTaxon } = await import("../taxonomy/index.ts");
  const { readFile, readdir } = await import("node:fs/promises");
  const { createHash } = await import("node:crypto");
  for (const [name, art] of Object.entries(illustrations)) {
    assert.equal(resolveTaxon(art.scientific).commonName, name);
    assert.equal(birdArtwork(name)?.kind, "illustration");
    assert(
      art.references.length > 0 &&
        art.references.every((ref) => new URL(ref).protocol === "https:"),
    );
    assert(art.prompts.length > 0);
    const image = await readFile(
      new URL("../../public/art/illustrated/" + art.file, import.meta.url),
    );
    assert.equal(createHash("sha256").update(image).digest("hex"), art.sha256);
    assert.equal(image.toString("ascii", 1, 4), "PNG");
    const width = image.readUInt32BE(16),
      height = image.readUInt32BE(20);
    assert.equal(image[25], 6, "Generated PNG requires a true alpha channel");
    assert(Math.min(width, height) >= 1000);
    assert(
      art.bounds.x > 0 &&
        art.bounds.y > 0 &&
        art.bounds.x + art.bounds.width < width &&
        art.bounds.y + art.bounds.height < height,
    );
  }
  assert.deepEqual(
    (
      await readdir(new URL("../../public/art/illustrated/", import.meta.url))
    ).sort(),
    Object.values(illustrations)
      .map((art) => art.file)
      .sort(),
  );
});

test("regional card ranks the three lowest positive rates, reports ties and never shares a location", async () => {
  const { regionalCard } = await import("./rarity.ts");
  const { readFile } = await import("node:fs/promises");
  const journal = parseCsv(
    await readFile("tests/fixtures/perth/MyEBirdData.csv", "utf8"),
    "demo",
  );
  assert.equal(journal.kind, "journal");
  const year = yearPeriod(2026);
  const birds = summarize(journal.data, year).birds;
  const rates = [0.014, 0.01, 0.2, 0.003, 0.00001, 0, 0.001, 0.003];
  const chart = readBarChart(
    [
      row("Sample Size:", 1000, 1000),
      ...rates.map((n, i) =>
        row(birds[i].name + " (" + birds[i].scientificName + ")", n, n),
      ),
    ].join("\n"),
    "AU-WA",
    "2020–2025",
  );
  const ranked = regionalCard(journal.data, year, chart)!;
  assert.deepEqual(
    ranked.rows?.map((r) => r.split(" · ")[1]),
    ["<0.01%", "0.1%", "0.3%"],
  );
  assert.match(ranked.detail, /1 more tied/);
  assert(!JSON.stringify(ranked).includes("AU-WA"));
  assert.equal(
    regionalCard(journal.data, { ...year, places: [] }, chart),
    undefined,
  );
  assert.equal(
    regionalCard(journal.data, year, { ...chart, region: "AU-VIC" }),
    undefined,
  );
  assert.equal(
    regionalCard(journal.data, year, { ...chart, allRates: undefined }),
    undefined,
  );
  assert(
    !makeCards(summarize(journal.data, year), year).some(
      (c) => c.key === "least" || c.key === "regional-rarity",
    ),
  );
});

test("walking uses selected positive routes once, scoped to the current period", () => {
  const entry = parseCsv(
    "Submission ID,Common Name,Scientific Name,Count,Date,Location,State/Province,Protocol,All Obs Reported,Distance Traveled (km)\nS1,Black Swan,Cygnus atratus,1,2025-01-01,Lake,AU-WA,Traveling,1,2.75\nS1,Galah,Eolophus roseicapilla,1,2025-01-01,Lake,AU-WA,Traveling,1,2.75\nS2,Galah,Eolophus roseicapilla,1,2025-01-02,Hill,AU-WA,Traveling,1,8\nS3,Galah,Eolophus roseicapilla,1,2024-01-02,Hill,AU-WA,Traveling,1,12\nS4,Galah,Eolophus roseicapilla,1,2025-01-02,Hill,AU-WA,Stationary,1,0",
    "test",
  );
  assert.equal(entry.kind, "journal");
  const distance = (ids: string[], year = 2025) => {
    const p = yearPeriod(year);
    return makeCards(
      summarize(entry.data, p),
      p,
      [],
      undefined,
      new Set(ids),
    ).find((c) => c.key === "distance");
  };
  assert.equal(distance([])?.figure, "10.75");
  assert.equal(distance([])?.detail, "km travelled");
  assert.equal(distance(["S1", "S3"])?.figure, "2.75");
  assert.equal(distance(["S1", "S3"])?.detail, "km walked");
  assert.deepEqual(distance(["S1", "S3"])?.rows, ["Across 1 checklist"]);
  assert.equal(distance(["S1", "S2"])?.figure, "10.75");
  assert.equal(distance(["S1"], 2023), undefined);
});

test("automatic encounter rates use distinct surveyed cells and the selected records", async () => {
  const { journalEncounterRates, listEncounterRates } =
    await import("./rarity.ts");
  const parsed = parseCsv(csv, "scoped");
  assert.equal(parsed.kind, "journal");
  const data = parsed.data;
  for (const p of data.places) {
    p.latitude = 1;
    p.longitude = 1;
  }
  // At 1° N, 1° E the study square is 1333. Repeat a checklist to prove effort is not duplicated.
  data.lists.push({ ...data.lists[0], id: "repeat" });
  const atlas: import("./rarity.ts").EncounterAtlas = {
    species: { "Cygnus atratus": 0, "Corvus coronoides": 1 },
    grids: { 1333: [100, { 0: 6, 1: 2 }] },
    rangeTotals: { 0: [10, 1000], 1: [90, 1000] },
  };
  const local = journalEncounterRates(data, yearPeriod(2025), atlas);
  assert.equal(local.label, "Near your sightings");
  assert.deepEqual(local.finds, [
    { name: "Australian Raven", rate: 0.02 },
    { name: "Black Swan", rate: 0.06 },
  ]);
  assert.deepEqual(local.unmatched, ["Galah"]);
  assert.equal(journalEncounterRates(data, yearPeriod(2024)).card, undefined);
  assert.equal(
    journalEncounterRates(
      data,
      { ...yearPeriod(2025), places: [data.lists[0].place!] },
      atlas,
    ).finds.length,
    1,
  );
  const birds = [
    {
      name: "Black Swan",
      scientificName: "Cygnus atratus",
      date: "2025-01-01",
      region: "NZ",
    },
  ];
  assert.equal(
    listEncounterRates(birds, {
      species: { "Cygnus atratus": 0 },
      grids: {},
      rangeTotals: { 0: [10, 1000] },
    }).finds[0].rate,
    0.01,
  );
  const au = listEncounterRates([
    {
      ...birds[0],
      name: "Emu",
      scientificName: "Dromaius novaehollandiae",
      region: "AU-WA",
    },
  ]);
  assert.equal(au.label, "Australian range surveys");
  assert.equal(au.finds[0].rate, 0.0181);
});
