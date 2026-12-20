import { appAddressLabel } from "./app-address.ts";
import {
  dailyStats,
  history,
  localToday,
  number,
  levelName,
  personalBest,
  photoFirsts,
} from "./achievements.ts";
import { summarize, type MetricResult } from "./metrics.ts";
import { birdArtwork, originalArtwork, speciesFeather } from "./photos.ts";
import {
  validRank,
  isClosingCard,
  type Card,
  type Style,
  type Story,
} from "./stories.ts";
import type { Dataset, MediaAsset } from "./types.ts";
import type { Preferences, Picks } from "./library.ts";
export const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
  " ",
);
export const dateText = (date: string, exact = true) =>
  new Date(date + "T12:00:00Z").toLocaleDateString("en-AU", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    ...(exact ? { day: "numeric" } : {}),
  });
export const identity = (c: Card) => c.id ?? c.key;
const stat = (v: string | number, label: string) => ({
  value: typeof v === "number" ? number(v) : v,
  label,
});
const bestArt = (birds: string[]) =>
  birds.find((n) => originalArtwork(n)) ??
  birds.find((n) => birdArtwork(n)) ??
  birds[0];
// Use the existing shareable keepsake format. A closing portrait has no
// statistic or private evidence, even when the journal covers a single day.
export function closingPortrait(bird: string, why: string): Card {
  return {
    key: "keepsake",
    id: "closing",
    layout: "portrait",
    title: "Until next time",
    figure: bird,
    detail: "",
    photoSpecies: bird,
    why,
  };
}

export function deck(
  data: Dataset,
  s: MetricResult,
  assets: MediaAsset[],
  prefs: Preferences,
  picks: Picks,
  scope: string,
  regional?: Card,
  walked?: ReadonlySet<string>,
  demo = false,
) {
  const { start, end } = s.period,
    year = Number(start.slice(0, 4)),
    annual = scope === "year",
    all: Card[] = [];
  const label = annual
    ? String(year)
    : scope === "month"
      ? dateText(start, false)
      : "Trip · " +
        dateText(start, false) +
        (start.slice(0, 7) !== end.slice(0, 7)
          ? " – " + dateText(end, false)
          : "");
  const add = (c: Card) => {
    all.push({
      ...c,
      periodLabel: c.periodLabel ?? label,
      ...(demo ? { sample: true as const } : {}),
    });
  };
  const names = new Map(data.species.map((b) => [b.key, b.name])),
    resolve = (keys: string[]) => keys.flatMap((k) => names.get(k) ?? []);
  const art = s.birds.map((b) => b.name),
    featured =
      s.birds.find((b) => b.key === picks.cover)?.name ??
      (demo && art.includes("Splendid Fairywren")
        ? "Splendid Fairywren"
        : bestArt(art));
  const confirmed =
    s.lifers.length > 0 &&
    s.lifers.every((b) => picks.confirmed?.includes(b.key));
  const days = Array.from({ length: 12 }, () => [] as number[]);
  for (const [date] of s.calendar)
    days[+date.slice(5, 7) - 1].push(+date.slice(8));
  const monthlyDays = days.map((ds) => ds.length),
    peak = Math.max(...monthlyDays),
    peaks = months.filter((_, i) => monthlyDays[i] === peak);
  const daily = dailyStats(s),
    firstDates = daily.filter(
      (d) =>
        d.firsts.length >= 2 && d.firsts.length === daily[0]?.firsts.length,
    ),
    bigDates = daily.filter(
      (d) => d.birds.length === s.richestCount && d.birds.length,
    );
  const first =
      firstDates.find((d) => d.date === picks.firsts) ?? firstDates[0],
    big = bigDates.find((d) => d.date === picks.biggest) ?? bigDates[0];
  const achievements = history(data);
  const lastYear = data.lists
    .reduce((last, l) => (l.date && l.date > last ? l.date : last), "")
    .slice(0, 4);
  const eligible = achievements.events
    .filter(
      (e) =>
        scope !== "trip" &&
        (e.date
          ? e.date >= start && e.date <= end
          : annual && (!lastYear || year === Number(lastYear))),
    )
    .sort(
      (a, b) =>
        a.level - b.level ||
        Number(!a.date) - Number(!b.date) ||
        (a.date ?? "").localeCompare(b.date ?? ""),
    );
  // Highlights keeps the largest qualifying life milestone independently
  // of the ascending sequence in All cards.
  const featuredMilestone =
    eligible.findLast((e) => e.scope !== "year") ?? eligible.at(-1);
  let milestone: Card | undefined;
  if (s.species === 1) {
    add({
      key: "keepsake",
      layout: "portrait",
      title: "My birding journal",
      figure: art[0],
      detail:
        s.birdingDays === 1
          ? "One day in the field"
          : number(s.birdingDays) + " birding days",
      photoSpecies: art[0],
      why: "One species in this period.",
    });
  } else if (s.species) {
    add({
      key: "cover",
      layout: "summary",
      title: annual
        ? "My year in birds"
        : scope === "trip"
          ? "My birding trip"
          : "My month in birds",
      figure: number(s.species),
      detail: "species",
      photoSpecies: featured,
      monthlyDays: annual ? monthlyDays : undefined,
      stats: [
        stat(s.checklists, s.checklists === 1 ? "checklist" : "checklists"),
        stat(
          s.birdingDays,
          s.birdingDays === 1 ? "birding day" : "birding days",
        ),
        stat(s.firstRecordedSpecies, confirmed ? "lifers" : "first records"),
      ],
      why: "Distinct countable species and local dates across the selected checklists.",
    });
  }
  for (const e of eligible) {
    const id = "milestone-" + e.scope + "-" + e.level,
      selected = picks.milestoneBirds?.[id],
      birds = resolve(e.birds);
    const known =
      e.birds.length === 1
        ? birds[0]
        : selected && e.birds.includes(selected)
          ? names.get(selected)
          : undefined;
    const list =
      e.scope === "life"
        ? "My life list"
        : e.scope === "year"
          ? "My " + year + " list"
          : "My life list and my " + year + " list";
    const count = number(e.level);
    const addition = number(e.birds.length) + " new species that day";
    add({
      key: "milestone",
      id,
      layout: known || !birds.length ? "portrait" : "gallery",
      title: levelName(e.level),
      figure: known ? "My " + count + "th species" : count + " species",
      detail: !e.date
        ? "In my records · date unknown"
        : known
          ? list
          : list + " · " + addition,
      photoSpecies: known,
      rows: known ? undefined : birds.slice(0, 3),
      dates: e.date ? [e.date] : undefined,
      periodLabel: e.date ? undefined : "My records",
      why: !e.date
        ? "Undated records prevent a reliable crossing date."
        : known && e.birds.length === 1
          ? known +
            " was the only new species in your records for this list that day, taking the count from " +
            number(e.before) +
            " to " +
            count +
            "."
          : known
            ? "You confirmed " + known + " as your " + count + "th species."
            : "Your count rose from " +
              number(e.before) +
              " to " +
              number(e.after) +
              " that day. The birds shown were among the additions. The records don’t tell us which came " +
              count +
              "th.",
    });
    if (e === featuredMilestone) milestone = all.at(-1);
  }
  if (s.species) {
    function outing(d: (typeof daily)[number], discovery: boolean) {
      const n = d.firsts.length,
        keys = discovery ? d.firsts : d.birds;
      add({
        key: discovery ? "firsts-day" : "big-day",
        layout: "gallery",
        title: discovery
          ? n === 2
            ? "Two firsts in a day"
            : number(n) + " firsts in a day"
          : s.birdingDays === 1
            ? "My birding day"
            : "My biggest birding day",
        figure: number(d.birds.length) + " species",
        detail: discovery
          ? number(n) + " new to my records"
          : "Across all my checklists that day",
        rows: resolve(keys).slice(0, 3),
        dates: [d.date],
        why: discovery
          ? "Most first records on one local date. Ties favour the largest species total."
          : "Most distinct species on a local date. Ties favour more first records.",
      });
    }
    if (first) outing(first, true);
    if (big && first?.date !== big.date) outing(big, false);
    for (const m of prefs.memories ?? []) {
      const d = daily.find(
        (d) => d.date === m.date && d.birds.includes(m.bird),
      );
      if (
        m.review ||
        !d ||
        !data.lists.some((l) => m.lists.includes(l.id) && l.date === m.date)
      )
        continue;
      add({
        key: "memory",
        id: "memory-" + m.id,
        memoryId: m.id,
        title: "A day to remember",
        layout: "portrait",
        figure: names.get(m.bird)!,
        detail: number(d.birds.length) + " species that day",
        photoSpecies: names.get(m.bird),
        dates: [m.date],
        why: "You saved this outing in your journal.",
      });
    }
    if (regional)
      add({
        ...regional,
        why: "Lowest positive reporting rates among comparable species. See the survey coverage below.",
      });
    if (s.firstRecordedSpecies)
      add({
        key: "lifers",
        title: confirmed ? "New to my life list" : "New to my records",
        figure: number(s.firstRecordedSpecies),
        detail: confirmed
          ? "Confirmed first sightings"
          : "First in my imported history",
        rows: s.lifers.slice(0, 3).map((b) => b.name),
      });
    if (annual) {
      const trips = prefs.trips
        .filter(
          (t) => t.start <= end && t.end >= start && t.end <= localToday(),
        )
        .map((t) => ({
          t,
          r: summarize(data, {
            start: t.start < start ? start : t.start,
            end: t.end > end ? end : t.end,
            places: t.places.length ? t.places : undefined,
          }),
        }))
        .filter((o) => o.r.species)
        .sort(
          (a, b) =>
            b.r.firstRecordedSpecies - a.r.firstRecordedSpecies ||
            b.r.species - a.r.species,
        );
      const trip = trips.find((o) => o.t.id === picks.trip) ?? trips[0];
      if (trip) {
        const { t, r } = trip;
        add({
          key: "trip",
          layout: "gallery",
          title:
            trips.length > 1 && trip === trips[0]
              ? "My most rewarding trip"
              : "My trip",
          placeLabel: t.name,
          evidencePeriod: r.period,
          figure: number(r.species) + " species",
          detail:
            number(r.firstRecordedSpecies) +
            " first records · " +
            number(r.birdingDays) +
            " days",
          rows: [
            ...new Set([...r.lifers, ...r.birds].map((b) => b.name)),
          ].slice(0, 3),
          why: "Saved trips in this year, ordered by first records and species total.",
        });
      }
      const best = personalBest(data, s, localToday());
      if (best)
        add({
          key: "best",
          layout: "portrait",
          title:
            (best.count === s.species
              ? "I matched my best"
              : "My personal best") + (best.partial ? " so far" : ""),
          figure: number(s.species) + " species",
          detail:
            number(best.count) +
            (best.partial ? " by this point in " : " in ") +
            best.year,
          photoSpecies: bestArt(art.slice(1)),
          evidencePeriod: {
            ...s.period,
            start: best.year + "-01-01",
            end: best.year + "-" + best.cutoff,
          },
          why:
            "Highest comparable previous total through " +
            dateText(year + "-" + best.cutoff) +
            ", with records in every corresponding month.",
        });
    }
    if (s.birds.length >= 5 && s.birds[0].lists !== s.birds.at(-1)!.lists) {
      const extra = s.birds
        .slice(5)
        .filter((b) => b.lists === s.birds[4].lists).length;
      add({
        key: "five",
        title: "My top five birds",
        figure: "",
        detail:
          "By checklists" +
          (extra ? " · " + extra + " more tied at " + s.birds[4].lists : ""),
        rows: s.birds.slice(0, 5).map((b) => b.name + " · " + b.lists),
      });
    }
    const routes = s.routes.filter((r) => walked?.has(r.id)),
      km = routes.length
        ? routes.reduce((t, r) => t + r.km, 0)
        : s.distanceKilometres;
    if (s.checklistsWithDuration || km) {
      const min = s.durationMinutes,
        h = Math.floor(min / 60),
        m = min % 60;
      const time =
        h && m
          ? number(h) + " h " + number(m) + " min"
          : h
            ? number(h)
            : number(m);
      add({
        key: "effort",
        layout: "effort",
        title: "My time in the field",
        figure: s.checklistsWithDuration ? time : number(km),
        detail: !s.checklistsWithDuration
          ? routes.length
            ? "km walked"
            : "km travelled"
          : h && m
            ? "checklist time"
            : h
              ? "hours"
              : "minutes",
        featherSpecies: art.find((n) => speciesFeather(n)),
        stats: [
          ...(km && s.checklistsWithDuration
            ? [stat(number(km) + " km", routes.length ? "walked" : "travelled")]
            : []),
          stat(
            s.birdingDays,
            s.birdingDays === 1 ? "day outdoors" : "days outdoors",
          ),
        ],
        why:
          s.checklistsWithDuration +
          " timed checklists. Durations may overlap. " +
          (routes.length || s.routes.length) +
          " routes with distance.",
      });
    }
    if (annual && s.birdingDays > 1)
      add({
        key: "calendar",
        layout: "calendar",
        title: "My birding calendar",
        figure: number(s.birdingDays),
        detail: "birding days",
        monthlyDays,
        days,
        stats: [
          stat(s.birdingDays, "birding days"),
          stat(
            peaks.length <= 2
              ? peaks.join(" & ") + " · " + peak
              : peaks.length + " tied · " + peak,
            peaks.length > 1 ? "busiest months" : "busiest month",
          ),
          stat(
            s.longestStreak + (s.longestStreak === 1 ? " day" : " days"),
            "longest streak",
          ),
        ],
        why:
          "Distinct local days. Peak months with " +
          peak +
          " days each: " +
          peaks.join(", ") +
          ".",
      });
    if (annual) {
      const groups = new Map<string, typeof prefs.ranks>();
      for (const r of prefs.ranks)
        if (validRank(r) && r.year === year) {
          const k = r.region + "-" + r.basis;
          groups.set(k, [...(groups.get(k) ?? []), r]);
        }
      for (const [k, group] of groups) {
        const latest = group.sort((a, b) => b.asOf.localeCompare(a.asOf))[0],
          best = group.reduce((b, r) => (b.position <= r.position ? b : r));
        const improved =
          best.position < latest.position && best.asOf !== latest.asOf;
        add({
          key: "rank",
          id: "rank-" + k,
          layout: "standing",
          title: "My regional standing",
          figure: "#" + latest.position,
          detail: latest.region,
          rows: ["Ranked by " + latest.basis],
          dates: improved ? [latest.asOf, best.asOf] : [latest.asOf],
          stats: improved ? [stat("#" + best.position, "Best saved rank")] : [],
          photoSpecies: art.includes("Galah") ? "Galah" : bestArt(art.slice(1)),
          sensitive: true,
          why: "Latest and best saved eBird snapshots for the same region, year and measure.",
        });
      }
    }
    const patch = prefs.patches?.find((p) => p.id === picks.patch);
    if (patch) {
      const ps = summarize(data, {
        start,
        end,
        places: patch.places.filter(
          (p) => !s.period.places || s.period.places.includes(p),
        ),
      });
      if (ps.species)
        add({
          key: "patch",
          title: "My patch",
          layout: "portrait",
          figure: number(ps.species) + " species",
          detail: number(ps.birdingDays) + " birding days",
          placeLabel: patch.name,
          evidencePeriod: ps.period,
          photoSpecies: bestArt(ps.birds.map((b) => b.name)),
        });
    }
  }
  const photos = s.speciesMedia.filter((b) => b.photo),
    newPhotos = photoFirsts(data, assets, s);
  if (photos.length)
    add({
      key: "photography",
      title: annual ? "My photography year" : "My bird photography",
      layout: "portrait",
      figure: number(photos.length) + " species",
      detail:
        number(s.media.photo) +
        (s.media.photo === 1 ? " photo · " : " photos · ") +
        number(newPhotos.length) +
        " new to my photo records",
      photoSpecies:
        photos.find((b) => b.key === picks.photograph)?.name ??
        bestArt([...newPhotos, ...photos].map((b) => b.name)),
      why: "Distinct photographed species and first dates in your imported media history.",
    });
  if (s.recordingCount)
    add({
      key: "recordings",
      title: "My Merlin recordings",
      layout: "portrait",
      figure: number(Math.round(s.recordingSeconds!)) + " seconds",
      detail:
        number(s.recordingCount) +
        " WAV " +
        (s.recordingCount === 1 ? "file" : "files"),
    });
  const total = s.media.audio + s.media.photo + s.media.video;
  if (total && (!photos.length || s.media.audio || s.media.video))
    add({
      key: "media",
      title: "My media collection",
      layout: "portrait",
      figure: number(total) + (total === 1 ? " file" : " files"),
      rows: [
        number(s.media.photo) + (s.media.photo === 1 ? " photo" : " photos"),
        number(s.media.audio) + " audio",
        number(s.media.video) + (s.media.video === 1 ? " video" : " videos"),
      ],
      detail: [
        s.media.photo + (s.media.photo === 1 ? " photo" : " photos"),
        s.media.audio + " audio",
        s.media.video + (s.media.video === 1 ? " video" : " videos"),
      ].join(" · "),
    });
  const by = (k: string) => all.find((c) => c.key === k),
    opening =
      by("keepsake") ??
      (s.birdingDays === 1 ? (by("firsts-day") ?? by("big-day")) : by("cover"));
  const day = by("memory") ?? by("firsts-day") ?? by("big-day");
  const pool = [
    opening,
    milestone,
    day,
    by("regional-rarity") ??
      (day?.key === "firsts-day" &&
      s.firstRecordedSpecies === first?.firsts.length
        ? undefined
        : by("lifers")),
    by("photography") ?? by("trip") ?? by("best"),
    by("trip") ?? by("best"),
    !s.species ? by("recordings") : undefined,
    !s.species ? by("media") : undefined,
  ];
  const highlights = [...new Set(pool.filter((c): c is Card => !!c))].slice(
    0,
    s.species === 1
      ? 1
      : s.birdingDays === 1
        ? 2
        : s.species > 0 && s.species < 5
          ? 3
          : 5,
  );
  const effort = by("effort");
  if (effort && s.species > 1) highlights.push(effort);
  const favourite = s.birds.find((b) => b.key === picks.favourite);
  if (favourite)
    add({
      key: "favourite",
      id: "closing",
      title: annual ? "My bird of the year" : "My favourite bird",
      layout: "portrait",
      figure: favourite.name,
      detail: picks.caption?.trim() || "Until next time",
      photoSpecies: favourite.name,
      why: "You chose this bird.",
    });
  else if (
    s.species > 1 ||
    (!s.species && all.length > 1 && s.speciesMedia.length)
  ) {
    // Prefer an illustrated encounter near the end of the selected period.
    // On the same date, prefer a new discovery, then break ties by name.
    const discoveries = new Set(s.lifers.map((b) => b.key));
    const birds = s.species
      ? [...s.birds].sort(
          (a, b) =>
            b.latest.localeCompare(a.latest) ||
            Number(discoveries.has(b.key)) - Number(discoveries.has(a.key)) ||
            a.name.localeCompare(b.name),
        )
      : s.speciesMedia;
    const candidates = birds.map((b) => b.name).filter((n) => n !== featured);
    const closing = bestArt(candidates) ?? birds[0].name;
    add(
      closingPortrait(
        closing,
        s.species
          ? "A bird from your recent sightings in this period. Choose your favourite to give the last card your own caption."
          : "A bird from your media records for this period.",
      ),
    );
  }
  const ending = all.find((c) => c.id === "closing");
  if (ending && highlights.length) {
    if (
      favourite &&
      highlights.length === 1 &&
      highlights[0].photoSpecies === favourite.name
    )
      highlights.pop();
    highlights.push(ending);
  }
  return { all, highlights, firstDates, bigDates, achievements, eligible };
}

export function describe(c: Card, style?: Style) {
  return [
    c.title,
    c.figure,
    c.detail,
    ...(c.stats ?? []).map((a) => a.value + " " + a.label),
    ...(c.key === "media" ? [] : (c.rows ?? [])),
    c.photoSpecies !== c.figure ? c.photoSpecies : "",
    c.featherSpecies && c.featherSpecies + " feather",
    c.periodLabel,
    c.caption,
    c.monthlyDays && (c.key === "calendar" || style === "Calendar")
      ? "Birding days by month. " +
        c.monthlyDays.map((n, i) => months[i] + " " + n).join(", ")
      : "",
    c.days
      ? "Recorded dates. " +
        c.days
          .flatMap((days, i) =>
            days.length
              ? [months[i] + " " + [...days].sort((a, b) => a - b).join(", ")]
              : [],
          )
          .join(". ")
      : "",
    isClosingCard(c)
      ? "Make your own bird recap. QR code for " + appAddressLabel
      : appAddressLabel,
  ]
    .filter(Boolean)
    .join(". ");
}
export const secondsFor = (c: Card) =>
  c.layout === "calendar" ||
  c.layout === "gallery" ||
  (c.key !== "media" && c.rows?.length && c.rows.length >= 3)
    ? 8
    : c.stats?.length || c.key === "media"
      ? 6
      : 4;
export function printCard(c: Card, exact = true, places = false): Card {
  const { dates, placeLabel, days, evidencePeriod, ...rest } = c;
  const date = dates?.map((d) => dateText(d, exact));
  const out: Card = { ...rest };
  if (days && exact) out.days = days;
  if (date) {
    if (c.layout === "standing") out.rows = [c.rows![0], ...date];
    else if (c.key === "list-day")
      out.rows = [date[0], ...(c.rows ?? []).slice(1)];
    else out.periodLabel = date[0];
  }
  if (places && placeLabel) out.caption = placeLabel;
  return out;
}
export function publicStory(cards: Card[], year: number, style: Style): Story {
  return {
    version: 2,
    style,
    year,
    cards: cards.map((c) => {
      const {
        key,
        title,
        figure,
        detail,
        layout,
        stats,
        rows,
        days,
        monthlyDays,
        periodLabel,
        photoSpecies,
        featherSpecies,
        caption,
      } = c;
      return {
        key,
        title,
        figure,
        detail,
        layout,
        stats,
        rows,
        days,
        monthlyDays,
        periodLabel,
        photoSpecies,
        featherSpecies,
        caption,
      };
    }),
  };
}
