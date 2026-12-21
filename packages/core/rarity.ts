import { resolveTaxon } from "../taxonomy/index.ts";
import type { Dataset, ListSighting } from "./types.ts";
import type { Card } from "./stories.ts";
import type { Period } from "./metrics.ts";
import australianRates from "./australian-encounters.json" with { type: "json" };

export type RarityReference = {
  region: string;
  years: string;
  samples: number;
  rates: Record<string, number>;
  allRates?: true;
  demo?: true;
};

export function readBarChart(
  text: string,
  region: string,
  years: string,
): RarityReference {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  const index = lines.findIndex((line) =>
    /^Sample Size:?\t/i.test(line.trimStart()),
  );
  if (index < 0 || !region.trim())
    throw Error("Choose the region and its eBird Bar Chart text file.");
  const values = (line: string) =>
    line
      .trimEnd()
      .split("\t")
      .slice(1)
      .map((cell) => (cell.trim() === "" ? NaN : Number(cell)));
  const sizes = values(lines[index].trimStart());
  if (
    sizes.length !== 48 ||
    sizes.some((n) => !Number.isSafeInteger(n) || n < 0)
  )
    throw Error("Use a full-year chart with 48 sample sizes.");
  const samples = sizes.reduce((a, b) => a + b, 0);
  if (samples < 1000)
    throw Error(
      "Choose a chart with at least 1,000 complete checklists for a rarity comparison.",
    );
  const rates: Record<string, number> = {};
  const seen = new Set<string>();
  for (const line of lines.slice(index + 1)) {
    if (!line.trim() || !line.includes("\t")) continue;
    const label = line
      .split("\t", 1)[0]
      .replace(/<[^>]*>/g, "")
      .trim();
    const sci = label.match(/\(([^()]+)\)$/)?.[1];
    const bird = resolveTaxon(sci || "", sci ? "" : label);
    if (!bird.key || bird.sourceCategory !== "species" || seen.has(bird.key))
      continue;
    const ratesByWeek = values(line);
    if (
      ratesByWeek.length !== 48 ||
      ratesByWeek.some(
        (n, i) => sizes[i] > 0 && (!Number.isFinite(n) || n < 0 || n > 1),
      )
    )
      throw Error(
        "The regional chart contains an invalid reporting frequency.",
      );
    seen.add(bird.key);
    const rate =
      ratesByWeek.reduce(
        (sum, n, i) => sum + (sizes[i] ? n * sizes[i] : 0),
        0,
      ) / samples;
    if (rate > 0) rates[bird.key] = rate;
  }
  if (!seen.size)
    throw Error(
      "No species matched this chart. Use eBird’s Download Histogram Data file.",
    );
  return { region, years, samples, rates, allRates: true };
}

export function regionalFinds(
  data: Dataset,
  period: Period,
  chart: RarityReference,
  includeCommon = false,
) {
  const places = new Set(
    data.places
      .filter(
        (p) =>
          p.region === chart.region &&
          (!period.places || period.places.includes(p.key)),
      )
      .map((p) => p.key),
  );
  const found = new Set<string>();
  for (const list of data.lists) {
    if (
      !list.place ||
      !places.has(list.place) ||
      !list.date ||
      list.date < period.start ||
      list.date > period.end
    )
      continue;
    for (const obs of list.observations)
      if (
        obs.species &&
        chart.rates[obs.species] > 0 &&
        chart.rates[obs.species] <= 1 &&
        (includeCommon || chart.rates[obs.species] < 0.01)
      )
        found.add(obs.species);
  }
  return data.species
    .filter((b) => found.has(b.key))
    .map((b) => ({ name: b.name, rate: chart.rates[b.key] }))
    .sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name));
}
// Fictional comparison for the legacy Perth test fixture only. Never use for an import.
export const demoReference: RarityReference = {
  region: "AU-WA",
  years: "Demo data",
  samples: 10000,
  allRates: true,
  demo: true,
  rates: {
    "avibase-D89E4A2C": 0.0025, // Sooty Oystercatcher
    "avibase-D3BC0A03": 0.005, // Sacred Kingfisher
    "avibase-A334276B": 0.008, // Splendid Fairywren
    "avibase-747BFF64": 0.024,
    "avibase-FF1439E4": 0.035,
    "avibase-21044CEC": 0.14,
    "avibase-1D45897E": 0.32,
    "avibase-3CE2F51F": 0.36,
    "avibase-155F5285": 0.42,
  },
};
export function regionalCard(
  data: Dataset,
  period: Period,
  chart: RarityReference,
): Card | undefined {
  if (!chart.allRates || chart.samples < 1000) return;
  const finds = regionalFinds(data, period, chart, true);
  const years = /^\d{4}(?:\s*[-–]\s*\d{4})?$/.test(chart.years)
    ? chart.years
    : "period unknown";
  const eligible = new Set(
    data.lists
      .filter(
        (l) =>
          l.date &&
          l.date >= period.start &&
          l.date <= period.end &&
          (!period.places || period.places.includes(l.place ?? "")),
      )
      .flatMap((l) => l.observations.flatMap((o) => o.species ?? [])),
  ).size;
  return rankedCard(
    finds,
    (chart.demo
      ? "Demo data · reporting rates"
      : "Regional · " +
        chart.samples.toLocaleString("en") +
        " lists · " +
        years) +
      " · " +
      finds.length +
      "/" +
      eligible +
      " matched",
  );
}

type Find = { name: string; rate: number };

function rankedCard(
  finds: Find[],
  basis: string,
  singleTitle = "Survey reporting rate",
): Card | undefined {
  if (!finds.length) return;
  const shown = finds.slice(0, 3);
  const tied = finds
    .slice(3)
    .filter((b) => b.rate === shown.at(-1)?.rate).length;
  return {
    key: "regional-rarity",
    title: "My standout finds",
    figure: "",
    rows: shown.map((b) => b.name + " · " + frequencyLabel(b.rate)),
    detail: basis + (tied ? " · " + tied + " more tied" : ""),
  };
}

export type EncounterAtlas = {
  species: Record<string, number>;
  grids: Record<number, [number, Record<number, number>]>;
  rangeTotals: Record<number, [number, number]>;
};

type SeenBird = { name: string; grids: Set<number> };
export type AutomaticRarity = {
  finds: Find[];
  unmatched: string[];
  coverage: string;
  label: string;
  description: string;
  url: string;
  card?: Card;
};
const globalSource = "https://doi.org/10.5281/zenodo.4723365";
const australianSource = "https://doi.org/10.6084/m9.figshare.24654493.v1";

function gridFor(lat: number | null, lon: number | null) {
  if (
    lat === null ||
    lon === null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  )
    return;
  const row = Math.min(35, Math.floor((lat + 90) / 5));
  const column = Math.min(71, Math.floor((lon + 180) / 5));
  return 1 + row * 72 + column;
}

function compareEncounters(
  birds: Map<string, SeenBird>,
  allAustralian: boolean,
  atlas?: EncounterAtlas,
): AutomaticRarity {
  const finds: Find[] = [];
  const local =
    atlas &&
    [...birds].some(([sci, b]) =>
      [...b.grids].some((g) => atlas.grids[g]?.[1][atlas.species[sci]] > 0),
    );
  const useStudy =
    !local &&
    allAustralian &&
    [...birds.keys()].some((n) => Object.hasOwn(australianRates, n));
  const unmatched: string[] = [];
  for (const [sci, bird] of birds) {
    let rate = 0;
    const id = atlas?.species[sci];
    if (useStudy)
      rate = Object.hasOwn(australianRates, sci)
        ? australianRates[sci as keyof typeof australianRates]
        : 0;
    else if (atlas && id !== undefined) {
      if (local) {
        let observations = 0,
          samples = 0;
        for (const g of bird.grids) {
          const grid = atlas.grids[g];
          if (grid && grid[1][id] > 0) {
            observations += grid[1][id];
            samples += grid[0];
          }
        }
        rate = samples ? observations / samples : 0;
      } else {
        const totals = atlas.rangeTotals[id];
        if (totals) rate = totals[0] / totals[1];
      }
    }
    if (rate > 0 && rate <= 1) finds.push({ name: bird.name, rate });
    else unmatched.push(bird.name);
  }
  finds.sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name));
  const label = local
    ? "Near your sightings"
    : useStudy
      ? "Australian range surveys"
      : "Worldwide range surveys";
  const basis = local
    ? "Checklists near your sightings"
    : useStudy
      ? "Surveys in Australian range"
      : "Checklists in surveyed range";
  const description = useStudy
    ? "Backstrom and colleagues (2023) measured how often surveys recorded each bird within its Australian range. The study covers 581 native land birds."
    : (local
        ? "For each bird, we pool the surveyed 5° map squares where you recorded it and where the reference also recorded it."
        : "For each bird, we pool surveyed 5° map squares worldwide where the reference recorded it.") +
      " Rates use 2010–2019 complete eBird checklists from Callaghan and colleagues, in months when a square had at least 50 checklists. Habitat, season and survey effort influence the results.";
  const coverage = finds.length + " of " + birds.size + " species matched";
  return {
    finds,
    unmatched: unmatched.sort(),
    coverage,
    label,
    description,
    url: useStudy ? australianSource : globalSource,
    card:
      finds.length < 3 || finds.length * 2 < birds.size
        ? undefined
        : rankedCard(
            finds,
            (useStudy
              ? "Australian range · 2023 study"
              : local
                ? "Regional · 2010–19"
                : "Worldwide · 2010–19") +
              " · " +
              finds.length +
              "/" +
              birds.size +
              " matched",
          ),
  };
}

export function journalEncounterRates(
  data: Dataset,
  period: Period,
  atlas?: EncounterAtlas,
) {
  const places = new Map(data.places.map((p) => [p.key, p]));
  const allowed = period.places && new Set(period.places);
  const species = new Map(data.species.map((s) => [s.key, s]));
  const found = new Map<string, SeenBird>();
  let allAustralian = true;
  for (const list of data.lists) {
    if (
      !list.date ||
      list.date < period.start ||
      list.date > period.end ||
      (allowed && (!list.place || !allowed.has(list.place)))
    )
      continue;
    const place = places.get(list.place ?? "");
    const grid = place && gridFor(place.latitude, place.longitude);
    if (!/^AU(?:-|$)/.test(place?.region ?? "")) allAustralian = false;
    for (const record of list.observations) {
      const s = record.species && species.get(record.species);
      if (!s) continue;
      const bird = found.get(s.scientificName) ?? {
        name: s.name,
        grids: new Set<number>(),
      };
      if (grid !== undefined) bird.grids.add(grid);
      found.set(s.scientificName, bird);
    }
  }
  return compareEncounters(found, allAustralian, atlas);
}

export function listEncounterRates(
  records: ListSighting[],
  atlas?: EncounterAtlas,
) {
  const birds = new Map<string, SeenBird>();
  for (const record of records) {
    const taxon = resolveTaxon(record.scientificName);
    birds.set(taxon.scientificName, {
      name: taxon.commonName || record.name,
      grids: new Set(),
    });
  }
  return compareEncounters(
    birds,
    records.every((r) => /^AU(?:-|$)/.test(r.region)),
    atlas,
  );
}

export function frequencyLabel(rate: number) {
  return rate < 0.0001
    ? "<0.01%"
    : new Intl.NumberFormat("en", {
        style: "percent",
        maximumFractionDigits: 2,
      }).format(rate);
}
