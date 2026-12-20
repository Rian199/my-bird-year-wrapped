import { resolveTaxon } from "../taxonomy/index.ts";
import type { ListSighting } from "./types.ts";
import { closingPortrait } from "./recap.ts";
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
  chosen: string[] = [],
): Card[] {
  const records = sightings.filter((r) => r.date?.startsWith(year + "-"));
  const species = listSpecies(records);
  if (!species.size) return [];
  const catalogue = { ...photos, ...illustrations };
  const byScientific = new Map(
    Object.entries(catalogue)
      .filter(([name, art]) => species.has(art.scientific) && birdArtwork(name))
      .map(([name, art]) => [art.scientific, name]),
  );
  for (const sci of species) {
    if (byScientific.has(sci)) continue;
    const taxon = resolveTaxon(sci);
    if (
      taxon.sourceCategory === "species" &&
      taxon.scientificName === sci &&
      birdArtwork(taxon.commonName)
    )
      byScientific.set(sci, taxon.commonName);
  }
  const portraits = [...byScientific.values()];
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
      title: "My eBird list",
      figure: String(year),
      detail: species.size.toLocaleString("en") + " species on my list",
      photoSpecies: portraits[0],
    },
  ];
  const examples = new Map([...byScientific].slice(0, 3));
  const selected = chosen.filter((sci) => species.has(sci)).slice(0, 3);
  if (selected.length) examples.clear();
  const candidates = selected.length
    ? selected.map((sci) => records.find((r) => r.scientificName === sci)!)
    : records;
  for (const r of candidates) {
    if (examples.size === 3) break;
    if (examples.has(r.scientificName)) continue;
    // Never borrow an illustration from an unrelated scientific identity.
    examples.set(
      r.scientificName,
      byScientific.get(r.scientificName) ??
        (birdArtwork(r.name) ? r.scientificName : r.name),
    );
  }
  if (species.size > 1 && examples.size)
    cards.push({
      key: "list-birds",
      title: "Birds on my list",
      figure: "",
      detail: "From my eBird sightings list",
      rows: [...examples.values()],
    });
  if (species.size > 1 && days.size) {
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
      detail: "species on my list",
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
      dates: [dates[0]],
    });
  }
  if (regions.size >= 2 && showRegions) {
    const rows = [...regions]
      .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([region, birds]) => region + " · " + birds.size);
    cards.push({
      key: "list-regions",
      title: "Species by region",
      figure: "",
      detail: "Distinct species in each listed region",
      rows,
      sensitive: true,
    });
  }
  if (cards.length > 1) {
    const subject =
      [...examples.values()].find((n) => n !== portraits[0]) ??
      portraits[1] ??
      [...examples.values()][0];
    if (subject)
      cards.push(
        closingPortrait(subject, "A bird from this year’s sightings list."),
      );
  }
  return cards;
}
