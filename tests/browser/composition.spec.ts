import { expect, test } from "@playwright/test";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { demoReference, regionalCard } from "../../packages/core/rarity.ts";
import { parseCsv } from "../../packages/core/import.ts";
import { summarize, yearPeriod } from "../../packages/core/metrics.ts";
import {
  makeCards,
  formats,
  styles,
  type Card,
} from "../../packages/core/stories.ts";
import { appURL } from "../../packages/core/app-address.ts";
import { birdArtwork } from "../../packages/core/photos.ts";
import type { CardComposition, drawCard } from "../../apps/web/render.ts";

declare global {
  interface Window {
    RecapTest: { drawCard: typeof drawCard };
    jsQR: typeof import("jsqr").default;
  }
}
let renderer: string;
let cards: Card[];
test.beforeAll(async () => {
  const journal = parseCsv(
    await readFile("tests/fixtures/perth/MyEBirdData.csv", "utf8"),
    "demo.csv",
  );
  const media = parseCsv(
    await readFile("tests/fixtures/perth/Macaulay.csv", "utf8"),
    "media.csv",
  );
  if (journal.kind !== "journal" || media.kind !== "media")
    throw Error("Invalid public demo");
  cards = makeCards(
    summarize(journal.data, yearPeriod(2026), media.assets),
    yearPeriod(2026),
  ).filter((c) => !c.sensitive);
  cards.splice(
    4,
    0,
    regionalCard(journal.data, yearPeriod(2026), demoReference)!,
  );
  cards.push(
    {
      key: "distance",
      title: "Distance covered",
      figure: "123,456.789",
      detail: "km walked",
      rows: ["Across 24,614 checklists"],
      photoSpecies: "Australian Magpie",
    },
    {
      key: "regional-rarity",
      title: "Your five rarest birds",
      figure: "",
      detail: "On 123,456 regional checklists · 31 more tied",
      rows: [
        "Australian Pelican · <0.01%",
        "Red Wattlebird · 0.06%",
        "Australian Magpie · 0.13%",
        "Splendid Fairywren · 1.3%",
        "Galah · 10.23%",
      ],
    },
    {
      key: "checklists",
      title: "You submitted",
      figure: "100,000",
      detail: "checklists",
      rows: ["Checklist 1,000 · 2026-12-31"],
      photoSpecies: "Australian Magpie",
    },
    {
      key: "season",
      title: "Your busiest months",
      figure: "7",
      detail: "birding days per peak month",
      rows: ["January", "February", "September", "+ 3 more tied"],
      monthlyDays: [7, 7, 1, 1, 1, 1, 1, 1, 7, 1, 1, 1],
      photoSpecies: "Galah",
    },
    {
      key: "lifers",
      title: "New to your life list",
      figure: "3",
      detail: "First records in your imported history",
      rows: ["Australian Magpie", "Superb Lyrebird", "Striated Pardalote"],
    },
    {
      key: "top",
      title: "Tied for most reported",
      figure: "7",
      rows: [
        "Australian Magpie",
        "Galah",
        "Australian Pelican",
        "+ 8 more tied",
      ],
      detail: "On 7 of your 12 checklists",
    },
    {
      key: "patches",
      title: "Your favourite patches",
      figure: "",
      detail: "Ranked by checklist visits",
      rows: [
        "Joondalup · Northern foreshore and western wetlands · 100,000",
        "Upper coastal wetlands and conservation reserve · 69",
        "Western Shore · 68",
        "East Lake · 68",
        "South Lake · 42",
      ],
    },
    {
      key: "regional-rarity",
      title: "Rare in your reference region",
      figure: "14",
      detail: "3 very rare · 34,554 reference checklists",
      rows: [
        "Australian Pelican · 0.02% (very rare)",
        "Red Wattlebird · 0.1% (very rare)",
        "Australian Magpie · 0.4% (rare)",
      ],
    },
    {
      key: "five",
      title: "Your top five birds",
      figure: "",
      detail: "By checklists · 5 more tied at 34",
      rows: [
        "Black-throated Blue Warbler · 123,456",
        "Scaly-breasted Lorikeet · 234",
        "Australian Magpie · 50",
        "White-browed Scrubwren · 35",
        "South Island Pied Oystercatcher · 34",
      ],
    },
    {
      key: "cover",
      title: "Your birding trip",
      figure: "2026",
      detail: "1,234 species · 365 birding days",
      periodLabel: "Trip · Jan 2026 – Dec 2026",
      photoSpecies: "New Holland Honeyeater",
      monthlyDays: [5, 2, 0, 3, 4, 2, 2, 3, 4, 3, 3, 2],
    },
    {
      key: "lifers",
      title: "New to your life list",
      figure: "0",
      detail: "First records in your imported history",
      rows: [],
    },
    {
      key: "recordings",
      title: "Your sound ID sessions",
      figure: "100,000",
      detail: "minutes · 120 saved recordings",
      featherSpecies: "Red Wattlebird",
    },
  );
  const result = await build({
    entryPoints: ["apps/web/render.ts"],
    bundle: true,
    write: false,
    platform: "browser",
    format: "iife",
    globalName: "RecapTest",
    define: {
      "process.env.NEXT_PUBLIC_APP_URL": JSON.stringify(appURL),
      "process.env.NEXT_PUBLIC_BASE_PATH": JSON.stringify(
        process.env.NEXT_PUBLIC_BASE_PATH ?? "",
      ),
    },
  });
  renderer = result.outputFiles[0].text;
});

for (const style of styles)
  test(`${style}: every recap format keeps figures visible, text in bounds and QR only on the closing card`, async ({
    page,
  }) => {
    test.setTimeout(180000);
    await page.goto("/");
    await page.addScriptTag({ content: renderer });
    await page.addScriptTag({
      path: createRequire(import.meta.url).resolve("jsqr"),
    });
    for (const format of Object.keys(formats) as (keyof typeof formats)[])
      for (const [index, card] of cards.entries()) {
        const gallery =
          ["least", "five", "lifers", "regional-rarity", "list-birds"].includes(
            card.key,
          ) ||
          (card.key === "top" && (card.rows?.length ?? 0) > 1);
        const rows = (card.rows ?? []).slice(
          0,
          card.key === "five" ||
            (!card.figure && ["least", "regional-rarity"].includes(card.key))
            ? 5
            : 3,
        );
        const expectedArt =
          gallery && rows.length
            ? rows.every((row) => birdArtwork(row.split(" · ")[0]))
              ? rows.length
              : 0
            : Number(Boolean(card.photoSpecies || card.featherSpecies));
        const result = await page.evaluate(
          async ({ card, style, format, destination, expectedArt }) => {
            const canvas = document.createElement("canvas");
            const layout: CardComposition = await window.RecapTest.drawCard(
              canvas,
              card,
              2026,
              style,
              format,
            );
            const errors: string[] = [];
            if (layout.artwork.length !== expectedArt)
              errors.push("Expected artwork failed to render");
            for (const b of [...layout.text, ...layout.artwork])
              if (
                b.x < 0 ||
                b.y < 0 ||
                b.x + b.width > canvas.width + 2 ||
                b.y + b.height > canvas.height + 2
              )
                errors.push("Content outside export frame");
            for (let i = 0; i < layout.text.length; i++)
              for (let j = i + 1; j < layout.text.length; j++) {
                const a = layout.text[i],
                  b = layout.text[j];
                if (
                  Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) >
                    4 &&
                  Math.min(a.y + a.height, b.y + b.height) -
                    Math.max(a.y, b.y) >
                    4
                )
                  errors.push(`Text collision ${i}/${j}`);
              }
            for (const { subject, label } of layout.captions) {
              const gap = label.y - (subject.y + subject.height);
              if (
                gap < 12 ||
                gap > 22 ||
                Math.abs(
                  subject.x + subject.width / 2 - label.x - label.width / 2,
                ) > 1
              )
                errors.push("Caption detached from artwork");
            }
            if (
              (card.featherSpecies ||
                (card.photoSpecies && card.key !== "top")) &&
              layout.captions.length !== expectedArt
            )
              errors.push("Missing picture caption");
            for (const ink of layout.text)
              for (const subject of layout.artwork) {
                if (
                  Math.min(ink.x + ink.width, subject.x + subject.width) -
                    Math.max(ink.x, subject.x) >
                    4 &&
                  Math.min(ink.y + ink.height, subject.y + subject.height) -
                    Math.max(ink.y, subject.y) >
                    4
                )
                  errors.push("Artwork overlaps text");
              }
            if (
              format === "Story" &&
              [
                ...layout.text,
                ...layout.artwork,
                ...(layout.qr ? [layout.qr] : []),
              ].some(
                (b) =>
                  b.y < canvas.height * 0.11 ||
                  b.y + b.height > canvas.height - 300 ||
                  b.x < 87 ||
                  b.x + b.width > canvas.width - 87,
              )
            )
              errors.push("Story content enters the reserved edge area");
            // Independently capture the actual headline glyphs, rather than treating
            // whitespace inside a numeral's bounding rectangle as text. Birds may
            // overlap whitespace; they must preserve at least 98% of solid strokes.
            if (layout.figure) {
              const baseline = document.createElement("canvas"),
                base = baseline.getContext("2d")!;
              const calls: {
                value: string;
                x: number;
                y: number;
                inkCentreY: number;
                font: string;
                letterSpacing: string;
                baseline: CanvasTextBaseline;
                align: CanvasTextAlign;
              }[] = [];
              base.drawImage = () => {};
              const fill = base.fillText.bind(base);
              base.fillText = (value, x, y, maxWidth) => {
                // Some numerals sit completely above the baseline. Firefox
                // measures a negative descent for Caveat's 2026, so locate
                // each line by its visible ink and retain y for the pixel mask.
                const metrics = base.measureText(value);
                calls.push({
                  value,
                  x,
                  y,
                  inkCentreY:
                    y +
                    (metrics.actualBoundingBoxDescent -
                      metrics.actualBoundingBoxAscent) /
                      2,
                  font: base.font,
                  letterSpacing: base.letterSpacing,
                  baseline: base.textBaseline,
                  align: base.textAlign,
                });
                if (maxWidth === undefined) fill(value, x, y);
                else fill(value, x, y, maxWidth);
              };
              await window.RecapTest.drawCard(
                baseline,
                card,
                2026,
                style,
                format,
              );
              const value = ["cover", "thanks"].includes(card.key)
                ? "2026"
                : card.figure;
              // Watercolour leads with the bird name or peak month on these
              // cards. Check every line of that headline at its actual tracking.
              const namedHeadline =
                style === "Watercolour" &&
                (card.key === "season" ||
                  (card.key === "top" && card.rows?.length === 1));
              const expected = namedHeadline ? card.rows!.join(" · ") : value;
              const figure = layout.figure;
              const headline = calls.filter(
                (c) =>
                  c.inkCentreY >= figure.y &&
                  c.inkCentreY <= figure.y + figure.height,
              );
              const actualText = headline.map((c) => c.value).join(" ");
              if (
                !headline.length ||
                (actualText !== expected &&
                  actualText !== expected + " species")
              )
                errors.push("Missing headline");
              else {
                const mask = document.createElement("canvas");
                mask.width = canvas.width;
                mask.height = canvas.height;
                const m = mask.getContext("2d")!;
                m.fillStyle = "white";
                for (const call of headline) {
                  m.font = call.font;
                  m.letterSpacing = call.letterSpacing;
                  m.textBaseline = call.baseline;
                  m.textAlign = call.align;
                  m.fillText(call.value, call.x, call.y);
                }
                const original = base.getImageData(
                    0,
                    0,
                    canvas.width,
                    canvas.height,
                  ).data,
                  actual = canvas
                    .getContext("2d")!
                    .getImageData(0, 0, canvas.width, canvas.height).data,
                  pixels = m.getImageData(
                    0,
                    0,
                    canvas.width,
                    canvas.height,
                  ).data;
                let obscured = 0,
                  glyphs = 0;
                for (let i = 0; i < pixels.length; i += 4)
                  if (pixels[i + 3] > 245) {
                    glyphs++;
                    if (
                      Math.abs(original[i] - actual[i]) +
                        Math.abs(original[i + 1] - actual[i + 1]) +
                        Math.abs(original[i + 2] - actual[i + 2]) >
                      60
                    )
                      obscured++;
                  }
                if (!glyphs || obscured / glyphs > 0.02)
                  errors.push(
                    `Artwork obscures ${((100 * obscured) / glyphs).toFixed(2)}% of headline strokes`,
                  );
              }
            }
            const small = document.createElement("canvas");
            small.width = canvas.width / 2;
            small.height = canvas.height / 2;
            const g = small.getContext("2d")!;
            g.drawImage(canvas, 0, 0, small.width, small.height);
            const image = g.getImageData(0, 0, small.width, small.height);
            const qr = window.jsQR(image.data, image.width, image.height)?.data;
            // Textured paper occasionally produces an empty decoder result.
            // Check the renderer's QR region as well as any decoded payload.
            if (
              card.key === "thanks"
                ? !layout.qr || qr !== destination
                : layout.qr || qr
            )
              errors.push("Unexpected QR data " + JSON.stringify(qr));
            return errors;
          },
          { card, style, format, destination: appURL, expectedArt },
        );
        expect(result, `${style}/${format}/${card.key}/${index}`).toEqual([]);
      }
  });
