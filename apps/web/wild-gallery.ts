// The Wild Gallery typography and palette, drawn at export resolution.
import type { Card } from "../../packages/core/stories";
import type { Art, Box, DrawText } from "./render";
import type { RecapFrame } from "./recap-frame";
import { months } from "../../packages/core/recap";

const aqua = "#23ebd6",
  ink = "#071d25";
const bold = '700 SIZEpx "DM Sans"',
  italic = 'italic 400 SIZEpx "Instrument Serif"';

export function cinematicCard(
  g: CanvasRenderingContext2D,
  card: Card,
  frame: RecapFrame,
  text: DrawText,
  picture: (a: Art, b: Box, name?: string) => Box,
  subject: Art | null,
  rows: (Art | null)[],
) {
  const { width: w, height: h } = g.canvas;
  const story = h > w * 1.5;
  const { top, bottom } = frame,
    height = bottom - top;
  const left = story ? 94 : 74,
    width = w - 2 * left;
  g.fillStyle = aqua;
  g.fillRect(0, 0, w, h);
  function line(
    value: string,
    x: number,
    y: number,
    maxWidth: number,
    maxHeight: number,
    size: number,
    font = bold,
    tracking = -0.04,
    center = false,
    lines = 1,
  ) {
    g.letterSpacing = tracking * size + "px";
    const box = text(
      value,
      x,
      y,
      size,
      maxWidth,
      ink,
      font,
      lines,
      true,
      maxHeight,
      center ? "center" : "left",
    );
    g.letterSpacing = "0px";
    return box;
  }
  function stats(y: number, space: number) {
    const items = card.stats ?? [];
    const step = width / items.length;
    items.forEach(({ label, value }, i) => {
      const x = left + i * step;
      if (i) {
        g.fillStyle = ink;
        g.fillRect(x, y + 4, 2, space * 0.84);
      }
      line(value, x + 8, y, step - 16, space * 0.49, 68, bold, -0.045, true);
      line(
        label,
        x + 4,
        y + space * 0.58,
        step - 8,
        space * 0.32,
        36,
        bold,
        -0.02,
        true,
      );
    });
  }
  const title = line(
    card.title,
    left,
    top,
    width,
    height * 0.12,
    story ? 90 : 78,
    bold,
    -0.055,
  );
  const start = title.y + title.height + height * 0.04;
  const end = bottom - (card.caption ? 58 : 0);
  const body = end - start;
  const foot = card.stats?.length ? Math.min(148, body * 0.18) : 0;
  const artEnd = end - foot;
  if (card.caption)
    line(card.caption, left, end + 9, width, 40, 38, bold, -0.015);
  if (foot) stats(artEnd + 4, foot - 4);
  if (card.layout === "summary") {
    const area = artEnd - start;
    const col = story ? width : width * 0.45;
    const number = line(
      card.figure,
      left,
      start,
      col,
      area * (story ? 0.27 : 0.48),
      story ? 380 : 285,
      bold,
      -0.082,
    );
    line(
      card.detail,
      left,
      number.y + number.height + 20,
      col,
      area * (story ? 0.13 : 0.22),
      story ? 158 : 130,
      italic,
      -0.02,
    );
    if (subject) {
      const y = story ? start + area * 0.46 : start;
      const x = story ? left : left + col;
      const name = card.photoSpecies ?? "";
      picture(
        subject,
        {
          x,
          y,
          width: w - left - x,
          height: artEnd - y - (subject.framed ? 18 : 74),
        },
        name,
      );
      if (!subject.framed)
        line(name, x, artEnd - 62, w - left - x, 46, 48, italic, 0, true);
    }
  } else if (rows.length) {
    let y = start;
    if (card.figure) {
      const number = line(
        card.figure,
        left,
        y,
        width,
        body * 0.14,
        story ? 152 : 118,
        bold,
        -0.06,
      );
      y += number.height + 22;
    }
    if (card.detail)
      y +=
        line(card.detail, left, y, width, body * 0.07, 45, italic, 0).height +
        22;
    const step = (end - y) / rows.length;
    rows.forEach((art, i) => {
      const row = card.rows![i],
        [name, score] = row.split(" · ");
      const at = y + i * step;
      if (i) {
        g.fillStyle = "#071d2540";
        g.fillRect(left, at, width, 2);
      }
      if (art)
        picture(
          art.framed && art.sample ? { ...art, framed: false } : art,
          { x: left, y: at + 9, width: width * 0.32, height: step - 18 },
          "",
        );
      const x = left + width * 0.35;
      const max = width * (score ? 0.45 : 0.64);
      const box = text(
        name,
        x,
        0,
        story ? 68 : 58,
        max,
        ink,
        italic,
        2,
        false,
        step * 0.7,
      );
      line(
        name,
        x,
        at + (step - box.height) / 2,
        max,
        step * 0.7,
        story ? 68 : 58,
        italic,
        0,
        false,
        2,
      );
      if (score)
        line(
          score,
          left + width * 0.815,
          at + step * 0.36,
          width * 0.185,
          step * 0.29,
          44,
          bold,
          -0.03,
          true,
        );
    });
  } else {
    const isName = card.figure === card.photoSpecies;
    const value = card.figure.replace(/^My (\d+th) species$/, "$1");
    const figure = line(
      value,
      left,
      start,
      width,
      (artEnd - start) * 0.26,
      isName ? 106 : story ? 230 : 174,
      isName ? italic : bold,
      isName ? -0.012 : -0.065,
      false,
      isName ? 2 : 1,
    );
    let y = start + figure.height + 24;
    if (card.detail)
      y +=
        line(
          card.detail,
          left,
          y,
          width,
          (artEnd - start) * 0.13,
          card.detail === "birding days" ? 114 : 66,
          italic,
          0,
        ).height + 22;
    if (card.layout === "calendar" && card.monthlyDays) {
      const values = card.monthlyDays,
        peak = Math.max(1, ...values),
        step = width / 12;
      const base = artEnd - 80;
      values.forEach((value, i) => {
        const x = left + i * step,
          bar = ((base - y - 60) * value) / peak;
        g.fillStyle = "#07483f";
        g.fillRect(x + step * 0.1, base - bar, step * 0.8, bar);
        line(String(value), x, base - bar - 46, step, 36, 34, bold, 0, true);
        line(months[i], x, base + 16, step, 36, 32, bold, 0, true);
      });
    } else if (subject) {
      const name =
        card.photoSpecies ??
        (card.featherSpecies ? card.featherSpecies + " feather" : "");
      const caption = !isName && !subject.framed && name;
      picture(
        subject,
        { x: left, y, width, height: artEnd - y - (caption ? 86 : 12) },
        name,
      );
      if (caption)
        line(caption, left, artEnd - 72, width, 58, 58, italic, 0, true);
    }
  }
  return frame.finish();
}

// Ease the finished artwork into place at the start of each video card.
export function revealFrame(
  g: CanvasRenderingContext2D,
  print: HTMLCanvasElement,
  t: number,
) {
  const { width, height } = g.canvas;
  const remaining = (1 - t) ** 3;
  g.save();
  g.fillStyle = aqua;
  g.fillRect(0, 0, width, height);
  g.globalAlpha = 1 - remaining * 0.78;
  g.drawImage(print, 0, remaining * height * 0.055, width, height);
  g.restore();
}
