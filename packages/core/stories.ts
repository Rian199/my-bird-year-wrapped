import { birdArtwork, originalArtwork, speciesFeather } from "./photos.ts";
import {
  supplementalSummary,
  type MetricResult,
  type Period,
} from "./metrics.ts";

export const styles = [
  "Poster",
  "Field Journal",
  "Calendar",
  "Leafy Journal",
  "Watercolour",
  "Air Mail",
  "High Contrast",
  "In the Wild",
  "Instant Print",
] as const;
export type Style = (typeof styles)[number];
export const photoStyle = (style: Style) =>
  style === "In the Wild" || style === "Instant Print";
export const formats = {
  Story: [1080, 1920],
  Portrait: [1080, 1350],
  Square: [1080, 1080],
} as const;
export type Format = keyof typeof formats;
export type Card = {
  key: string;
  title: string;
  figure: string;
  detail: string;
  rows?: string[];
  photoSpecies?: string;
  featherSpecies?: string;
  art?: "galah" | "raven" | "plate";
  monthlyDays?: number[];
  periodLabel?: string;
  sample?: true;
  sensitive?: boolean;
  layout?:
    "summary" | "effort" | "calendar" | "standing" | "portrait" | "gallery";
  stats?: { value: string; label: string }[];
  days?: number[][];
  dates?: string[];
  id?: string;
  why?: string;
  placeLabel?: string;
  memoryId?: string;
  evidencePeriod?: Period;
  caption?: string;
};
// Wire-compatible with saved v2 stories, which omit local instance IDs.
// The one-species keepsake carries an effort detail and is a regular card.
export function isClosingCard(card: Card) {
  return (
    card.key === "favourite" ||
    card.key === "thanks" ||
    (card.key === "keepsake" && !card.detail)
  );
}
export type RankSnapshot = {
  region: string;
  year: number;
  basis: "species" | "complete checklists";
  position: number;
  asOf: string;
  source: string;
};
export type Story = {
  version: 1 | 2;
  year: number;
  style: Style;
  cards: Card[];
};

function sourceLink(input: string) {
  try {
    const url = new URL(input);
    return (
      url.protocol === "https:" &&
      (url.hostname === "ebird.org" || url.hostname === "www.ebird.org") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
export function validRank(rank: RankSnapshot) {
  const date = new Date(rank.asOf + "T00:00:00Z");
  return (
    rank.region.trim().length > 0 &&
    rank.region.length <= 80 &&
    Number.isInteger(rank.position) &&
    rank.position >= 1 &&
    rank.position <= 100 &&
    Number.isInteger(rank.year) &&
    rank.year >= 1800 &&
    rank.year <= new Date().getFullYear() &&
    /^\d{4}-\d{2}-\d{2}$/.test(rank.asOf) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === rank.asOf &&
    rank.asOf >= rank.year + "-01-01" &&
    date.valueOf() <= Date.now() &&
    ["species", "complete checklists"].includes(rank.basis) &&
    sourceLink(rank.source)
  );
}

/** Legacy v1 compositions, kept for compatibility testing. New journals use deck(). */
export function makeCards(
  stats: MetricResult,
  period: Period,
  ranks: RankSnapshot[] = [],
  title = "Your bird year",
  walked?: ReadonlySet<string>,
): Card[] {
  const year = Number(period.start.slice(0, 4));
  const num = (n: number) => n.toLocaleString("en-US");
  const dateLabel = (iso: string) =>
    new Date(iso + "T12:00:00Z").toLocaleDateString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  const monthlyDays = Array<number>(12).fill(0);
  for (const [day] of stats.calendar)
    monthlyDays[Number(String(day).slice(5, 7)) - 1]++;
  const supplemental = stats.checklists ? "" : supplementalSummary(stats);
  const cards: Card[] = [
    {
      key: "cover",
      title,
      figure: String(year),
      detail:
        supplemental ||
        `${num(stats.species)} species · ${num(stats.birdingDays)} birding ${stats.birdingDays === 1 ? "day" : "days"}`,
      monthlyDays,
    },
  ];
  if (!supplemental)
    cards.push({
      key: "checklists",
      title: "You submitted",
      figure: num(stats.checklists),
      detail: stats.checklists === 1 ? "checklist" : "checklists",
    });
  const threshold = [1000, 500, 250, 100, 50, 25, 10].find(
    (n) => stats.checklists >= n,
  );
  if (threshold) {
    let cumulative = 0;
    const milestone = stats.calendar.find(
      ([, n]) => (cumulative += Number(n)) >= threshold,
    );
    if (milestone)
      cards[1].rows = [
        `Checklist ${threshold.toLocaleString("en")} · ${dateLabel(String(milestone[0]))}`,
      ];
  }
  const top = stats.birds[0],
    tied = stats.birds.filter((b) => b.lists === top?.lists);
  if (top) {
    cards.push({
      key: "top",
      title:
        tied.length === 1
          ? "Your most-reported bird"
          : "Tied for most reported",
      figure: num(top.lists),
      detail: `On ${num(top.lists)} of your ${num(stats.checklists)} ${stats.checklists === 1 ? "checklist" : "checklists"}`,
      rows: tied
        .slice(0, 3)
        .map((b) => b.name)
        .concat(tied.length > 3 ? [`+ ${tied.length - 3} more tied`] : []),
    });
    const five = stats.birds.slice(0, 5);
    const cutoff = five.at(-1)!.lists,
      extra = stats.birds.slice(5).filter((b) => b.lists === cutoff).length;
    cards.push({
      key: "five",
      title:
        five.length === 5 ? "Your top five birds" : "Your most-reported birds",
      figure: "",
      detail: extra
        ? `By checklists · ${extra} more tied at ${cutoff}`
        : "By number of checklists",
      rows: five.map((b) => b.name + " · " + b.lists),
    });
  }
  if (stats.richestCount > 0 && stats.birdingDays > 1)
    cards.push({
      key: "big-day",
      title: "Your biggest birding day",
      figure: num(stats.richestCount),
      detail: "species in one day",
      rows: [
        dateLabel(stats.richestDay),
        ...(stats.richestTies > 1
          ? [
              stats.richestTies === 2
                ? "1 more day tied"
                : stats.richestTies - 1 + " more days tied",
            ]
          : []),
      ],
    });
  if (stats.longestStreak >= 2)
    cards.push({
      key: "streak",
      title: "Your longest streak",
      figure: num(stats.longestStreak),
      detail: "birding days in a row",
    });
  if (!supplemental)
    cards.push({
      key: "lifers",
      title: "New to your life list",
      figure: num(stats.firstRecordedSpecies),
      detail: "First in your imported records",
      rows: stats.lifers.slice(0, 3).map((b) => b.name),
    });
  if (stats.checklistsWithDuration)
    cards.push({
      key: "minutes",
      title: "Time in the field",
      figure: num(stats.durationMinutes),
      detail: `${stats.durationMinutes === 1 ? "minute" : "minutes"} across ${num(stats.checklistsWithDuration)} timed ${stats.checklistsWithDuration === 1 ? "checklist" : "checklists"}`,
    });
  if (stats.distanceKilometres > 0) {
    const onFoot = walked?.size
      ? stats.routes.filter((r) => walked.has(r.id))
      : [];
    const km = onFoot.length
      ? onFoot.reduce((sum, r) => sum + r.km, 0)
      : stats.distanceKilometres;
    const count = onFoot.length || stats.routes.length;
    cards.push({
      key: "distance",
      title: "Distance covered",
      figure: num(km),
      detail: onFoot.length ? "km walked" : "km travelled",
      rows: [
        `Across ${num(count)} ${count === 1 ? "checklist" : "checklists"}`,
      ],
    });
  }
  if (stats.birdingDays)
    cards.push({
      key: "days",
      title: "You went birding on",
      figure: num(stats.birdingDays),
      detail: stats.birdingDays === 1 ? "day" : "days",
      monthlyDays,
    });
  if (
    stats.birdingDays &&
    period.start.slice(0, 4) === period.end.slice(0, 4) &&
    period.start.slice(0, 7) !== period.end.slice(0, 7)
  ) {
    const peak = Math.max(...monthlyDays),
      names = monthlyDays.flatMap((n, i) =>
        n === peak
          ? [
              new Intl.DateTimeFormat("en", {
                month: "long",
                timeZone: "UTC",
              }).format(new Date(Date.UTC(2020, i, 1))),
            ]
          : [],
      );
    cards.push({
      key: "season",
      title: names.length === 1 ? "Your busiest month" : "Your busiest months",
      figure: String(peak),
      detail: `${peak === 1 ? "birding day" : "birding days"}${names.length > 1 ? " each" : ""}`,
      rows: names
        .slice(0, 3)
        .concat(
          names.length > 3 ? ["+ " + (names.length - 3) + " more tied"] : [],
        ),
      monthlyDays,
    });
  }
  if (stats.places)
    cards.push({
      key: "places",
      title: "Places you birded",
      figure: num(stats.places),
      detail: `${stats.placesFirstVisited} first visited in this period`,
    });
  if (stats.placeRows.length)
    cards.push({
      key: "patches",
      title: "Your favourite patches",
      figure: "",
      detail: "Ranked by checklist visits",
      rows: stats.placeRows.slice(0, 5).map((p) => p.name + " · " + p.lists),
      sensitive: true,
    });
  if (stats.recordingCount)
    cards.push({
      key: "recordings",
      title: "Your Merlin recordings",
      figure:
        stats.recordingSeconds! < 60
          ? num(Math.round(stats.recordingSeconds! * 10) / 10)
          : num(Math.round((stats.recordingSeconds! / 60) * 10) / 10),
      detail: `recorded ${stats.recordingSeconds! < 60 ? "seconds" : "minutes"} · ${num(stats.recordingCount)} imported WAV ${stats.recordingCount === 1 ? "file" : "files"}`,
    });
  const media = stats.media,
    total = media.photo + media.audio + media.video;
  if (total) {
    const highest = Math.max(0, ...stats.speciesMedia.map((b) => b.audio));
    const leaders = stats.speciesMedia.filter((b) => b.audio === highest);
    const topAudio = highest
      ? leaders.length === 1
        ? leaders[0].name +
          " · " +
          highest +
          (highest === 1 ? " recording" : " recordings")
        : leaders.length +
          " species tied · " +
          highest +
          (highest === 1 ? " recording each" : " recordings each")
      : null;
    cards.push({
      key: "media",
      title: "Your media collection",
      figure: num(total),
      detail:
        total === 1 ? "Macaulay Library entry" : "Macaulay Library entries",
      rows: [
        num(media.photo) + (media.photo === 1 ? " photo" : " photos"),
        num(media.audio) + (media.audio === 1 ? " recording" : " recordings"),
        num(media.video) + (media.video === 1 ? " video" : " videos"),
        ...(topAudio ? ["Most recorded", topAudio] : []),
      ],
    });
  }
  const annual =
    title === "Your bird year" &&
    period.start === year + "-01-01" &&
    period.end.startsWith(year + "-") &&
    !period.places;
  if (annual) {
    const latest = new Map<string, RankSnapshot>();
    for (const rank of ranks.filter((r) => validRank(r) && r.year === year)) {
      const key = rank.region + "|" + rank.basis;
      if (!latest.has(key) || latest.get(key)!.asOf < rank.asOf)
        latest.set(key, rank);
    }
    for (const rank of latest.values()) {
      cards.push({
        key: "rank-" + rank.region + "-" + rank.basis,
        title: "Your regional standing",
        figure: "#" + rank.position,
        detail: rank.region + " · by " + rank.basis,
        rows: [`Personal eBird snapshot · ${rank.asOf}`],
        sensitive: true,
      });
      const snapshots = ranks.filter(
        (r) =>
          validRank(r) &&
          r.year === year &&
          r.region === rank.region &&
          r.basis === rank.basis &&
          r.asOf <= year + "-12-31",
      );
      if (new Set(snapshots.map((r) => r.asOf)).size >= 2) {
        const best = [...snapshots].sort(
          (a, b) => a.position - b.position || a.asOf.localeCompare(b.asOf),
        )[0];
        cards.push({
          key: "rank-best-" + best.region + "-" + best.basis,
          title: "Best standing you recorded",
          figure: "#" + best.position,
          detail: best.region + " · by " + best.basis,
          rows: [
            snapshots.length + " saved snapshots",
            "Recorded " + best.asOf,
          ],
          sensitive: true,
        });
      }
    }
  }
  cards.push({
    key: "thanks",
    title: "See you in the field",
    figure: "",
    detail: "Thanks for counting birds.",
  });
  const originals = stats.birds.filter((b) => originalArtwork(b.name));
  const observedArt = originals.length
    ? originals
    : stats.birds.filter((b) => birdArtwork(b.name));
  const observedFeathers = stats.birds.filter((b) => speciesFeather(b.name));
  let nextFeather = 0;
  let nextPhoto = observedArt.length > 1 ? 1 : 0;
  for (const card of cards) {
    if (
      ["minutes", "recordings", "streak"].includes(card.key) &&
      observedFeathers.length
    ) {
      card.featherSpecies =
        observedFeathers[nextFeather++ % observedFeathers.length].name;
      continue;
    }
    if (card.key === "distance" && observedArt.length)
      card.photoSpecies = observedArt.at(-1)!.name;
    if (card.key === "top" && tied.length === 1 && birdArtwork(top.name))
      card.photoSpecies = top.name;
    if (
      [
        "cover",
        "thanks",
        "checklists",
        "big-day",
        "streak",
        "places",
        "season",
        "days",
        "minutes",
        "recordings",
      ].includes(card.key) &&
      observedArt.length
    ) {
      card.photoSpecies = observedArt[nextPhoto % observedArt.length].name;
      nextPhoto++;
    }
  }
  if (title !== "Your bird year") {
    const monthName = (date: string) =>
      new Intl.DateTimeFormat("en", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(date + "T12:00:00Z"));
    const from = monthName(period.start),
      to = monthName(period.end);
    const label =
      (title === "Your birding trip" ? "Trip · " : "") +
      (from === to ? from : from + " – " + to);
    return cards.map((card) => ({ ...card, periodLabel: label }));
  }
  return cards;
}

// Only the chosen visible print fields leave the journal. Places and regional standings need explicit opt-in.
export function shareStory(
  cards: Card[],
  year: number,
  style: Style,
  includePlaces = false,
): Story {
  return {
    version: 1,
    year,
    style,
    cards: cards
      .filter((c) => includePlaces || !c.sensitive)
      .map((c) => ({
        key: c.key.startsWith("rank-") ? "rank" : c.key,
        title: c.title,
        figure: c.figure,
        detail: c.detail,
        ...(c.periodLabel ? { periodLabel: c.periodLabel } : {}),
        ...(c.monthlyDays ? { monthlyDays: [...c.monthlyDays] } : {}),
        ...(c.rows?.length ? { rows: [...c.rows] } : {}),
        ...(c.featherSpecies ? { featherSpecies: c.featherSpecies } : {}),
        ...(c.photoSpecies ? { photoSpecies: c.photoSpecies } : {}),
        ...(c.art ? { art: c.art } : {}),
      })),
  };
}
