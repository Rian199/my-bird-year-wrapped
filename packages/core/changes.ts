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
