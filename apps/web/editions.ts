import { sitePath } from "../../packages/core/app-address";
import type { Card, Style } from "../../packages/core/stories";
import type { Box } from "./render";

const script = '700 SIZEpx "Caveat"';
const serif = 'italic 400 SIZEpx "DM Serif Display"';
const block = '400 SIZEpx "Archivo Black"';
const typewriter = '400 SIZEpx "Special Elite"';
const sans = '700 SIZEpx "DM Sans"';

export function edition(style: Style) {
  switch (style) {
    case "Air Mail":
      return {
        paper: "air-mail",
        ink: "#092845",
        accent: "#092845",
        line: "#af3825",
        title: script,
        display: serif,
        body: typewriter,
        caption: sans,
      };
    case "High Contrast":
      return {
        paper: "",
        ink: "#050501",
        accent: "#050501",
        line: "#050501",
        title: block,
        display: block,
        body: sans,
        caption: sans,
      };
    case "In the Wild":
      return {
        paper: "wild",
        ink: "#fff9e6",
        accent: "#fff9e6",
        line: "#eec268",
        title: serif,
        display: serif,
        body: '400 SIZEpx "DM Serif Display"',
        caption: serif,
      };
    case "Instant Print":
      return {
        paper: "instant",
        ink: "#2b201a",
        accent: "#862c10",
        line: "#796248",
        title: script,
        display: script,
        body: sans,
        caption: script,
      };
  }
}
export type Stock = {
  paper?: HTMLImageElement;
  landscape?: HTMLImageElement;
  sample?: HTMLImageElement;
};
export function styleThumbnail(style: Style) {
  return sitePath(
    "/art/styles/preview-" + style.toLowerCase().replaceAll(" ", "-") + ".webp",
  );
}

export function stockPaths(style: Style, sampleCover: boolean) {
  const file = edition(style)?.paper;
  const image = (name: string) => sitePath("/art/styles/" + name + ".webp");
  return [
    file && image(file),
    style === "Air Mail" && image("outback"),
    sampleCover &&
      (style === "In the Wild" || style === "Instant Print") &&
      image("sample-wren"),
  ];
}

export async function stockFor(
  style: Style,
  card: Card,
  personal: boolean,
  load: (url: string) => Promise<HTMLImageElement>,
): Promise<Stock> {
  const sampleCover =
    !personal &&
    !!card.sample &&
    card.layout === "summary" &&
    card.photoSpecies === "Splendid Fairywren";
  const [paper, landscape, sample] = await Promise.all(
    stockPaths(style, sampleCover).map((path) =>
      path ? load(path).catch(() => undefined) : undefined,
    ),
  );
  return { paper, landscape, sample };
}
type Ctx = CanvasRenderingContext2D;
export function layPaper(
  g: Ctx,
  style: Style,
  stock: Stock,
  photo?: HTMLImageElement,
) {
  const { width: w, height: h } = g.canvas;
  if (style === "High Contrast") {
    g.fillStyle = "#ffeb00";
    g.fillRect(0, 0, w, h);
  } else if (style === "In the Wild") {
    g.fillStyle = "#19200b";
    g.fillRect(0, 0, w, h);
    const img = photo ?? stock.paper;
    if (img) {
      g.save();
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight),
        sw = w / s,
        sh = h / s;
      g.drawImage(
        img,
        (img.naturalWidth - sw) / 2,
        (img.naturalHeight - sh) / 2,
        sw,
        sh,
        0,
        0,
        w,
        h,
      );
      g.fillStyle = photo ? "rgba(7,17,8,.78)" : "rgba(10,18,5,.64)";
      g.fillRect(0, 0, w, h);
      g.restore();
    }
  } else if (stock.paper) g.drawImage(stock.paper, 0, 0, w, h);
}

// The sample scene has a known focal area. Only the background can bleed.
// A real photo has no inferred focal point, so fit its entire frame instead.
export function sampleScene(g: Ctx, img: HTMLImageElement, slot: Box) {
  const s = Math.min(slot.width / 398, slot.height / 557);
  const x = slot.x + (slot.width - 398 * s) / 2,
    y = slot.y + (slot.height - 557 * s) / 2;
  const dx = x - 455 * s,
    dy = y - 518 * s;
  const { width: w, height: h } = g.canvas;
  g.save();
  g.drawImage(img, dx, dy, 941 * s, 1672 * s);
  // Extend the outermost strips of defocused foliage to the paper edge.
  if (dx > 0) g.drawImage(img, 0, 0, 2, 1672, 0, dy, dx + 1, 1672 * s);
  if (dx + 941 * s < w)
    g.drawImage(
      img,
      939,
      0,
      2,
      1672,
      dx + 941 * s - 1,
      dy,
      w - dx - 941 * s + 1,
      1672 * s,
    );
  if (dy > 0) g.drawImage(img, 0, 0, 941, 2, 0, 0, w, dy + 1);
  if (dy + 1672 * s < h)
    g.drawImage(
      img,
      0,
      1670,
      941,
      2,
      0,
      dy + 1672 * s - 1,
      w,
      h - dy - 1672 * s + 1,
    );
  const shade = g.createLinearGradient(0, 0, 0, h);
  const above = y / h,
    below = (y + 557 * s) / h;
  shade.addColorStop(0, "rgba(5,12,1,.25)");
  shade.addColorStop(above * 0.83, "rgba(5,12,1,.6)");
  shade.addColorStop(above + 0.04, "transparent");
  shade.addColorStop(below - 0.02, "transparent");
  shade.addColorStop(below + 0.065, "rgba(5,12,1,.65)");
  shade.addColorStop(1, "rgba(5,12,1,.44)");
  const side = g.createLinearGradient(0, 0, x, 0);
  side.addColorStop(0, "rgba(5,12,1,.43)");
  side.addColorStop(0.94, "rgba(5,12,1,.37)");
  side.addColorStop(1, "transparent");
  g.fillStyle = side;
  g.fillRect(0, 0, w, h);
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
  g.restore();
  return { x, y, width: 398 * s, height: 557 * s };
}

export function stamp(g: Ctx, stock: Stock, b: Box) {
  const { x, y, width: w, height: h } = b;
  g.save();
  g.beginPath();
  const edge = (x: number, y: number, w: number, h: number) => {
    const count = Math.ceil(Math.hypot(w, h) / 33),
      angle = Math.atan2(h, w);
    g.lineTo(x, y);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      g.arc(x + t * w, y + t * h, 8, angle + Math.PI, angle, true);
    }
    g.lineTo(x + w, y + h);
  };
  g.moveTo(x, y);
  edge(x, y, w, 0);
  edge(x + w, y, 0, h);
  edge(x + w, y + h, -w, 0);
  edge(x, y + h, 0, -h);
  g.closePath();
  g.fillStyle = "#fffaea";
  g.shadowBlur = 16;
  g.shadowOffsetY = 8;
  g.shadowColor = "#56311166";
  g.fill();
  g.shadowColor = "transparent";
  if (stock.landscape)
    g.drawImage(stock.landscape, x + 23, y + 23, w - 46, h - 46);
  g.fillStyle = "rgba(224,246,244,.58)";
  g.fillRect(x + 23, y + 23, w - 46, h - 46);
  g.restore();
}

export function instantFrame(g: Ctx, b: Box, lip: number) {
  g.save();
  const { x, y, width: w, height: h } = b;
  g.translate(x + w / 2, y + h / 2);
  g.rotate(-0.054);
  g.fillStyle = "#fffef7";
  g.shadowColor = "#402d2380";
  g.shadowBlur = 19;
  g.shadowOffsetY = 12;
  g.fillRect(-w / 2 - 22, -h / 2 - 22, w + 44, h + 44 + lip);
  g.shadowColor = "transparent";
  g.fillStyle = "#8eafcd";
  g.rotate(-0.075);
  g.fillRect(-w * 0.185, -h / 2 - 50, w * 0.37, 53);
  g.restore();
}
