import { sitePath } from "./app-address.ts";
import catalogue from "./photos.json" with { type: "json" };
import featherCatalogue from "./feathers.json" with { type: "json" };
import illustrationCatalogue from "./illustrations.json" with { type: "json" };
import { resolveTaxon } from "../taxonomy/index.ts";
import album from "./bird-album.json" with { type: "json" };

import community from "./community.json" with { type: "json" };
export type CommunityPhoto = {
  id: string;
  species: string;
  label: string;
  credit: string;
  kind: "bird" | "feather";
  source_url: string;
};
export const contributions = community as CommunityPhoto[];
export function communityPhotos(
  name: string,
  kind: CommunityPhoto["kind"] = "bird",
) {
  if (!contributions.length) return [];
  const taxon = resolveTaxon("", name);
  return contributions.filter(
    (p) =>
      p.label === name &&
      p.kind === kind &&
      p.species === taxon.key &&
      taxon.sourceCategory === "species",
  );
}
export const communityUrl = (photo: CommunityPhoto) =>
  sitePath("/community/" + photo.id + ".webp");
const matched = new Set(album.ids);
const exceptions: Record<string, string | null> = album.exceptions;
export const albumSource = "https://github.com/alchaincyf/huashu-bird-sticker";
export type BirdArtwork = {
  album?: boolean;
  credit?: string;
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
  if (Object.hasOwn(feathers, name))
    return { ...feathers[name], url: undefined, credit: undefined };
  const photo = communityPhotos(name, "feather")[0];
  if (photo)
    return {
      file: photo.id,
      photo: photo.source_url || communityUrl(photo),
      credit: photo.credit,
      url: communityUrl(photo),
      bounds: undefined,
    };
}

export function birdCutout(name: string) {
  return birdArtwork(name)?.url;
}

export function originalArtwork(name: string): BirdArtwork | undefined {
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

export function birdArtwork(name: string): BirdArtwork | undefined {
  const original = originalArtwork(name);
  if (original) return original;
  const taxon = resolveTaxon("", name);
  if (
    !taxon.key ||
    taxon.sourceCategory !== "species" ||
    taxon.commonName !== name
  )
    return;
  const id = taxon.key.slice(8);
  if (!matched.has(id)) {
    const p = communityPhotos(name)[0];
    return p
      ? {
          url: communityUrl(p),
          kind: "photograph",
          credit: p.credit,
          references: p.source_url ? [p.source_url] : [],
        }
      : undefined;
  }
  const slug = Object.hasOwn(exceptions, id)
    ? exceptions[id]
    : name.toLowerCase().replaceAll("'", "").replaceAll(" ", "-");
  return {
    url: sitePath("/album/" + id + ".webp"),
    kind: "illustration",
    album: true,
    references: [
      slug ? "https://birdalbum.com/birds/" + slug + "/" : albumSource,
    ],
  };
}
