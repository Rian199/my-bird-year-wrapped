import type { Checklist, Dataset } from "./types.ts";

function signature(list: Checklist, places: Map<string, string>) {
  const observations = list.observations
    .map((o) => [
      o.sourceTaxon,
      o.taxonomicOrder ?? "",
      o.species,
      o.count,
      o.note ?? "",
      o.breedingCode ?? "",
      [...o.media].sort(),
    ])
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  return JSON.stringify([
    list.date,
    list.time,
    list.place && places.get(list.place),
    list.protocol,
    list.complete,
    list.duration,
    list.distance,
    list.areaHectares ?? null,
    list.observers ?? null,
    list.note ?? "",
    observations,
  ]);
}

export function checklistChanges(previous: Dataset | null, next: Dataset) {
  if (!previous) return { added: next.lists.length, changed: 0, removed: 0 };
  const index = new Map(previous.lists.map((list) => [list.id, list]));
  const oldPlaces = new Map(
    previous.places.map((p) => [p.key, JSON.stringify(p)]),
  );
  const newPlaces = new Map(next.places.map((p) => [p.key, JSON.stringify(p)]));
  let added = 0,
    changed = 0;
  for (const list of next.lists) {
    const old = index.get(list.id);
    if (!old) added++;
    else if (signature(old, oldPlaces) !== signature(list, newPlaces))
      changed++;
    index.delete(list.id);
  }
  return { added, changed, removed: index.size };
}

import { history } from "./achievements.ts";
import type { Preferences } from "./library.ts";
export function latestDate(data: Dataset) {
  return data.lists.reduce((a, l) => (l.date && l.date > a ? l.date : a), "");
}
export function sinceImport(previous: Dataset, next: Dataset) {
  const last = latestDate(previous),
    known = new Set(previous.lists.map((l) => l.id)),
    birds = new Set(previous.species.map((s) => s.key)),
    later = new Set<string>(),
    newBirds = new Set<string>(),
    backfills = new Set<string>();
  for (const l of next.lists) {
    if (known.has(l.id)) continue;
    if (!l.date || l.date <= last) {
      backfills.add(l.id);
      continue;
    }
    later.add(l.date);
    for (const o of l.observations)
      if (o.species && !birds.has(o.species)) newBirds.add(o.species);
  }
  for (const l of next.lists)
    if (!l.date || l.date <= last)
      for (const o of l.observations) if (o.species) newBirds.delete(o.species);
  const sameTaxonomy = previous.manifest.taxonomy === next.manifest.taxonomy;
  const milestones =
    sameTaxonomy && last && later.size
      ? history(next).events.filter((e) => e.date && later.has(e.date))
      : [];
  return {
    ...checklistChanges(previous, next),
    milestones,
    later: later.size,
    backfills: backfills.size,
    newBirds:
      previous.manifest.taxonomy === next.manifest.taxonomy ? newBirds.size : 0,
  };
}
export function reconcile(
  old: Dataset,
  data: Dataset,
  p: Preferences,
): Preferences {
  const current = new Map(data.lists.map((l) => [l.id, l])),
    oldLists = new Map(old.lists.map((l) => [l.id, l]));
  const memories = p.memories?.map((m) => ({
    ...m,
    review:
      !!m.review ||
      m.lists.some((id) => {
        const a = current.get(id),
          b = oldLists.get(id);
        return (
          !a ||
          !b ||
          a.date !== m.date ||
          a.place !== b.place ||
          a.observations
            .map((o) => o.species)
            .sort()
            .join() !==
            b.observations
              .map((o) => o.species)
              .sort()
              .join()
        );
      }),
  }));
  const stamp = (e: ReturnType<typeof history>["events"][number]) =>
    [e.scope, e.level, e.date, ...e.birds].join("|");
  const oldEvents = history(old).events,
    updated = history(data).events,
    retained = new Set(updated.map(stamp)),
    before = new Set(oldEvents.map(stamp));
  const last = latestDate(old);
  const affected = [
    ...oldEvents.filter((e) => !retained.has(stamp(e))),
    ...updated.filter(
      (e) =>
        !before.has(stamp(e)) &&
        (!e.date ||
          e.date <= last ||
          old.manifest.taxonomy !== data.manifest.taxonomy),
    ),
  ];
  const review = new Set([
    ...(p.milestoneReview ?? []),
    ...affected.map(
      (e) => e.scope + " · " + e.level + " · " + (e.date ?? "date unknown"),
    ),
  ]);
  const choices = Object.fromEntries(
    Object.entries(p.choices ?? {}).map(([key, pick]) => [
      key,
      { ...pick, ...(affected.length ? { milestoneBirds: {} } : {}) },
    ]),
  );
  return { ...p, choices, memories, milestoneReview: [...review] };
}
