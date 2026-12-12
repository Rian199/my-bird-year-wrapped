import {
  formats,
  type Card,
  type Format,
  type Style,
} from "../../packages/core/stories.ts";
import {
  birdArtwork,
  speciesFeather,
  type BirdArtwork,
} from "../../packages/core/photos";
import { drawLeafyJournal, loadBotanicals, drawWatercolour } from "./botanical";
import { drawAppQR, qrSize } from "./recap-qr";
import {
  appAddressLabel,
  appURL,
  sitePath,
} from "../../packages/core/app-address";

const ink = "#091D25",
  teal = "#35C8BB",
  paper = "#FFFFFF",
  sea = "#EAF5F3",
  lime = "#B4D67B",
  coral = "#E58B73";
export type Box = { x: number; y: number; width: number; height: number };
export type Art = { image: HTMLImageElement; bounds?: Box };
export type DrawText = (
  value: string,
  x: number,
  y: number,
  size: number,
  width?: number,
  color?: string,
  family?: string,
  maxLines?: number,
  paint?: boolean,
  maxHeight?: number,
  align?: "left" | "center" | "right",
) => Box;
export type CardComposition = {
  figure?: Box;
  artwork: Box[];
  text: Box[];
  qr: Box;
  captions: { subject: Box; label: Box }[];
};
// Session-only cutouts never enter the serialized story or a network request.
const personal = new WeakMap<Card, ReadonlyMap<string, HTMLImageElement>>();
export function withLocalPictures(
  card: Card,
  pictures: ReadonlyMap<string, HTMLImageElement>,
) {
  const names = new Set(card.rows?.map((row) => row.split(" · ")[0]));
  const matched = new Map([...pictures].filter(([name]) => names.has(name)));
  if (matched.size) personal.set(card, matched);
  return card;
}
export function localPicturesFor(card: Card) {
  return personal.get(card);
}
const images = new Map<string, Promise<HTMLImageElement>>();
function loadArt(url: string) {
  if (!images.has(url))
    images.set(
      url,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => {
          images.delete(url);
          reject(new Error("The story artwork could not load."));
        };
        img.src = url;
      }),
    );
  return images.get(url)!;
}
async function loadBird(name: string): Promise<Art | null> {
  const art: BirdArtwork | undefined = birdArtwork(name);
  if (!art) return null;
  try {
    return { image: await loadArt(art.url), bounds: art.bounds };
  } catch {
    return null;
  }
}

export async function drawCard(
  canvas: HTMLCanvasElement,
  card: Card,
  year: number,
  style: Style,
  format: Format,
): Promise<CardComposition> {
  const [w, h] = formats[format];
  const story = format === "Story",
    square = format === "Square",
    closing = card.key === "thanks",
    journal = style === "Field Journal" || style === "Leafy Journal",
    poster = style === "Poster",
    calendar = style === "Calendar";
  const display =
    journal || style === "Watercolour"
      ? 'italic 400 SIZEpx "Instrument Serif"'
      : '800 SIZEpx "Barlow Condensed"';
  const sans = '700 SIZEpx "DM Sans"';
  const captionFont = 'italic 500 SIZEpx "DM Sans"';
  await Promise.all([
    document.fonts.load(display.replace("SIZE", "100")),
    document.fonts.load(sans.replace("SIZE", "100")),
    document.fonts.load(captionFont.replace("SIZE", "35")),
    ...(style === "Watercolour"
      ? [
          document.fonts.load('400 100px "Fraunces"'),
          document.fonts.load('600 40px "DM Sans"'),
        ]
      : []),
  ]);
  const rows = card.rows ?? [];
  const gallery =
    ["least", "five", "lifers", "regional-rarity", "list-birds"].includes(
      card.key,
    ) ||
    (card.key === "top" && rows.length > 1);
  const historicName =
    card.art === "raven"
      ? "Australian Raven"
      : card.art === "galah"
        ? "Galah"
        : card.art === "plate"
          ? "Splendid Fairywren"
          : undefined;
  const photoName = card.photoSpecies ?? historicName;
  const specimen = card.featherSpecies
    ? speciesFeather(card.featherSpecies)
    : undefined;
  const [mainPhoto, rowPhotos, featherImage, botanicals] = await Promise.all([
    photoName ? loadBird(photoName) : null,
    gallery
      ? Promise.all(
          rows
            .slice(
              0,
              card.key === "five" ||
                (!card.figure &&
                  ["least", "regional-rarity"].includes(card.key))
                ? 5
                : 3,
            )
            .map((row) => {
              const name = row.split(" · ")[0],
                image = personal.get(card)?.get(name);
              return image ? ({ image } as Art) : loadBird(name);
            }),
        )
      : [],
    specimen
      ? loadArt(sitePath("/art/feathers/" + specimen.file + ".webp")).catch(
          () => null,
        )
      : null,
    style === "Leafy Journal" || style === "Watercolour"
      ? loadBotanicals(loadArt, style)
      : null,
  ]);
  const feather: Art | null = featherImage
    ? { image: featherImage, bounds: specimen?.bounds }
    : null;
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d")!;
  const colored =
    poster && ["checklists", "lifers", "days", "list-birds"].includes(card.key);
  const fg = poster && !colored ? paper : ink,
    accent = poster && !colored ? teal : ink;
  const bg = colored
    ? ({ checklists: teal, lifers: lime, days: coral, "list-birds": lime }[
        card.key
      ] ?? teal)
    : poster
      ? ink
      : journal
        ? paper
        : sea;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  if (style === "Leafy Journal" && botanicals) {
    drawLeafyJournal(g, card, format, botanicals);
  }
  // Keep Story controls clear of the core content. The outer edges are
  // reserved for the viewer, with extra space below the scan invitation.
  const pad = story ? 92 : 74,
    codeSize = qrSize(story || closing ? 210 : 178);
  const footerY = h - (story ? 280 : 50) - codeSize;
  const composition: CardComposition = {
    artwork: [],
    captions: [],
    text: [],
    qr: { x: pad, y: footerY, width: codeSize, height: codeSize },
  };
  const usable = w - 2 * pad;
  const bottom = footerY - (story ? 88 : square ? 54 : 66);
  const top = story ? 222 : square ? 62 : 80;
  function font(size: number, family: string) {
    g.font = family.replace("SIZE", String(size));
  }
  function wrap(value: string, width: number) {
    const lines: string[] = [];
    for (const paragraph of value.split("\n")) {
      let current = "";
      for (const word of paragraph.split(/\s+/)) {
        const next = current ? current + " " + word : word;
        if (current && g.measureText(next).width > width) {
          lines.push(current);
          current = word;
        } else current = next;
      }
      if (current) lines.push(current);
    }
    return lines;
  }
  // Fit the actual ink, including ascenders and the italic overhang.
  const text: DrawText = (
    value,
    x,
    y,
    size,
    width = w - x - pad,
    color = fg,
    family = display,
    maxLines = 2,
    paint = true,
    maxHeight = Infinity,
    align = "left",
  ) => {
    font(size, family);
    let lines = wrap(value, width);
    const measure = (s: string) => {
      const m = g.measureText(s);
      return {
        width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
        left: m.actualBoundingBoxLeft,
        ascent: m.actualBoundingBoxAscent,
        height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
      };
    };
    const layout = () => {
      const metrics = lines.map(measure);
      const step =
        size * (family === sans || family === captionFont ? 1.2 : 1.02);
      const height = Math.max(0, ...metrics.map((m, i) => i * step + m.height));
      return {
        metrics,
        step,
        height,
        widest: Math.max(0, ...metrics.map((m) => m.width)),
      };
    };
    let fit = layout();
    while (
      (lines.length > maxLines ||
        fit.widest > width ||
        fit.height > maxHeight) &&
      size > 20
    ) {
      size -= Math.max(1, Math.floor(size * 0.025));
      font(size, family);
      lines = wrap(value, width);
      fit = layout();
    }
    const offset = (n: number) =>
      align === "center" ? (width - n) / 2 : align === "right" ? width - n : 0;
    const box = {
      x: x + offset(fit.widest),
      y,
      width: fit.widest,
      height: fit.height,
    };
    if (paint && lines.length) {
      g.fillStyle = color;
      g.textBaseline = "alphabetic";
      lines.forEach((line, i) => {
        const m = fit.metrics[i];
        g.fillText(
          line,
          x + offset(m.width) + m.left,
          y + i * fit.step + m.ascent,
        );
      });
      composition.text.push(box);
    }
    return box;
  };
  function picture(art: Art, box: Box) {
    const source = art.bounds ?? {
      x: 0,
      y: 0,
      width: art.image.naturalWidth,
      height: art.image.naturalHeight,
    };
    const scale = Math.min(
        box.width / source.width,
        box.height / source.height,
      ),
      width = source.width * scale,
      height = source.height * scale;
    const actual = {
      x: box.x + (box.width - width) / 2,
      y: box.y + (box.height - height) / 2,
      width,
      height,
    };
    g.save();
    if (poster && !colored) {
      // Separate dark plumage from the ink background without tinting the bird.
      g.shadowColor = "rgba(234,245,243,0.41)";
      g.shadowBlur = Math.min(5, width * 0.014);
    }
    g.drawImage(
      art.image,
      source.x,
      source.y,
      source.width,
      source.height,
      actual.x,
      actual.y,
      actual.width,
      actual.height,
    );
    g.restore();
    composition.artwork.push(actual);
    return actual;
  }
  function captionedPicture(art: Art, slot: Box, name: string) {
    const size = story ? 35 : square ? 29 : 32;
    const gap = story ? 19 : 15;
    const labelHeight = Math.min(slot.height * 0.3, size * 2.28);
    const measure = text(
      name,
      slot.x,
      0,
      size,
      slot.width,
      fg,
      captionFont,
      2,
      false,
      labelHeight,
      "center",
    );
    const subject = picture(art, {
      ...slot,
      height: slot.height - gap - measure.height,
    });
    const label = text(
      name,
      slot.x,
      subject.y + subject.height + gap,
      size,
      slot.width,
      fg,
      captionFont,
      2,
      true,
      labelHeight,
      "center",
    );
    composition.captions.push({ subject, label });
  }
  function rule(y: number) {
    g.fillStyle =
      poster && !colored ? "#466168" : colored ? "#091d2566" : "#96b5af";
    g.fillRect(pad, y, usable, 2);
  }
  const chartHeight = story ? 224 : square ? 132 : 158;
  function chart(values: number[]) {
    const peak = Math.max(1, ...values),
      step = usable / 12,
      base = bottom - 50;
    const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
    values.forEach((value, i) => {
      const bar = Math.round((value / peak) * (chartHeight - 56));
      const x = pad + i * step;
      g.fillStyle =
        value === peak
          ? poster && !colored
            ? paper
            : ink
          : poster && !colored
            ? teal
            : "#137b72";
      g.fillRect(x + step * 0.17, base - bar, step * 0.66, bar);
      text(months[i], x, base + 18, 35, step, fg, sans, 1, true, 36, "center");
    });
  }
  if (style === "Watercolour" && botanicals) {
    return drawWatercolour({
      g,
      card,
      year,
      format,
      botanicals,
      composition,
      text,
      picture,
      subject: mainPhoto ?? feather,
      name: feather ? card.featherSpecies + " feather" : photoName,
      rowPhotos,
    });
  }
  const heading = text(
    card.title,
    pad,
    top,
    story ? 112 : square ? 79 : 92,
    usable,
    fg,
    display,
    1,
  );
  const start = heading.y + heading.height + (story ? 62 : square ? 42 : 54);
  const body = bottom - start;
  const heightOf = (b: Box) => b.y + b.height;
  const small = story ? 45 : square ? 37 : 40;
  const detailSize = story ? 86 : square ? 66 : 74;
  const byPlace = ["patches", "list-regions"].includes(card.key);
  const tiedTop = card.key === "top" && rows.length > 1;

  if ((gallery || byPlace) && rows.length) {
    const ranked =
      card.key === "five" ||
      byPlace ||
      (!card.figure && ["least", "regional-rarity"].includes(card.key));
    const illustratedRarity =
      card.key === "regional-rarity" && !card.figure && rows.length <= 3;
    const show = rows.slice(0, ranked ? 5 : 3);
    const hasPortraitColumn =
      !byPlace &&
      (card.key === "regional-rarity"
        ? rowPhotos.some(Boolean)
        : show.every((_, i) => Boolean(rowPhotos[i])));
    let listTop = start;
    if (card.figure) {
      const count = text(
        tiedTop ? card.figure : card.figure + " species",
        pad,
        start,
        story ? 156 : square ? 94 : 118,
        usable,
        accent,
      );
      composition.figure = count;
      listTop = heightOf(count) + (story ? 42 : 26);
    }
    const extra = tiedTop ? rows[3] : "";
    const sample =
      !tiedTop && Number(card.figure.replaceAll(",", "")) > show.length;
    const note = extra
      ? card.detail + " · " + extra
      : sample
        ? show.length + " shown · " + card.detail
        : card.detail;
    const noteBox = text(
      note,
      pad,
      0,
      small,
      usable,
      fg,
      sans,
      2,
      false,
      square ? 74 : 110,
    );
    const noteY = bottom - noteBox.height;
    const step = (noteY - (story ? 48 : 24) - listTop) / show.length;
    const artWidth = illustratedRarity
      ? Math.min(step * 1.2, story ? 270 : 214)
      : ranked
        ? Math.min(step * 1.18, story ? 218 : 196)
        : square
          ? 210
          : 274;
    const textX = hasPortraitColumn
      ? pad + artWidth + 32
      : pad + (ranked ? 0 : 48);
    const table = show.map((row) => {
      const split = row.lastIndexOf(" · ");
      return split < 0
        ? [row, ""]
        : [row.slice(0, split), row.slice(split + 3)];
    });
    const valueSize = Math.min(story ? 72 : 58, step * 0.55);
    const valueWidth = ranked
      ? Math.max(
          ...table.map(
            ([, v]) =>
              text(v, 0, 0, valueSize, 235, accent, sans, 1, false).width,
          ),
        ) + 38
      : 0;
    table.forEach(([name, value], i) => {
      const y = listTop + i * step,
        image = rowPhotos[i];
      if (hasPortraitColumn && image)
        picture(image, {
          x: pad,
          y: y + step * 0.075,
          width: artWidth,
          height: step * 0.85,
        });
      else if (hasPortraitColumn && illustratedRarity)
        text(
          String(i + 1),
          pad,
          y + step * 0.37,
          Math.min(60, step * 0.35),
          artWidth,
          accent,
          sans,
          1,
          true,
          step * 0.45,
          "center",
        );
      else if (!ranked) {
        g.fillStyle = accent;
        g.beginPath();
        g.arc(pad + 10, y + step / 2, 9, 0, Math.PI * 2);
        g.fill();
      }
      const labelWidth = w - pad - textX - valueWidth;
      const lines = ranked ? 2 : 3;
      const meta =
        !ranked && value
          ? text(value, 0, 0, small, labelWidth, accent, sans, 1, false)
          : undefined;
      const gap = meta ? meta.height + 14 : 0;
      const nameSize = Math.min(story ? 80 : 70, step * 0.68);
      const maxHeight = step * 0.84 - gap;
      const bounds = text(
        name,
        textX,
        0,
        nameSize,
        labelWidth,
        fg,
        display,
        lines,
        false,
        maxHeight,
      );
      const label = text(
        name,
        textX,
        y + (step - bounds.height - gap) / 2,
        nameSize,
        labelWidth,
        fg,
        display,
        lines,
        true,
        maxHeight,
      );
      if (meta)
        text(
          value,
          textX,
          heightOf(label) + 14,
          small,
          labelWidth,
          accent,
          sans,
          1,
        );
      if (ranked) {
        const val = text(value, 0, 0, valueSize, 235, accent, sans, 1, false);
        text(
          value,
          w - pad - 235,
          y + (step - val.height) / 2,
          valueSize,
          235,
          accent,
          sans,
          1,
          true,
          Infinity,
          "right",
        );
      }
      if (i) rule(y);
    });
    text(note, pad, noteY, small, usable, fg, sans, 2, true, square ? 74 : 110);
  } else if (card.key === "cover" || closing) {
    const hasChart = calendar && Boolean(card.monthlyDays);
    const end = bottom - (hasChart ? chartHeight + 42 : 0);
    const tall = story && !hasChart;
    const yearWidth = mainPhoto && !tall ? usable * 0.56 : usable;
    const number = text(
      String(year),
      pad,
      start,
      tall ? 518 : 394,
      yearWidth,
      accent,
      display,
      1,
      true,
      (end - start) * 0.48,
    );
    composition.figure = number;
    const lower = heightOf(number) + (story ? 54 : 32);
    const labelWidth = !mainPhoto ? usable : tall ? usable * 0.45 : yearWidth;
    const detail =
      closing && card.detail === "Thanks for counting birds."
        ? "Thanks for\ncounting birds."
        : card.detail.split(" · ").join("\n");
    const summaryLines = detail.includes("\n") ? 2 : 3;
    const available = end - lower;
    const size = tall ? 81 : detailSize;
    const summary = text(
      detail,
      pad,
      0,
      size,
      labelWidth,
      fg,
      display,
      summaryLines,
      false,
      available,
    );
    text(
      detail,
      pad,
      lower + Math.max(0, (available - summary.height) * 0.24),
      size,
      labelWidth,
      fg,
      display,
      summaryLines,
      true,
      available,
    );
    if (mainPhoto) {
      const x = pad + labelWidth + 30;
      const artTop = tall ? lower - 16 : start;
      captionedPicture(
        mainPhoto,
        {
          x,
          y: artTop,
          width: w - pad - x,
          height: end - artTop,
        },
        photoName!,
      );
    }
    if (hasChart) chart(card.monthlyDays!);
  } else if (card.key === "media" && rows.length >= 3) {
    const number = text(
      card.figure,
      pad,
      start,
      story ? 440 : 292,
      usable,
      accent,
      display,
      1,
      true,
      body * 0.3,
    );
    composition.figure = number;
    text(
      card.detail,
      pad,
      heightOf(number) + 24,
      detailSize,
      usable,
      fg,
      display,
      1,
      true,
      body * 0.1,
    );
    const tableY = start + body * 0.52;
    rule(tableY);
    rows.slice(0, 3).forEach((row, i) => {
      const [n, ...unit] = row.split(" ");
      const x = pad + (usable / 3) * i;
      text(
        n,
        x,
        tableY + body * 0.047,
        story ? 154 : 102,
        usable / 3 - 22,
        accent,
        display,
        1,
        true,
        body * 0.116,
      );
      text(
        unit.join(" "),
        x,
        tableY + body * 0.2,
        small,
        usable / 3 - 16,
        fg,
        sans,
        1,
        true,
        body * 0.07,
      );
    });
    if (rows[3]) {
      rule(start + body * 0.815);
      text(
        rows[3],
        pad,
        start + body * 0.85,
        small,
        usable,
        fg,
        sans,
        1,
        true,
        body * 0.052,
      );
      text(
        rows.slice(4).join(" · "),
        pad,
        start + body * 0.927,
        detailSize,
        usable,
        fg,
        display,
        1,
        true,
        body * 0.085,
      );
    }
  } else {
    const hasChart = Boolean(
      card.monthlyDays && (calendar || card.key === "season"),
    );
    const end = bottom - (hasChart ? chartHeight + (story ? 50 : 32) : 0);
    const art = mainPhoto ?? feather;
    const wide = card.figure.length >= 4;
    const feature = story && !hasChart && art && card.key !== "top";
    const column = art ? usable * (feather && !story ? 0.59 : 0.49) : usable;
    const fullWidth = wide && (!feather || story);
    const numberWidth = fullWidth ? usable : column;
    const height = end - start;
    const maxFigure = Math.min(story ? 670 : square ? 395 : 506, height * 0.67);
    const artLabel =
      card.key !== "top" &&
      (feather ? card.featherSpecies + " feather" : photoName);
    const number = text(
      card.figure,
      pad,
      start,
      maxFigure,
      numberWidth,
      accent,
      display,
      1,
      true,
      height * (rows.length > 1 ? 0.43 : 0.53),
    );
    if (card.figure) composition.figure = number;
    const labelTop = heightOf(number) + (story ? 40 : 32);
    let primary = card.detail;
    let notes = rows;
    if (card.key === "checklists")
      notes = rows.map((r) => r.replace(" · ", "\n"));
    if (card.key === "top") {
      primary = rows[0] ?? "";
      notes = [card.detail];
    } else if (card.key === "minutes") {
      primary = card.figure === "1" ? "minute" : "minutes";
      notes = [card.detail.replace(/^minutes?\s+across\s+/, "")];
    } else if (card.key === "places") {
      primary = card.figure === "1" ? "place" : "places";
      notes = [card.detail];
    } else if (card.key === "season") {
      primary = rows.join("\n");
      notes = [
        "birding " +
          (card.figure === "1" ? "day" : "days") +
          (rows.length > 1 ? " each" : ""),
      ];
    } else if (card.key === "recordings") {
      const [unit, ...rest] = card.detail.split(" · ");
      primary = unit;
      notes = rest;
    } else if (card.key === "lifers" && !rows.length) {
      primary = "new species";
      notes = [card.detail];
    }
    if (card.key === "big-day" && primary === "species in one day" && !square)
      primary = "species in\none day";
    if (card.key === "streak" && primary === "birding days in a row" && !square)
      primary = "birding days\nin a row";
    const block = end - labelTop;
    const gap = notes.length ? (story ? 36 : 22) : 0;
    const note = notes.join("\n");
    const noteHeight = block * (primary.length < 12 ? 0.56 : 0.43);
    const noteBox = text(
      note,
      pad,
      0,
      small,
      column,
      fg,
      sans,
      5,
      false,
      noteHeight,
    );
    const label = text(
      primary,
      pad,
      labelTop,
      detailSize + (story ? 12 : 0),
      column,
      fg,
      display,
      card.key === "distance"
        ? 1
        : ["streak", "big-day"].includes(card.key)
          ? 2
          : Math.max(3, rows.length),
      true,
      block - gap - noteBox.height,
    );
    if (note)
      text(
        note,
        pad,
        heightOf(label) + gap,
        small,
        column,
        fg,
        sans,
        5,
        true,
        noteHeight,
      );
    if (art) {
      const x = pad + column + 32;
      const y = fullWidth ? labelTop : start;
      // Align a short, wide bird with the text block, leaving enough room for the caption.
      const source = art.bounds;
      const artHeight = source
        ? ((w - pad - x) * source.height) / source.width
        : end - y;
      const inset =
        feature && !feather
          ? Math.min(Math.max(0, end - y - artHeight), height * 0.29)
          : 0;
      const slot = {
        x,
        y: y + inset,
        width: w - pad - x,
        height: end - y - inset,
      };
      if (artLabel) captionedPicture(art, slot, artLabel);
      else picture(art, slot);
    }
    if (hasChart) chart(card.monthlyDays!);
  }
  rule(footerY - (story ? 44 : 28));
  drawAppQR(g, pad, footerY, codeSize);
  const footerX = pad + codeSize + 32,
    footerWidth = w - pad - footerX;
  const ownedAddress = !new URL(appURL).hostname.endsWith(".github.io");
  text(
    (card.sample ? "Sample recap · " : "My Bird Year Wrapped · ") +
      (card.periodLabel ?? year),
    footerX,
    footerY + 24,
    40,
    footerWidth,
    fg,
    sans,
    1,
  );
  text(
    ownedAddress ? appAddressLabel : "Scan to make yours",
    footerX,
    footerY + codeSize * 0.48,
    closing ? 78 : 68,
    footerWidth,
    fg,
    display,
    1,
  );
  return composition;
}
export async function savePng(canvas: HTMLCanvasElement, filename: string) {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Image export failed."))),
      "image/png",
    ),
  );
  return new File([blob], filename, { type: "image/png" });
}
export function download(file: File) {
  const url = URL.createObjectURL(file),
    a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
