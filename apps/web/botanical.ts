import type { Card, Format } from "../../packages/core/stories";
import { sitePath } from "../../packages/core/app-address";
import type { RecapFrame } from "./recap-frame";
import type { Art, Box, CardComposition, DrawText } from "./render";

const states: Record<string, string> = {
  "AU-WA": "Western Australia",
  "AU-VIC": "Victoria",
  "AU-NSW": "New South Wales",
  "AU-SA": "South Australia",
  "AU-QLD": "Queensland",
  "AU-TAS": "Tasmania",
  "AU-ACT": "Australian Capital Territory",
  "AU-NT": "Northern Territory",
};
export function displayRegion(name: string) {
  return Object.hasOwn(states, name) ? states[name] : name;
}

type Pen = CanvasRenderingContext2D;
type Branch = "gum" | "silver" | "fern";
export type Foliage = Record<Branch, HTMLImageElement> & {
  paper?: HTMLImageElement;
};
const alternate = [
  "cover",
  "top",
  "streak",
  "minutes",
  "season",
  "list-birds",
  "list-day",
];
const ink = "#173c33",
  green = "#245945";
const serif = '400 SIZEpx "Fraunces"',
  script = 'italic 400 SIZEpx "Instrument Serif"';
const caption = 'italic 500 SIZEpx "DM Sans"',
  plain = '600 SIZEpx "DM Sans"',
  bold = '700 SIZEpx "DM Sans"';

export const botanicalPaths = ["gum", "silver", "fern", "paper"].map((name) =>
  sitePath("/art/botanical/" + name + ".webp"),
);

export async function loadBotanicals(
  load: (path: string) => Promise<HTMLImageElement>,
  style: "Leafy Journal" | "Watercolour",
): Promise<Foliage> {
  const paths =
    style === "Watercolour" ? botanicalPaths : botanicalPaths.slice(0, 3);
  const [gum, silver, fern, paper] = await Promise.all(paths.map(load));
  return { gum, silver, fern, paper };
}

function isGallery(card: Card) {
  return (
    [
      "five",
      "lifers",
      "least",
      "list-birds",
      "list-regions",
      "regional-rarity",
      "patches",
    ].includes(card.key) ||
    (card.key === "top" && (card.rows?.length ?? 0) > 1)
  );
}

export function underlay(g: Pen, art: Foliage) {
  return (
    id: Branch,
    x: number,
    y: number,
    width: number,
    angle = 0,
    opacity = 1,
    flip = false,
  ) => {
    const element = art[id];
    const h = (width * element.naturalHeight) / element.naturalWidth;
    g.save();
    g.globalAlpha = opacity;
    g.translate(x, y);
    g.rotate((angle * Math.PI) / 180);
    if (flip) g.scale(-1, 1);
    g.drawImage(element, -width / 2, -h / 2, width, h);
    g.restore();
  };
}
function sheet(g: Pen, img: HTMLImageElement, opacity: number, flip: boolean) {
  const { width, height } = g.canvas;
  g.save();
  g.fillStyle = "#fffefa";
  g.fillRect(0, 0, width, height);
  g.globalAlpha = opacity;
  if (flip) {
    g.translate(width, 0);
    g.scale(-1, 1);
  }
  const scale = Math.max(width / img.width, height / img.height);
  g.drawImage(
    img,
    0,
    (height - img.height * scale) / 2,
    width,
    img.height * scale,
  );
  g.restore();
}
export function drawLeafyJournal(
  g: Pen,
  card: Card,
  format: Format,
  assets: Foliage,
) {
  const h = g.canvas.height;
  const sprig = underlay(g, assets);
  const group = isGallery(card);
  const first = alternate.includes(card.key);
  const wideTitle = card.title.length > 15 || card.key === "top";
  if (format === "Story") {
    if (first) {
      sprig(
        "silver",
        946,
        wideTitle ? -10 : 24,
        wideTitle ? 352 : 451,
        18,
        0.96,
      );
      sprig("gum", 149, h - 98, 700, 11, 0.94);
      sprig("fern", 118, h - 24, 371, 63, 0.86, true);
    } else {
      sprig("gum", 186, -9, 642, 14, 0.92);
      sprig("silver", 896, h - 62, 535, 187, 0.95);
      sprig("fern", 1012, h - 110, 355, -19, 0.8);
    }
    if (
      !group &&
      card.layout !== "summary" &&
      card.layout !== "standing" &&
      card.key !== "season" &&
      (card.photoSpecies || card.featherSpecies)
    ) {
      const y = card.key === "cover" || card.key === "thanks" ? 1118 : 933;
      if (card.featherSpecies) sprig("silver", 1083, y - 278, 298, 5, 0.8);
      else sprig("gum", 1084, y + 8, 413, 27, 0.85, true);
    }
  } else {
    const small = format === "Square";
    const long = card.key === "list-day" || card.title.length > 26;
    sprig(
      "silver",
      long ? 1083 : wideTitle ? 1025 : 988,
      wideTitle ? -8 : 6,
      long ? 154 : wideTitle ? 219 : small ? 289 : 340,
      25,
      0.94,
    );
    sprig("gum", 1024, h - 21, small ? 293 : 326, -12, 0.92);
    if (
      !group &&
      card.key !== "season" &&
      card.photoSpecies &&
      card.layout !== "summary" &&
      card.layout !== "standing"
    ) {
      sprig("gum", 1092, h * 0.51, small ? 290 : 344, 33, 0.76, true);
    }
    if (group) sprig("fern", 8, h * 0.43, 193, 12, 0.72, true);
  }
}
export function sprigs(g: Pen, assets: Foliage, card: Card, form: Format) {
  const sprig = underlay(g, assets),
    h = g.canvas.height;
  const isList = isGallery(card);
  const alt = alternate.includes(card.key);
  const tall = form === "Story",
    sq = form === "Square";
  if (assets.paper) sheet(g, assets.paper, 0.57, !alt);
  if (tall) {
    sprig("gum", alt ? 190 : 900, 23, 705, alt ? 9 : -9, 0.88, !alt);
    sprig("silver", alt ? 1020 : 60, 18, 328, alt ? 9 : -9, 0.91, !alt);
    sprig("silver", alt ? 943 : 124, h - 42, 523, alt ? 206 : 155, 0.92, !alt);
    sprig("fern", alt ? 182 : 895, h - 43, 385, alt ? -57 : 57, 0.94, !alt);
  } else {
    sprig(
      "gum",
      alt ? 52 : 1028,
      20,
      sq ? 328 : 422,
      alt ? 10 : -10,
      0.89,
      !alt,
    );
    sprig("silver", alt ? 1072 : 8, 16, sq ? 198 : 250, 0, 0.75, !alt);
    sprig("gum", 1003, h - 12, sq ? 298 : 354, -12, 0.95, false);
  }
  if (isList) {
    const width = tall ? 197 : sq ? 115 : 143;
    sprig("fern", 6, h * 0.39, width, -3, 0.59, true);
    sprig("silver", 1081, h * 0.61, width, 9, 0.68);
  }
}

type WatercolourOptions = {
  g: Pen;
  card: Card;
  year: number;
  format: Format;
  botanicals: Foliage;
  composition: CardComposition;
  frame: RecapFrame;
  text: DrawText;
  picture: (art: Art, box: Box, name?: string) => Box;
  subject: Art | null;
  name?: string;
  rowPhotos: (Art | null)[];
};

export function drawWatercolour({
  g,
  card,
  year,
  format,
  botanicals,
  frame,
  composition,
  text,
  picture,
  subject,
  name,
  rowPhotos,
}: WatercolourOptions) {
  const { width } = g.canvas;
  const tall = format === "Story",
    square = format === "Square",
    center = width / 2;
  const { top, bottom } = frame;
  const height = bottom - top;
  const y = (fraction: number) => top + height * fraction;
  const small = tall ? 41 : 37;
  const rows = card.rows ?? [];
  const variant = alternate.includes(card.key);
  sprigs(g, botanicals, card, format);
  const branch = underlay(g, botanicals);

  // Fit real glyph bounds before centring. The journal and watercolour renderers
  // use the same wrapping, image crop, and composition accounting.
  function label(
    value: string,
    cx: number,
    cy: number,
    size: number,
    maxWidth: number,
    face = serif,
    color = ink,
    tracking = 0,
    lines = 1,
    maxHeight = Infinity,
    leftAligned = false,
  ) {
    const align = leftAligned ? "left" : "center";
    const x = leftAligned ? cx : cx - maxWidth / 2;
    g.letterSpacing = tracking + "px";
    const fit = text(
      value,
      x,
      0,
      size,
      maxWidth,
      color,
      face,
      lines,
      false,
      maxHeight,
      align,
    );
    const box = text(
      value,
      x,
      cy - fit.height / 2,
      size,
      maxWidth,
      color,
      face,
      lines,
      true,
      maxHeight,
      align,
    );
    g.letterSpacing = "0px";
    return box;
  }
  function place(
    cx: number,
    cy: number,
    w: number,
    h: number,
    captionText = name,
  ) {
    if (!subject) return;
    if (subject.framed) {
      picture(
        subject,
        { x: cx - w / 2, y: cy - h / 2, width: w, height: h },
        captionText,
      );
      return;
    }
    const size = tall ? 42 : 39;
    const captionWidth = Math.min(
      w + 24,
      2 * Math.min(cx - 90, width - cx - 90),
    );
    const captionHeight = captionText
      ? text(
          captionText,
          0,
          0,
          size,
          captionWidth,
          ink,
          caption,
          2,
          false,
          h * 0.28,
        ).height
      : 0;
    const slotHeight = h - (captionText ? captionHeight + 16 : 0);
    const box = picture(subject, {
      x: cx - w / 2,
      y: cy - h / 2,
      width: w,
      height: slotHeight,
    });
    if (captionText) {
      const captionBox = label(
        captionText,
        cx,
        box.y + box.height + 16 + captionHeight / 2,
        size,
        captionWidth,
        caption,
        ink,
        0,
        2,
        h * 0.28,
      );
      composition.captions.push({ subject: box, label: captionBox });
    }
  }
  function line(cy: number, x0 = 138, x1 = 942) {
    g.fillStyle = "#789481";
    g.fillRect(x0, cy, x1 - x0, 1.7);
  }
  function title() {
    label(
      card.title.toLocaleUpperCase("en-AU"),
      center,
      y(0.032),
      tall ? 48 : square ? 36 : 42,
      tall ? 832 : 788,
      bold,
      green,
      tall ? 6 : 4,
    );
  }
  function frameBird(cy: number, spread: number, side = variant) {
    const factor =
      (tall ? 1 : square ? 0.7 : 0.83) *
      (card.key === "season" ? 0.76 : card.key === "top" ? 0.88 : 1);
    if (card.key === "season") cy -= 24;
    const closer = tall && ["checklists", "cover", "thanks"].includes(card.key);
    const reach = closer ? (card.key === "cover" ? 16 : 50) : 120;
    branch(
      "gum",
      side ? reach * factor : 1080 - reach * factor,
      cy + spread * 0.14,
      542 * factor,
      side ? -15 : 15,
      0.96,
      !side,
    );
    branch(
      "silver",
      side ? 48 : 1032,
      cy + spread * 0.02,
      295 * factor,
      side ? 207 : 153,
      0.83,
      !side,
    );
    branch(
      "fern",
      side ? 1080 - 96 * factor : 96 * factor,
      cy + spread * 0.055,
      412 * factor,
      side ? -24 : 24,
      0.95,
      !side,
    );
    branch(
      "gum",
      side ? 1010 : 70,
      cy + spread * 0.2,
      435 * factor,
      side ? 4 : -4,
      0.9,
      side,
    );
  }
  function cover() {
    title();
    composition.figure = label(
      String(year),
      center,
      y(subject ? 0.203 : 0.345),
      tall ? 336 : square ? 235 : 289,
      775,
      serif,
      ink,
      -6,
    );
    if (subject) {
      frameBird(y(0.595), height * 0.47);
      place(center, y(0.595), 650, height * 0.48);
    } else {
      frameBird(y(0.625), height * 0.45);
    }
    label(
      card.detail,
      center,
      y(subject ? 0.94 : 0.62),
      tall ? 83 : square ? 64 : 74,
      subject ? 874 : 635,
      script,
      ink,
      0,
      subject ? 1 : 3,
      height * (subject ? 0.105 : 0.24),
    );
  }

  function list() {
    const tied = card.key === "top";
    const byRegion = card.key === "list-regions";
    const byPlace = byRegion || card.key === "patches";
    const hasCount = Boolean(card.figure);
    const entries = rows.slice(0, hasCount ? 3 : 5).map((row) => {
      const split = row.lastIndexOf(" · ");
      return split < 0
        ? { name: row, value: "" }
        : {
            name: byRegion
              ? displayRegion(row.slice(0, split))
              : row.slice(0, split),
            value: row.slice(split + 3),
          };
    });
    const illustrated =
      !byPlace &&
      (rowPhotos.some((a) => a?.local) ||
        entries.every((_, i) => rowPhotos[i]));

    if (byRegion && entries.length <= 2) {
      title();
      entries.forEach(({ name, value }, i) => {
        const middle = 0.075 + ((i + 0.5) * 0.785) / entries.length;
        label(value, center, y(middle - 0.052), height * 0.208, 660);
        label(
          displayRegion(name),
          center,
          y(middle + 0.09),
          height * 0.082,
          680,
          script,
          green,
        );
        if (i) line(y(0.075 + (i * 0.785) / entries.length), 334, 746);
      });
      branch("gum", 66, y(0.39), tall ? 463 : 328, -50, 0.78);
      branch("gum", 1017, y(0.68), tall ? 433 : 345, 50, 0.82, true);
    } else {
      label(
        card.title,
        center,
        y(0.061),
        tall ? 99 : square ? 70 : 86,
        823,
        serif,
        ink,
        0,
        1,
        height * 0.113,
      );
      if (hasCount)
        composition.figure = label(
          tied ? card.figure : card.figure + " species",
          center,
          y(0.187),
          tall ? 90 : 72,
          810,
          script,
          green,
          0,
          1,
          height * 0.105,
        );
      const start = hasCount ? 0.26 : 0.145;
      const step = (0.886 - start) / entries.length;
      const rowHeight = step * height;
      const artWidth = Math.min(233, rowHeight * 1.12);
      const rankedSquare =
        square && (card.key === "five" || card.key === "regional-rarity");
      const valueSize = rankedSquare
        ? Math.min(59, rowHeight * 0.52)
        : Math.min(70, rowHeight * 0.46);
      const valueWidth = Math.max(
        0,
        ...entries.map(({ value }) =>
          value
            ? text(value, 0, 0, valueSize, 255, green, serif, 1, false).width
            : 0,
        ),
      );
      entries.forEach(({ name, value }, i) => {
        const cy = y(start + (i + 0.5) * step);
        if (i) line(y(start + i * step));
        const image = rowPhotos[i];
        if (illustrated && image)
          picture(image, {
            x: 148,
            y: cy - rowHeight * 0.415,
            width: artWidth,
            height: rowHeight * 0.83,
          });
        const x = illustrated ? 148 + artWidth + 26 : 150;
        const end = valueWidth ? 940 - valueWidth - 26 : 940;
        if (rankedSquare && value) {
          g.fillStyle = "#8aa494";
          g.fillRect(end + 12, cy - rowHeight * 0.27, 2, rowHeight * 0.54);
        }
        label(
          name,
          x,
          cy,
          rankedSquare
            ? Math.min(59, rowHeight * 0.52)
            : Math.min(70, rowHeight * 0.47),
          end - x,
          script,
          ink,
          0,
          2,
          rowHeight * (rankedSquare ? 0.72 : 0.8),
          true,
        );
        if (value && rankedSquare) {
          const measured = text(
            value,
            0,
            0,
            valueSize,
            valueWidth + 2,
            green,
            serif,
            1,
            false,
          );
          text(
            value,
            938 - valueWidth,
            cy - measured.height / 2,
            valueSize,
            valueWidth + 2,
            green,
            serif,
            1,
            true,
            Infinity,
            "right",
          );
        } else if (value)
          label(
            value,
            940 - valueWidth / 2,
            cy,
            valueSize,
            valueWidth + 2,
            serif,
            green,
          );
      });
    }
    const showSample =
      !tied && Number(card.figure.replaceAll(",", "")) > entries.length;
    const note =
      tied && rows[3]
        ? card.detail + " · " + rows[3]
        : showSample
          ? entries.length + " shown · " + card.detail
          : card.detail;
    label(
      note,
      center,
      y(0.954),
      small,
      840,
      plain,
      green,
      0,
      2,
      height * 0.09,
    );
  }

  function season(values: number[]) {
    title();
    composition.figure = label(
      rows.join(" · "),
      center,
      y(0.199),
      tall ? 153 : square ? 106 : 136,
      839,
      serif,
      ink,
      0,
      2,
      height * 0.18,
    );
    label(
      card.figure + " " + card.detail,
      center,
      y(0.332),
      height * 0.073,
      852,
      script,
      green,
    );
    frameBird(y(0.534), height * 0.33);
    place(center, y(0.563), 524, height * 0.351);
    const peak = Math.max(1, ...values);
    const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
    values.forEach((n, i) => {
      const cx = 144 + i * 72,
        bar = (n / peak) * height * 0.118;
      g.fillStyle = n === peak ? ink : "#5c8068";
      g.fillRect(cx - 20, y(0.909) - bar, 40, bar);
      label(months[i], cx, y(0.96), square ? 30 : 34, 65, plain);
    });
  }

  function mostReported() {
    title();
    frameBird(y(0.33), height * 0.49, false);
    if (subject) place(center, y(0.347), 670, height * 0.459, "");
    composition.figure = label(
      rows[0],
      center,
      y(subject ? 0.705 : 0.425),
      height * 0.122,
      subject ? 867 : 620,
      serif,
      ink,
      0,
      2,
      height * 0.2,
    );
    label(
      card.detail,
      center,
      y(subject ? 0.862 : 0.654),
      height * 0.081,
      880,
      script,
      green,
    );
  }

  function media() {
    title();
    composition.figure = label(
      card.figure,
      center,
      y(0.24),
      height * 0.305,
      800,
      serif,
      ink,
      -4,
    );
    label(card.detail, center, y(0.438), height * 0.079, 850, script, green);
    line(y(0.534));
    rows.slice(0, 3).forEach((row, i) => {
      const [total, ...units] = row.split(" ");
      const cx = center + (i - 1) * 272;
      label(total, cx, y(0.645), height * 0.125, 240);
      label(units.join(" "), cx, y(0.75), small, 238, plain, green);
    });
    if (rows[3]) {
      line(y(0.82));
      label(rows[3], center, y(0.876), small, 812, plain, green);
      label(
        rows.slice(4).join(" · "),
        center,
        y(0.961),
        height * 0.065,
        850,
        script,
      );
    }
  }

  function statistic() {
    title();
    let main = card.detail;
    let note = rows.join(" · ");
    if (card.key === "places") {
      main = card.figure === "1" ? "place" : "places";
      note = card.detail;
    } else if (card.key === "minutes") {
      main = card.figure === "1" ? "minute" : "minutes";
      note = card.detail.replace(/^minutes? across /, "");
    } else if (card.key === "recordings") {
      const [unit, ...rest] = card.detail.split(" · ");
      main = unit;
      note = rest.join(" · ");
    } else if (card.key === "lifers") {
      main = "new species";
      note = card.detail;
    }
    if (subject && card.featherSpecies && !square) {
      branch("gum", 1104, y(0.53), 335, 34, 0.82, true);
      branch("silver", -21, y(0.806), 317, -158, 0.91, true);
      branch("fern", 48, y(0.897), 254, 33, 0.89, true);
      composition.figure = label(
        card.figure,
        353,
        y(0.312),
        height * 0.36,
        492,
        serif,
        ink,
        -4,
      );
      const phrases =
        main === "birding days in a row"
          ? ["birding days", "in a row"]
          : main === "species on your list"
            ? ["species on", "your list"]
            : [main];
      phrases.forEach((p, i) =>
        label(p, 353, y(0.536 + i * 0.096), height * 0.094, 485, script, green),
      );
      if (note)
        label(
          note,
          353,
          y(0.576 + phrases.length * 0.093),
          small,
          468,
          plain,
          ink,
          0,
          2,
          height * 0.095,
        );
      place(806, y(0.527), 335, height * 0.753);
    } else if (subject) {
      composition.figure = label(
        card.figure,
        center,
        y(note ? 0.235 : 0.245),
        height * (note ? 0.326 : 0.353),
        800,
        serif,
        ink,
        -5,
        1,
        height * (note ? 0.268 : 0.296),
      );
      label(
        main,
        center,
        y(note ? 0.426 : 0.446),
        height * 0.101,
        834,
        script,
        green,
        0,
        1,
        height * 0.106,
      );
      if (note)
        label(
          note,
          center,
          y(0.527),
          small,
          826,
          plain,
          ink,
          0,
          1,
          height * 0.063,
        );
      const cy = y(note ? 0.775 : 0.752);
      frameBird(cy, height * 0.417);
      place(center, cy, 634, height * (note ? 0.386 : 0.436));
    } else {
      composition.figure = label(
        card.figure,
        center,
        y(0.32),
        height * 0.36,
        820,
        serif,
        ink,
        -4,
      );
      label(
        main,
        center,
        y(0.597),
        height * 0.095,
        820,
        script,
        green,
        0,
        2,
        height * 0.17,
      );
      if (note)
        label(
          note,
          center,
          y(0.744),
          small,
          778,
          plain,
          ink,
          0,
          2,
          height * 0.105,
        );
      branch("gum", 63, y(0.954), 342, -18, 0.9);
      branch("fern", 1010, y(0.947), 269, -12, 0.86);
    }
  }

  if (card.key === "cover" || card.key === "thanks") cover();
  else if (isGallery(card) && rows.length) list();
  else if (card.key === "season" && card.monthlyDays) season(card.monthlyDays);
  else if (card.key === "top" && rows.length === 1) mostReported();
  else if (card.key === "media" && rows.length >= 3) media();
  else statistic();

  return frame.finish();
}
