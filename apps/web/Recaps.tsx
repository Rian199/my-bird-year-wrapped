"use client";
import { sitePath } from "../../packages/core/app-address";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CaretLeftIcon,
  CaretRightIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  CheckIcon,
} from "@phosphor-icons/react";
import {
  styles,
  formats,
  makeCards,
  shareStory,
  type Format,
  type Story,
  type Style,
  type Card,
} from "../../packages/core/stories.ts";
import {
  summarize,
  yearPeriod,
  type Period,
} from "../../packages/core/metrics.ts";
import type {
  Dataset,
  MediaAsset,
  RecordingMetadata,
} from "../../packages/core/types.ts";
import type { Preferences } from "../../packages/core/library.ts";
import { birdArtwork, speciesFeather } from "../../packages/core/photos";
import Evidence from "./Evidence";
import RarityReference from "./RarityReference";
import {
  regionalCard,
  demoReference,
  journalEncounterRates,
} from "../../packages/core/rarity";
import { download, withLocalPictures, localPicturesFor } from "./render";
import { useEncounterAtlas } from "./use-encounter-atlas";
import ShareCards from "./ShareCards";
import { makeShareFiles, zipFiles } from "./share-files";
import StoryCanvas from "./StoryCanvas";
function WalkingDistance({
  routes,
  data,
  selected,
  onChange,
  preview,
  visible,
}: {
  routes: ReturnType<typeof summarize>["routes"];
  data: Dataset;
  selected?: ReadonlySet<string>;
  onChange: (ids: Set<string>) => void;
  preview: () => void;
  visible: boolean;
}) {
  const [limit, setLimit] = useState(20);
  const places = useMemo(
    () => new Map(data.places.map((p) => [p.key, p.name])),
    [data],
  );
  const sorted = useMemo(
    () =>
      [...routes].sort(
        (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
      ),
    [routes],
  );
  const count = selected?.size ?? 0;
  const km = sorted
    .reduce((n, r) => n + (!count || selected?.has(r.id) ? r.km : 0), 0)
    .toLocaleString("en");
  return (
    <details className="walking">
      <summary>Walking distance</summary>
      <div className="detail-body">
        <p>
          eBird records distance without travel mode. Select the routes you
          walked for this recap.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={count === routes.length}
            ref={(input) => {
              if (input)
                input.indeterminate = count > 0 && count < routes.length;
            }}
            onChange={(e) =>
              onChange(new Set(e.target.checked ? routes.map((r) => r.id) : []))
            }
          />
          I walked every route
        </label>
        <details>
          <summary>Choose individual routes</summary>
          <div className="route-list">
            {sorted.slice(0, limit).map((r) => (
              <label key={r.id} className="check">
                <input
                  type="checkbox"
                  checked={selected?.has(r.id) ?? false}
                  onChange={(e) => {
                    const ids = new Set(selected);
                    if (e.target.checked) ids.add(r.id);
                    else ids.delete(r.id);
                    onChange(ids);
                  }}
                />
                <span>
                  {r.date}
                  {r.time ? " · " + r.time : ""} · {r.km.toLocaleString("en")}{" "}
                  km<small>{places.get(r.place ?? "") || r.id}</small>
                </span>
              </label>
            ))}
            {limit < routes.length && (
              <button className="plain" onClick={() => setLimit((n) => n + 50)}>
                Show more routes
              </button>
            )}
          </div>
        </details>
        <strong role="status">
          {km} km {count ? "walked" : "travelled"}
        </strong>
        {visible && (
          <button
            className="secondary"
            onClick={() => {
              preview();
              document
                .querySelector(".story-print")
                ?.scrollIntoView({ block: "center" });
            }}
          >
            Preview distance
          </button>
        )}
      </div>
    </details>
  );
}
export function ThemePicker({
  value,
  change,
}: {
  value: Style;
  change: (s: Style) => void;
}) {
  return (
    <fieldset className="theme-picker">
      <legend>Style</legend>
      <div className="themes">
        {styles.map((s) => (
          <button key={s} aria-pressed={s === value} onClick={() => change(s)}>
            <span aria-hidden="true" className="theme-art" data-style={s}>
              {s === "Poster" ? (
                <>
                  <b>26</b>
                  <img src={birdArtwork("Galah")?.url} alt="" />
                </>
              ) : s === "Watercolour" ? (
                <>
                  <b>26</b>
                  <img src={birdArtwork("Australian Magpie")?.url} alt="" />
                </>
              ) : s === "Calendar" ? (
                <img src={sitePath("/art/calendar-preview.png")} alt="" />
              ) : (
                <img src={birdArtwork("Splendid Fairywren")?.url} alt="" />
              )}
              {s === value && (
                <i>
                  <CheckIcon weight="bold" />
                </i>
              )}
            </span>
            {s}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
export function StoryPlayer({
  deckPending = false,
  cards,
  year,
  style,
  format,
  index,
  setIndex,
}: {
  cards: Card[];
  year: number;
  style: Style;
  format: Format;
  index: number;
  setIndex: (i: number) => void;
  deckPending?: boolean;
}) {
  const touch = useRef<{ x: number; y: number } | null>(null);
  const current = Math.min(index, cards.length - 1),
    card = cards[current];
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const renderKey = JSON.stringify([card, style, format, year]);
  if (!card) return <p>Choose a card to preview.</p>;
  const imageSources = new Map<string, { label: string; url: string }>();
  const gallery =
    ["five", "lifers", "least", "regional-rarity", "list-birds"].includes(
      card.key,
    ) ||
    (card.key === "top" && (card.rows?.length ?? 0) > 1);
  const examples = gallery
    ? (card.rows ?? [])
        .slice(
          0,
          card.key === "five" ||
            (!card.figure && ["least", "regional-rarity"].includes(card.key))
            ? 5
            : 3,
        )
        .map((row) => row.split(" · ")[0])
    : [];
  const birdNames = examples.every(
    (name) => birdArtwork(name) || localPicturesFor(card)?.has(name),
  )
    ? [card.photoSpecies, ...examples]
    : [card.photoSpecies];
  for (const name of birdNames) {
    if (name) {
      const artwork = birdArtwork(name);
      const reference =
        artwork?.references.find((url) => url.includes("/photos/")) ??
        artwork?.references[0];
      if (artwork && reference)
        imageSources.set(name, {
          label:
            name +
            (artwork.kind === "illustration"
              ? " · AI artwork reference"
              : " · photograph"),
          url: reference,
        });
    }
  }
  const feather = card.featherSpecies && speciesFeather(card.featherSpecies);
  if (feather)
    imageSources.set(feather.photo, {
      label: card.featherSpecies + " feather",
      url: feather.photo,
    });
  function move(n: number) {
    setIndex(Math.max(0, Math.min(cards.length - 1, current + n)));
  }
  return (
    <div
      className="player"
      data-format={format}
      tabIndex={0}
      role="group"
      aria-label="Recap viewer"
      onKeyDown={(e) => {
        if ((e.target as Element).closest("dialog")) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          move(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <div className="stage">
        <button
          className="round prev"
          disabled={!current}
          onClick={() => move(-1)}
          aria-label="Previous card"
        >
          <CaretLeftIcon weight="bold" />
        </button>
        <div
          className="print-wrap"
          onTouchStart={(e) => {
            touch.current = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
            };
          }}
          onTouchEnd={(e) => {
            if (!touch.current) return;
            const dx = e.changedTouches[0].clientX - touch.current.x,
              dy = e.changedTouches[0].clientY - touch.current.y;
            if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy))
              move(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <div className="segments" aria-hidden="true">
            {cards.map((_, i) => (
              <i className={i <= current ? "filled" : ""} key={i} />
            ))}
          </div>
          <StoryCanvas
            renderKey={renderKey}
            card={card}
            year={year}
            style={style}
            format={format}
            onReady={setCanvas}
          />
        </div>
        <p className="card-position" aria-live="polite">
          {current + 1} of {cards.length}{" "}
          <span className="sr">{card.title}</span>
        </p>
        <button
          className="round next"
          disabled={current === cards.length - 1}
          onClick={() => move(1)}
          aria-label="Next card"
        >
          <CaretRightIcon weight="bold" />
        </button>
      </div>
      <ShareCards
        deckPending={deckPending}
        cards={cards}
        index={current}
        year={year}
        style={style}
        format={format}
        canvas={canvas?.dataset.renderKey === renderKey ? canvas : null}
      />
      {!!localPicturesFor(card)?.size && (
        <small>
          Personal pictures are included in downloaded images and video only.
        </small>
      )}
      {imageSources.size > 0 && (
        <details className="photo-sources">
          <summary>Artwork credits</summary>
          {[...imageSources.values()].map((source) => (
            <a
              href={source.url}
              key={source.url}
              target="_blank"
              rel="noreferrer"
            >
              {source.label}
            </a>
          ))}
        </details>
      )}
      {card.key === "thanks" && (
        <video
          aria-label="A closing thank-you from My Bird Year Wrapped"
          controls
          playsInline
          preload="none"
          className="closing-video"
          src={sitePath("/art/thank-you.mp4")}
        />
      )}
    </div>
  );
}
export default function Recaps({
  isDemo,
  initialTrip,
  data,
  media,
  recordings,
  prefs,
  year,
  savePrefs,
  notify,
  publish,
}: {
  isDemo: boolean;
  initialTrip: string;
  data: Dataset;
  media: MediaAsset[];
  recordings: RecordingMetadata[];
  prefs: Preferences;
  year: number;
  savePrefs: (p: Preferences) => void;
  notify: (s: string) => void;
  publish?: (story: Story) => Promise<void>;
}) {
  const [scope, setScope] = useState(initialTrip ? "trip" : "year"),
    [month, setMonth] = useState("01"),
    [tripId, setTripId] = useState(initialTrip || prefs.trips[0]?.id || "");
  const trip = prefs.trips.find((t) => t.id === tripId);
  const period = useMemo<Period>(() => {
    if (scope === "trip" && trip)
      return {
        start: trip.start,
        end: trip.end,
        places: trip.places.length ? trip.places : undefined,
      };
    if (scope === "month") {
      const d = new Date(Date.UTC(year, Number(month), 0))
        .toISOString()
        .slice(0, 10);
      return { start: year + "-" + month + "-01", end: d };
    }
    return yearPeriod(year);
  }, [scope, trip, month, year]);
  const storyYear = Number(period.start.slice(0, 4));
  const stats = useMemo(
    () => summarize(data, period, media, recordings),
    [data, period, media, recordings],
  );
  const selectionKey = JSON.stringify([data.manifest.hash, scope, period]);
  const [walking, setWalking] = useState<{ key: string; ids: Set<string> }>();
  const walked = walking?.key === selectionKey ? walking.ids : undefined;
  const requestedChart =
    prefs.rarityReference ?? (isDemo ? demoReference : undefined);
  const chartCard = useMemo(
    () => requestedChart && regionalCard(data, period, requestedChart),
    [data, period, requestedChart],
  );
  const reference = chartCard ? requestedChart : undefined;
  const needsSurvey = !reference && stats.birds.length > 0;
  const { atlas, failed } = useEncounterAtlas(needsSurvey);
  const deckPending = needsSurvey && !atlas && !failed;
  const automatic = useMemo(
    () =>
      !reference && (atlas || failed)
        ? journalEncounterRates(data, period, atlas)
        : undefined,
    [data, period, reference, atlas, failed],
  );
  const regional = chartCard ?? automatic?.card;
  const [localArt, setLocalArt] = useState<Map<string, HTMLImageElement>>(
    new Map(),
  );
  const unillustrated = (regional?.rows ?? [])
    .map((row) => row.split(" · ")[0])
    .filter((name) => !birdArtwork(name));
  const all = useMemo(() => {
    const cards = makeCards(
      stats,
      period,
      prefs.ranks,
      scope === "trip"
        ? "Your birding trip"
        : scope === "month"
          ? "Your bird month"
          : "Your bird year",
      walked,
    );
    if (regional) {
      const after = cards.findIndex((c) => c.key === "five");
      cards.splice(
        after < 0 ? 1 : after + 1,
        0,
        withLocalPictures(
          { ...regional, periodLabel: cards[0]?.periodLabel },
          localArt,
        ),
      );
    }
    if (isDemo) for (const card of cards) card.sample = true;
    return cards;
  }, [isDemo, stats, period, prefs.ranks, regional, scope, walked, localArt]);
  const [order, setOrder] = useState<string[]>([]),
    [hidden, setHidden] = useState<string[]>([]),
    [places, setPlaces] = useState(false),
    [index, setIndex] = useState(0);
  const ordered = useMemo(
    () =>
      [...all].sort((a, b) => {
        const i = order.indexOf(a.key),
          j = order.indexOf(b.key);
        return (i < 0 ? 999 : i) - (j < 0 ? 999 : j);
      }),
    [all, order],
  );
  const cards = useMemo(
    () =>
      ordered.filter(
        (c) => !hidden.includes(c.key) && (!c.sensitive || places),
      ),
    [ordered, hidden, places],
  );
  const ix = Math.min(index, cards.length - 1);
  useEffect(() => {
    setIndex(0);
  }, [scope, year, month, tripId]);
  const format = prefs.format,
    style = prefs.style;
  function reorder(key: string, d: number) {
    const keys = ordered.map((c) => c.key),
      i = keys.indexOf(key);
    [keys[i], keys[i + d]] = [keys[i + d], keys[i]];
    setOrder(keys);
  }
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  async function saveDeck() {
    if (!cards.length || exportProgress) return;
    setExportProgress("Preparing images…");
    try {
      const files = await makeShareFiles(
        cards,
        storyYear,
        style,
        format,
        new AbortController().signal,
        setExportProgress,
        false,
      );
      download(
        await zipFiles(
          files,
          "my-bird-year-" + storyYear + "-" + format.toLowerCase() + ".zip",
        ),
      );
      notify("Recap images saved.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setExportProgress(null);
    }
  }
  return (
    <section className="recap-layout">
      <div className="recap-panel">
        <h1>{isDemo ? "Sample recap" : "Your " + storyYear + " recap"}</h1>
        <ThemePicker
          value={style}
          change={(s) => savePrefs({ ...prefs, style: s })}
        />
        <fieldset>
          <legend>Format</legend>
          <div className="formats">
            {(Object.keys(formats) as Format[]).map((f) => (
              <button
                aria-pressed={format === f}
                key={f}
                onClick={() => savePrefs({ ...prefs, format: f })}
              >
                <i className={"ratio " + f} />
                <span>
                  {f}
                  <small>
                    {f === "Story" ? "9:16" : f === "Portrait" ? "4:5" : "1:1"}
                  </small>
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        <details>
          <summary>Choose period and cards</summary>
          <div className="detail-body">
            <label>
              Period{" "}
              <select value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="year">Year</option>
                <option value="month">Month</option>
                {prefs.trips.length > 0 && (
                  <option value="trip">Saved trip</option>
                )}
              </select>
            </label>
            {scope === "month" && (
              <label>
                Month{" "}
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                >
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i} value={String(i + 1).padStart(2, "0")}>
                      {new Date(2026, i).toLocaleDateString("en", {
                        month: "long",
                      })}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {scope === "trip" && (
              <label>
                Trip{" "}
                <select
                  value={tripId}
                  onChange={(e) => setTripId(e.target.value)}
                >
                  {prefs.trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={places}
                onChange={(e) => setPlaces(e.target.checked)}
              />{" "}
              Include place names and regional standings
            </label>
            {ordered
              .filter((c) => places || !c.sensitive)
              .map((c) => {
                const i = ordered.indexOf(c);
                return (
                  <div className="edit-row" key={c.key}>
                    <label>
                      <input
                        type="checkbox"
                        checked={!hidden.includes(c.key)}
                        onChange={() =>
                          setHidden(
                            hidden.includes(c.key)
                              ? hidden.filter((k) => k !== c.key)
                              : [...hidden, c.key],
                          )
                        }
                      />{" "}
                      {c.title}
                    </label>
                    <button
                      className="icon"
                      aria-label={"Move " + c.title + " up"}
                      disabled={i === 0}
                      onClick={() => reorder(c.key, -1)}
                    >
                      <ArrowUpIcon />
                    </button>
                    <button
                      className="icon"
                      aria-label={"Move " + c.title + " down"}
                      disabled={i === ordered.length - 1}
                      onClick={() => reorder(c.key, 1)}
                    >
                      <ArrowDownIcon />
                    </button>
                  </div>
                );
              })}
          </div>
          <button
            disabled={!cards.length || deckPending || Boolean(exportProgress)}
            onClick={() => void saveDeck()}
          >
            {exportProgress ?? "Download selected cards as ZIP"}
          </button>
        </details>
        {stats.routes.length > 0 && (
          <WalkingDistance
            key={selectionKey}
            routes={stats.routes}
            data={data}
            selected={walked}
            onChange={(ids) => setWalking({ key: selectionKey, ids })}
            preview={() => {
              const ix = cards.findIndex((c) => c.key === "distance");
              if (ix >= 0) setIndex(ix);
            }}
            visible={cards.some((c) => c.key === "distance")}
          />
        )}
        <RarityReference
          atlasStatus={
            !needsSurvey || atlas
              ? undefined
              : failed
                ? "World survey data could not load. Reload to retry."
                : "Loading survey data…"
          }
          automatic={reference ? undefined : automatic}
          rows={regional?.rows}
          missing={unillustrated}
          pictures={localArt}
          setPicture={(name, image) =>
            setLocalArt((old) => {
              const result = new Map(old);
              if (image) result.set(name, image);
              else result.delete(name);
              return result;
            })
          }
          preview={
            cards.some((c) => c.key === "regional-rarity")
              ? () => {
                  setIndex(cards.findIndex((c) => c.key === "regional-rarity"));
                  document
                    .querySelector(".story-print")
                    ?.scrollIntoView({ block: "center" });
                }
              : undefined
          }
          demo={reference?.demo === true}
          key={data.manifest.hash}
          regions={[
            ...new Set(data.places.map((p) => p.region).filter(Boolean)),
          ].sort()}
          value={prefs.rarityReference}
          onChange={(ref) => savePrefs({ ...prefs, rarityReference: ref })}
        />
        {publish && !cards.some((c) => localPicturesFor(c)?.size) && (
          <button
            className="secondary"
            disabled={!cards.length || deckPending}
            onClick={() =>
              void publish(shareStory(cards, storyYear, style, places)).catch(
                (e) => notify(e.message),
              )
            }
          >
            Publish selected cards
          </button>
        )}
      </div>
      <StoryPlayer
        deckPending={deckPending}
        cards={cards}
        year={storyYear}
        style={style}
        format={format}
        index={index}
        setIndex={setIndex}
      />
      {cards[ix] && (
        <Evidence
          key={cards[ix].key}
          card={cards[ix].key}
          stats={stats}
          data={data}
          media={media}
          recordings={recordings}
          walked={walked}
          reference={reference}
          automatic={reference ? undefined : automatic}
          ranks={prefs.ranks}
        />
      )}
    </section>
  );
}
