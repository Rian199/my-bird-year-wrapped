import type { Dataset, MediaAsset } from "./types.ts";
import type { MetricResult } from "./metrics.ts";

export const names: Record<number, string> = {
  25: "First Flock",
  50: "Half Century",
  75: "High Flyer",
  100: "Century Club",
  200: "Double Century",
  300: "Triple Century",
  400: "Peregrine Club",
  500: "Golden Eagle Club",
  600: "Osprey Club",
  700: "Crane Club",
  800: "Swift Club",
  900: "Albatross Club",
  1000: "Thousand Club",
};
export const number = (n: number) => n.toLocaleString("en-AU");
export const levelName = (n: number) =>
  names[n] ??
  (n % 1000 === 0
    ? number(n / 1000) + " Thousand Club"
    : "The " + number(n) + " Club");
export const nextLevel = (n: number) =>
  n < 100 ? (Math.floor(n / 25) + 1) * 25 : (Math.floor(n / 100) + 1) * 100;
export type Achievement = {
  level: number;
  scope: "life" | "year" | "both";
  date: string | null;
  birds: string[];
  before: number;
  after: number;
};
export function history(data: Dataset) {
  const days = new Map<string, Set<string>>(),
    unknown = new Set<string>(),
    all = new Set<string>();
  for (const list of data.lists) {
    const birds = list.date
      ? (days.get(list.date) ?? new Set<string>())
      : unknown;
    for (const o of list.observations)
      if (o.species) {
        birds.add(o.species);
        all.add(o.species);
      }
    if (list.date) days.set(list.date, birds);
  }
  const life = new Set<string>(),
    annual = new Set<string>(),
    events: Achievement[] = [];
  let year = "";
  for (const date of [...days.keys()].sort()) {
    if (year !== date.slice(0, 4)) {
      year = date.slice(0, 4);
      annual.clear();
    }
    const same = new Map<number, Achievement>();
    for (const seen of [life, annual]) {
      const before = seen.size,
        birds = [...days.get(date)!].filter((b) => !seen.has(b)).sort();
      for (const b of birds) seen.add(b);
      if (seen === life && unknown.size) continue;
      for (let n = nextLevel(before); n <= seen.size; n = nextLevel(n)) {
        const existing = same.get(n);
        // Year additions include all life additions, but may also include
        // returning birds. Only identical groups can share a milestone bird.
        if (existing && existing.birds.length === birds.length) {
          existing.scope = "both";
          continue;
        }
        const event: Achievement = {
          level: n,
          scope: seen === life ? "life" : "year",
          date,
          birds,
          before,
          after: seen.size,
        };
        same.set(n, event);
        events.push(event);
      }
    }
  }
  if (unknown.size)
    for (let level = nextLevel(0); level <= all.size; level = nextLevel(level))
      events.push({
        level,
        scope: "life",
        date: null,
        birds: [],
        before: 0,
        after: all.size,
      });
  return { events, total: all.size, uncertain: unknown.size > 0 };
}
export function photoFirsts(
  data: Dataset,
  assets: MediaAsset[],
  s: MetricResult,
) {
  const lists = new Map(data.lists.map((l) => [l.id, l])),
    refs = new Map<string, { date: string | null; key: string | null }>(),
    seen = new Set<string>(),
    prior = new Set<string>(),
    included = new Set(s.mediaIds);
  for (const l of data.lists)
    for (const o of l.observations)
      for (const id of o.media) refs.set(id, { date: l.date, key: o.species });
  const thisPeriod = new Set<string>();
  for (const a of assets) {
    if (a.format !== "photo" || seen.has(a.id)) continue;
    seen.add(a.id);
    const ref = refs.get(a.id),
      key = a.species ?? ref?.key,
      list = lists.get(a.checklist ?? "");
    if (!key) continue;
    const date = list ? list.date : ref ? ref.date : a.date;
    if (!date || date < s.period.start) prior.add(key);
    else if (included.has(a.id)) thisPeriod.add(key);
  }
  return s.speciesMedia.filter(
    (b) => b.photo && thisPeriod.has(b.key) && !prior.has(b.key),
  );
}
export function dailyStats(s: MetricResult) {
  return s.daily
    .map((d) => ({
      ...d,
      firsts: d.birds.filter((k) => s.firstDates.get(k) === d.date),
    }))
    .sort(
      (a, b) =>
        b.firsts.length - a.firsts.length ||
        b.birds.length - a.birds.length ||
        a.date.localeCompare(b.date),
    );
}
export function personalBest(data: Dataset, s: MetricResult, today: string) {
  const year = s.period.start.slice(0, 4),
    partial = today.startsWith(year + "-") && today.slice(5) !== "12-31";
  if (
    year > today.slice(0, 4) ||
    s.period.start !== year + "-01-01" ||
    s.period.end !== year + "-12-31" ||
    data.report.undatedLists ||
    data.report.unresolved
  )
    return;
  const cutoff = partial ? today.slice(5) : "12-31",
    sets = new Map<string, Set<string>>(),
    months = new Map<string, Set<string>>();
  const allowed = s.period.places && new Set(s.period.places);
  for (const { date, observations, place } of data.lists) {
    if (
      !date ||
      date.slice(0, 4) > year ||
      date.slice(5) > cutoff ||
      (allowed && (!place || !allowed.has(place)))
    )
      continue;
    const y = date.slice(0, 4),
      birds = sets.get(y) ?? new Set<string>(),
      coverage = months.get(y) ?? new Set<string>();
    for (const o of observations) if (o.species) birds.add(o.species);
    coverage.add(date.slice(5, 7));
    months.set(y, coverage);
    sets.set(y, birds);
  }
  // Do not treat missing months or a missing year as a personal record.
  const complete = (y: string) =>
    months.get(y)?.size === Number(cutoff.slice(0, 2));
  if (!complete(year) || sets.get(year)?.size !== s.species) return;
  const previous = [...sets]
    .filter(([y, b]) => y < year && b.size && complete(y))
    .sort((a, b) => b[1].size - a[1].size || b[0].localeCompare(a[0]))[0];
  if (previous && previous[1].size <= s.species)
    return { year: previous[0], count: previous[1].size, partial, cutoff };
}
export function localToday() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
