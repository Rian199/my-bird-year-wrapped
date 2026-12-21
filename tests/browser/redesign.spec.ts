import { test, expect } from "@playwright/test";
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { sightingsCards } from "../../packages/core/sightings-list.ts";
import { deck, printCard } from "../../packages/core/recap.ts";
import { yearPeriod, summarize } from "../../packages/core/metrics.ts";
import { defaults } from "../../packages/core/library.ts";
import {
  styles,
  formats,
  type Card,
  type Format,
} from "../../packages/core/stories.ts";
import { parseCsv } from "../../packages/core/import.ts";
import { appURL, appAddressLabel } from "../../packages/core/app-address.ts";
import { demoReference, regionalCard } from "../../packages/core/rarity.ts";
const demo = parseCsv(
    readFileSync("tests/fixtures/perth/MyEBirdData.csv", "utf8"),
    "sample",
  ),
  media = parseCsv(
    readFileSync("tests/fixtures/perth/Macaulay.csv", "utf8"),
    "media",
  );
if (demo.kind !== "journal" || media.kind !== "media")
  throw Error("Missing fixtures");
const data = demo.data,
  period = yearPeriod(2026),
  s = summarize(data, period, media.assets);
const prefs = defaults();
prefs.trips = [
  {
    id: "one",
    name: "Private",
    places: [],
    start: "2026-04-01",
    end: "2026-04-30",
  },
];
prefs.ranks = [8, 14].map((position, i) => ({
  basis: "species",
  region: "Western Australia",
  year: 2026,
  position,
  source: "https://ebird.org/region/AU-WA",
  asOf: i ? "2026-12-19" : "2026-10-18",
}));
const { all } = deck(
  data,
  s,
  media.assets,
  prefs,
  {
    cover: s.birds.find((b) => b.name === "Splendid Fairywren")!.key,
    favourite: s.birds.find((b) => b.name === "Galah")!.key,
  },
  "year",
  regionalCard(data, period, demoReference),
  undefined,
  true,
);
const get = (k: string) => all.find((c) => c.key === k)!;
const cases: Card[] = [
  ...all,
  printCard(get("calendar"), false),
  {
    ...get("milestone"),
    layout: "portrait",
    photoSpecies: "Sacred Kingfisher",
    rows: undefined,
    title: "Double Century",
    figure: "My 200th species",
    detail: "My life list and my 2026 list",
  },
  {
    ...get("milestone"),
    layout: "portrait",
    rows: undefined,
    title: "Century Club",
    figure: "My 100th species",
    photoSpecies: "A bird with no catalogue artwork",
    detail: "My life list and my 2026 list",
  },
  {
    ...get("milestone"),
    layout: "portrait",
    rows: undefined,
    title: "The 1,200 Club",
    figure: "1,200 species",
    detail: "In my records · date unknown",
    dates: undefined,
  },
  {
    ...get("cover"),
    photoSpecies: "Unknown species with an unusually long name",
    figure: "1,234",
  },
];
if (!get("best"))
  cases.splice(7, 0, {
    key: "best",
    layout: "portrait",
    title: "My personal best",
    figure: "1,234 species",
    detail: "1,212 in 2024",
    photoSpecies: "Galah",
  });
const list = parseCsv(
  readFileSync("tests/fixtures/sightings-list.csv", "utf8"),
  "list",
);
if (list.kind !== "sightings-list") throw Error("Missing list");
const listCards = sightingsCards(list.sightings, 2023, true, null);
const optional: Card[] = [
  {
    key: "patch",
    layout: "portrait",
    title: "My patch",
    figure: "17 species",
    detail: "14 birding days",
    photoSpecies: "Australian Raven",
    caption: "Banksia Loop",
  },
  {
    key: "memory",
    layout: "portrait",
    title: "A day to remember",
    figure: "Western Gerygone",
    detail: "10 species that day",
    photoSpecies: "Western Gerygone",
    dates: ["2026-04-21"],
  },
  {
    key: "big-day",
    layout: "gallery",
    title: "My biggest birding day",
    figure: "12 species",
    detail: "Across all my checklists that day",
    rows: ["Black Swan", "Splendid Fairywren", "Australian Magpie"],
    dates: ["2026-07-18"],
  },
  {
    key: "recordings",
    layout: "portrait",
    title: "My Merlin recordings",
    figure: "123,456 seconds",
    detail: "1,421 WAV files",
  },
  {
    key: "keepsake",
    layout: "portrait",
    title: "My birding journal",
    figure: "Australian Magpie",
    detail: "One day in the field",
    photoSpecies: "Australian Magpie",
  },
  ...listCards,
  deck(
    data,
    s,
    media.assets,
    defaults(),
    {},
    "year",
    undefined,
    undefined,
    true,
  ).all.at(-1)!,
  {
    key: "keepsake",
    title: "Until next time",
    figure: "Black-throated Blue Warbler",
    photoSpecies: "Black-throated Blue Warbler",
    detail: "",
    layout: "portrait",
  },
  printCard({ ...get("rank"), stats: [], dates: ["2026-10-12"] }, false),
  {
    ...get("effort"),
    figure: "47.6",
    detail: "km travelled",
    stats: [{ value: "47", label: "days outdoors" }],
  },
  {
    ...get("effort"),
    figure: "33",
    detail: "hours",
    stats: [{ value: "47", label: "days outdoors" }],
    featherSpecies: undefined,
  },
  {
    ...get("cover"),
    stats: [
      { value: "123,456", label: "checklists" },
      { value: "365", label: "birding days" },
      { value: "1,002", label: "first records" },
    ],
    figure: "1,204",
    photoSpecies: "Australian Raven",
  },
  {
    ...get("milestone"),
    layout: "portrait",
    title: "Century Club",
    figure: "My 100th species",
    detail: "My life list",
    rows: undefined,
    photoSpecies: "Straw-necked Ibis",
  },
  {
    ...get("milestone"),
    layout: "gallery",
    rows: ["Straw-necked Ibis", "White-breasted Robin", "Australian Ringneck"],
    photoSpecies: undefined,
  },
];
const capture = process.env.MBY_REVIEW;
if (capture) mkdirSync(capture, { recursive: true });
for (const style of styles)
  test("combined stories and variants · " + style, async ({ page }, info) => {
    test.setTimeout(140000);
    const renderer = await build({
      entryPoints: ["apps/web/render.ts"],
      bundle: true,
      write: false,
      format: "iife",
      globalName: "RecapTest",
      define: {
        "process.env.NEXT_PUBLIC_APP_URL": JSON.stringify(appURL),
        "process.env.NEXT_PUBLIC_BASE_PATH": '""',
      },
    });
    await page.goto("/");
    await page.addScriptTag({ content: renderer.outputFiles[0].text });
    await page.addScriptTag({
      path: createRequire(import.meta.url).resolve("jsqr"),
    });
    if (capture)
      await page.exposeFunction(
        "recordPng",
        (name: string, pixels: string, record: unknown) => {
          writeFileSync(
            capture + "/" + name + ".png",
            Buffer.from(pixels, "base64"),
          );
          writeFileSync(capture + "/" + name + ".json", JSON.stringify(record));
        },
      );
    for (const format of Object.keys(formats) as Format[]) {
      for (const [part, examples] of [
        ["", cases],
        ["-Extra", optional],
      ] as const) {
        const out = await page.evaluate(
          async ({
            cases,
            style,
            format,
            appURL,
            appAddressLabel,
            save,
            part,
            baseCount,
            listCount,
          }) => {
            const canvas = document.createElement("canvas"),
              sheet = document.createElement("canvas"),
              width = 310;
            const height = Math.round(
              width * { Square: 1, Story: 16 / 9, Portrait: 1.25 }[format],
            );
            sheet.width = 4 * (width + 9);
            sheet.height = Math.ceil(cases.length / 4) * (height + 9);
            const g = sheet.getContext("2d")!;
            g.fillStyle = "#c6dcd9";
            g.fillRect(0, 0, sheet.width, sheet.height);
            g.imageSmoothingQuality = "high";
            const errors: string[] = [];
            const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
            const lettering: {
              value: string;
              font: string;
              color: string;
              contrast: number;
            }[] = [];
            const words: string[] = [];
            {
              const paint = ctx.fillText.bind(ctx);
              const lum = (r: number, g: number, b: number) =>
                [r, g, b].reduce(
                  (v, n, k) =>
                    v +
                    [0.2126, 0.7152, 0.0722][k] *
                      (n < 11
                        ? n / 3294.6
                        : ((n / 255 + 0.055) / 1.055) ** 2.4),
                  0,
                ) + 0.05;
              ctx.fillText = (value, x, y) => {
                words.push(value);
                if (
                  value.includes("huashu-bird-sticker") &&
                  Number(ctx.font.match(/([.0-9]+)px/)?.[1]) < 34
                )
                  errors.push("Small Bird Album credit");
                if (!save) return paint(value, x, y);
                const m = ctx.measureText(value),
                  color = String(ctx.fillStyle);
                const rgb = color
                  .match(/[a-f0-9]{2}/gi)!
                  .map((a) => parseInt(a, 16));
                const L = lum(rgb[0], rgb[1], rgb[2]);
                const backdrop = ctx.getImageData(
                  x - m.actualBoundingBoxLeft,
                  y - m.actualBoundingBoxAscent,
                  Math.max(
                    1,
                    m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
                  ),
                  Math.max(
                    1,
                    m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
                  ),
                ).data;
                let contrast = 22;
                for (let j = 0; j < backdrop.length; j += 16) {
                  const B = lum(backdrop[j], backdrop[j + 1], backdrop[j + 2]);
                  contrast = Math.min(contrast, Math.max(B / L, L / B));
                }
                lettering.push({ value, font: ctx.font, color, contrast });
                paint(value, x, y);
              };
            }
            for (const [i, c] of cases.entries()) {
              words.length = 0;
              const l = await window.RecapTest.drawCard(
                canvas,
                c,
                part && i >= 5 && i < 5 + listCount ? 2023 : 2026,
                style,
                format,
              );
              const hasAlbum =
                c.photoSpecies === "Straw-necked Ibis" ||
                c.rows?.includes("Straw-necked Ibis");
              if (
                hasAlbum &&
                (!l.album || l.artwork.length !== (c.rows ? 3 : 1))
              )
                errors.push(c.key + " missing fallback illustration");
              if (
                words.filter((w) => w.includes("huashu-bird-sticker"))
                  .length !== Number(!!l.album)
              )
                errors.push(c.key + " incorrect illustration credit");
              if (
                canvas.width !== 1080 ||
                canvas.height !==
                  { Square: 1080, Portrait: 1350, Story: 1920 }[format]
              )
                errors.push(c.key + " incorrect pixel dimensions");
              const boxes = [...l.text, ...l.artwork, ...(l.qr ? [l.qr] : [])],
                safe = format === "Story";
              for (const [k, a] of boxes.entries()) {
                if (
                  a.x < (safe ? 87 : -1) ||
                  a.y < (safe ? 210 : -1) ||
                  a.x + a.width > canvas.width - (safe ? 87 : -1) ||
                  a.y + a.height >
                    canvas.height - (safe ? 300 : format === "Square" ? 78 : 88)
                )
                  errors.push(c.key + " outside " + k);
                for (const b of boxes.slice(k + 1))
                  if (
                    Math.min(a.x + a.width, b.x + b.width) -
                      Math.max(a.x, b.x) >
                      3 &&
                    Math.min(a.y + a.height, b.y + b.height) -
                      Math.max(a.y, b.y) >
                      3
                  )
                    errors.push(
                      c.key + " collision " + k + "/" + boxes.indexOf(b),
                    );
              }
              const closing =
                c.key === "favourite" ||
                (c.key === "keepsake" && c.detail === "");
              if (
                words.at(-1) !== appAddressLabel ||
                words.filter((v) => v === appAddressLabel).length !== 1
              )
                errors.push(c.key + " missing or repeated address");
              if (
                !!l.qr !== closing ||
                words.includes("Make your own bird recap") !== closing
              )
                errors.push(c.key + " incorrect closing invitation");
              if (l.qr) {
                const r = ctx.getImageData(
                  l.qr.x,
                  l.qr.y,
                  l.qr.width,
                  l.qr.height,
                );
                if (window.jsQR(r.data, r.width, r.height)?.data !== appURL)
                  errors.push(c.key + " QR");
              } else {
                const address = l.text.at(-1)!;
                if (
                  Math.abs(address.x + address.width / 2 - canvas.width / 2) >
                    1 ||
                  address.height > 40
                )
                  errors.push(c.key + " address should be centred and compact");
              }
              if (save) {
                const name = [
                  style,
                  format,
                  String(i + 1 + (part ? baseCount : 0)).padStart(2, "0"),
                  c.key,
                ].join("-");
                const url = canvas.toDataURL("image/png");
                const png = new Image();
                png.src = url;
                await png.decode();
                let decoded: string | undefined;
                if (l.qr) {
                  const check = document.createElement("canvas");
                  check.width = l.qr.width;
                  check.height = l.qr.height;
                  const q = check.getContext("2d")!;
                  q.drawImage(png, -l.qr.x, -l.qr.y);
                  decoded = window.jsQR(
                    q.getImageData(0, 0, check.width, check.height).data,
                    check.width,
                    check.height,
                  )?.data;
                  if (decoded !== appURL) errors.push(c.key + " PNG QR");
                }
                for (const t of lettering) {
                  if (t.contrast < 4.5)
                    errors.push(name + " low contrast behind " + t.value);
                  const size = Number(t.font.match(/([.0-9]+)px/)?.[1]);
                  if (!size || size < 34)
                    errors.push(name + " small type " + size + " " + t.value);
                }
                await (
                  window as unknown as {
                    recordPng: (
                      name: string,
                      data: string,
                      info: unknown,
                    ) => Promise<void>;
                  }
                ).recordPng(name, url.split(",")[1], {
                  style,
                  format,
                  card: c,
                  l,
                  decoded,
                  lettering: lettering.splice(0),
                });
              }
              g.drawImage(
                canvas,
                (i % 4) * (width + 9),
                Math.floor(i / 4) * (height + 9),
                width,
                height,
              );
            }
            return {
              errors,
              image: sheet.toDataURL("image/jpeg", 0.94).split(",")[1],
            };
          },
          {
            cases: examples,
            style,
            format,
            appURL,
            appAddressLabel,
            save: !!capture,
            part,
            baseCount: cases.length,
            listCount: listCards.length,
          },
        );
        writeFileSync(
          capture
            ? capture + "/" + style + "-" + format + part + ".jpg"
            : info.outputPath(style + "-" + format + part + ".jpg"),
          Buffer.from(out.image, "base64"),
        );
        await info.attach(style + "-" + format + part, {
          body: Buffer.from(out.image, "base64"),
          contentType: "image/jpeg",
        });
        expect.soft(out.errors, format + part).toEqual([]);
      }
    }
  });
