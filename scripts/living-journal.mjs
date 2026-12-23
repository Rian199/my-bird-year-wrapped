// Bundle only the fictional journal. Reuse the production catalogue, artwork,
// statistics and export renderer. No account storage is read by this page.
import { build } from "esbuild";
import { readFile, access } from "node:fs/promises";
import { parseFile } from "../packages/core/import.ts";
import { summarize, yearPeriod } from "../packages/core/metrics.ts";
import { birdArtwork, speciesPhoto } from "../packages/core/photos.ts";
import { samplePreferences, sampleYear } from "../packages/core/demo.ts";
import { deck, identity } from "../packages/core/recap.ts";
import { journalEncounterRates } from "../packages/core/rarity.ts";
import { sitePath } from "../packages/core/app-address.ts";

const parse = async (name) =>
  parseFile(new Blob([await readFile("public/demo/" + name)]), name);
const { data } = await parse("MyEBirdData.csv");
const { assets } = await parse("Macaulay.csv");
const prefs = samplePreferences(data),
  places = new Map(data.places.map((p) => [p.key, p.name]));
const summary = summarize(data, yearPeriod(sampleYear));
const birds = await Promise.all(
  summary.birds.map(
    async ({ key, name, scientificName, first, firstInPeriod, lists }) => {
      const source = birdArtwork(name),
        photo = speciesPhoto(name);
      let pic =
        photo?.scientific === scientificName
          ? "/art/photographs/" + photo.file + ".webp"
          : null;
      if (pic)
        await access("public" + pic).catch(() => {
          pic = null;
        });
      if (source)
        await access("public" + source.url.slice(sitePath("").length));
      return {
        name,
        scientificName,
        first,
        date: firstInPeriod,
        lists,
        art: source?.url,
        pic: pic && sitePath(pic),
        credit: source?.references[0],
        photoCredit: photo?.photo,
        album: !!source?.album,
        kind: source?.kind,
        encounters: data.lists
          .filter(
            (l) =>
              l.date?.startsWith(sampleYear + "-") &&
              l.observations.some((o) => o.species === key),
          )
          .map((l) => [l.date, places.get(l.place)])
          .sort(),
      };
    },
  ),
);
const journal = {
  birds,
  days: summary.calendar.map((x) => x[0]).sort(),
  checklists: summary.checklists,
  minutes: summary.durationMinutes,
};
const decks = {};
for (let i = 0; i <= 12; i++) {
  const key = i
    ? sampleYear + "-" + String(i).padStart(2, "0")
    : String(sampleYear);
  const period = i
    ? {
        start: key + "-01",
        end: new Date(Date.UTC(sampleYear, i, 0)).toISOString().slice(0, 10),
      }
    : yearPeriod(sampleYear);
  const stats = summarize(data, period, assets);
  const { all, highlights } = deck(
    data,
    stats,
    assets,
    prefs,
    prefs.choices?.[key] ?? {},
    i ? "month" : "year",
    journalEncounterRates(data, period)?.card,
    undefined,
    true,
  );
  decks[key] = { all, highlights: highlights.map(identity) };
}
await build({
  entryPoints: { journal: "apps/living-journal/main.jsx" },
  outdir: "public/runtime",
  bundle: true,
  format: "esm",
  minify: true,
  target: "es2022",
  splitting: true,
  chunkNames: "journal-[hash]",
  assetNames: "journal-[hash]",
  loader: {
    ".woff2": "file",
    ".woff": "file",
    ".ttf": "file",
    ".webp": "file",
  },
  define: {
    "process.env.NEXT_PUBLIC_BASE_PATH": JSON.stringify(sitePath("")),
    "process.env.NEXT_PUBLIC_APP_URL": JSON.stringify(
      process.env.NEXT_PUBLIC_APP_URL || "https://mybirdyear.com/",
    ),
    "process.env.NODE_ENV": '"production"',
  },
  plugins: [
    {
      name: "fictional-journal",
      setup(builder) {
        builder.onResolve(
          { filter: /^\.\/(journal|decks)\.json$/ },
          (args) => ({ path: args.path, namespace: "sample" }),
        );
        builder.onLoad({ filter: /.*/, namespace: "sample" }, (args) => ({
          contents: JSON.stringify(
            args.path === "./journal.json" ? journal : decks,
          ),
          loader: "json",
        }));
      },
    },
  ],
});
