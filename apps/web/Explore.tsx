"use client";
import { useState } from "react";
import type { Dataset } from "../../packages/core/types.ts";
import type { MetricResult } from "../../packages/core/metrics.ts";
import type { Preferences } from "../../packages/core/library.ts";
import { validRank, type RankSnapshot } from "../../packages/core/stories.ts";
import Calendar from "./Calendar";
import { BirdHistory, Patches, TripSummary, Effort } from "./History";
export default function Explore({
  data,
  stats,
  year,
  prefs,
  save,
  notify,
  openTrip,
}: {
  data: Dataset;
  stats: MetricResult;
  year: number;
  prefs: Preferences;
  save: (p: Preferences) => void;
  notify: (m: string) => void;
  openTrip: (id: string) => void;
}) {
  const [tab, setTab] = useState("Birds"),
    [query, setQuery] = useState(""),
    [limit, setLimit] = useState(50),
    [openBird, setOpenBird] = useState(""),
    [expandedTrip, setExpandedTrip] = useState(""),
    [onlyFavourites, setOnlyFavourites] = useState(false);
  const birds = stats.birds.filter(
    (b) =>
      (!onlyFavourites || prefs.favourites?.includes(b.key)) &&
      (b.name + " " + b.scientificName)
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const places = stats.placeRows.filter((p) =>
    (p.name + " " + p.region).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section className="page">
      <h1>Explore {year}</h1>
      <div className="tabs">
        {[
          "Birds",
          "Places",
          "Patches",
          "Calendar",
          "Trips",
          "Media",
          "Standings",
        ].map((t) => (
          <button
            className={tab === t ? "selected" : ""}
            key={t}
            onClick={() => {
              setTab(t);
              setQuery("");
              setLimit(50);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {(tab === "Birds" || tab === "Places") && (
        <label className="search">
          Search {tab.toLowerCase()}
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(50);
            }}
          />
        </label>
      )}
      {tab === "Birds" && (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={onlyFavourites}
              onChange={(e) => setOnlyFavourites(e.target.checked)}
            />{" "}
            Favourites only
          </label>
          <div className="list-head">
            <b>Species</b>
            <span>Checklists</span>
          </div>
          {birds.slice(0, limit).map((b) => (
            <details
              key={b.key}
              name="species-history"
              onToggle={(e) => {
                if (e.currentTarget.open) setOpenBird(b.key);
              }}
            >
              <summary className="list-row">
                <b>{b.name}</b>
                <span>{b.lists}</span>
              </summary>
              <p>
                <i>{b.scientificName}</i> · First in your history{" "}
                {b.first ?? "undated"} · Last in this period {b.latest}
              </p>
              <p>
                {b.completeLists} of {stats.completeChecklists} eligible
                complete checklists
                {stats.completeChecklists
                  ? " · " +
                    Math.round(
                      (100 * b.completeLists) / stats.completeChecklists,
                    ) +
                    "% encounter rate"
                  : ""}
              </p>
              <p>
                {b.monthly
                  .map((n, i) =>
                    n
                      ? new Date(2026, i).toLocaleString("en", {
                          month: "short",
                        }) +
                        " " +
                        n
                      : "",
                  )
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {openBird === b.key && (
                <BirdHistory
                  data={data}
                  prefs={prefs}
                  save={save}
                  speciesKey={b.key}
                />
              )}
            </details>
          ))}
          {!birds.length && <p>No matching species.</p>}
        </>
      )}
      {tab === "Patches" && (
        <Patches data={data} prefs={prefs} save={save} year={year} />
      )}
      {tab === "Media" && (
        <>
          <h2>Media coverage</h2>
          <p>
            {stats.media.photo} photos · {stats.media.audio} audio recordings ·{" "}
            {stats.media.video} videos
          </p>
          {stats.speciesMedia.length ? (
            <table>
              <thead>
                <tr>
                  <th>Species</th>
                  <th>Photos</th>
                  <th>Audio</th>
                  <th>Videos</th>
                </tr>
              </thead>
              <tbody>
                {stats.speciesMedia.map((m) => (
                  <tr key={m.key}>
                    <th>{m.name}</th>
                    <td>{m.photo}</td>
                    <td>{m.audio}</td>
                    <td>{m.video}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>Import Macaulay Library metadata to see species coverage.</p>
          )}
        </>
      )}
      {tab === "Places" && (
        <>
          {places.slice(0, limit).map((p) => (
            <details key={p.key}>
              <summary className="list-row">
                <b>{p.name}</b>
                <span>{p.lists} visits</span>
              </summary>
              <p>
                {p.species} species · {p.days} distinct days · First visit{" "}
                {p.first ?? "undated"}
              </p>
            </details>
          ))}
          {!places.length && <p>No matching places.</p>}
        </>
      )}
      {((tab === "Birds" && birds.length > limit) ||
        (tab === "Places" && places.length > limit)) && (
        <button onClick={() => setLimit(limit + 50)}>Show more</button>
      )}
      {tab === "Calendar" && (
        <>
          <Calendar year={year} entries={stats.calendar} />
          <Effort data={data} stats={stats} />
          <details>
            <summary>Daily checklist totals</summary>
            {stats.calendar.map(([d, n]) => (
              <p key={d}>
                {d} · {n}
              </p>
            ))}
          </details>
        </>
      )}
      {tab === "Trips" && (
        <>
          <form
            className="editor"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                start = String(f.get("start")),
                end = String(f.get("end")),
                name = String(f.get("name")).trim();
              if (!name || end < start) {
                notify("Enter a name and an end date on or after the start.");
                return;
              }
              save({
                ...prefs,
                trips: [
                  ...prefs.trips,
                  {
                    id: crypto.randomUUID(),
                    name,
                    start,
                    end,
                    places: f.getAll("places").map(String),
                  },
                ],
              });
              e.currentTarget.reset();
            }}
          >
            <h2>Save a trip</h2>
            <label>
              Trip name
              <input name="name" maxLength={80} required />
            </label>
            <div className="pair">
              <label>
                From
                <input name="start" type="date" required />
              </label>
              <label>
                Through
                <input name="end" type="date" required />
              </label>
            </div>
            <label>
              Places (optional)
              <select size={3} name="places" multiple>
                {data.places.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="primary">Save trip</button>
          </form>
          {prefs.trips.map((t) => (
            <div className="list-row" key={t.id}>
              <div>
                <details
                  name="saved-trips"
                  onToggle={(e) => {
                    if (e.currentTarget.open) setExpandedTrip(t.id);
                  }}
                >
                  <summary>
                    <b>{t.name}</b> · {t.start} to {t.end}
                  </summary>
                  {expandedTrip === t.id && (
                    <TripSummary
                      data={data}
                      trip={t}
                      openRecap={() => openTrip(t.id)}
                    />
                  )}
                </details>
              </div>
              <button
                onClick={() =>
                  save({
                    ...prefs,
                    trips: prefs.trips.filter((v) => v.id !== t.id),
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
        </>
      )}
      {tab === "Standings" && (
        <>
          <form
            className="editor"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const r: RankSnapshot = {
                year,
                region: String(f.get("region")).trim(),
                basis: f.get("basis") as RankSnapshot["basis"],
                position: Number(f.get("rank")),
                source: String(f.get("source")),
                asOf: String(f.get("asOf")),
              };
              if (!validRank(r)) {
                notify("Check the eBird link, standing and observation date.");
                return;
              }
              save({
                ...prefs,
                ranks: [
                  ...prefs.ranks.filter(
                    (old) =>
                      !(
                        old.region === r.region &&
                        old.basis === r.basis &&
                        old.year === year &&
                        old.asOf === r.asOf
                      ),
                  ),
                  r,
                ],
              });
              e.currentTarget.reset();
            }}
          >
            <h2>Record an annual standing</h2>
            <p>
              Open your region’s Top 100 in eBird, select {year}, and copy your
              standing. Your recap shows the latest entry. Saving two dates in
              the year also shows your best recorded standing.
            </p>
            <a
              href="https://ebird.org/explore"
              target="_blank"
              rel="noreferrer"
            >
              Open eBird Explore
            </a>
            <label>
              eBird region
              <input name="region" maxLength={80} required />
            </label>
            <div className="pair">
              <label>
                Rank
                <input name="rank" type="number" min="1" max="100" required />
              </label>
              <label>
                Ranked by
                <select name="basis">
                  <option>species</option>
                  <option>complete checklists</option>
                </select>
              </label>
            </div>
            <label>
              Date checked
              <input name="asOf" type="date" required />
            </label>
            <label>
              eBird leaderboard URL
              <input type="url" name="source" required />
            </label>
            <button className="primary">Save standing</button>
          </form>
          {prefs.ranks
            .filter((r) => r.year === year)
            .map((r, i) => (
              <div className="list-row" key={i}>
                <a href={r.source} target="_blank" rel="noreferrer">
                  #{r.position} · {r.region} · {r.basis} · {r.asOf}
                </a>
                <button
                  onClick={() =>
                    save({
                      ...prefs,
                      ranks: prefs.ranks.filter((v) => v !== r),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
        </>
      )}
    </section>
  );
}
