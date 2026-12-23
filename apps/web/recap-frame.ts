import { appAddressLabel } from "../../packages/core/app-address";
import {
  isClosingCard,
  type Card,
  type Format,
  type Style,
} from "../../packages/core/stories";
import { drawAppQR, qrSize } from "./recap-qr";
import type { CardComposition, DrawText } from "./render";

// All renderers use the same safe area. Only the closing portrait needs
// space for a scan target. Measure the period before allocating the body.
export function recapFrame(
  g: CanvasRenderingContext2D,
  card: Card,
  year: number,
  style: Style,
  format: Format,
  composition: CardComposition,
  text: DrawText,
  ink: string,
  display: string,
  reserveCredit = false,
) {
  const story = format === "Story",
    square = format === "Square";
  const water = style === "Watercolour",
    leafy = style === "Leafy Journal";
  const closing = isClosingCard(card);
  const pad = story ? 94 : 74;
  const start = story ? 224 : square ? 54 : 68;
  // Allow for a bottom reply bar without shifting the composition sideways.
  const end = g.canvas.height - (story ? 300 : square ? 78 : 88);
  const color = water ? "#245945" : ink;
  const sans = '700 SIZEpx "DM Sans"';
  const period = card.periodLabel ?? String(year);
  const yearInHeadline =
    !card.layout &&
    (card.key === "cover" || card.key === "thanks") &&
    period === String(year);
  const meta = [card.sample && "Sample recap", !yearInHeadline && period]
    .filter(Boolean)
    .join(" · ");
  const center = water || (closing && card.key === "keepsake");
  const left = center ? 140 : pad;
  const width = g.canvas.width - 2 * left;
  const metaHeight = meta
    ? text(meta, left, start, 36, width, color, sans, 2, false).height
    : 0;
  const top = start + (meta ? metaHeight + (story ? 36 : 24) : 0);
  const size = closing ? qrSize(story ? 242 : square ? 188 : 212) : 0;
  const bottom =
    end -
    (closing ? size + (story ? 76 : 56) : story ? 98 : 83) -
    (reserveCredit ? 50 : 0) -
    42 * (composition.credits?.length ?? 0);

  function finish() {
    // The full-bleed scene and painted paper must be in place before the type.
    g.save();
    g.letterSpacing = "0px";
    if (meta)
      text(
        meta,
        left,
        start,
        36,
        width,
        color,
        sans,
        2,
        true,
        Infinity,
        center ? "center" : "left",
      );
    composition.credits?.forEach((credit, i) => {
      const inset = water || leafy ? 124 : pad;
      text(
        "Photo © " + credit,
        inset,
        bottom + 12 + (composition.album ? 50 : 0) + i * 42,
        32,
        g.canvas.width - 2 * inset,
        color,
        sans,
        1,
        true,
        39,
        "center",
      );
    });
    if (composition.album) {
      const inset = water || leafy ? 124 : pad;
      text(
        "birdalbum.com · huashu-bird-sticker · CC BY 4.0",
        inset,
        bottom + 12,
        34,
        g.canvas.width - 2 * inset,
        color,
        sans,
        1,
        true,
        40,
        "center",
      );
    }
    if (!closing) {
      const addressPad = water || leafy ? 140 : pad;
      text(
        appAddressLabel,
        addressPad,
        end - 40,
        40,
        g.canvas.width - 2 * addressPad,
        color,
        sans,
        1,
        true,
        40,
        "center",
      );
    } else {
      const x = water ? 140 : pad;
      const qr = { x, y: end - size, width: size, height: size };
      composition.qr = qr;
      const ruleY = qr.y - (story ? 38 : 26);
      g.fillStyle = color;
      g.globalAlpha = style === "High Contrast" ? 1 : 0.45;
      g.fillRect(
        x,
        ruleY,
        g.canvas.width - 2 * x,
        style === "High Contrast" ? 7 : 2,
      );
      g.globalAlpha = 1;
      drawAppQR(g, x, qr.y, size);
      const copyX = x + size + 34,
        copyW = g.canvas.width - copyX - x;
      const addressFont = water
        ? 'italic 400 SIZEpx "Instrument Serif"'
        : display;
      const invite = "Make your own bird recap";
      const inviteH = text(
        invite,
        copyX,
        0,
        44,
        copyW,
        color,
        sans,
        1,
        false,
      ).height;
      const addressH = text(
        appAddressLabel,
        copyX,
        0,
        78,
        copyW,
        color,
        addressFont,
        1,
        false,
      ).height;
      const gap = story ? 25 : 18;
      const y = qr.y + (size - inviteH - addressH - gap) / 2;
      text(invite, copyX, y, 44, copyW, color, sans, 1);
      text(
        appAddressLabel,
        copyX,
        y + inviteH + gap,
        78,
        copyW,
        style === "Air Mail" ? "#a02b18" : color,
        addressFont,
        1,
      );
    }
    g.restore();
    return composition;
  }
  return { top, bottom, finish };
}
export type RecapFrame = ReturnType<typeof recapFrame>;
