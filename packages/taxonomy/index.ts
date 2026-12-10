import lookup from "./lookup.json" with { type: "json" };

export const taxonomyVersion = lookup.version;

export type TaxonResolution = {
  status: "species" | "excluded" | "unresolved";
  key: string | null;
  scientificName: string;
  commonName: string;
  sourceCategory: string | null;
};

function normalizeName(name: string) {
  return name.trim().normalize("NFKC").toLowerCase().replaceAll("’", "'")
    .replace(/[‐‑]/g, "-").replace(/\s+/g, " ");
}

function addName(index: Map<string, number | null>, name: string, row: number) {
  const normalized = normalizeName(name);
  // Future editions may introduce ambiguous labels. Never select the first by chance.
  index.set(normalized, index.has(normalized) ? null : row);
}

function createIndex() {
  const scientific = new Map<string, number | null>();
  const english = new Map<string, number | null>();
  const species = new Map<string, number>();

  lookup.entries.forEach(([sci, common, category, key], row) => {
    addName(scientific, sci, row);
    addName(english, common, row);
    if (category === "species") species.set(key, row);
  });
  return { scientific, english, species };
}

let index: ReturnType<typeof createIndex> | undefined;

/** Resolve the exact imported name to an edition-specific species concept. */
export function resolveTaxon(scientificName: string, commonName = ""): TaxonResolution {
  index ??= createIndex();
  // A supplied scientific name outranks a translated English name or a reused name after a split.
  const sci = normalizeName(scientificName);
  const row = sci ? index.scientific.get(sci) : index.english.get(normalizeName(commonName));
  if (row == null) {
    return { status: "unresolved", key: null, scientificName, commonName, sourceCategory: null };
  }

  const [originalSci, originalName, sourceCategory, key] = lookup.entries[row];
  const parentRow = index.species.get(key);
  if (parentRow === undefined) {
    return { status: "excluded", key: null, scientificName: originalSci, commonName: originalName, sourceCategory };
  }
  const [parentSci, parentName] = lookup.entries[parentRow];
  return { status: "species", key, scientificName: parentSci, commonName: parentName, sourceCategory };
}

export function speciesName(key: string): string {
  index ??= createIndex();
  const row = index.species.get(key);
  return row === undefined ? key : lookup.entries[row][1];
}
