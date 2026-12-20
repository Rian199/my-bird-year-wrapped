import { speciesName } from "../taxonomy/index.ts";
import type {
  Checklist,
  Dataset,
  MediaAsset,
  RecordingMetadata,
} from "./types.ts";

export type Period = { start: string; end: string; places?: string[] };
export type BirdStat = {
  key: string;
  name: string;
  scientificName: string;
  first: string | null;
  latest: string;
  firstInPeriod: string;
  lists: number;
  completeLists: number;
  monthly: number[];
};
export type MetricResult = ReturnType<typeof summarize>;

export function yearPeriod(year: number, today?: string): Period {
  const last = year + "-12-31";
  return {
    start: year + "-01-01",
    end: today?.startsWith(year + "-") && today < last ? today : last,
  };
}
export function previousYear(period: Period): Period {
  function shift(date: string) {
    const year = Number(date.slice(0, 4)) - 1;
    const monthDay = date.slice(4);
    if (monthDay === "-02-29") return year + "-02-28";
    return year + monthDay;
  }
  return { ...period, start: shift(period.start), end: shift(period.end) };
}
export function availableYears(
  data: Dataset,
  assets: MediaAsset[] = [],
  recordings: RecordingMetadata[] = [],
) {
  const years = new Set<number>();
  for (const list of data.lists)
    if (list.date) years.add(Number(list.date.slice(0, 4)));
  if (assets.length) {
    const known = new Set(data.lists.map((list) => list.id));
    for (const asset of assets)
      if (asset.date && !known.has(asset.checklist ?? ""))
        years.add(Number(asset.date.slice(0, 4)));
  }
  for (const recording of recordings)
    if (recording.year) years.add(recording.year);
  return [...years].sort((a, b) => b - a);
}

export function supplementalSummary(stats: MetricResult) {
  const media = stats.media.photo + stats.media.audio + stats.media.video;
  return [
    stats.recordingCount &&
      stats.recordingCount +
        (stats.recordingCount === 1 ? " recording" : " recordings"),
    media && media + (media === 1 ? " media asset" : " media assets"),
  ]
    .filter(Boolean)
    .join(" · ");
}
function updateFirst(
  map: Map<string, string | null>,
  key: string,
  date: string | null,
) {
  const old = map.get(key);
  if (old === undefined || (old !== null && (date === null || date < old)))
    map.set(key, date);
}

export function summarize(
  data: Dataset,
  period: Period,
  assets: MediaAsset[] = [],
  recordings: RecordingMetadata[] = [],
) {
  const firstBird = new Map<string, string | null>();
  const firstPlace = new Map<string, string | null>();
  const species = new Map(data.species.map((s) => [s.key, s]));
  const allowed = period.places ? new Set(period.places) : null;
  const inPeriod = (date: string | null) =>
    date !== null && date >= period.start && date <= period.end;
  const lists: Checklist[] = [];
  const seenIds = new Set<string>();
  const knownListsWithMedia = assets.length
    ? new Set(data.lists.map((l) => l.id))
    : new Set<string>();
  for (const list of data.lists) {
    if (list.place) updateFirst(firstPlace, list.place, list.date);
    for (const obs of list.observations)
      if (obs.species) updateFirst(firstBird, obs.species, list.date);
    if (
      inPeriod(list.date) &&
      (!allowed || (list.place && allowed.has(list.place)))
    ) {
      lists.push(list);
      seenIds.add(list.id);
    }
  }
  let completeChecklists = 0,
    durationMinutes = 0,
    checklistsWithDuration = 0,
    distanceKilometres = 0,
    checklistsWithDistance = 0,
    areaHectares = 0,
    checklistsWithArea = 0,
    groupChecklists = 0,
    checklistsWithObservers = 0;
  let individuals = 0,
    presenceOnly = 0;
  const birds = new Map<string, BirdStat>();
  const dates = new Map<string, number>();
  const dailySpecies = new Map<string, Set<string>>();
  const visits = new Map<
    string,
    { lists: number; days: Set<string>; species: Set<string> }
  >();
  const catalog = new Map<string, string | null>();
  for (const list of lists) {
    const date = list.date!;
    const eligible =
      list.complete && !/incidental|life list|merlin/i.test(list.protocol);
    if (eligible) completeChecklists++;
    if (list.duration !== null) {
      durationMinutes += list.duration;
      checklistsWithDuration++;
    }
    if (list.distance !== null) {
      distanceKilometres += list.distance;
      checklistsWithDistance++;
    }
    if (list.areaHectares !== undefined) {
      areaHectares += list.areaHectares;
      checklistsWithArea++;
    }
    if (list.observers !== undefined && list.observers > 0) {
      checklistsWithObservers++;
      if (list.observers > 1) groupChecklists++;
    }
    dates.set(date, (dates.get(date) ?? 0) + 1);
    let visit;
    if (list.place) {
      visit = visits.get(list.place) ?? {
        lists: 0,
        days: new Set<string>(),
        species: new Set<string>(),
      };
      visit.lists++;
      visit.days.add(date);
      visits.set(list.place, visit);
    }
    const checklistBirds = new Set<string>();
    for (const obs of list.observations) {
      for (const id of obs.media) catalog.set(id, obs.species);
      if (!obs.species) continue;
      if (obs.count !== null) individuals += obs.count;
      else presenceOnly++;
      checklistBirds.add(obs.species);
    }
    const onDate = dailySpecies.get(date) ?? new Set<string>();
    dailySpecies.set(date, onDate);
    for (const key of checklistBirds) {
      onDate.add(key);
      visit?.species.add(key);
      const s = species.get(key)!;
      const bird = birds.get(key) ?? {
        ...s,
        first: firstBird.get(key) ?? null,
        latest: date,
        firstInPeriod: date,
        lists: 0,
        completeLists: 0,
        monthly: Array<number>(12).fill(0),
      };
      bird.lists++;
      if (eligible) bird.completeLists++;
      if (date < bird.firstInPeriod) bird.firstInPeriod = date;
      if (date > bird.latest) bird.latest = date;
      bird.monthly[Number(date.slice(5, 7)) - 1]++;
      birds.set(key, bird);
    }
  }
  const birdRows = [...birds.values()].sort(
    (a, b) => b.lists - a.lists || a.name.localeCompare(b.name),
  );
  // A trip lifer must have been encountered inside the trip on its first known date.
  const firstWithin = new Set<string>();
  const placesFirstWithin = new Set<string>();
  for (const list of lists) {
    if (list.place && list.date === firstPlace.get(list.place))
      placesFirstWithin.add(list.place);
    for (const obs of list.observations)
      if (obs.species && list.date === firstBird.get(obs.species))
        firstWithin.add(obs.species);
  }
  const lifers = birdRows
    .filter((b) => firstWithin.has(b.key))
    .sort(
      (a, b) =>
        b.first!.localeCompare(a.first!) || a.name.localeCompare(b.name),
    );
  const placeRows = data.places
    .flatMap((p) => {
      const v = visits.get(p.key);
      return v
        ? [
            {
              ...p,
              lists: v.lists,
              days: v.days.size,
              species: v.species.size,
              first: firstPlace.get(p.key) ?? null,
            },
          ]
        : [];
    })
    .sort((a, b) => b.lists - a.lists || a.name.localeCompare(b.name));
  const media = { photo: 0, audio: 0, video: 0 };
  const coverage = new Map<
    string,
    { key: string; name: string; photo: number; audio: number; video: number }
  >();
  const counted = new Set<string>();
  const linked = new Set<string>();
  for (const asset of assets) {
    if (counted.has(asset.id)) continue;
    const joined =
      catalog.has(asset.id) ||
      Boolean(asset.checklist && seenIds.has(asset.checklist));
    if (
      joined ||
      (!allowed &&
        !knownListsWithMedia.has(asset.checklist ?? "") &&
        inPeriod(asset.date))
    ) {
      counted.add(asset.id);
      media[asset.format]++;
      const key = asset.species ?? catalog.get(asset.id);
      if (key) {
        const bird = coverage.get(key) ?? {
          key,
          name: species.get(key)?.name ?? speciesName(key),
          photo: 0,
          audio: 0,
          video: 0,
        };
        bird[asset.format]++;
        coverage.set(key, bird);
      }
      if (joined) linked.add(asset.id);
    }
  }
  const year = Number(period.start.slice(0, 4));
  const wholeYear =
    period.start === year + "-01-01" &&
    period.end === year + "-12-31" &&
    !allowed;
  const recorded = wholeYear ? recordings.filter((r) => r.year === year) : [];
  const daysSorted = [...dates.keys()].sort();
  let currentStreak = 0,
    longestStreak = 0,
    previousDay = NaN,
    richestDay = "",
    richestCount = 0,
    richestTies = 0;
  for (const date of daysSorted) {
    const day = Date.parse(date + "T00:00:00Z") / 86400000;
    currentStreak = day === previousDay + 1 ? currentStreak + 1 : 1;
    longestStreak = Math.max(longestStreak, currentStreak);
    previousDay = day;
    const count = dailySpecies.get(date)?.size ?? 0;
    if (count > richestCount) {
      richestCount = count;
      richestDay = date;
      richestTies = 1;
    } else if (count === richestCount) richestTies++;
  }
  return {
    version: 1 as const,
    period,
    species: birds.size,
    firstRecordedSpecies: lifers.length,
    checklists: lists.length,
    completeChecklists,
    birdingDays: dates.size,
    places: visits.size,
    placesFirstVisited: placesFirstWithin.size,
    durationMinutes,
    checklistsWithDuration,
    distanceKilometres: Math.round(distanceKilometres * 1000) / 1000,
    checklistsWithDistance,
    routes: lists.flatMap(({ id, date, time, place, distance }) =>
      distance !== null && distance > 0
        ? [{ id, date: date!, time, place, km: distance }]
        : [],
    ),
    areaHectares: Math.round(areaHectares * 1000) / 1000,
    checklistsWithArea,
    groupChecklists,
    checklistsWithObservers,
    individuals,
    presenceOnly,
    birds: birdRows,
    longestStreak,
    daily: daysSorted.map((date) => ({
      date,
      birds: [...dailySpecies.get(date)!],
    })),
    firstDates: firstBird,
    richestDay,
    richestCount,
    richestTies,
    lifers,
    placeRows,
    calendar: [...dates].sort(([a], [b]) => a.localeCompare(b)),
    media,
    mediaIds: [...counted],
    coverage: {
      parserVersion: data.manifest.version,
      taxonomy: data.manifest.taxonomy,
      sourceRows: data.manifest.sourceRows,
      undatedChecklists: data.report.undatedLists,
      unresolved: data.report.unresolved,
      excluded: data.report.excluded,
    },
    catalogReferences: catalog.size,
    matchedAssets: linked.size,
    speciesMedia: [...coverage.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
    recordingSeconds: wholeYear
      ? recorded.reduce((t, r) => t + r.seconds, 0)
      : null,
    recordingCount: wholeYear ? recorded.length : null,
  };
}

export function goalProgress(
  data: Dataset,
  yearStats: MetricResult,
  goal: import("./library.ts").Goal,
  assets: MediaAsset[] = [],
) {
  const period = yearPeriod(goal.year);
  const stats =
    !goal.start && !goal.end && !goal.patch
      ? yearStats
      : summarize(
          data,
          {
            start: goal.start ?? period.start,
            end: goal.end ?? period.end,
            places: goal.patch?.places,
          },
          assets,
        );
  return goal.metric === "photographed"
    ? stats.speciesMedia.filter((b) => b.photo).length
    : stats[goal.metric];
}
