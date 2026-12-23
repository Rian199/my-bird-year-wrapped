import type { Card, Style } from "../../packages/core/stories";
import { describe, printCard } from "../../packages/core/recap.ts";

export type LocalPicture = {
  image: HTMLImageElement;
  framed: boolean;
  sample?: boolean;
  cloudId?: string;
  credit?: string;
};
export function galleryBirds(card: Card) {
  const five =
    card.key === "five" ||
    (!card.figure && ["least", "regional-rarity"].includes(card.key));
  const gallery =
    card.layout === "gallery" ||
    ["least", "five", "lifers", "regional-rarity", "list-birds"].includes(
      card.key,
    ) ||
    (card.key === "top" && (card.rows?.length ?? 0) > 1);
  return gallery
    ? (card.rows ?? []).slice(0, five ? 5 : 3).map((row) => row.split(" · ")[0])
    : [];
}
export function photoSubjects(card: Card) {
  return [
    ...new Set(
      [card.photoSpecies, card.featherSpecies, ...galleryBirds(card)].filter(
        (s): s is string => !!s,
      ),
    ),
  ];
}

// Never put image pixels, file names or editing preferences on a serializable card.
const pictures = new WeakMap<Card, ReadonlyMap<string, LocalPicture>>();
export function withLocalPictures(
  card: Card,
  photos: ReadonlyMap<string, LocalPicture>,
) {
  const names = new Set(photoSubjects(card));
  const matched = new Map([...photos].filter(([name]) => names.has(name)));
  if (matched.size) pictures.set(card, matched);
  else pictures.delete(card);
  return card;
}
export function localPicturesFor(card: Card) {
  return pictures.get(card);
}

export function describePictures(card: Card, style: Style) {
  const photos = pictures.get(card);
  const shown = printCard(card);
  if (shown.featherSpecies && photos?.has(shown.featherSpecies)) {
    shown.photoSpecies = shown.featherSpecies;
    delete shown.featherSpecies;
  }
  return [
    describe(shown, style),
    ...Array.from(
      photos ?? [],
      ([name, p]) =>
        (p.credit ? "Community" : p.sample ? "Sample" : "Personal") +
        (p.framed ? " framed photograph of " : " photograph of ") +
        name +
        (p.credit ? " by " + p.credit : ""),
    ),
  ].join(". ");
}
