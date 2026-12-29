"use client";
import { JournalLink } from "./JournalLink";
import { cloudPhotos, photoPage } from "./photo-cloud";
import { EncounterDetails } from "./RarityReference";
import { useEncounterAtlas } from "./use-encounter-atlas";
import { journalEncounterRates } from "../../packages/core/rarity";
import { useMemo, useState } from "react";
import type { Dataset } from "../../packages/core/types.ts";
import type { MetricResult } from "../../packages/core/metrics.ts";
import type { Preferences } from "../../packages/core/library.ts";
import { validRank, type RankSnapshot } from "../../packages/core/stories.ts";
import { PlacesPicker, SavedOutings, Targets } from "./Outings";
import { months, dateText } from "../../packages/core/recap";
import { localToday } from "../../packages/core/achievements";
import { birdArtwork, albumSource } from "../../packages/core/photos";
import Calendar from "./Calendar";
import { BirdHistory, Patches, TripSummary, Effort } from "./History";
export default function Explore({
  data,
  stats,
  year,
  prefs,
  save,
  notify,
  initial,
  openCard,
  openTrip,
}: {
  data: Dataset;
  stats: MetricResult;
  year: number;
  prefs: Preferences;
  save: (p: Preferences) => void | Promise<boolean>;
  notify: (m: string) => void;
  initial: string;
  openCard: (key: string) => void;
  openTrip: (id: string) => void;
}) {
  const [showSurvey, toggleSurvey] = useState(false);
  const { atlas, failed } = useEncounterAtlas(showSurvey);
  const survey = useMemo(
    () =>
      showSurvey && (atlas || failed)
        ? journalEncounterRates(data, stats.period, atlas)
        : undefined,
    [showSurvey, data, stats.period, atlas, failed],
  );
  const [date, setDate] = useState(""),
    [filter, setFilter] = useState(
      initial === "Firsts" ? "First records" : "All species",
    );
  const photographed = new Set(
    stats.speciesMedia.filter((b) => b.photo).map((b) => b.key),
  );
  const [tab, setTab] = useState(initial === "Firsts" ? "Birds" : initial),
    [query, setQuery] = useState(""),
    [limit, setLimit] = useState(50),
    [openBird, setOpenBird] = useState(""),
    [expandedTrip, setExpandedTrip] = useState(""),
    [onlyFavourites, setOnlyFavourites] = useState(false);
  const birds = stats.birds.filter(
    (b) =>
      (filter !== "First records" || b.first === b.firstInPeriod) &&
      (filter !== "One day" || b.firstInPeriod === b.latest) &&
      (filter !== "No linked photo" || !photographed.has(b.key)) &&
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
        {["Birds", "Calendar", "Places", "Media"].map((t) => (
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
      <div className="actions">
        {["Places", "Patches", "Trips"].includes(tab) && (
          <>
            <button onClick={() => setTab("Patches")}>
              Group into a patch
            </button>
            <button onClick={() => setTab("Trips")}>Trips</button>
          </>
        )}
        {["Birds", "Standings"].includes(tab) && (
          <button className="under" onClick={() => setTab("Standings")}>
            Optional standings
          </button>
        )}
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
          <details onToggle={(e) => toggleSurvey(e.currentTarget.open)}>
            <summary>Compare survey reporting rates</summary>
            <p>
              Checklist counts show how often you recorded each bird. Survey
              rates describe how often other observers reported it in the
              reference data.
            </p>
            {survey ? (
              <EncounterDetails comparison={survey} />
            ) : (
              <p role="status">Loading survey data…</p>
            )}
            {failed && (
              <p>World survey unavailable. Showing available local matches.</p>
            )}
          </details>
          <label>
            Show{" "}
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {[
                "All species",
                "First records",
                "One day",
                "No linked photo",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={onlyFavourites}
              onChange={(e) => setOnlyFavourites(e.target.checked)}
            />{" "}
            Favourites only
          </label>
          {birds.slice(0, limit).some((b) => birdArtwork(b.name)?.album) && (
            <small>
              Additional illustrations by{" "}
              <JournalLink href={albumSource}>Bird Album · Huashu</JournalLink>{" "}
              (
              <JournalLink href="https://creativecommons.org/licenses/by/4.0/">
                CC BY 4.0
              </JournalLink>
              )
            </small>
          )}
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
                <b className="bird-link">
                  {birdArtwork(b.name) && (
                    <img
                      loading="lazy"
                      src={birdArtwork(b.name)?.url}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.hidden = true;
                      }}
                    />
                  )}
                  {b.name}
                  {birdArtwork(b.name)?.credit && (
                    <small>Photo © {birdArtwork(b.name)?.credit}</small>
                  )}
                </b>
                <span>{b.lists} ›</span>
              </summary>
              {cloudPhotos && (
                <p>
                  <a
                    href={photoPage("submit", b.key)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Contribute a photo of {b.name}
                  </a>
                </p>
              )}
              <p>
                <i>{b.scientificName}</i> · First in your history{" "}
                {b.first ? dateText(b.first) : "undated"} · Last in this period{" "}
                {dateText(b.latest)}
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
              <div className="monthly-strip">
                {b.monthly.map((n, i) => (
                  <span key={i} data-seen={!!n}>
                    {months[i]}
                    <b>{n}</b>
                  </span>
                ))}
              </div>
              <button
                onClick={() => {
                  save({
                    ...prefs,
                    choices: {
                      ...prefs.choices,
                      [year]: {
                        ...prefs.choices?.[year],
                        favourite: b.key,
                        caption: "",
                      },
                    },
                  });
                  openCard("favourite");
                }}
              >
                Make a card
              </button>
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
        <section className="media-coverage">
          <h2>Media coverage</h2>
          <div className="media-info">
            <h3>Macaulay Library · {year}</h3>
            {stats.media.photo || stats.media.audio || stats.media.video ? (
              <p>
                {stats.media.photo}{" "}
                {stats.media.photo === 1 ? "photo" : "photos"} ·{" "}
                {stats.media.audio}{" "}
                {stats.media.audio === 1
                  ? "audio recording"
                  : "audio recordings"}{" "}
                · {stats.media.video}{" "}
                {stats.media.video === 1 ? "video" : "videos"}
              </p>
            ) : (
              <p>
                To see which birds have linked photos, videos or sounds, choose{" "}
                <b>Update from eBird or Merlin</b>, then <b>Other files</b> and
                add your Macaulay Library spreadsheet (CSV).
              </p>
            )}
          </div>
          <p>
            Photos you add to outings or recap cards don’t count towards these
            totals.
          </p>
          <button
            onClick={() => {
              setTab("Birds");
              setFilter("No linked photo");
              setQuery("");
              setOnlyFavourites(false);
              setLimit(50);
            }}
          >
            Recorded without a linked photo
          </button>
          {!!stats.speciesMedia.length && (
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
          )}
        </section>
      )}
      {tab === "Places" && (
        <>
          {places.slice(0, limit).map((p) => (
            <details key={p.key}>
              <summary className="list-row">
                <b>{p.name}</b>
                <span>{p.lists} checklists</span>
              </summary>
              <p>
                {p.species} species · {p.days} distinct{" "}
                {p.days === 1 ? "day" : "days"} · First visit{" "}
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
          <p>
            {stats.birdingDays} {stats.birdingDays === 1 ? "day" : "days"} ·
            Longest streak {stats.longestStreak}{" "}
            {stats.longestStreak === 1 ? "day" : "days"}
          </p>
          <Calendar
            data={data}
            year={year}
            entries={stats.calendar}
            selectDay={setDate}
          />
          <SavedOutings
            key={date}
            {...{ date, data, prefs, save, notify, openCard }}
          />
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
            <p>
              Choose past dates for a recap or future dates for a target list.
            </p>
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
            <PlacesPicker data={data} />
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
                    <b>{t.name}</b> ·{" "}
                    {t.start > localToday()
                      ? "Planned"
                      : t.end < localToday()
                        ? "Past trip"
                        : "Underway"}{" "}
                    · {t.start} to {t.end}
                  </summary>
                  {expandedTrip === t.id && (
                    <Targets
                      {...{ data, prefs, save }}
                      id={t.id}
                      places={t.places}
                      start={t.start}
                      end={t.end}
                    />
                  )}
                  {expandedTrip === t.id && t.start <= localToday() && (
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
              Link to the eBird leaderboard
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
