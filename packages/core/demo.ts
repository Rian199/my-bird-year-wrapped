import type { Dataset } from "./types.ts";
import { defaults, type Preferences } from "./library.ts";

export const sampleYear = 2026;

// Only the fictional demo uses this compact initial-page representation.
// Reuse the species table instead of embedding thousands of repeated names.
export function packDemo(data: Dataset) {
  const indices = new Map(data.species.map((bird, i) => [bird.key, i]));
  return {
    ...data,
    lists: data.lists.map(({ observations, ...list }) => ({
      ...list,
      observations: observations.map(
        ({ species, sourceTaxon, count, media }) => {
          const index = species && indices.get(species);
          if (
            typeof index !== "number" ||
            data.species[index].scientificName !== sourceTaxon
          )
            throw new Error("Unknown sample species: " + sourceTaxon);
          return [index, count, ...media] as const;
        },
      ),
    })),
  };
}
export type PackedDemo = ReturnType<typeof packDemo>;
export function unpackDemo(data: PackedDemo): Dataset {
  return {
    ...data,
    lists: data.lists.map(({ observations, ...list }) => ({
      ...list,
      observations: observations.map(([index, count, ...media]) => ({
        species: data.species[index].key,
        sourceTaxon: data.species[index].scientificName,
        count,
        media,
      })),
    })),
  };
}

export function samplePreferences(data: Pick<Dataset, "species">): Preferences {
  const key = (name: string) => data.species.find((b) => b.name === name)?.key;
  return {
    ...defaults(),
    choices: {
      [sampleYear]: {
        cover: key("Sacred Kingfisher"),
        favourite: key("Red-tailed Black-Cockatoo"),
        photograph: key("Splendid Fairywren"),
      },
      [sampleYear + "-09"]: {
        cover: key("Little Penguin"),
        favourite: key("Osprey"),
        photograph: key("Western Spinebill"),
      },
    },
  };
}
