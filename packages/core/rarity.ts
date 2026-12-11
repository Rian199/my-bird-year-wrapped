import { resolveTaxon } from "../taxonomy/index.ts";
import type { Dataset } from "./types.ts";
import type { Card } from "./stories.ts";
import type { Period } from "./metrics.ts";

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
// Fictional comparison for the bundled sample journal only. Never use for an import.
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
  if (!finds.length) return;
  const shown = finds.slice(0, 3);
  const tied = finds
    .slice(3)
    .filter((b) => b.rate === shown.at(-1)?.rate).length;
  return {
    key: "regional-rarity",
    title: shown.length === 1 ? "Regional reporting rate" : "Hardest to find",
    figure: "",
    rows: shown.map((b) => b.name + " · " + frequencyLabel(b.rate)),
    detail:
      (chart.demo
        ? "Regional reporting rate · Demo data"
        : "Regional rate · " +
          chart.samples.toLocaleString("en") +
          " checklists") + (tied ? " · " + tied + " more tied" : ""),
  };
}

export function frequencyLabel(rate: number) {
  return rate < 0.0001
    ? "<0.01%"
    : new Intl.NumberFormat("en", {
        style: "percent",
        maximumFractionDigits: 2,
      }).format(rate);
}
