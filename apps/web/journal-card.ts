import {
  edition,
  instantFrame,
  sampleScene,
  stamp,
  type Stock,
} from "./editions";
import { birdArtwork } from "../../packages/core/photos";
import type { Art, Box, CardComposition, DrawText } from "./render";
import type { Card, Format, Style } from "../../packages/core/stories";
import { months } from "../../packages/core/recap";
import { sprigs, underlay, type Foliage } from "./botanical";
import type { RecapFrame } from "./recap-frame";

export function journalCard(
  g: CanvasRenderingContext2D,
  c: Card,
  year: number,
  theme: Style,
  format: Format,
  composition: CardComposition,
  text: DrawText,
  picture: (art: Art, slot: Box, name?: string) => Box,
  art: Art | null,
  photos: (Art | null)[],
  plants: Foliage | null,
  personal: boolean,
  stock: Stock,
  frame: RecapFrame,
) {
  const spec = edition(theme),
    air = theme === "Air Mail",
    instant = theme === "Instant Print",
    wild = theme === "In the Wild",
    contrast = theme === "High Contrast";
  const water = theme === "Watercolour",
    journal = theme.includes("Journal"),
    tall = format === "Story",
    square = format === "Square",
    poster = theme === "Poster",
    grid = c.layout === "calendar",
    dark = poster && !grid,
    ink = "#091D25",
    fg = spec?.ink ?? (water ? "#173c33" : dark ? "#fff" : ink),
    accent = spec?.accent ?? (dark ? "#35C8BB" : fg),
    green = water ? "#245945" : fg;
  const serif = '400 SIZEpx "Fraunces"',
    script = 'italic 400 SIZEpx "Instrument Serif"',
    bold = '800 SIZEpx "Barlow Condensed"',
    sans = spec?.body ?? '700 SIZEpx "DM Sans"',
    caption = spec?.caption ?? 'italic 500 SIZEpx "DM Sans"',
    display = spec?.display ?? (water ? serif : journal ? script : bold);
  const { top, bottom } = frame;
  const p = tall ? 94 : 74,
    w = 1080 - 2 * p,
    h = bottom - top;
  const y = (n: number) => top + n * h;
  const line = (at: number, x = p, width = w) => {
    g.fillStyle =
      spec?.line ??
      (water ? "#789481" : dark ? "#466168" : poster ? "#a16050" : "#96b5af");
    g.fillRect(
      x,
      at,
      width,
      contrast ? (c.layout === "gallery" ? 3 : 10) : wild ? 3 : 2,
    );
  };
  function label(
    t: string,
    x: number,
    cy: number,
    width: number,
    height: number,
    size: number,
    font = display,
    color = fg,
    align: "left" | "center" | "right" = "center",
    lines = 1,
  ) {
    const m = text(
      t,
      x,
      0,
      size,
      width,
      color,
      font,
      lines,
      false,
      height,
      align,
    );
    return text(
      t,
      x,
      cy - m.height / 2,
      size,
      width,
      color,
      font,
      lines,
      true,
      height,
      align,
    );
  }
  function center(
    t: string,
    cy: number,
    height: number,
    size: number,
    font = display,
    color = fg,
    lines = 1,
  ) {
    return label(t, p, cy, w, height, size, font, color, "center", lines);
  }
  function subject(
    a: Art | null,
    x: number,
    yy: number,
    width: number,
    height: number,
    name: string,
    rotate = 0,
  ) {
    if (a?.framed) {
      picture(a, { x, y: yy, width, height }, name);
      return;
    }
    const nameHeight = Math.min(height * 0.38, tall ? 108 : 94),
      size = tall ? 43 : 40,
      cap = text(
        name,
        x,
        0,
        size,
        width,
        fg,
        caption,
        2,
        false,
        nameHeight,
        "center",
      );
    const area = height - (name ? cap.height + 18 : 0);
    if (a) {
      let box: Box;
      if (rotate && !a.local) {
        const source = a.bounds ?? {
            x: 0,
            y: 0,
            width: a.image.naturalWidth,
            height: a.image.naturalHeight,
          },
          cos = Math.abs(Math.cos(rotate)),
          sin = Math.abs(Math.sin(rotate));
        const bw = source.width * cos + source.height * sin,
          bh = source.height * cos + source.width * sin,
          k = Math.min(width / bw, area / bh);
        g.save();
        g.translate(x + width / 2, yy + area / 2);
        g.rotate(rotate);
        if (dark) {
          g.shadowColor = "#d7ece9b8";
          g.shadowBlur = 12;
        }
        g.drawImage(
          a.image,
          source.x,
          source.y,
          source.width,
          source.height,
          (-source.width * k) / 2,
          (-source.height * k) / 2,
          source.width * k,
          source.height * k,
        );
        g.restore();
        box = {
          x: x + (width - bw * k) / 2,
          y: yy + (area - bh * k) / 2,
          width: bw * k,
          height: bh * k,
        };
        composition.artwork.push(box);
      } else if (!a.local && (air || instant) && c.layout === "portrait") {
        const inset = instant ? 42 : 30;
        const frameH = area - 2 * inset,
          frameW = Math.min(width * 0.83, frameH * 1.46);
        const frame = {
          x: x + (width - frameW) / 2,
          y: yy + inset,
          width: frameW,
          height: frameH,
        };
        if (air)
          stamp(g, stock, {
            x: frame.x - 25,
            y: frame.y - 25,
            width: frame.width + 50,
            height: frame.height + 50,
          });
        else instantFrame(g, frame, 0);
        box = picture(a, frame);
      } else box = picture(a, { x, y: yy, width, height: area });
      if (name) {
        const l = text(
          name,
          x,
          !a.local && (air || instant) && c.layout === "portrait"
            ? yy + area + 18
            : box.y + box.height + 18,
          size,
          width,
          fg,
          caption,
          2,
          true,
          nameHeight,
          "center",
        );
        composition.captions.push({ subject: box, label: l });
      }
    } else if (name)
      label(
        name,
        x,
        yy + height / 2,
        width,
        height * 0.75,
        76,
        journal || water ? script : bold,
        fg,
        "center",
        3,
      );
  }
  if (water && plants) {
    sprigs(g, plants, c, format);
    if (!grid && c.layout !== "gallery" && art) {
      const branch = underlay(g, plants),
        cy = y(c.layout === "portrait" ? 0.55 : 0.53),
        d = square ? 0.68 : tall ? 1 : 0.85;
      branch("gum", 42, cy + 40, 433 * d, -15, 0.96);
      branch("silver", 20, cy, 229 * d, 207, 0.82);
      branch("fern", 1030, cy, 349 * d, -24, 0.94);
      branch("gum", 1044, cy + 65, 366 * d, 4, 0.91, true);
    }
  }
  const fullScene =
    wild && stock.sample && c.layout === "summary" && art
      ? sampleScene(g, stock.sample, {
          x: p + w * 0.47,
          y: y(0.108),
          width: w * 0.53,
          height: h * 0.55,
        })
      : null;
  const stacked =
    contrast &&
    tall &&
    c.layout === "summary" &&
    c.title === "My year in birds";
  const closing = c.key === "keepsake" && !c.detail;
  const titleW = water ? 755 : theme === "Leafy Journal" ? w - 87 : w;
  if (!closing) {
    if (water) g.letterSpacing = "4px";
    label(
      water ? c.title.toUpperCase() : stacked ? "My year\nin birds" : c.title,
      water ? (1080 - titleW) / 2 : p,
      y(stacked ? 0.111 : 0.05),
      titleW,
      h * (stacked ? 0.22 : 0.1),
      water ? 44 : stacked ? 184 : spec ? 145 : 112,
      water ? sans : (spec?.title ?? display),
      green,
      water ? "center" : "left",
      stacked ? 2 : 1,
    );
    g.letterSpacing = "0px";
  }
  function stats(values = c.stats ?? []) {
    if (!values.length) return;
    if (air && c.layout === "summary" && !square) {
      const step = 0.302 / values.length;
      values.forEach((stat, i) => {
        const cy = y(0.698 + step * (i + 0.5));
        if (i) {
          g.fillStyle = spec!.line;
          for (let xx = p; xx < p + w; xx += 12)
            g.fillRect(xx, y(0.698 + step * i), 5, 2);
        }
        label(
          stat.value,
          p,
          cy,
          w * 0.32,
          h * step * 0.74,
          115,
          display,
          fg,
          "left",
        );
        label(
          stat.label,
          p + w * 0.34,
          cy,
          w * 0.66,
          h * step * 0.58,
          57,
          sans,
          fg,
          "left",
        );
      });
      return;
    }
    line(y(0.786), water ? 138 : p, water ? 804 : w);
    const width = (w + 36) / values.length;
    // Fit long numeric totals as a group to preserve a common baseline.
    const largeTotals =
      values.every((s) => /^[0-9,]+$/.test(s.value)) &&
      values.some((s) => s.value.length >= 6);
    let numberSize = water ? 107 : 124;
    if (largeTotals) {
      const fits = () => {
        g.font = display.replace("SIZE", String(numberSize));
        return values.every(({ value }) => {
          const m = g.measureText(value);
          return (
            m.actualBoundingBoxLeft + m.actualBoundingBoxRight <= width - 40 &&
            m.actualBoundingBoxAscent + m.actualBoundingBoxDescent <= h * 0.116
          );
        });
      };
      while (numberSize > 34 && !fits()) numberSize--;
    }
    values.forEach((s, i) => {
      const x = p - 18 + width * i + 15;
      label(
        s.value,
        x,
        y(0.88),
        width - 30,
        h * 0.116,
        numberSize,
        display,
        accent,
      );
      label(s.label, x, y(0.972), width - 30, h * 0.048, 42, sans, green);
    });
  }
  function chart(start: number, end: number) {
    const step = w / 12,
      peak = Math.max(1, ...(c.monthlyDays ?? [])),
      base = y(end) - 44;
    (c.monthlyDays ?? []).forEach((n, i) => {
      const bar = ((base - y(start)) * n) / peak,
        x = p + step * i;
      g.fillStyle =
        n === peak
          ? fg
          : wild
            ? "#edce8e"
            : water
              ? "#467252"
              : poster
                ? "#145354"
                : "#137b72";
      g.fillRect(x + step * 0.18, base - bar, step * 0.64, bar);
      label(months[i], x, base + 27, step - 3, 35, 36, sans);
      if (grid) label(String(n), x, base - bar - 30, step - 5, 36, 36, sans);
    });
  }
  const name =
    c.featherSpecies && art?.local
      ? c.featherSpecies
      : c.featherSpecies
        ? c.featherSpecies + " feather"
        : (c.photoSpecies ?? "");
  const milestone =
    c.key === "milestone" && c.layout === "portrait" && !art && name
      ? c.figure.match(/^(My [\d,]+th) species$/)
      : null;
  if (closing) {
    // A full portrait and a sign-off, without the statistic layout.
    if (art)
      subject(art, water ? 202 : p, y(0.015), water ? 676 : w, h * 0.61, "");
    composition.figure = center(
      c.figure,
      y(art ? 0.698 : 0.34),
      h * (art ? 0.113 : 0.36),
      art ? 51 : 126,
      art ? caption : display,
      green,
      art ? 2 : 3,
    );
    label(
      c.title,
      (1080 - titleW) / 2,
      y(art ? 0.89 : 0.71),
      titleW,
      h * 0.19,
      148,
      spec?.title ?? display,
      accent,
      "center",
    );
  } else if (
    wild &&
    personal &&
    art &&
    c.layout === "summary" &&
    art.image.naturalWidth > art.image.naturalHeight
  ) {
    // A landscape upload gets the width of the composition. Its softly shaded
    // full-bleed layer continues behind the copy without cutting off the bird.
    composition.figure = center(
      c.figure + " " + c.detail,
      y(0.209),
      h * 0.133,
      175,
      display,
    );
    subject(art, p, y(0.315), w, h * 0.437, name);
    stats();
  } else if (spec && c.layout === "summary") {
    const has = !!art,
      end = air && !square ? 0.655 : 0.745;
    const pad = air && has ? 36 : 0;
    const left = has ? (instant ? 0.35 : wild ? 0.44 : 0.435) : 1;
    const start = stacked ? 0.246 : instant ? 0.21 : air ? 0.17 : 0.133;
    const rowWidth = w * left - pad;
    const mid = (start + end) / 2;
    if (air && has)
      stamp(g, stock, {
        x: p - 10,
        y: y(0.144),
        width: w + 20,
        height: h * (end - 0.12),
      });
    const figSize = instant ? 475 : contrast ? 405 : 390;
    composition.figure = label(
      c.figure,
      p + pad,
      y(mid - (stacked ? 0.075 : 0.08)),
      rowWidth,
      h * (end - start) * 0.51,
      figSize,
      display,
      accent,
      has ? "left" : "center",
    );
    label(
      c.detail,
      p + pad,
      y(mid + (square ? 0.145 : instant ? 0.105 : air ? 0.092 : 0.142)),
      rowWidth,
      h * (end - start) * (instant ? 0.235 : 0.177),
      138,
      display,
      accent,
      has ? "left" : "center",
      2,
    );
    if (fullScene) {
      composition.artwork.push(fullScene);
      const cap = label(
        name,
        p + w * 0.395,
        y(0.729),
        w * 0.605,
        h * 0.075,
        49,
        caption,
        fg,
        "right",
        2,
      );
      composition.captions.push({ subject: fullScene, label: cap });
    } else if (art && instant && !art.local) {
      const slotW = w * 0.57,
        slotH = h * 0.407;
      const photo = stock.sample
        ? {
            image: stock.sample,
            bounds: { x: 383, y: 479, width: 550, height: 665 },
          }
        : art;
      const size = photo.bounds ?? {
        width: photo.image.naturalWidth,
        height: photo.image.naturalHeight,
      };
      const fit = Math.min(slotW / size.width, slotH / size.height);
      const box = {
        width: size.width * fit,
        height: size.height * fit,
        x: p + w * 0.686 - (size.width * fit) / 2,
        y: y(0.416) - (size.height * fit) / 2,
      };
      const capH = h * 0.089;
      const span = Math.max(box.width, slotW * 0.84);
      instantFrame(
        g,
        { ...box, x: box.x + (box.width - span) / 2, width: span },
        capH,
      );
      g.save();
      g.translate(box.x + box.width / 2, box.y + box.height / 2);
      g.rotate(-0.054);
      g.translate(-box.x - box.width / 2, -box.y - box.height / 2);
      const b = picture(photo, box);
      const captionBox = text(
        name,
        box.x + (box.width - span) / 2,
        box.y + box.height + 13,
        53,
        span,
        fg,
        caption,
        2,
        true,
        capH,
        "center",
      );
      composition.captions.push({ subject: b, label: captionBox });
      g.restore();
    } else if (art) {
      const x = p + w * (left + 0.025);
      subject(
        art,
        x,
        y(start) + (air ? 15 : 0),
        p + w - x - pad,
        h * (end - start) - (air ? 40 : 0),
        name,
      );
    } else if (name) center(name, y(end - 0.015), h * 0.08, 60, caption, fg, 2);
    stats();
  } else if (
    c.layout === "summary" &&
    !art &&
    name &&
    (journal || theme === "Calendar")
  ) {
    const bars = theme === "Calendar" && !!c.monthlyDays;
    // Without an illustration, let the bird name span the whole measure.
    composition.figure = center(
      c.figure,
      y(bars ? 0.235 : 0.302),
      h * (bars ? 0.19 : 0.295),
      328,
      display,
      accent,
    );
    center(
      c.detail,
      y(bars ? 0.386 : 0.538),
      h * (bars ? 0.074 : 0.099),
      103,
      display,
      fg,
    );
    const nameSize = journal ? 73 : 59;
    const nameHeight = h * (bars ? 0.11 : 0.138);
    // Balance a long name at a word boundary if the name needs two lines.
    const fit = text(
      name,
      p,
      0,
      nameSize,
      w,
      fg,
      display,
      2,
      false,
      nameHeight,
    );
    const words = name.split(/\s+/);
    let title = name;
    if (words.length > 2 && fit.height > nameSize) {
      g.font = display.replace("SIZE", String(nameSize));
      let narrowest = Infinity;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(" "),
          b = words.slice(i).join(" ");
        const span = Math.max(g.measureText(a).width, g.measureText(b).width);
        if (span < narrowest) {
          title = a + "\n" + b;
          narrowest = span;
        }
      }
    }
    center(
      title,
      y(bars ? 0.504 : 0.675),
      nameHeight,
      nameSize,
      display,
      theme === "Calendar" ? "#075e57" : "#145354",
      2,
    );
    if (bars) {
      center("Birding days by month", y(0.606), h * 0.044, 37, sans);
      chart(0.645, 0.758);
    }
    stats();
  } else if (grid) {
    if (c.days) {
      const step = (w + 32) / 4,
        cell = (step - 38) / 7,
        row = h * 0.211;
      c.days.forEach((ds, i) => {
        const x = p + (i % 4) * step,
          yy = y(0.17) + Math.floor(i / 4) * row,
          peak = ds.length === Math.max(...c.monthlyDays!);
        const active = wild
          ? peak
            ? fg
            : "#edce8e"
          : peak
            ? fg
            : water
              ? "#24563b"
              : poster
                ? "#0c3537"
                : "#075e57";
        label(
          months[i],
          x,
          yy,
          100,
          row * 0.227,
          40,
          sans,
          peak ? active : fg,
          "left",
        );
        label(
          String(ds.length),
          x + step - 114,
          yy,
          67,
          row * 0.227,
          40,
          sans,
          active,
          "right",
        );
        if (peak) {
          g.fillStyle = fg;
          g.fillRect(x, yy + row * 0.113, 71, 3);
        }
        const off = (new Date(Date.UTC(year, i, 1)).getUTCDay() + 6) % 7,
          last = new Date(Date.UTC(year, i + 1, 0)).getUTCDate();
        for (let d = 1; d <= last; d++) {
          const j = off + d - 1;
          g.fillStyle = ds.includes(d)
            ? active
            : wild
              ? "#697554"
              : contrast
                ? "#cbb900"
                : water
                  ? "#d9e1ce"
                  : poster
                    ? "#fac2b3"
                    : "#cde4e0";
          const left = x + (j % 7) * cell,
            top = yy + row * 0.15 + Math.floor(j / 7) * row * 0.114;
          const empty = !ds.includes(d);
          if (empty) {
            g.beginPath();
            g.arc(
              left + (cell - 5) / 2,
              top + (row * 0.114 - 4) / 2,
              Math.min(6, row * 0.031),
              0,
              2 * Math.PI,
            );
            g.fill();
          } else g.fillRect(left, top, cell - 5, row * 0.114 - 4);
        }
      });
    } else {
      center("Birding days by month", y(0.2), h * 0.08, 53, sans);
      chart(0.35, 0.72);
    }
    stats();
  } else if (c.layout === "gallery") {
    const names = c.rows ?? [],
      width = w / names.length;
    const complete = names.length > 0 && names.every((_, i) => photos[i]);
    if (complete || photos.some((a) => a?.local)) {
      composition.figure = center(
        c.figure,
        y(0.225),
        h * 0.17,
        180,
        display,
        accent,
      );
      center(c.detail, y(0.376), h * 0.1, 50, sans, green, 2);
      // Reserve a common caption baseline even for a mixture of short and tall birds.
      const gap = 16,
        base = y(c.caption ? 0.782 : 0.843),
        start = y(0.457);
      names.forEach((n, i) => {
        const x = p + i * width + 9,
          span = width - 18;
        const photo = photos[i];
        if (photo?.framed) {
          picture(
            photo,
            {
              x,
              y: start,
              width: span,
              height: base - start + h * (c.caption ? 0.115 : 0.145),
            },
            n,
          );
          return;
        }
        if (!photo) {
          label(
            n,
            x,
            (start + base) / 2,
            span,
            base - start,
            54,
            caption,
            fg,
            "center",
            3,
          );
          return;
        }
        const box = picture(photo, {
          x,
          y: start,
          width: span,
          height: base - start - gap,
        });
        const l = text(
          n,
          x,
          base,
          tall ? 47 : 42,
          span,
          fg,
          caption,
          2,
          true,
          h * (c.caption ? 0.135 : 0.154),
          "center",
        );
        composition.captions.push({ subject: box, label: l });
      });
    } else {
      // Give every member the same line in the roster. A single documented
      // portrait can accompany the headline without ranking the other birds.
      const hero = photos.findIndex(Boolean),
        has = hero >= 0;
      const num = c.figure.match(/^([\d,]+) species$/);
      const area = has ? w * 0.57 : w;
      composition.figure = label(
        num?.[1] ?? c.figure,
        p,
        y(0.272),
        area,
        h * 0.233,
        295,
        display,
        accent,
        has ? "left" : "center",
      );
      if (num)
        label(
          "species",
          p,
          y(0.454),
          area,
          h * 0.093,
          105,
          display,
          fg,
          has ? "left" : "center",
        );
      if (has)
        subject(
          photos[hero],
          p + w * 0.59,
          y(0.126),
          w * 0.41,
          h * 0.401,
          names[hero],
        );
      center(c.detail, y(0.59), h * 0.085, 47, sans, green, 2);
      const start = 0.66,
        row = (c.caption ? 0.26 : 0.34) / Math.max(1, names.length);
      names.forEach((n, i) => {
        line(y(start + i * row), p + 42, w - 84);
        center(n, y(start + (i + 0.5) * row), h * row * 0.78, 72, display, fg);
      });
    }
    if (c.caption) center(c.caption, y(0.962), h * 0.064, 44, caption);
  } else if (milestone) {
    // Give a known bird without catalogue art its own typographic portrait.
    composition.figure = center(
      milestone[1],
      y(0.276),
      h * 0.26,
      285,
      display,
      accent,
    );
    center("species", y(0.477), h * 0.111, 112, display);
    line(y(0.584), p + w * 0.34, w * 0.32);
    center(name, y(0.742), h * 0.244, 146, display, fg, 2);
    center(c.detail, y(0.945), h * 0.096, 54, sans, green, 2);
  } else if (c.layout === "portrait" && !art && !name) {
    // Typography-led records. Keep the unit with its count, and use the
    // lower part of the page to explain what contributes to that count.
    const parts = c.figure.match(/^([\d,.]+) (species|files?|seconds?)$/);
    composition.figure = center(
      parts?.[1] ?? c.figure,
      y(0.331),
      h * 0.331,
      385,
      display,
      accent,
      parts ? 1 : 2,
    );
    if (parts) center(parts[2], y(0.596), h * 0.138, 135, display, fg);
    if (c.key === "media" && c.rows?.length === 3) {
      stats(
        c.rows.map((row) => {
          const [value, ...words] = row.split(" ");
          return { value, label: words.join(" ") };
        }),
      );
    } else {
      line(y(0.717), p + w * 0.14, w * 0.72);
      center(c.detail, y(0.848), h * 0.189, 58, sans, green, 2);
    }
  } else if (c.layout === "portrait") {
    const bird = c.figure === name;
    composition.figure = center(
      c.figure,
      y(0.248),
      h * 0.215,
      bird ? 105 : 185,
      display,
      accent,
      2,
    );
    if (art)
      subject(
        art,
        water ? 235 : p,
        y(0.393),
        water ? 610 : w,
        h * 0.445,
        bird
          ? ""
          : personal
            ? name
            : c.key === "photography" && name
              ? name +
                (birdArtwork(name)?.kind === "illustration"
                  ? " · illustration"
                  : " · reference photo")
              : name,
      );
    else if (name && !bird)
      center(name, y(0.596), h * 0.29, 113, script, fg, 2);
    center(
      c.caption ? c.detail + " · " + c.caption : c.detail,
      y(art || (name && !bird) ? 0.932 : 0.58),
      h * 0.13,
      art ? 48 : 67,
      sans,
      green,
      2,
    );
  } else if (water) {
    const standing = c.layout === "standing",
      effort = c.layout === "effort";
    composition.figure = center(
      c.figure,
      y(effort && !name ? 0.313 : 0.212),
      h * (effort && !name ? 0.26 : 0.18),
      232,
      display,
      accent,
    );
    center(c.detail, y(effort && !name ? 0.532 : 0.365), h * 0.096, 91, script);
    if (art || name)
      subject(
        art,
        220,
        y(0.435),
        640,
        h * (standing ? (c.stats?.length ? 0.267 : 0.389) : 0.32),
        name,
        effort ? 1.46 : 0,
      );
    if (standing) {
      center(
        (c.rows ?? []).slice(0, 2).join(" · "),
        y(c.stats?.length ? 0.746 : 0.918),
        h * 0.06,
        37,
        sans,
        green,
      );
      if (c.stats?.length) {
        line(y(0.8));
        label(c.stats[0].value, 115, y(0.91), 251, h * 0.15, 147);
        label(
          c.stats[0].label,
          397,
          y(0.879),
          570,
          h * 0.06,
          47,
          sans,
          green,
          "left",
        );
        label(
          c.rows?.[2] ?? "",
          397,
          y(0.962),
          560,
          h * 0.055,
          40,
          sans,
          green,
          "left",
        );
      }
    } else stats();
  } else {
    const standing = c.layout === "standing",
      effort = c.layout === "effort",
      bars = theme === "Calendar" && !!c.monthlyDays,
      has = !!art || !!name;
    const mixedUnits = effort && c.figure.includes(" h ");
    const left = has ? w * 0.52 : w,
      align = has ? "left" : "center";
    composition.figure = label(
      c.figure,
      p,
      y(bars ? 0.282 : effort ? (mixedUnits ? 0.351 : 0.325) : 0.35),
      left,
      h * (bars ? 0.248 : 0.326),
      391,
      display,
      accent,
      align,
    );
    label(
      c.detail,
      p,
      y(
        bars
          ? 0.472
          : standing
            ? 0.556
            : effort
              ? mixedUnits
                ? 0.503
                : 0.564
              : 0.61,
      ),
      left,
      h * (standing ? 0.091 : bars ? 0.096 : 0.125),
      standing ? 89 : effort && mixedUnits ? 55 : 139,
      effort && mixedUnits ? sans : display,
      fg,
      align,
      standing ? 2 : 1,
    );
    if (has)
      subject(
        art,
        p + w * 0.545,
        y(0.149),
        w * 0.455,
        h *
          (bars
            ? 0.413
            : effort || (standing && !c.stats?.length)
              ? 0.752
              : 0.595),
        name,
        effort ? 0.39 : 0,
      );
    if (bars) {
      label(
        "Birding days by month",
        p,
        y(0.583),
        w * 0.58,
        h * 0.046,
        38,
        sans,
        fg,
        "left",
      );
      chart(0.625, 0.758);
    }
    if (standing) {
      label(
        c.rows?.[0] ?? "",
        p,
        y(c.stats?.length ? 0.654 : 0.735),
        left,
        h * 0.059,
        44,
        sans,
        fg,
        align,
        2,
      );
      label(
        c.rows?.[1] ?? "",
        p,
        y(c.stats?.length ? 0.727 : 0.824),
        left,
        h * 0.052,
        37,
        sans,
        fg,
        align,
      );
      if (c.stats?.length) {
        line(y(0.78));
        label(
          c.stats[0].value,
          p,
          y(0.908),
          w * 0.25,
          h * 0.166,
          170,
          display,
          accent,
          "left",
        );
        label(
          c.stats[0].label,
          p + w * 0.29,
          y(0.864),
          w * 0.71,
          h * 0.064,
          49,
          sans,
          fg,
          "left",
        );
        label(
          c.rows?.[2] ?? "",
          p + w * 0.29,
          y(0.956),
          w * 0.71,
          h * 0.06,
          43,
          sans,
          fg,
          "left",
        );
      }
    } else if (effort && !has) {
      stats();
    } else if (effort) {
      const count = c.stats?.length ?? 0;
      c.stats?.forEach((s, i) => {
        const start = 0.674 + (i * 0.326) / count;
        line(y(start), p, left);
        const cy = y(start + 0.173 / count);
        label(
          s.value,
          p,
          cy,
          left * (i === 0 && count === 2 ? (air ? 0.58 : 0.62) : 0.31),
          h * 0.108,
          109,
          display,
          accent,
          "left",
        );
        const shift =
          left * (i === 0 && count === 2 ? (air ? 0.61 : 0.65) : 0.345);
        label(
          s.label,
          p + shift,
          cy,
          left - shift,
          h * 0.09,
          41,
          sans,
          fg,
          "left",
          2,
        );
      });
    } else stats();
  }
  return frame.finish();
}
