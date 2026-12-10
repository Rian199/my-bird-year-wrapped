import { readFile, mkdir, writeFile } from "node:fs/promises";
import {
  ZipWriter,
  Uint8ArrayWriter,
  Uint8ArrayReader,
  TextReader,
} from "@zip.js/zip.js";
import { createHash } from "node:crypto";

const packs = JSON.parse(
  await readFile("packages/core/country-packs.json", "utf8"),
);
const photos = JSON.parse(
  await readFile("packages/core/country-photos.json", "utf8"),
);
const cutouts = Object.values(
  JSON.parse(await readFile("packages/core/photos.json", "utf8")),
);
const illustrations = Object.entries(
  JSON.parse(await readFile("packages/core/illustrations.json", "utf8")),
).map(([name, artwork]) => ({ name, ...artwork }));
await mkdir("public/packs", { recursive: true });
for (const country of packs.countries) {
  const writer = new ZipWriter(new Uint8ArrayWriter(), {
    useWebWorkers: false,
  });
  const entries = country.species.map((scientific) => photos[scientific]);
  if (entries.length !== 8 || entries.some((entry) => !entry))
    throw Error("Country pack is incomplete.");
  const countryIllustrations = illustrations.filter((artwork) =>
    country.species.includes(artwork.scientific),
  );
  const illustrated = new Set(
    countryIllustrations.map((artwork) => artwork.scientific),
  );
  const countryCutouts = cutouts.filter(
    (photo) =>
      country.species.includes(photo.scientific) &&
      photo.recapReady !== false &&
      !illustrated.has(photo.scientific),
  );
  const credits = [
    country.name,
    "My Bird Year Wrapped",
    "",
    "Eight native species. Seasonal native visitors are included where applicable.",
    "",
    "Photographs are dedicated under CC0-1.0. Source links and download hashes are recorded in manifest.json.",
    "Photographs retain their backgrounds. Transparent AI illustrations are supplied in illustrations/; photographic cutouts are in cutouts/ when no illustration is supplied.",
    "Generated illustrations are labelled separately, with species references, prompts, licence and file hashes. They are not photographs of an observation.",
    "The app selects bird artwork from the species in the imported journal.",
    "",
    "CC0",
    "https://creativecommons.org/publicdomain/zero/1.0/",
    "",
    "Country selection",
    packs.ranking.period,
    packs.ranking.metric,
    packs.ranking.paper,
    packs.ranking.data,
    packs.ranking.caveat,
    "",
    ...entries.flatMap((bird) => [
      bird.name + " (" + bird.scientific + ")",
      bird.photo,
      bird.source,
      "",
    ]),
  ].join("\n");
  await writer.add("README.txt", new TextReader(credits));
  await writer.add(
    "manifest.json",
    new TextReader(
      JSON.stringify(
        {
          country: country.name,
          code: country.code,
          species: entries,
          cutouts: countryCutouts,
          illustrations: countryIllustrations,
        },
        null,
        2,
      ),
    ),
  );
  for (const bird of entries) {
    if (
      bird.license !== "CC0-1.0" ||
      Math.max(bird.sourceWidth, bird.sourceHeight) < 1600
    )
      throw Error("Photo provenance is incomplete.");
    await writer.add(
      "photographs/" + bird.file + ".webp",
      new Uint8ArrayReader(
        await readFile("public/art/photographs/" + bird.file + ".webp"),
      ),
    );
    const cutout = countryCutouts.find(
      (photo) => photo.scientific === bird.scientific,
    );
    if (cutout)
      await writer.add(
        "cutouts/" + cutout.file + ".webp",
        new Uint8ArrayReader(
          await readFile("public/art/cutouts/" + cutout.file + ".webp"),
        ),
      );
  }
  for (const artwork of countryIllustrations) {
    const bytes = await readFile("public/art/illustrated/" + artwork.file);
    if (
      artwork.license !== "CC0-1.0" ||
      createHash("sha256").update(bytes).digest("hex") !== artwork.sha256
    )
      throw Error("Illustration provenance does not match: " + artwork.name);
    await writer.add(
      "illustrations/" + artwork.file,
      new Uint8ArrayReader(bytes),
    );
  }
  await writeFile(
    "public/packs/" + country.code.toLowerCase() + ".zip",
    await writer.close(),
  );
}
console.log("Built " + packs.countries.length + " country bird packs.");
