import test from "node:test";
import assert from "node:assert/strict";
import { birdArtwork, illustrations } from "./photos.ts";
import { sightingsCards } from "./sightings-list.ts";
import album from "./bird-album.json" with { type: "json" };
import lookup from "../taxonomy/lookup.json" with { type: "json" };

test("Bird Album fills verified species gaps without displacing originals", () => {
  const ids = new Set(album.ids);
  assert.equal(ids.size, 10974);
  for (const [sci, name, category, key] of lookup.entries) {
    if (category !== "species" || !ids.delete(key.slice(8))) continue;
    const art = birdArtwork(name);
    assert.ok(art, sci);
    if (Object.hasOwn(illustrations, name)) assert.ok(!art.album);
    else if (art.album)
      assert.ok(art.url.endsWith("/album/" + key.slice(8) + ".webp"));
  }
  assert.equal(ids.size, 0);
  assert.equal(birdArtwork("Straw-necked Ibis")?.album, true);
  assert.equal(
    birdArtwork("Straw-necked Ibis")?.references[0],
    "https://birdalbum.com/birds/straw-necked-ibis/",
  );
  for (const name of [
    "Dodo",
    "unidentified ibis",
    "Australian Magpie x Galah",
    "__proto__",
  ])
    assert.equal(birdArtwork(name), undefined);
});

test("sightings lists resolve fallback portraits by scientific identity", () => {
  const record = {
    date: "2026-06-15",
    region: "AU",
    scientificName: "Threskiornis spinicollis",
    name: "Local name",
  };
  const cards = sightingsCards([record], 2026, false);
  assert.equal(cards[0].photoSpecies, "Straw-necked Ibis");
  const mismatch = sightingsCards(
    [
      {
        ...record,
        scientificName: "Unresolved species",
        name: "Straw-necked Ibis",
      },
    ],
    2026,
    false,
  );
  assert.equal(mismatch[0].photoSpecies, undefined);
});
