"use client";
import { useMemo, useState } from "react";
import type { Dataset } from "../../packages/core/types.ts";
import type { Preferences, Patch, Trip } from "../../packages/core/library.ts";
import {
  summarize,
  yearPeriod,
  type MetricResult,
} from "../../packages/core/metrics.ts";
import { PlacesPicker, Targets } from "./Outings";
import Calendar from "./Calendar";

type HistoryProps = {
  data: Dataset;
  prefs: Preferences;
  save: (p: Preferences) => void;
};
export function BirdHistory({
  data,
  prefs,
  save,
  speciesKey,
}: HistoryProps & { speciesKey: string }) {
  const [limit, setLimit] = useState(3);
  const entries = useMemo(
    () =>
      data.lists
        .filter((l) => l.observations.some((o) => o.species === speciesKey))
        .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")),
    [data, speciesKey],
  );
  const places = useMemo(
    () => new Map(data.places.map((p) => [p.key, p.name])),
    [data.places],
  );
  const favourites = prefs.favourites ?? [];
  return (
    <>
      <button
        aria-pressed={favourites.includes(speciesKey)}
        onClick={() =>
          save({
            ...prefs,
            favourites: favourites.includes(speciesKey)
              ? favourites.filter((id) => id !== speciesKey)
              : [...favourites, speciesKey],
          })
        }
      >
        Favourite species
      </button>
      <details>
        <summary>Add a private note</summary>
        <form
          className="editor"
          onSubmit={(e) => {
            e.preventDefault();
            const text = String(
              new FormData(e.currentTarget).get("note"),
            ).trim();
            const notes = { ...prefs.notes };
            if (text) notes[speciesKey] = text;
            else delete notes[speciesKey];
            save({ ...prefs, notes });
          }}
        >
          <label>
            Private species note
            <textarea
              name="note"
              maxLength={2000}
              defaultValue={prefs.notes?.[speciesKey] ?? ""}
            />
          </label>
          <button>Save note</button>
        </form>
      </details>
      <h3>Encounter history · All years</h3>
      {entries.slice(0, limit).map((l) => (
        <div className="history-entry" key={l.id}>
          <strong>
            {l.date ?? "Undated"} ·{" "}
            {places.get(l.place ?? "") ?? "Unknown place"}
          </strong>
          <div>
            {l.time ?? ""} {l.protocol} ·{" "}
            {l.observations
              .filter((o) => o.species === speciesKey)
              .map((o) => o.count ?? "present")
              .join(", ")}
          </div>
          {l.note && <p>{l.note}</p>}
          {l.observations
            .filter((o) => o.species === speciesKey)
            .map((o) => (
              <div key={o.sourceTaxon}>
                {o.breedingCode && (
                  <small>Breeding code {o.breedingCode}</small>
                )}
                {o.note && <p>{o.note}</p>}
              </div>
            ))}
        </div>
      ))}
      {entries.length > limit && (
        <button onClick={() => setLimit(entries.length)}>
          {limit === 3 ? "All records" : "Show more encounters"}
        </button>
      )}
    </>
  );
}

function PatchStats({
  data,
  patch,
  year,
}: {
  data: Dataset;
  patch: Patch;
  year: number;
}) {
  const s = useMemo(
    () => summarize(data, { ...yearPeriod(year), places: patch.places }),
    [data, year, patch],
  );
  return (
    <>
      <p>
        {s.checklists} checklists · {s.species} species · {s.birdingDays}{" "}
        birding days
      </p>
      <Calendar year={year} entries={s.calendar} />
    </>
  );
}
export function Patches({
  data,
  prefs,
  save,
  year,
}: HistoryProps & { year: number }) {
  const [open, setOpen] = useState("");
  const patches = prefs.patches ?? [];
  return (
    <>
      <form
        className="editor"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const name = String(f.get("name")).trim(),
            places = f.getAll("places").map(String);
          if (!name || !places.length) return;
          save({
            ...prefs,
            patches: [...patches, { id: crypto.randomUUID(), name, places }],
          });
          e.currentTarget.reset();
        }}
      >
        <h2>Save a local patch</h2>
        <label>
          Patch name
          <input name="name" maxLength={80} required />
        </label>
        <PlacesPicker data={data} required />
        <button className="primary">Save patch</button>
      </form>
      {patches.map((p) => (
        <details
          key={p.id}
          name="local-patches"
          onToggle={(e) => {
            if (e.currentTarget.open) setOpen(p.id);
          }}
        >
          <summary>{p.name}</summary>
          {open === p.id && (
            <Targets {...{ data, prefs, save }} id={p.id} places={p.places} />
          )}
          {open === p.id && <PatchStats data={data} patch={p} year={year} />}
          <button
            onClick={() =>
              save({ ...prefs, patches: patches.filter((x) => x.id !== p.id) })
            }
          >
            Remove patch
          </button>
        </details>
      ))}
    </>
  );
}
export function YearComparison({
  current,
  previous,
}: {
  current: MetricResult;
  previous: MetricResult;
}) {
  const year = Number(current.period.start.slice(0, 4)),
    months = Number(current.period.end.slice(5, 7));
  const these = new Set(current.birds.map((b) => b.key)),
    those = new Set(previous.birds.map((b) => b.key));
  const onlyNow = current.birds.filter((b) => !those.has(b.key)),
    onlyBefore = previous.birds.filter((b) => !these.has(b.key));
  const counts = (stats: MetricResult) =>
    Array.from(
      { length: months },
      (_, m) =>
        stats.birds.filter((b) => Number(b.firstInPeriod.slice(5, 7)) <= m + 1)
          .length,
    );
  const now = counts(current),
    before = counts(previous),
    max = Math.max(1, ...now, ...before);
  const points = (v: number[]) =>
    [
      "8,104",
      ...v.map(
        (n, i) => 8 + (304 * (i + 1)) / months + "," + (104 - (94 * n) / max),
      ),
    ].join(" ");
  return (
    <details className="comparison">
      <summary>Compare species by year</summary>
      <h3>Cumulative species</h3>
      <svg
        role="img"
        aria-label={`Cumulative species through ${current.period.end}. ${year - 1}, ${before.at(-1)}. ${year}, ${now.at(-1)}.`}
        viewBox="0 0 320 112"
      >
        <path
          d="M8 6 V104 H314"
          fill="none"
          stroke="currentColor"
          opacity=".35"
        />
        <polyline
          points={points(before)}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <polyline
          points={points(now)}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
      </svg>
      <p>
        {year} solid · {year - 1} dashed
      </p>
      <details>
        <summary>Monthly totals</summary>
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th>{year - 1}</th>
              <th>{year}</th>
            </tr>
          </thead>
          <tbody>
            {now.map((n, i) => (
              <tr key={i}>
                <th>
                  {new Date(2000, i, 1).toLocaleString("en", {
                    month: "short",
                  })}
                </th>
                <td>{before[i]}</td>
                <td>{n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {[
        { label: year, list: onlyNow },
        { label: year - 1, list: onlyBefore },
      ].map(({ label, list }) => {
        return (
          <details key={String(label)}>
            <summary>
              Only in {String(label)} · {list.length}
            </summary>
            <p>
              {list
                .map((b) => b.name)
                .sort()
                .join(", ") || "No species unique to this period."}
            </p>
          </details>
        );
      })}
    </details>
  );
}

export function TripSummary({
  data,
  trip,
  openRecap,
}: {
  data: Dataset;
  trip: Trip;
  openRecap: () => void;
}) {
  const stats = useMemo(
    () =>
      summarize(data, {
        start: trip.start,
        end: trip.end,
        places: trip.places.length ? trip.places : undefined,
      }),
    [data, trip],
  );
  return (
    <>
      <p>
        {stats.species} species · {stats.firstRecordedSpecies} first records ·{" "}
        {stats.checklists} checklists
      </p>
      <details>
        <summary>Trip species</summary>
        <p>
          {stats.birds.map((b) => b.name).join(", ") || "No species recorded."}
        </p>
      </details>
      <button onClick={openRecap}>Open trip recap</button>
    </>
  );
}

export function Effort({
  data,
  stats,
}: {
  data: Dataset;
  stats: MetricResult;
}) {
  const [open, setOpen] = useState(false),
    [limit, setLimit] = useState(25);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Recorded effort and counts</summary>
      {open && (
        <>
          <table>
            <thead>
              <tr>
                <th>Measure</th>
                <th>Total</th>
                <th>Coverage</th>
              </tr>
            </thead>
            <tbody>
              {[
                [
                  "Recorded time",
                  stats.checklistsWithDuration
                    ? stats.durationMinutes + " min"
                    : "Unknown",
                  stats.checklistsWithDuration + " timed checklists",
                ],
                [
                  "Distance",
                  stats.checklistsWithDistance
                    ? stats.distanceKilometres + " km"
                    : "Unknown",
                  stats.checklistsWithDistance + " checklists with distance",
                ],
                [
                  "Reported area",
                  stats.areaHectares + " ha",
                  stats.checklistsWithArea + " checklists with area",
                ],
                [
                  "Group outings",
                  stats.groupChecklists,
                  stats.checklistsWithObservers + " checklists with party size",
                ],
                [
                  "Individuals counted",
                  stats.individuals,
                  stats.presenceOnly + " presence-only records excluded",
                ],
              ].map(([label, total, coverage]) => (
                <tr key={label}>
                  <th>{label}</th>
                  <td>{total}</td>
                  <td>{coverage}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Time, distance and area are added once per checklist. Repeated
            visits can cover the same ground. Group outings have at least two
            observers.
          </p>
          <details>
            <summary>Source checklists</summary>
            {data.lists
              .filter(
                (l) =>
                  l.date &&
                  l.date >= stats.period.start &&
                  l.date <= stats.period.end,
              )
              .slice(0, limit)
              .map((l) => (
                <p key={l.id}>
                  {[
                    l.date,
                    l.id,
                    l.duration === null ? null : l.duration + " min",
                    l.distance === null ? null : l.distance + " km",
                    l.areaHectares === undefined
                      ? null
                      : l.areaHectares + " ha",
                    l.observers === undefined
                      ? null
                      : l.observers + " observers",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ))}
            {stats.checklists > limit && (
              <button onClick={() => setLimit(limit + 25)}>
                Show more checklists
              </button>
            )}
          </details>
        </>
      )}
    </details>
  );
}
