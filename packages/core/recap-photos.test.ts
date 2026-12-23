import test from "node:test";
import assert from "node:assert/strict";
import {
  composePhotos,
  photoKey,
} from "../../apps/living-journal/export/photo-edits.js";
import { localPicturesFor } from "../../apps/web/card-pictures.ts";
import type { Card } from "./stories.ts";

test("recap photo overrides stay with the chosen period, card and bird, outside share data", () => {
  const bird = "Black Swan";
  const other = "Sacred Kingfisher";
  const card: Card = {
    key: "photography",
    id: "favourites",
    title: "Through my lens",
    figure: "2",
    detail: "",
    layout: "gallery",
    rows: [bird, other],
  };
  const before = JSON.stringify(card);
  const personal = { image: { src: "local-only" }, framed: false };
  const sample = { image: {}, sample: true, framed: true };
  const samples = new Map([
    [bird, sample],
    [other, sample],
  ]);
  const edits = new Map([[photoKey("2026", card, bird), personal]]);
  const compose = (period = "2026", id = card.id) =>
    composePhotos({ ...card, id }, period, edits, samples);
  const output = compose();
  assert.equal(localPicturesFor(output)?.get(bird), personal);
  assert.equal(localPicturesFor(output)?.get(other), sample);
  assert.equal(JSON.stringify(output), before);
  assert.equal(localPicturesFor(compose("2026-04"))?.get(bird), sample);
  assert.equal(localPicturesFor(compose("2026", "another"))?.get(bird), sample);
  edits.clear();
  assert.equal(localPicturesFor(compose())?.get(bird), sample);
  assert.equal(
    localPicturesFor(composePhotos({ ...card }, "2026", edits, null)),
    undefined,
  );
});
