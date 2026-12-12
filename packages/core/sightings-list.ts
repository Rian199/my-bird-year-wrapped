import type { ListSighting } from "./types.ts";
import type { Card } from "./stories.ts";
import { listEncounterRates } from "./rarity.ts";
import { photos, feathers, illustrations, birdArtwork } from "./photos.ts";

export function listSpecies(sightings: ListSighting[]) {
  return new Set(sightings.map((r) => r.scientificName));
}

export function sightingsCards(
  sightings: ListSighting[],
  year: number,
  showRegions: boolean,
  comparison?: ReturnType<typeof listEncounterRates> | null,
): Card[] {
  const records = sightings.filter((r) => r.date?.startsWith(year + "-"));
  const species = listSpecies(records);
  const catalogue = { ...photos, ...illustrations };
  const portraits = Object.entries(catalogue)
    .filter(([name, art]) => species.has(art.scientific) && birdArtwork(name))
    .map(([name]) => name);
  const feather = Object.entries(feathers).find(([, photo]) =>
    species.has(photo.scientific),
  )?.[0];
  const days = new Map<string, Set<string>>(),
    regions = new Map<string, Set<string>>();
  for (const r of records) {
    for (const [map, key] of [
      [days, r.date],
      [regions, r.region],
    ] as const) {
      if (!key) continue;
      if (!map.has(key)) map.set(key, new Set());
      map.get(key)!.add(r.scientificName);
    }
  }
  const cards: Card[] = [
    {
      key: "cover",
      title: "Your eBird list",
      figure: String(year),
      detail: species.size.toLocaleString("en") + " species on your list",
      photoSpecies: portraits[0],
    },
  ];
  const examples = new Map(
    portraits.slice(0, 3).map((name) => [catalogue[name].scientific, name]),
  );
  for (const r of records) {
    if (examples.size === 3) break;
    if (examples.has(r.scientificName)) continue;
    const candidate = Object.hasOwn(catalogue, r.name)
      ? catalogue[r.name]
      : undefined;
    examples.set(
      r.scientificName,
      candidate && candidate.scientific !== r.scientificName
        ? r.scientificName
        : r.name,
    );
  }
  if (examples.size)
    cards.push({
      key: "list-birds",
      title: "Birds on your list",
      figure: "",
      detail: "From your eBird sightings list",
      rows: [...examples.values()],
    });
  if (days.size) {
    const automatic =
      comparison === undefined ? listEncounterRates(records) : comparison;
    if (automatic?.card) cards.push(automatic.card);
    const peak = Array.from(days.values()).reduce(
      (max, birds) => Math.max(max, birds.size),
      0,
    );
    const dates = [...days]
      .filter(([, birds]) => birds.size === peak)
      .map(([day]) => day)
      .sort();
    cards.push({
      key: "list-day",
      title: "Most species on one listed date",
      figure: String(peak),
      detail: "species on your list",
      rows: [
        new Date(dates[0] + "T12:00:00Z").toLocaleDateString("en-AU", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }),
        ...(dates.length > 1
          ? [
              dates.length === 2
                ? "1 more date tied"
                : String(dates.length - 1) + " more dates tied",
            ]
          : []),
      ],
      featherSpecies: feather,
    });
  }
  if (regions.size && showRegions) {
    const rows = [...regions]
      .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([region, birds]) => region + " · " + birds.size);
    cards.push({
      key: "list-regions",
      title: "Where your list takes you",
      figure: "",
      detail: "Distinct species in each listed region",
      rows,
      sensitive: true,
    });
  }
  cards.push({
    key: "thanks",
    title: "See you in the field",
    figure: "",
    detail: "Thanks for counting birds.",
    photoSpecies: portraits.at(-1),
  });
  return cards;
}
