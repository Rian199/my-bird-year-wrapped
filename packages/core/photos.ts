import { sitePath } from "./app-address.ts";
import catalogue from "./photos.json" with { type: "json" };
import featherCatalogue from "./feathers.json" with { type: "json" };
import illustrationCatalogue from "./illustrations.json" with { type: "json" };
export type BirdArtwork = {
  url: string;
  kind: "photograph" | "illustration";
  references: string[];
  bounds?: { x: number; y: number; width: number; height: number };
};
export type BirdIllustration = {
  file: string;
  scientific: string;
  license: string;
  references: string[];
  bounds: { x: number; y: number; width: number; height: number };
  sha256: string;
  reviewed: string;
  method: string;
  prompts: string[];
  reviewNotes?: string;
};
export const illustrations: Readonly<Record<string, BirdIllustration>> =
  illustrationCatalogue;
export const feathers: typeof photos = featherCatalogue;
export const photos: Readonly<
  Record<
    string,
    {
      file: string;
      scientific: string;
      source: string;
      photo: string;
      license: string;
      sourceWidth: number;
      sourceHeight: number;
      sourceSha256: string;
      recapReady?: boolean;
      bounds?: { x: number; y: number; width: number; height: number };
    }
  >
> = catalogue;
export function speciesPhoto(name: string) {
  return Object.hasOwn(photos, name) ? photos[name] : undefined;
}

export function speciesFeather(name: string) {
  return Object.hasOwn(feathers, name) ? feathers[name] : undefined;
}

export function birdCutout(name: string) {
  return birdArtwork(name)?.url;
}

export function birdArtwork(name: string): BirdArtwork | undefined {
  const illustration = Object.hasOwn(illustrations, name)
    ? illustrations[name]
    : undefined;
  if (illustration)
    return {
      url: sitePath(
        illustration.file === "malurus-splendens.png"
          ? "/runtime/malurus-splendens.webp"
          : "/art/illustrated/" + illustration.file,
      ),
      kind: "illustration",
      references: illustration.references,
      bounds: illustration.bounds,
    };
  const bird = speciesPhoto(name);
  return bird && bird.recapReady !== false
    ? {
        url: sitePath("/art/cutouts/" + bird.file + ".webp"),
        kind: "photograph",
        references: [bird.photo],
      }
    : undefined;
}
