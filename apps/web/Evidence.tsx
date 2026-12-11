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
} from "../../packages/core/rarity";

import { personalRarest } from "../../packages/core/stories.ts";
const definitions: Record<string, string> = {
  least:
    "Up to five birds on the fewest of your checklists. This measures your own sightings only. Ties share standing, with illustrated birds shown first, then alphabetical order.",
  "big-day":
    "Distinct species across all checklists on each local date. The card shows the earliest tied date.",
  streak:
    "The longest run of consecutive local dates with at least one included checklist.",
  "regional-rarity":
    "Up to five of your birds with the lowest positive regional reporting rates. Rare means reported on fewer than 1% of complete checklists in your reference chart. Very rare means below 0.3%. Frequencies are weighted by checklist count across the full year. Species with no reports are omitted.",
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
    "Durations from imported WAV headers. Annual totals include files with a recorded or assigned year.",
  media:
    "Distinct Macaulay catalog IDs linked to the selected checklists, plus dated supplemental assets when no matching checklist was imported.",
  rank: "The latest saved annual eBird standing, or the best of the dated entries you saved during the year.",
};
export default function Evidence({
  card,
  stats,
  data,
  media,
  recordings,
  ranks,
  reference,
  walked,
}: {
  card: string;
  stats: MetricResult;
  data: Dataset;
  media: MediaAsset[];
  recordings: RecordingMetadata[];
  ranks: RankSnapshot[];
  reference?: RarityReference;
  walked?: ReadonlySet<string>;
}) {
  const [open, setOpen] = useState(false),
    [limit, setLimit] = useState(20);
  const key = card.startsWith("rank-") ? "rank" : card;
  if (!definitions[key]) return null;
  let records: string[] = [];
  if (open) {
    if (key === "regional-rarity" && reference)
      records = [
        reference.region +
          " · " +
          (reference.years || "Imported chart") +
          " · " +
          reference.samples.toLocaleString() +
          " complete checklists",
        ...regionalFinds(data, stats.period, reference, true).map(
          (b) =>
            b.name +
            " · " +
            frequencyLabel(b.rate) +
            (b.rate < 0.003 ? " · very rare" : b.rate < 0.01 ? " · rare" : ""),
        ),
      ];
    else if (key === "least")
      records = personalRarest(stats).map(
        (b) =>
          b.name + " · " + b.lists + " of " + stats.checklists + " checklists",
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
            (r.yearSource === "assigned" ? "year assigned" : "file metadata"),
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
      const locationFilter = stats.period.places
        ? new Set(stats.period.places)
        : null;
      records = data.lists
        .filter(
          (l) =>
            l.date &&
            l.date >= stats.period.start &&
            l.date <= stats.period.end &&
            (!locationFilter || (l.place && locationFilter.has(l.place))) &&
            (key !== "big-day" || l.date === stats.richestDay) &&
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
            l.date,
            places.get(l.place ?? ""),
            l.id,
            key === "minutes" ? l.duration + " min" : null,
            key === "distance" ? l.distance + " km" : null,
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
            {key === "cover" && !stats.checklists && supplementalSummary(stats)
              ? "Totals from dated media and saved WAV files in the selected period."
              : definitions[key]}
          </p>
          <p>
            {stats.period.start} to {stats.period.end} · Calculation v
            {stats.version} · {data.manifest.taxonomy}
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
