import {
  formats,
  type Card,
  type Format,
  type Style,
} from "../../packages/core/stories.ts";

const ink = "#091D25",
  teal = "#35C8BB",
  paper = "#FFFFFF",
  sea = "#EAF5F3",
  lime = "#B4D67B",
  coral = "#E58B73";
const artPaths = {
  galah: "/art/galah.webp",
  raven: "/art/raven.webp",
  plate: "/art/fairywren-plate.webp",
};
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
  const [w, h] = formats[format];
  const journal = style === "Field Journal",
    poster = style === "Poster",
    calendar = style === "Calendar";
  const display = journal
    ? 'italic 400 SIZEpx "Instrument Serif"'
    : '800 SIZEpx "Barlow Condensed"';
  const sans = '700 SIZEpx "DM Sans"';
  const artKey = card.art === "galah" && journal ? "plate" : card.art;
  const [art] = await Promise.all([
    artKey ? loadArt(artPaths[artKey]) : null,
    document.fonts.load(display.replace("SIZE", "100")),
    document.fonts.load(sans.replace("SIZE", "100")),
  ]);
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d")!;
  const colored = poster && ["checklists", "lifers", "days"].includes(card.key);
  const fg = poster && !colored ? paper : ink,
    accent = poster && !colored ? teal : ink,
    pad = 74;
  g.fillStyle = colored
    ? ({ checklists: teal, lifers: lime, days: coral }[card.key] ?? teal)
    : poster
      ? ink
      : journal
        ? paper
        : sea;
  g.fillRect(0, 0, w, h);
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
  if (card.key === "cover" || card.key === "thanks") {
    if (card.key === "cover")
      line(String(year), pad, h * 0.46, 760, accent, display);
    if (calendar && card.monthlyDays) {
      seasonChart(card.monthlyDays, h * 0.69, h * 0.16);
    } else if (art) picture(art, 0, h * 0.2, w, h * 0.57);
    line(card.detail, pad, bottom - 30, 55, fg, display);
  } else if (card.key === "top" && art) {
    line(card.figure, pad, h * 0.58, Math.min(1220, h * 0.61), accent, display);
    picture(art, -80, h * 0.29, w + 160, h * 0.47);
    g.fillStyle = coral;
    g.fillRect(pad - 24, bottom - 155, 8, 145);
    line(card.rows?.[0] ?? "", pad, bottom - 90, 126);
    line(card.detail, pad, bottom - 12, 61, accent, sans);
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
  g.fillStyle = colored ? ink : poster ? coral : teal;
  g.fillRect(pad, h * 0.905, 64, 6);
  line(
    "My Bird Year Wrapped  ·  " + (card.periodLabel ?? year),
    pad,
    h * 0.945,
    38,
    fg,
    sans,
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
