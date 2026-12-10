import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import packs from "./country-packs.json" with { type: "json" };
import catalog from "./country-photos.json" with { type: "json" };
import { resolveTaxon } from "../taxonomy/index.ts";

test("twenty ranked country packs have eight verified native-species photos each", async () => {
  assert.equal(packs.countries.length, 20);
  assert.equal(new Set(packs.countries.map((c) => c.code)).size, 20);
  let previous = Infinity;
  const used = new Set<string>();
  const photos = new Map(Object.entries(catalog));
  for (const [i, country] of packs.countries.entries()) {
    assert.equal(country.rank, i + 1);
    assert(country.users <= previous);
    previous = country.users;
    assert.equal(country.species.length, 8);
    assert.equal(new Set(country.species).size, 8);
    for (const scientific of country.species) {
      used.add(scientific);
      const photo = photos.get(scientific);
      assert(photo, scientific);
      assert.equal(resolveTaxon(scientific).status, "species");
      assert.equal(photo.license, "CC0-1.0");
      assert(Math.max(photo.sourceWidth, photo.sourceHeight) >= 1600);
      assert.equal(photo.name, resolveTaxon(scientific).commonName);
      assert.match(photo.file, /^[a-z]+(?:-[a-z]+)+$/);
      assert.match(
        photo.source,
        /^https:\/\/www\.inaturalist\.org\/observations\/\d+$/,
      );
      assert.match(
        photo.photo,
        /^https:\/\/www\.inaturalist\.org\/photos\/\d+$/,
      );
    }
  }
  assert.deepEqual([...used].sort(), Object.keys(catalog).sort());
  for (const photo of Object.values(catalog)) {
    const bytes = await readFile(
      new URL(
        "../../public/art/photographs/" + photo.file + ".webp",
        import.meta.url,
      ),
    );
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      photo.assetSha256,
    );
  }
  assert(
    !packs.countries
      .find((c) => c.code === "NZ")!
      .species.includes("Turdus merula"),
  );
  assert(
    !packs.countries
      .find((c) => c.code === "GB")!
      .species.includes("Psittacula krameri"),
  );
});
