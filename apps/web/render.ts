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
type Box = { x: number; y: number; width: number; height: number };
type Art = { image: HTMLImageElement; bounds?: Box };
export type CardComposition = { figure?: Box; artwork: Box[]; text: Box[] };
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
    journal = style === "Field Journal",
    poster = style === "Poster",
    calendar = style === "Calendar";
  const display = journal
    ? 'italic 400 SIZEpx "Instrument Serif"'
    : '800 SIZEpx "Barlow Condensed"';
  const sans = '700 SIZEpx "DM Sans"';
  await Promise.all([
    document.fonts.load(display.replace("SIZE", "100")),
    document.fonts.load(sans.replace("SIZE", "100")),
  ]);
  const rows = card.rows ?? [];
  const gallery = [
    "least",
    "five",
    "lifers",
    "regional-rarity",
    "list-birds",
  ].includes(card.key);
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
  const [mainPhoto, rowPhotos, featherImage] = await Promise.all([
    photoName ? loadBird(photoName) : null,
    gallery
      ? Promise.all(rows.map((row) => loadBird(row.split(" · ")[0])))
      : [],
    specimen
      ? loadArt(sitePath("/art/feathers/" + specimen.file + ".webp")).catch(
          () => null,
        )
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
  const composition: CardComposition = { artwork: [], text: [] };
  const pad = 74,
    codeSize = qrSize(closing ? 218 : 178);
  const footerY = h - (story ? 112 : 48) - codeSize;
  const bottom = footerY - (story ? 82 : 48),
    top = story ? 164 : square ? 66 : 84;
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
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    width = w - x - pad,
    color = fg,
    family = display,
    maxLines = 2,
    paint = true,
  ): Box {
    font(size, family);
    let lines = wrap(value, width);
    while (
      (lines.length > maxLines ||
        lines.some((s) => g.measureText(s).width > width)) &&
      size > 24
    ) {
      size -= 2;
      font(size, family);
      lines = wrap(value, width);
    }
    const leading = size * (family === sans ? 1.23 : 1.04);
    let right = x,
      end = y;
    g.fillStyle = color;
    g.textBaseline = "alphabetic";
    lines.forEach((line, i) => {
      const metrics = g.measureText(line),
        ascent = metrics.actualBoundingBoxAscent,
        descent = metrics.actualBoundingBoxDescent,
        lineY = y + i * leading;
      if (paint) g.fillText(line, x, lineY + ascent);
      right = Math.max(right, x + metrics.width);
      end = lineY + ascent + descent;
    });
    const box = { x, y, width: right - x, height: end - y };
    if (paint) composition.text.push(box);
    return box;
  }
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
    composition.artwork.push(actual);
    return actual;
  }
  function rule(y: number) {
    g.fillStyle = poster && !colored ? "#335055" : "#96b5af";
    g.fillRect(pad, y, w - pad * 2, 2);
  }
  function chart(values: number[], y: number, height: number) {
    const peak = Math.max(1, ...values),
      step = (w - pad * 2) / 12;
    values.forEach((value, i) => {
      const bar = Math.round((value / peak) * height);
      g.fillStyle = poster && !colored ? teal : "#137b72";
      g.fillRect(pad + i * step, y + height - bar, step * 0.62, bar);
      text(
        "JFMAMJJASOND"[i],
        pad + i * step,
        y + height + 16,
        square ? 23 : 27,
        step * 0.8,
        fg,
        sans,
        1,
      );
    });
  }
  const heading = text(card.title, pad, top, story ? 96 : square ? 72 : 84);
  const start = Math.max(
    heading.y + heading.height + (story ? 82 : 48),
    h * (story ? 0.195 : 0.205),
  );
  if (gallery && rows.length) {
    const ranked = card.key === "five",
      show = rows.slice(0, ranked ? 5 : 3);
    let listTop = start;
    if (card.figure) {
      const count = text(
        card.figure + " species",
        pad,
        start,
        story ? 144 : square ? 94 : 112,
        w - pad * 2,
        accent,
      );
      composition.figure = count;
      listTop = count.y + count.height + (story ? 58 : 34);
    }
    const noteHeight = square ? 62 : 84,
      listBottom = bottom - noteHeight,
      step = (listBottom - listTop) / show.length;
    const completeGallery = show.every((_, i) => Boolean(rowPhotos[i]));
    const artWidth = ranked ? (square ? 142 : 180) : square ? 220 : 292,
      textX = completeGallery ? pad + artWidth + 38 : pad + 92;
    show.forEach((row, i) => {
      const y = listTop + step * i,
        image = rowPhotos[i];
      if (completeGallery && image)
        picture(image, {
          x: pad,
          y: y + 8,
          width: artWidth,
          height: step - 34,
        });
      else
        text(
          String(i + 1).padStart(2, "0"),
          pad,
          y + step * 0.3,
          square ? 36 : 48,
          80,
          accent,
          sans,
          1,
        );
      const [name, value] = row.split(" · "),
        nameSize = Math.min(ranked ? 70 : 78, step * (value ? 0.33 : 0.36));
      const label = text(
        name,
        textX,
        y + step * (value ? 0.14 : 0.28),
        nameSize,
        w - pad - textX,
        fg,
        display,
        2,
      );
      if (value)
        text(
          value + (ranked ? " checklists" : ""),
          textX,
          Math.max(label.y + label.height + 15, y + step * 0.65),
          square ? 25 : 32,
          w - pad - textX,
          accent,
          sans,
          2,
        );
      if (i < show.length - 1) rule(y + step - 10);
    });
    text(
      card.detail,
      pad,
      bottom - (square ? 42 : 56),
      square ? 28 : 36,
      w - pad * 2,
      fg,
      sans,
      2,
    );
  } else if (card.key === "cover" || closing) {
    const calendarCover = calendar && Boolean(card.monthlyDays);
    const chartTop = bottom - (story ? 302 : 184);
    const number = text(
      String(year),
      pad,
      start,
      story ? 454 : square ? 350 : 400,
      calendarCover ? w * 0.49 : w - pad * 2,
      accent,
      display,
      1,
    );
    composition.figure = number;
    const artTop = calendarCover
      ? start - 10
      : number.y + number.height - (poster ? 24 : 8);
    if (mainPhoto)
      picture(mainPhoto, {
        x: w * (calendarCover ? 0.59 : 0.36),
        y: artTop,
        width: w * (calendarCover ? 0.34 : 0.57),
        height: Math.max(
          160,
          (calendarCover ? chartTop - 40 : bottom - (story ? 160 : 104)) -
            artTop,
        ),
      });
    if (photoName && mainPhoto && !calendarCover)
      text(
        photoName,
        pad,
        bottom - (story ? 200 : 120),
        story ? 42 : 30,
        w * 0.29,
        fg,
        sans,
        3,
      );
    text(
      card.detail,
      pad,
      bottom - (story ? 72 : 48),
      story ? 66 : square ? 40 : 50,
      w - pad * 2,
      fg,
      display,
      2,
    );
    if (calendarCover && card.monthlyDays)
      chart(card.monthlyDays, chartTop, story ? 80 : 48);
  } else {
    const maxFigureWidth = card.figure.length >= 4 ? w - pad * 2 : w * 0.75;
    const number = text(
      card.figure,
      pad,
      start,
      Math.min(story ? 590 : square ? 390 : 468, (bottom - start) * 0.61),
      maxFigureWidth,
      accent,
      display,
      1,
      !feather,
    );
    if (card.figure) composition.figure = number;
    const numberBottom = number.y + number.height,
      hasChart = Boolean(
        card.monthlyDays && (calendar || card.key === "season"),
      );
    const imageBottom = bottom - (hasChart ? (story ? 190 : 136) : 78);
    if (mainPhoto)
      picture(mainPhoto, {
        x: w * 0.49,
        y: numberBottom - (poster ? 24 : 8),
        width: w * 0.44,
        height: Math.max(150, imageBottom - numberBottom + 24),
      });
    if (feather)
      picture(feather, {
        x: w * 0.57,
        y: start - 18,
        width: w * 0.36,
        height: Math.max(180, imageBottom - start + 18),
      });
    if (feather)
      text(
        card.figure,
        pad,
        start,
        Math.min(story ? 590 : square ? 390 : 468, (bottom - start) * 0.61),
        maxFigureWidth,
        accent,
        display,
        1,
      );
    const textWidth = mainPhoto || feather ? w * 0.43 : w - pad * 2;
    let primary = card.detail,
      secondary = "";
    if (card.key === "top") {
      primary = rows[0] ?? "";
      secondary = card.detail;
    } else if (card.key === "minutes") {
      primary = "minutes";
      secondary = card.detail.replace(/^minutes\s+across\s+/, "");
    } else if (card.key === "places") {
      primary = card.figure === "1" ? "place" : "places";
      secondary = card.detail;
    } else if (card.key === "season") {
      primary = rows.join("\n");
      secondary = "birding days each";
    } else if (card.key === "recordings") {
      const parts = card.detail.split(" · ");
      primary = parts[0];
      secondary = parts.slice(1).join(" · ");
    }
    const labelTop = numberBottom + (story ? 54 : 36);
    const monthLines = card.key === "season" ? Math.max(1, rows.length) : 0;
    const labelSize = monthLines
      ? Math.min(
          story ? 82 : square ? 54 : 64,
          (bottom - (story ? 200 : 124) - labelTop - 60) / (monthLines * 1.04),
        )
      : story
        ? 82
        : square
          ? 54
          : 64;
    const label = text(
      primary,
      pad,
      labelTop,
      Math.max(24, labelSize),
      textWidth,
      fg,
      display,
      Math.max(3, monthLines),
    );
    let nextY = label.y + label.height + (story ? 34 : 22);
    const annotations = card.key === "top" || card.key === "season" ? [] : rows;
    for (const row of annotations) {
      const result = text(
        row,
        pad,
        nextY,
        story ? 38 : square ? 28 : 32,
        textWidth,
        fg,
        sans,
        3,
      );
      nextY = result.y + result.height + (story ? 23 : 15);
    }
    if (secondary)
      text(
        secondary,
        pad,
        Math.min(nextY, bottom - (hasChart ? (story ? 248 : 190) : 86)),
        square ? 28 : 36,
        textWidth,
        fg,
        sans,
        3,
      );
    if (hasChart && card.monthlyDays)
      chart(card.monthlyDays, bottom - (story ? 144 : 100), story ? 78 : 48);
  }
  drawAppQR(g, pad, footerY, codeSize);
  const footerX = pad + codeSize + 28,
    footerWidth = w - pad - footerX;
  text(
    "My Bird Year Wrapped · " + (card.periodLabel ?? year),
    footerX,
    footerY + 10,
    closing ? 33 : 29,
    footerWidth,
    fg,
    sans,
    1,
  );
  text(
    "Make your own recap",
    footerX,
    footerY + (closing ? 66 : 59),
    closing ? 56 : 48,
    footerWidth,
    fg,
    display,
    1,
  );
  const ownedAddress = !new URL(appURL).hostname.endsWith(".github.io");
  text(
    ownedAddress ? appAddressLabel : "Scan to open the app",
    footerX,
    footerY + (closing ? 132 : 112),
    closing ? 32 : 28,
    footerWidth,
    fg,
    sans,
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
