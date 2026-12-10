import {
  formats,
  type Card,
  type Format,
  type Style,
} from "../../packages/core/stories.ts";

import { birdCutout, speciesFeather } from "../../packages/core/photos";

import { drawAppQR, qrSize } from "./recap-qr";
import { appAddressLabel, sitePath } from "../../packages/core/app-address";

const ink = "#091D25",
  teal = "#35C8BB",
  paper = "#FFFFFF",
  sea = "#EAF5F3",
  lime = "#B4D67B",
  coral = "#E58B73";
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
export async function drawCard(
  canvas: HTMLCanvasElement,
  card: Card,
  year: number,
  style: Style,
  format: Format,
) {
  const [w, exportHeight] = formats[format];
  const closing = card.key === "thanks";
  const codeSize = qrSize(w * (closing ? 0.285 : 0.175));
  const footerY =
    Math.round(exportHeight * (format === "Story" ? 0.906 : 0.95)) - codeSize;
  const h = Math.min(exportHeight, (footerY - 33) / 0.875);
  const journal = style === "Field Journal",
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
  const rowNames = rows.map((r) => r.split(" · ")[0]);
  const photoKeys = [
    "least",
    "five",
    "lifers",
    "regional-rarity",
    "list-birds",
  ];
  const gallery = photoKeys.includes(card.key);
  const photoFor = (name: string) => {
    const url = birdCutout(name);
    return url ? loadArt(url).catch(() => null) : null;
  };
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
  const [mainPhoto, rowPhotos, feather] = await Promise.all([
    photoName ? photoFor(photoName) : null,
    gallery ? Promise.all(rowNames.map(photoFor)) : [],
    specimen
      ? loadArt(sitePath("/art/feathers/" + specimen.file + ".webp")).catch(
          () => null,
        )
      : null,
  ]);
  canvas.width = w;
  canvas.height = exportHeight;
  const g = canvas.getContext("2d")!;
  const colored =
    poster && ["checklists", "lifers", "days", "list-birds"].includes(card.key);
  const fg = poster && !colored ? paper : ink,
    accent = poster && !colored ? teal : ink,
    pad = 74;
  g.fillStyle = colored
    ? ({ checklists: teal, lifers: lime, days: coral, "list-birds": lime }[
        card.key
      ] ?? teal)
    : poster
      ? ink
      : journal
        ? paper
        : sea;
  g.fillRect(0, 0, w, exportHeight);
  function line(
    value: string,
    x: number,
    y: number,
    size: number,
    color = fg,
    font = display,
    max = w - pad * 2,
  ) {
    g.font = font.replace("SIZE", String(size));
    while (g.measureText(value).width > max && size > 18) {
      size -= 2;
      g.font = font.replace("SIZE", String(size));
    }
    g.fillStyle = color;
    g.textBaseline = "alphabetic";
    g.fillText(value, x, y, max);
  }
  function picture(
    img: HTMLImageElement,
    x: number,
    y: number,
    width: number,
    height: number,
  ) {
    const factor = Math.min(
      width / img.naturalWidth,
      height / img.naturalHeight,
    );
    const iw = img.naturalWidth * factor,
      ih = img.naturalHeight * factor;
    g.drawImage(img, x + (width - iw) / 2, y + (height - ih) / 2, iw, ih);
  }
  const top = h * 0.145,
    bottom = h * 0.84;
  line(card.title, pad, top, 102, fg, display);
  function seasonChart(values: number[], baseline: number, height: number) {
    const peak = Math.max(1, ...values),
      step = (w - 2 * pad) / 12;
    values.forEach((v, i) => {
      const colHeight = Math.round((v / peak) * height);
      g.fillStyle = poster ? teal : "#137b72";
      g.fillRect(pad + i * step, baseline - colHeight, step * 0.68, colHeight);
      line(
        "JFMAMJJASOND"[i],
        pad + i * step,
        baseline + 35,
        27,
        fg,
        sans,
        step * 0.8,
      );
    });
  }
  function hero(img: HTMLImageElement, figure: string) {
    line(figure, pad, h * 0.59, Math.min(h * 0.53, 900), accent, display);
    picture(img, w * 0.25, h * 0.265, w * 0.71, h * 0.405);
  }
  if (card.key === "cover" || card.key === "thanks") {
    if (mainPhoto && photoName) {
      hero(mainPhoto, String(year));
      line(photoName, pad, h * 0.708, 34, fg, sans);
    } else line(String(year), pad, h * 0.6, Math.min(760, h * 0.49), accent);
    if (calendar && card.monthlyDays)
      seasonChart(card.monthlyDays, h * 0.772, h * 0.047);
    line(card.detail, pad, bottom, 60, fg, display);
  } else if (gallery && rows.length) {
    const ranked = card.key === "five";
    const show = rows.slice(0, ranked ? 5 : 3);
    if (card.figure)
      line(
        card.figure + " species",
        pad,
        h * 0.229,
        Math.min(107, h * 0.072),
        accent,
      );
    const y0 = h * (card.figure ? 0.27 : 0.22);
    const step = (h * 0.77 - y0) / show.length;
    show.forEach((row, i) => {
      const y = y0 + i * step;
      const photo = rowPhotos[i];
      const thumb = Math.min(step * 0.86, ranked ? 160 : h * 0.19);
      const photoWidth = ranked ? thumb : Math.min(w * 0.4, step * 1.8);
      if (photo) picture(photo, pad, y, photoWidth, thumb);
      else if (ranked)
        line(
          String(i + 1).padStart(2, "0"),
          pad,
          y + thumb * 0.7,
          46,
          accent,
          sans,
          75,
        );
      const x = photo ? pad + photoWidth + 28 : ranked ? pad + 90 : pad;
      const [name, value] = row.split(" · ");
      line(
        name,
        x,
        y + thumb * (value ? 0.5 : 0.7),
        ranked ? 64 : 77,
        fg,
        display,
        w - x - pad,
      );
      if (value)
        line(
          value + (ranked ? " checklists" : ""),
          x,
          y + thumb * 0.86,
          Math.min(38, thumb * 0.33),
          accent,
          sans,
          w - x - pad,
        );
      g.fillStyle = poster && !colored ? "#335055" : "#96b5af";
      g.fillRect(pad, y + step - 4, w - 2 * pad, 2);
    });
    line(card.detail, pad, h * 0.85, 44, fg, sans);
  } else if (card.key === "top" && mainPhoto) {
    const singleDigit = card.figure.length === 1;
    line(
      card.figure,
      singleDigit ? w * 0.53 : pad,
      h * 0.595,
      Math.min(h * 0.57, 1100),
      accent,
      display,
      singleDigit ? w * 0.42 : w - 2 * pad,
    );
    picture(mainPhoto, -w * 0.025, h * 0.295, w * 0.87, h * 0.421);
    line(rows[0] ?? "", pad, h * 0.748, 116);
    line(card.detail, pad, h * 0.835, 59, accent, sans);
  } else if (mainPhoto && photoName) {
    hero(mainPhoto, card.figure);
    line(photoName, pad, h * 0.7, 34, fg, sans);
    if (rows.length) line(rows.join(" · "), pad, h * 0.75, 42, fg);
    if (card.monthlyDays && (calendar || card.key === "season"))
      seasonChart(card.monthlyDays, h * 0.8, h * 0.042);
    line(
      card.key === "places"
        ? card.figure + " places · " + card.detail
        : card.figure + " " + card.detail,
      pad,
      h * 0.867,
      53,
      fg,
      sans,
    );
  } else if (feather) {
    const x = pad,
      y = h * 0.19,
      pw = w - pad * 2,
      ph = h * 0.31;
    picture(feather, x, y, pw, ph);
    const caption = card.featherSpecies + " · feather photograph";
    line(caption, pad, h * 0.53, Math.min(34, h * 0.026), fg, sans);
    const hasChart = Boolean(
      card.monthlyDays && (card.key === "season" || calendar),
    );
    line(card.figure, pad, h * 0.69, Math.min(h * 0.174, 300), accent, display);
    if (rows.length) line(rows.join(" · "), pad, h * 0.74, 42, fg, display);
    if (hasChart && card.monthlyDays)
      seasonChart(card.monthlyDays, h * 0.794, h * 0.046);
    line(card.detail, pad, h * 0.86, 53, fg, sans);
  } else if (card.rows?.length && !card.figure) {
    const gap = Math.min(h * 0.105, 142),
      base = top + (h - (bottom - top)) * 0.29 + gap;
    card.rows.forEach((row, i) => {
      line(
        String(i + 1).padStart(2, "0"),
        pad,
        base + i * gap,
        44,
        poster ? lime : ink,
        sans,
        100,
      );
      line(row, pad + 100, base + i * gap, 70, fg, display, w - 2 * pad - 100);
      g.fillStyle = poster ? "#335055" : "#b7cdc9";
      g.fillRect(pad, base + i * gap + 19, w - 2 * pad, 2);
    });
    line(card.detail, pad, bottom, 36, accent, sans);
  } else {
    line(card.figure, pad, h * 0.53, Math.min(h * 0.42, 880), accent, display);
    const rows = card.rows ?? [],
      base = h * 0.58;
    rows
      .slice(0, 4)
      .forEach((row, i) =>
        line(row, pad, base + i * h * 0.06, 60, fg, display),
      );
    if ((calendar || card.key === "season") && card.monthlyDays) {
      seasonChart(card.monthlyDays, h * 0.79, h * 0.095);
      line(card.detail, pad, h * 0.86, 48, fg, sans);
    } else
      line(card.detail, pad, rows.length ? bottom : h * 0.64, 64, fg, sans);
  }
  drawAppQR(g, pad, footerY, codeSize);
  const footerX = pad + codeSize + 28,
    footerWidth = w - pad - footerX;
  const footerScale = closing ? Math.min(1.28, codeSize / 165) : 1;
  const middle = footerY + codeSize / 2;
  line(
    "My Bird Year Wrapped · " + (card.periodLabel ?? year),
    footerX,
    middle - 36 * footerScale,
    27 * footerScale,
    fg,
    sans,
    footerWidth,
  );
  line(
    "Make your own recap",
    footerX,
    middle + 16 * footerScale,
    50 * footerScale,
    fg,
    display,
    footerWidth,
  );
  line(
    appAddressLabel,
    footerX,
    middle + 52 * footerScale,
    36 * footerScale,
    fg,
    sans,
    footerWidth,
  );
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
