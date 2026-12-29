import { JournalLink } from "./JournalLink";
import { useState } from "react";
import type {
  Dataset,
  MediaAsset,
  RecordingMetadata,
} from "../../packages/core/types.ts";
import {
  supplementalSummary,
  type MetricResult,
} from "../../packages/core/metrics.ts";
import type { RankSnapshot } from "../../packages/core/stories.ts";

import {
  regionalFinds,
  frequencyLabel,
  type RarityReference,
  type AutomaticRarity,
} from "../../packages/core/rarity";

const definitions: Record<string, string> = {
  effort:
    "Sum of recorded checklist time. Overlaps may count twice. Distances are travelled unless you selected walking routes.",
  calendar:
    "Distinct local dates, busiest months including ties, and consecutive calendar days.",
  milestone:
    "Each species counts once in your imported history for a life list, or once per calendar year for a year list. We name a milestone bird only when it was the sole addition that day or you confirmed it.",
  "firsts-day":
    "First records across the whole history, grouped by local date.",
  photography:
    "We count each species you photographed once and ignore duplicate catalogue numbers. First photos are based on the records you added.",
  best: "Compared with earlier years through the same date, requiring observations in each month.",
  favourite: "Chosen by you from this period.",
  memory: "An outing saved privately in your journal.",
  patch: "Distinct species and days at the selected places.",
  trip: "Distinct species on the selected trip. First records refer to the full journal.",
  keepsake: "One countable species in this period.",
  "big-day":
    "Distinct species across all checklists on each local date. Ties favour more first records.",
  streak:
    "The longest run of consecutive local dates with at least one included checklist.",
  "regional-rarity":
    "The three lowest positive reporting rates among your birds in the selected region. A lower rate means fewer complete eBird checklists recorded the bird. This estimates encounter difficulty across the year. Habitat, season and observer effort also matter. Missing or zero rates are excluded. Ties are alphabetical.",
  cover:
    "Distinct species and local birding dates in the selected records. Multiple forms of the same species count once.",
  checklists:
    "One checklist per submission ID. A checklist can contain many species.",
  top: "Each species counts once per checklist. Species with the highest number of checklists share first place.",
  five: "Ranked by the number of checklists reporting each species. Names break ties for display.",
  lifers:
    "A species qualifies on its earliest known date across the entire imported history. An undated earlier record prevents a dated first.",
  distance:
    "Each route counts once per checklist. Walking totals include only the routes you marked as walked. Otherwise the distance includes all travel modes.",
  minutes:
    "Recorded checklist durations in minutes, counted once per submission. Checklists without duration contribute no minutes.",
  days: "Each distinct local date with at least one included checklist counts once.",
  season: "The month or months with the most distinct birding days.",
  places:
    "Distinct locations in the selected checklists. An eBird location ID identifies a place when available.",
  patches:
    "Locations ranked by the number of selected checklists submitted there.",
  recordings:
    "We add up the lengths of your recordings. We use the year saved in each file or the year you entered.",
  media:
    "We count each Macaulay Library item linked to your selected checklists once. We also include dated items you added separately if the matching checklist is missing.",
  rank: "The latest saved annual eBird standing, or the best of the dated entries you saved during the year.",
};
export default function Evidence({
  date,
  card,
  evidencePeriod,
  stats,
  data,
  media,
  recordings,
  ranks,
  reference,
  automatic,
  walked,
}: {
  date?: string;
  card: string;
  evidencePeriod?: MetricResult["period"];
  stats: MetricResult;
  data: Dataset;
  media: MediaAsset[];
  recordings: RecordingMetadata[];
  ranks: RankSnapshot[];
  reference?: RarityReference;
  automatic?: AutomaticRarity;
  walked?: ReadonlySet<string>;
}) {
  const [open, setOpen] = useState(false),
    [limit, setLimit] = useState(20);
  const key = card.startsWith("rank-")
    ? "rank"
    : card.startsWith("milestone-")
      ? "milestone"
      : card.startsWith("memory-")
        ? "memory"
        : card;
  if (!definitions[key]) return null;
  let records: string[] = [];
  if (open) {
    const period = evidencePeriod ?? stats.period;
    if (key === "regional-rarity" && reference)
      records = [
        reference.region +
          " · " +
          (reference.years || "Imported chart") +
          " · " +
          reference.samples.toLocaleString() +
          " complete checklists",
        ...regionalFinds(data, stats.period, reference, true).map(
          (b) => b.name + " · " + frequencyLabel(b.rate),
        ),
      ];
    else if (key === "regional-rarity" && automatic)
      records = automatic.finds.map(
        (b) => b.name + " · " + frequencyLabel(b.rate),
      );
    else if (key === "rank")
      records = ranks
        .filter(
          (r) =>
            r.year === Number(stats.period.start.slice(0, 4)) &&
            (card === "rank-" + r.region + "-" + r.basis ||
              card === "rank-best-" + r.region + "-" + r.basis),
        )
        .map((r) => r.asOf + " · " + r.region + " · #" + r.position);
    else if (key === "photography")
      records = stats.speciesMedia
        .filter((b) => b.photo)
        .map((b) => b.name + " · " + b.photo + " photos");
    else if (key === "media") {
      const ids = new Set(stats.mediaIds);
      records = media
        .filter((a) => ids.has(a.id))
        .map((a) => "ML" + a.id + " · " + a.format);
    } else if (key === "recordings")
      records = recordings
        .filter((r) => r.year === Number(stats.period.start.slice(0, 4)))
        .map(
          (r) =>
            r.seconds.toFixed(1) +
            " seconds · " +
            r.year +
            " · " +
            (r.yearSource === "assigned"
              ? "year you entered"
              : "year from the file"),
        );
    else {
      const places = new Map(data.places.map((p) => [p.key, p.name]));
      const birds = new Set(
        (key === "top"
          ? stats.birds.filter((b) => b.lists === stats.birds[0]?.lists)
          : stats.birds.slice(0, 5)
        ).map((b) => b.key),
      );
      const first = new Map(stats.lifers.map((b) => [b.key, b.first]));
      const locationFilter = period.places ? new Set(period.places) : null;
      records = data.lists
        .filter(
          (l) =>
            ((key === "milestone" && !date) ||
              (l.date &&
                ((l.date >= period.start && l.date <= period.end) ||
                  (key === "best" &&
                    l.date >= stats.period.start &&
                    l.date.slice(5) <= period.end.slice(5) &&
                    l.date <= stats.period.end)))) &&
            (!locationFilter || (l.place && locationFilter.has(l.place))) &&
            (!date || key === "rank" || l.date === date) &&
            (key !== "minutes" || l.duration !== null) &&
            (key !== "distance" ||
              (l.distance &&
                l.distance > 0 &&
                (!walked?.size || walked.has(l.id)))) &&
            (!["places", "patches"].includes(key) || l.place) &&
            (!(key === "top" || key === "five") ||
              l.observations.some((o) => o.species && birds.has(o.species))) &&
            (key !== "lifers" ||
              l.observations.some(
                (o) => o.species && first.get(o.species) === l.date,
              )),
        )
        .map((l) =>
          [
            l.date ?? "Undated",
            places.get(l.place ?? ""),
            l.id,
            (key === "minutes" || key === "effort") && l.duration !== null
              ? l.duration + " min"
              : null,
            (key === "distance" || key === "effort") &&
            l.distance !== null &&
            (!walked?.size || walked.has(l.id))
              ? l.distance + " km"
              : null,
          ]
            .filter(Boolean)
            .join(" · "),
        )
        .sort();
    }
  }
  return (
    <details
      className="metric-evidence"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>How this was calculated</summary>
      {open && (
        <>
          <p>
            {key === "cover" &&
            !stats.checklists &&
            supplementalSummary(stats) ? (
              "These totals include dated media and sound recordings from the selected period."
            ) : key === "regional-rarity" && automatic ? (
              <>
                {automatic.description} {automatic.coverage}.{" "}
                <JournalLink href={automatic.url}>Study data</JournalLink>
              </>
            ) : (
              definitions[key]
            )}
          </p>
          <p>
            {key === "milestone" && !date
              ? "All imported observations"
              : (evidencePeriod?.start ?? stats.period.start) +
                " to " +
                (evidencePeriod?.end ?? stats.period.end)}{" "}
            · Calculation v{stats.version} · {data.manifest.taxonomy}
          </p>
          <details>
            <summary>
              Supporting records · {records.length.toLocaleString()}
            </summary>
            <ul>
              {records.slice(0, limit).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            {records.length > limit && (
              <button onClick={() => setLimit(limit + 30)}>
                Show more records
              </button>
            )}
          </details>
        </>
      )}
    </details>
  );
}
