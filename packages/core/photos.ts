import { sitePath } from "./app-address.ts";
import catalogue from "./photos.json" with { type: "json" };
import featherCatalogue from "./feathers.json" with { type: "json" };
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
  const bird = speciesPhoto(name);
  return bird ? sitePath("/art/cutouts/" + bird.file + ".webp") : undefined;
}
