import type { ExportStyle as Style } from "./render";
import type { Art, Box, CardComposition, DrawText } from "./render";

// The print, its mount and its caption rotate together. Leave every pixel
// of the original photograph in view, including long tails and wingtips.
const mounts: Record<
  Style,
  { paper: string; ink: string; tape: string; angle: number }
> = {
  Cinematic: {
    paper: "#fcf8ef",
    ink: "#071d25",
    tape: "transparent",
    angle: 0.052,
  },
  "Field Journal": {
    paper: "#fffef9",
    ink: "#122d34",
    tape: "#93b7cf",
    angle: -0.052,
  },
  "Leafy Journal": {
    paper: "#fffef8",
    ink: "#263f32",
    tape: "#a8bd91",
    angle: 0.045,
  },
  Watercolour: {
    paper: "#fffdf4",
    ink: "#214935",
    tape: "#95b9ac",
    angle: -0.047,
  },
  Poster: { paper: "#fafffe", ink: "#091d25", tape: "#35c8bb", angle: -0.044 },
  Calendar: { paper: "#ffffff", ink: "#064b48", tape: "#62bdb4", angle: 0.025 },
  "Air Mail": {
    paper: "#fff9e8",
    ink: "#092845",
    tape: "#b74332",
    angle: 0.046,
  },
  "High Contrast": { paper: "#fff", ink: "#050501", tape: "#050501", angle: 0 },
  "In the Wild": {
    paper: "#fff9e9",
    ink: "#272c14",
    tape: "#eac576",
    angle: 0.04,
  },
  "Instant Print": {
    paper: "#fffef7",
    ink: "#2b201a",
    tape: "#8eafcd",
    angle: -0.054,
  },
};

export function photoPrint(
  g: CanvasRenderingContext2D,
  style: Style,
  photo: Art,
  slot: Box,
  name: string,
  text: DrawText,
  composition: CardComposition,
) {
  const { paper, ink, tape, angle } = mounts[style];
  const { image } = photo;
  const src = photo.bounds ?? {
    x: 0,
    y: 0,
    width: image.naturalWidth,
    height: image.naturalHeight,
  };
  const compact = Math.min(slot.width, slot.height) < 200;
  const edge = Math.min(22, Math.min(slot.width, slot.height) * 0.052);
  const tapeH = edge * 1.05;
  // Reserve the rotation's horizontal and vertical overhangs before fitting.
  const turn = Math.abs(Math.sin(angle));
  const maxW =
    slot.width - turn * Math.min(slot.height, slot.width * 1.7) - 2 * edge;
  const maxH =
    slot.height -
    turn * Math.min(slot.width, slot.height * 2.2) -
    2 * edge -
    tapeH;
  const font =
    style === "Cinematic"
      ? 'italic 400 SIZEpx "Instrument Serif"'
      : style === "High Contrast"
        ? '700 SIZEpx "DM Sans"'
        : '700 SIZEpx "Caveat"';
  const size = style === "High Contrast" ? 39 : 52;
  const gap = Math.min(16, edge * 0.85);
  const maxLip = Math.min(100, maxH * 0.31);
  const fit = (width: number) =>
    text(name, 0, 0, size, width, ink, font, 2, false, maxLip, "center");
  const labelWidth = Math.min(
    maxW,
    Math.max(maxW * 0.48, ((maxH - maxLip) * src.width) / src.height),
  );
  const measured = name ? fit(labelWidth) : undefined;
  const lip = measured ? measured.height + gap : edge * (compact ? 0.55 : 0.95);
  const scale = Math.min(maxW / src.width, (maxH - lip) / src.height);
  const width = src.width * scale,
    height = src.height * scale;
  const span = measured
    ? Math.max(width, Math.min(maxW, measured.width + 6))
    : width;
  const w = span + 2 * edge,
    h = height + lip + 2 * edge;
  const cx = slot.x + slot.width / 2,
    cy = slot.y + slot.height / 2 + tapeH / 2;
  // Extreme panoramas or narrow crops can leave extra room on one axis.
  const k = Math.min(
    1,
    slot.width / (w + turn * (h + 2 * tapeH)),
    slot.height / (h + tapeH + turn * w),
  );
  const x = cx - w / 2,
    y = cy - h / 2;
  g.save();
  g.translate(cx, cy);
  g.rotate(angle);
  g.scale(k, k);
  g.translate(-cx, -cy);
  g.save();
  g.shadowColor = "#1a231e4d";
  g.shadowBlur = edge * 0.9;
  g.shadowOffsetY = edge * 0.47;
  g.fillStyle = paper;
  g.fillRect(x, y, w, h);
  g.restore();
  if (style === "High Contrast") {
    g.lineWidth = Math.min(6, edge * 0.6);
    g.strokeStyle = ink;
    const half = g.lineWidth / 2;
    g.strokeRect(x + half, y + half, w - 2 * half, h - 2 * half);
  }
  g.drawImage(
    image,
    src.x,
    src.y,
    src.width,
    src.height,
    cx - width / 2,
    y + edge,
    width,
    height,
  );
  g.fillStyle = tape;
  g.globalAlpha = style === "High Contrast" ? 1 : 0.92;
  g.fillRect(cx - w * 0.17, y - tapeH, w * 0.34, tapeH + edge * 0.94);
  g.globalAlpha = 1;
  if (name) {
    // The lettering belongs to the print, so do not count it a second
    // time as separate page text overlapping the artwork.
    text(
      name,
      cx - labelWidth / 2,
      y + edge + height + gap,
      size,
      labelWidth,
      ink,
      font,
      2,
      true,
      maxLip,
      "center",
      true,
    );
  }
  g.restore();
  const outer = {
    x: cx - (k * (w + turn * (h + 2 * tapeH))) / 2,
    y: cy - k * ((h + turn * w) / 2 + tapeH),
    width: k * (w + turn * (h + 2 * tapeH)),
    height: k * (h + tapeH + turn * w),
  };
  composition.artwork.push(outer);
  return outer;
}
