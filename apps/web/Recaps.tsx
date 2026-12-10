"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CaretLeftIcon,
  CaretRightIcon,
  DownloadSimpleIcon,
  ExportIcon,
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
import Evidence from "./Evidence";
import { drawCard, download, savePng } from "./render";
import StoryCanvas from "./StoryCanvas";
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
        {styles.map((s, i) => (
          <button key={s} aria-pressed={s === value} onClick={() => change(s)}>
            <span aria-hidden="true" className={"theme-art theme-" + i}>
              {i === 0 ? (
                <>
                  <b>26</b>
                  <img src="/art/galah.webp" alt="" />
                </>
              ) : i === 1 ? (
                <img src="/art/fairywren-plate.webp" alt="" />
              ) : (
                <img src="/art/calendar-preview.png" alt="" />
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
  cards,
  year,
  style,
  format,
  index,
  setIndex,
  onReady,
  renderKey,
}: {
  cards: Card[];
  year: number;
  style: Style;
  format: Format;
  index: number;
  setIndex: (i: number) => void;
  onReady?: (el: HTMLCanvasElement | null) => void;
  renderKey?: string;
}) {
  const touch = useRef<{ x: number; y: number } | null>(null);
  const current = Math.min(index, cards.length - 1),
    card = cards[current];
  if (!card) return <p>Choose a card to preview.</p>;
  function move(n: number) {
    setIndex(Math.max(0, Math.min(cards.length - 1, current + n)));
  }
  return (
    <div
      className="player"
      data-format={format}
      tabIndex={0}
      aria-label="Recap viewer"
      onKeyDown={(e) => {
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
            onReady={onReady}
          />
        </div>
        <button
          className="round next"
          disabled={current === cards.length - 1}
          onClick={() => move(1)}
          aria-label="Next card"
        >
          <CaretRightIcon weight="bold" />
        </button>
      </div>
      <p className="card-position" aria-live="polite">
        {current + 1} of {cards.length} <span className="sr">{card.title}</span>
      </p>
      {card.key === "thanks" && (
        <video
          aria-label="A closing thank-you from My Bird Year Wrapped"
          controls
          playsInline
          preload="none"
          className="closing-video"
          src="/art/thank-you.mp4"
        />
      )}
    </div>
  );
}
export default function Recaps({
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
  const all = useMemo(
    () =>
      makeCards(
        stats,
        period,
        prefs.ranks,
        scope === "trip"
          ? "Your birding trip"
          : scope === "month"
            ? "Your bird month"
            : "Your bird year",
      ),
    [stats, period, prefs.ranks, scope],
  );
  const [order, setOrder] = useState<string[]>([]),
    [hidden, setHidden] = useState<string[]>([]),
    [places, setPlaces] = useState(false),
    [index, setIndex] = useState(0),
    [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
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
  const renderKey = [
    cards[ix]?.key,
    storyYear,
    prefs.style,
    prefs.format,
    scope,
    period.start,
    period.end,
    tripId,
    data.manifest.hash,
  ].join("|");
  const printable = canvas?.dataset.renderKey === renderKey;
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
      const { ZipWriter, BlobWriter, BlobReader } =
        await import("@zip.js/zip.js");
      const zip = new ZipWriter(new BlobWriter("application/zip"), {
        useWebWorkers: false,
        level: 0,
      });
      const page = document.createElement("canvas");
      for (const [i, card] of cards.entries()) {
        setExportProgress(
          "Saving card " + (i + 1) + " of " + cards.length + "…",
        );
        await drawCard(page, card, storyYear, style, format);
        const name =
          String(i + 1).padStart(2, "0") +
          "-" +
          (card.key.startsWith("rank-") ? "standing" : card.key) +
          ".png";
        await zip.add(name, new BlobReader(await savePng(page, name)));
      }
      download(
        new File(
          [await zip.close()],
          "my-bird-year-" + storyYear + "-" + format.toLowerCase() + ".zip",
          { type: "application/zip" },
        ),
      );
      notify("Recap images saved.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setExportProgress(null);
    }
  }
  async function save(share = false) {
    try {
      if (!canvas || !cards[ix]) return;
      const file = await savePng(
        canvas,
        "my-bird-year-" + storyYear + "-" + cards[ix].key + ".png",
      );
      if (share && navigator.canShare?.({ files: [file] }))
        await navigator.share({ files: [file], title: "My Bird Year Wrapped" });
      else {
        download(file);
        notify("PNG saved.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") notify((e as Error).message);
    }
  }
  return (
    <section className="recap-layout">
      <div className="recap-panel">
        <h1>Your {storyYear} recap</h1>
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
        <div className="actions">
          <button
            className="primary"
            disabled={!canvas || !printable}
            onClick={() => void save()}
          >
            <DownloadSimpleIcon /> Save this card
          </button>
          <button
            className="plain"
            disabled={!canvas || !printable}
            onClick={() => void save(true)}
          >
            <ExportIcon /> Share image
          </button>
        </div>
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
            disabled={!cards.length || Boolean(exportProgress)}
            onClick={() => void saveDeck()}
          >
            {exportProgress ?? "Download selected cards as ZIP"}
          </button>
        </details>
        {publish && (
          <button
            className="secondary"
            disabled={!cards.length}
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
        cards={cards}
        year={storyYear}
        style={style}
        format={format}
        index={index}
        setIndex={setIndex}
        onReady={setCanvas}
        renderKey={renderKey}
      />
      {cards[ix] && (
        <Evidence
          key={cards[ix].key}
          card={cards[ix].key}
          stats={stats}
          data={data}
          media={media}
          recordings={recordings}
          ranks={prefs.ranks}
        />
      )}
    </section>
  );
}
