import { identity } from "../../../packages/core/recap.ts";
import { photoSubjects, withLocalPictures } from "../../web/card-pictures.ts";

// Use stable IDs so edits follow their card when filtering or reordering.
// Nothing from this map goes into the journal, shared links or localStorage.
export function photoKey(period, card, name) {
  return JSON.stringify([period, identity(card), name]);
}
export function composePhotos(card, period, edits, samples) {
  const pictures = new Map();
  for (const name of photoSubjects(card)) {
    const key = photoKey(period, card, name);
    const photo = edits.has(key) ? edits.get(key) : samples?.get(name);
    if (photo) pictures.set(name, photo);
  }
  return withLocalPictures(card, pictures);
}
