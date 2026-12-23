"use client";
import { ThemePicker, QuickStyles } from "./StylePicker";
export { ThemePicker } from "./StylePicker";
import { sitePath } from "../../packages/core/app-address";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  CaretLeftIcon,
  CaretRightIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ArrowsOutSimpleIcon,
  HandSwipeLeftIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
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
import {
  birdArtwork,
  speciesFeather,
  speciesPhoto,
} from "../../packages/core/photos";
import Evidence from "./Evidence";
import RarityReference from "./RarityReference";
import {
  regionalCard,
  journalEncounterRates,
} from "../../packages/core/rarity";
import {
  withLocalPictures,
  localPicturesFor,
  galleryBirds,
  photoSubjects,
  type LocalPicture,
} from "./card-pictures";
import type { CardComposition } from "./render";
import {
  CardPhotos,
  MissingArtwork,
  ScrapbookButton,
  useCardPhotos,
  type ChangePicture,
  type Scrapbook,
} from "./CardPhotos";
import { useEncounterAtlas } from "./use-encounter-atlas";
import ShareCards from "./ShareCards";
import { deck, dateText, months, identity } from "../../packages/core/recap";
import { nextLevel, levelName } from "../../packages/core/achievements";
import type { Picks } from "../../packages/core/library";
import { localPhoto, photoImage } from "./local-photos";
import StoryCanvas from "./StoryCanvas";
import { usePersonalPhotos } from "./PersonalPhotos";
const modes = ["All cards", "Highlights", "One picture"] as const;
const defaultMode = modes[0];

function WalkingDistance({
  routes,
  data,
  selected,
  onChange,
  preview,
  visible,
  included,
}: {
  routes: ReturnType<typeof summarize>["routes"];
  data: Dataset;
  selected?: ReadonlySet<string>;
  onChange: (ids: Set<string>) => void;
  preview: () => void;
  visible: boolean;
  included: boolean;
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
  const group = useId();
  const [partial, setPartial] = useState(count > 0 && count < routes.length);
  const km = sorted
    .reduce((n, r) => n + (!count || selected?.has(r.id) ? r.km : 0), 0)
    .toLocaleString("en");
  return (
    <details className="walking">
      <summary>Distance travelled or walked?</summary>
      <div className="detail-body">
        <p>
          eBird gives the length of each route, but doesn’t tell us how you
          travelled. Leave the first option selected if you’re unsure.
        </p>
        <fieldset className="distance-choices">
          <legend>What should the time in the field card show?</legend>
          <label className="check">
            <input
              type="radio"
              name={group}
              checked={!partial && !count}
              onChange={() => {
                setPartial(false);
                onChange(new Set());
              }}
            />
            All travel, including driving and cycling
          </label>
          <label className="check">
            <input
              type="radio"
              name={group}
              checked={!partial && count === routes.length}
              onChange={() => {
                setPartial(false);
                onChange(new Set(routes.map((r) => r.id)));
              }}
            />
            I walked every route
          </label>
          {routes.length > 1 && (
            <label className="check">
              <input
                type="radio"
                name={group}
                checked={partial}
                onChange={() => {
                  setPartial(true);
                  onChange(new Set());
                }}
              />
              Count only the routes I walked
            </label>
          )}
        </fieldset>
        {partial && (
          <>
            <p>
              Tick each route you walked. Other routes still count towards your
              time in the field.
            </p>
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
                    {dateText(r.date)}
                    {r.time ? " · " + r.time : ""} · {r.km.toLocaleString("en")}{" "}
                    km<small>{places.get(r.place ?? "") || r.id}</small>
                  </span>
                </label>
              ))}
              {limit < routes.length && (
                <button
                  className="plain"
                  onClick={() => setLimit((n) => n + 50)}
                >
                  Show more routes
                </button>
              )}
            </div>
          </>
        )}
        <strong role="status">
          {partial && !count ? "No walks selected yet. Still showing " : ""}
          {km} km {count ? "walked" : "travelled"}
          {partial && count > 0
            ? " · " + count + " of " + routes.length + " routes"
            : ""}
        </strong>
        {visible && (
          <button className="secondary" onClick={preview}>
            {included ? "View distance card" : "Add distance card"}
          </button>
        )}
      </div>
    </details>
  );
}
const formatNotes: Record<Format, [string, string]> = {
  Portrait: ["4:5", "For social posts"],
  Square: ["1:1", "For grids and group chats"],
  Story: ["9:16", "For full-screen phone stories"],
};

export function FormatPicker({
  value,
  change,
}: {
  value: Format;
  change: (f: Format) => void;
}) {
  return (
    <fieldset className="format-picker picture-options">
      <legend>Choose your format</legend>
      <div className="formats">
        {(["Story", "Portrait", "Square"] as const).map((f) => {
          const [ratio, note] = formatNotes[f];
          return (
            <button
              key={f}
              aria-pressed={value === f}
              onClick={() => change(f)}
            >
              <span className="format-heading">
                <i aria-hidden="true" className={"ratio " + f} />
                {f} <span>{ratio}</span>
              </span>
              <small>{note}</small>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
export function StoryPlayer({
  publish,
  deckPending = false,
  cards,
  year,
  style,
  format,
  index,
  setIndex,
  changeStyle,
  changePicture,
  scrapbook,
}: {
  scrapbook?: Scrapbook;
  changePicture?: ChangePicture;
  changeStyle?: (style: Style) => void;
  cards: Card[];
  year: number;
  style: Style;
  format: Format;
  index: number;
  setIndex: (i: number) => void;
  publish?: (story: Story) => Promise<void>;
  deckPending?: boolean;
}) {
  const touch = useRef<{ x: number; y: number } | null>(null);
  const current = Math.min(index, cards.length - 1),
    card = cards[current];
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [expanded, expand] = useState(false);
  const [layer, setLayer] = useState<HTMLDivElement | null>(null);
  const [layout, setLayout] = useState<CardComposition>();
  const zoom = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const renderKey = JSON.stringify([card, style, format, year]);
  // A bird can occur on consecutive cards. Only mount its camera once
  // the current artwork is ready, so tab order follows the new card.
  const readyCanvas = canvas?.dataset.renderKey === renderKey ? canvas : null;
  if (!card) return <p>Choose a card to preview.</p>;
  const missing = readyCanvas && layout?.missingPictures;
  const imageSources = new Map<string, { label: string; url: string }>();
  const examples = galleryBirds(card);
  const loaded = examples.filter(
    (n) => birdArtwork(n) || localPicturesFor(card)?.has(n),
  );
  const birdNames = [
    card.photoSpecies,
    ...(localPicturesFor(card)?.size || loaded.length === examples.length
      ? loaded
      : card.layout === "gallery"
        ? loaded.slice(0, 1)
        : []),
  ];
  for (const name of birdNames) {
    if (name) {
      const local = localPicturesFor(card)?.get(name);
      if (local) {
        if (local.credit)
          imageSources.set(name, {
            label: name + " · Photo © " + local.credit,
            url: local.image.src,
          });
        const sample = local.sample && speciesPhoto(name);
        if (sample)
          imageSources.set(name, {
            label: name + " · sample photograph",
            url: sample.photo,
          });
        continue;
      }
      const artwork = birdArtwork(name);
      const reference =
        artwork?.references.find((url) => url.includes("/photos/")) ??
        artwork?.references[0] ??
        (artwork?.credit ? artwork.url : undefined);
      if (artwork && reference)
        imageSources.set(name, {
          label:
            name +
            (artwork.credit
              ? " · Photo © " + artwork.credit
              : artwork.album
                ? " · Bird Album by Huashu · AI illustration · CC BY 4.0"
                : artwork.kind === "illustration"
                  ? " · AI artwork reference"
                  : " · photograph"),
          url: reference,
        });
    }
  }
  if (
    card.featherSpecies &&
    localPicturesFor(card)?.get(card.featherSpecies)?.sample
  ) {
    const source = speciesPhoto(card.featherSpecies);
    if (source)
      imageSources.set(card.featherSpecies, {
        label: card.featherSpecies + " · sample photograph",
        url: source.photo,
      });
  }
  const feather = card.featherSpecies && speciesFeather(card.featherSpecies);
  if (feather && !localPicturesFor(card)?.has(card.featherSpecies!))
    imageSources.set(feather.photo, {
      label:
        card.featherSpecies +
        " feather" +
        (feather.credit ? " · Photo © " + feather.credit : ""),
      url: feather.photo,
    });
  function move(n: number) {
    const to = current + n;
    if (to >= 0 && to < cards.length) setIndex(to);
  }
  function swipe(dx: number, dy: number) {
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
  }
  const position = (
    <>
      Card {current + 1} of {cards.length}{" "}
      <span className="sr">{card.title}</span>
    </>
  );
  return (
    <div
      className="player"
      data-format={format}
      tabIndex={0}
      role="group"
      aria-label="Recap viewer"
      onKeyDown={(e) => {
        if ((e.target as Element).closest("dialog, .quick-styles")) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          move(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <div className="stage">
        {changeStyle && <QuickStyles value={style} change={changeStyle} />}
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
            if (
              e.touches.length !== 1 ||
              (e.target as Element).closest(".photo-pin")
            ) {
              touch.current = null;
              return;
            }
            touch.current = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
            };
          }}
          onTouchEnd={(e) => {
            if (!touch.current) return;
            const dx = e.changedTouches[0].clientX - touch.current.x,
              dy = e.changedTouches[0].clientY - touch.current.y;
            swipe(dx, dy);
            touch.current = null;
          }}
          onTouchCancel={() => {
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
            onLayout={setLayout}
          />
          <button
            className="enlarge-print"
            type="button"
            ref={opener}
            aria-label="View recap full screen"
            aria-haspopup="dialog"
            onClick={() => {
              expand(true);
              zoom.current?.showModal();
            }}
          >
            {!scrapbook?.editing && (
              <ArrowsOutSimpleIcon weight="bold" aria-hidden="true" />
            )}
          </button>
          {scrapbook?.editing && <div className="photo-pins" ref={setLayer} />}
        </div>
        <p className="card-position" aria-live="polite">
          {position}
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
      <dialog
        className="zoom-card"
        ref={zoom}
        aria-label="Full-screen recap"
        onClose={(event) => {
          // A queued close can arrive after a second tap has reopened the dialog.
          if (event.currentTarget.open) return;
          drag.current = null;
          expand(false);
          opener.current?.focus({ preventScroll: true });
        }}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            move(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        <div className="zoom-top">
          {cards.length > 1 && (
            <span>
              <HandSwipeLeftIcon aria-hidden="true" /> Swipe to browse
            </span>
          )}
          <button type="button" onClick={() => zoom.current?.close()}>
            Close <XIcon weight="bold" aria-hidden="true" />
          </button>
        </div>
        <div
          className="zoom-stage"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0 || cards.length === 1) {
              drag.current = null;
              return;
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const start = drag.current;
            if (!start || start.id !== e.pointerId) return;
            const dx = e.clientX - start.x;
            const edge = dx > 0 ? current === 0 : current === cards.length - 1;
            e.currentTarget.style.setProperty(
              "--swipe-x",
              Math.max(-70, Math.min(70, dx * (edge ? 0.1 : 0.45))) + "px",
            );
          }}
          onPointerUp={(e) => {
            const start = drag.current;
            if (!start || start.id !== e.pointerId) return;
            drag.current = null;
            e.currentTarget.style.removeProperty("--swipe-x");
            swipe(e.clientX - start.x, e.clientY - start.y);
          }}
          onLostPointerCapture={(e) => {
            drag.current = null;
            e.currentTarget.style.removeProperty("--swipe-x");
          }}
        >
          {expanded && (
            <StoryCanvas
              card={card}
              year={year}
              style={style}
              format={format}
            />
          )}
        </div>
        <div className="zoom-nav">
          {cards.length > 1 && (
            <button
              className="round"
              type="button"
              disabled={!current}
              onClick={() => move(-1)}
              aria-label="Previous card"
            >
              <CaretLeftIcon weight="bold" />
            </button>
          )}
          <div className="zoom-position" aria-live="polite" aria-atomic="true">
            {position}
            {cards.length > 1 && (
              <div className="segments" aria-hidden="true">
                {cards.map((_, i) => (
                  <i key={i} className={i <= current ? "filled" : ""} />
                ))}
              </div>
            )}
          </div>
          {cards.length > 1 && (
            <button
              className="round"
              type="button"
              disabled={current === cards.length - 1}
              onClick={() => move(1)}
              aria-label="Next card"
            >
              <CaretRightIcon weight="bold" />
            </button>
          )}
        </div>
      </dialog>
      {scrapbook && changePicture && (
        <>
          {missing && !scrapbook.editing ? (
            <MissingArtwork names={missing} book={scrapbook} />
          ) : (
            <ScrapbookButton book={scrapbook} card={card} />
          )}
          <CardPhotos
            key={identity(card)}
            card={card}
            change={changePicture}
            book={scrapbook}
            layer={layer}
            nextPicture={() => {
              for (let offset = 1; offset < cards.length; offset++) {
                const next = (current + offset) % cards.length;
                if (photoSubjects(cards[next]).length) return setIndex(next);
              }
            }}
            layout={readyCanvas ? layout : undefined}
            format={format}
          />
        </>
      )}
      <ShareCards
        publish={publish}
        deckPending={deckPending}
        cards={cards}
        index={current}
        year={year}
        style={style}
        format={format}
        canvas={readyCanvas}
      />
      {card.why && (
        <details>
          <summary>Why this one?</summary>
          <p>{card.why}</p>
        </details>
      )}
      {imageSources.size > 0 && (
        <details className="photo-sources">
          <summary>Artwork credits</summary>
          {[...imageSources.values()].map((source) => (
            <a
              href={source.url}
              key={source.label}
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
  initialCard,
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
  initialCard: string;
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
  const counts = useMemo(() => {
    const counts = Array<number>(12).fill(0);
    const ids = new Set(data.lists.map((l) => l.id));
    for (const l of data.lists)
      if (l.date?.startsWith(year + "-")) counts[+l.date.slice(5, 7) - 1]++;
    for (const a of media)
      if (a.date?.startsWith(year + "-") && !ids.has(a.checklist ?? ""))
        counts[+a.date.slice(5, 7) - 1]++;
    return counts;
  }, [data, year, media]);
  const latest = String(
    Math.max(1, counts.findLastIndex((n) => n > 0) + 1),
  ).padStart(2, "0");
  const [scope, setScope] = useState(initialTrip ? "trip" : "year"),
    [month, setMonth] = useState(latest),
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
  const requestedChart = prefs.rarityReference;
  const chartCard = useMemo(
    () => requestedChart && regionalCard(data, period, requestedChart),
    [data, period, requestedChart],
  );
  const reference = chartCard ? requestedChart : undefined;
  // The sample has no precise coordinates. Use the bundled Australian
  // survey immediately instead of fetching a worldwide grid it cannot use.
  const needsSurvey = !reference && !isDemo && stats.birds.length > 0;
  const { atlas, failed } = useEncounterAtlas(needsSurvey);
  const deckPending = needsSurvey && !atlas && !failed;
  const automatic = useMemo(
    () =>
      !reference && (isDemo || atlas || failed)
        ? journalEncounterRates(data, period, atlas)
        : undefined,
    [data, period, reference, isDemo, atlas, failed],
  );
  const regional = chartCard ?? automatic?.card;
  const [localArt, setLocalArt] = useState<Map<string, HTMLImageElement>>(
    new Map(),
  );
  const unillustrated = (regional?.rows ?? [])
    .map((row) => row.split(" · ")[0])
    .filter((name) => !birdArtwork(name));
  const choiceId =
    scope === "year"
      ? String(year)
      : scope === "trip"
        ? "trip-" + tripId
        : year + "-" + month;
  const picks = prefs.choices?.[choiceId] ?? emptyPicks;
  const update = (change: Picks) =>
    savePrefs({
      ...prefs,
      journalVersion: 2,
      choices: { ...prefs.choices, [choiceId]: { ...picks, ...change } },
    });
  const { style, format } = prefs;
  const [mode, setMode] = useState<(typeof modes)[number]>(defaultMode),
    [custom, setCustom] = useState<string[] | null>(null),
    [current, setCurrent] = useState(
      initialCard === "favourite" ? "closing" : initialCard,
    ),
    [edit, setEdit] = useState(false);
  const photoAccess = usePersonalPhotos();
  const [photos, setPhotos] = useState<Map<string, HTMLImageElement>>(
    new Map(),
  );
  const result = useMemo(
    () =>
      deck(data, stats, media, prefs, picks, scope, regional, walked, isDemo),
    [data, stats, media, prefs, picks, scope, regional, walked, isDemo],
  );
  const { all, highlights, achievements, eligible } = result;
  useEffect(() => {
    if (!photoAccess) return;
    let live = true;
    for (const m of prefs.memories ?? [])
      void localPhoto(m.id)
        .then(async (blob) => {
          if (!blob) return;
          const img = await photoImage(blob);
          if (live) setPhotos((old) => new Map(old).set("memory-" + m.id, img));
        })
        .catch(() => notify("A local photo could not be loaded."));
    return () => {
      live = false;
    };
  }, [prefs.memories, notify, photoAccess]);
  const sourceCards = useMemo(() => {
    const list = custom
      ? custom.flatMap((k) => all.find((c) => identity(c) === k) ?? [])
      : mode === "All cards"
        ? all
        : mode === "One picture"
          ? [all.find((c) => c.key === "cover") ?? highlights[0]].filter(
              Boolean,
            )
          : highlights;
    return list.map((c) => {
      const pictures = new Map<string, LocalPicture>();
      if (photoAccess && c.key === "regional-rarity") {
        for (const [name, image] of localArt)
          pictures.set(name, { image, framed: false });
      }
      if (photoAccess && c.memoryId && c.photoSpecies) {
        const image = photos.get(identity(c));
        if (image) pictures.set(c.photoSpecies, { image, framed: true });
      }
      return withLocalPictures({ ...c }, pictures);
    });
  }, [all, highlights, mode, custom, photos, localArt, photoAccess]);
  const { cards, changePicture, scrapbook } = useCardPhotos(
    sourceCards,
    choiceId,
  );
  const ix = Math.max(
      0,
      cards.findIndex((c) => identity(c) === current),
    ),
    active = cards[ix];
  function setIndex(i: number) {
    if (cards[i]) setCurrent(identity(cards[i]));
  }
  function reset(next: (typeof modes)[number] = defaultMode) {
    setMode(next);
    setCurrent("");
    setCustom(null);
  }
  function returnToCards() {
    setEdit(false);
    requestAnimationFrame(() => {
      const viewer = document.querySelector<HTMLElement>(".studio .player");
      viewer?.focus({ preventScroll: true });
      viewer?.scrollIntoView({ block: "nearest" });
    });
  }
  function include(ids: string[], id: string) {
    // Adding a story keeps the optional invitation at the end.
    return ids.at(-1) === "closing"
      ? [...ids.slice(0, -1), id, "closing"]
      : [...ids, id];
  }
  function showCard(cardKey: string) {
    const target = all.find((c) => c.key === cardKey);
    if (!target) return;
    const id = identity(target);
    if (!cards.some((c) => identity(c) === id))
      setCustom(include(cards.map(identity), id));
    setCurrent(id);
    returnToCards();
  }
  function toggle(c: Card) {
    if (active) setCurrent(identity(active));
    const ids = cards.map(identity),
      k = identity(c);
    setCustom(ids.includes(k) ? ids.filter((id) => id !== k) : include(ids, k));
  }
  function reorder(i: number, n: number) {
    if (active) setCurrent(identity(active));
    const ids = cards.map(identity);
    [ids[i], ids[i + n]] = [ids[i + n], ids[i]];
    setCustom(ids);
  }
  const periodTitle =
    scope === "month"
      ? new Date(period.start + "T12:00:00Z").toLocaleString("en-AU", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })
      : scope === "trip"
        ? trip?.name
        : year;
  const sortedBirds = [...stats.birds].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  function birdChoice(title: string, field: "cover" | "favourite") {
    return (
      <label>
        {title}
        <select
          value={picks[field] ?? ""}
          onChange={(e) => {
            update({
              [field]: e.target.value,
              ...(field === "favourite" ? { caption: "" } : {}),
            });
            if (field === "favourite" && e.target.value) {
              if (custom && !custom.includes("closing"))
                setCustom([...custom, "closing"]);
              setCurrent("closing");
            }
          }}
        >
          <option value="">
            {field === "cover" ? "Suggested bird" : "Skip"}
          </option>
          {sortedBirds.map((b) => (
            <option key={b.key} value={b.key}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const changeStyle = (style: Style) => savePrefs({ ...prefs, style });
  return (
    <section className="recap-layout studio">
      <header className="studio-header">
        <h1 tabIndex={-1}>
          {isDemo ? "Sample recap" : "Your recap"} · {periodTitle}
        </h1>
        <button
          className="under"
          aria-expanded={edit}
          aria-controls="card-options"
          onClick={() => (edit ? returnToCards() : setEdit(true))}
        >
          {edit ? "Done editing" : "Edit cards"}
        </button>
      </header>
      {active ? (
        <StoryPlayer
          {...{
            cards,
            format,
            style,
            deckPending,
            publish,
            setIndex,
            changeStyle,
          }}
          scrapbook={scrapbook}
          changePicture={changePicture}
          year={storyYear}
          index={ix}
        />
      ) : (
        <div className="empty">
          <h2>
            {all.length ? "Choose a card" : "No records for " + periodTitle}
          </h2>
          {all.length ? (
            <button onClick={() => reset()}>Reset to all cards</button>
          ) : (
            <>
              <p>Choose a period with sightings or dated media.</p>
              {scope === "month" && counts.some(Boolean) && (
                <button onClick={() => setMonth(latest)}>
                  Show {months[+latest - 1]}
                </button>
              )}{" "}
              <button
                onClick={() => {
                  setScope("year");
                  reset();
                }}
              >
                View year
              </button>
            </>
          )}
        </div>
      )}
      <div className="recap-panel" id="card-options">
        {!edit && (
          <>
            <ThemePicker value={style} change={changeStyle} />
            <ScrapbookButton book={scrapbook} card={active} />
          </>
        )}
        <fieldset className="period-options">
          <legend>Which dates should your recap cover?</legend>
          <div className="period">
            <label>
              <span className="sr">Period</span>
              <select
                value={scope}
                onChange={(e) => {
                  setScope(e.target.value);
                  setMonth(latest);
                  reset();
                }}
              >
                <option value="year">Full year · {year}</option>
                <option value="month">One month</option>
                {!!prefs.trips.length && (
                  <option value="trip">Saved trip</option>
                )}
              </select>
            </label>
            {scope === "month" && (
              <label>
                <span>Month</span>
                <select
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value);
                    reset();
                  }}
                >
                  {counts.map((n, i) => (
                    <option key={i} value={String(i + 1).padStart(2, "0")}>
                      {months[i]} · {n} {n === 1 ? "record" : "records"}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {scope === "trip" && (
              <label>
                <span>Trip</span>
                <select
                  value={tripId}
                  onChange={(e) => {
                    setTripId(e.target.value);
                    reset();
                  }}
                >
                  {prefs.trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </fieldset>
        <fieldset className="card-choices">
          <legend>Which cards would you like?</legend>
          <div className="modes">
            {modes.map((m) => (
              <button
                key={m}
                aria-pressed={m === mode && !custom}
                onClick={() => reset(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <p>
            {custom
              ? "Your own selection, in the order shown."
              : mode === "Highlights"
                ? "We’ve picked your highlights. You can share them as they are."
                : mode === "One picture"
                  ? "Just the opening card for a quick update."
                  : "Every available card, including extra statistics."}
          </p>
          {!edit && (
            <button className="under" onClick={() => setEdit(true)}>
              Choose and reorder cards
            </button>
          )}
        </fieldset>
        {edit && (
          <section className="edit-cards">
            <p>
              Tick the cards to include. Use the arrows to change their order.
              Choose Highlights for a shorter selection.
            </p>
            <div className="heading-row">
              <h2>{cards.length} selected</h2>
              <button className="under" onClick={() => reset()}>
                Reset to all cards
              </button>
            </div>
            {[
              ...cards,
              ...all.filter(
                (c) => !cards.some((v) => identity(c) === identity(v)),
              ),
            ].map((c, i) => {
              const on = i < cards.length;
              const closing = identity(c) === "closing";
              return (
                <div className="edit-row" key={identity(c)}>
                  <label>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggle(c)}
                    />
                    <Mini
                      card={c}
                      style={style}
                      year={storyYear}
                      format={format}
                    />
                    <span>
                      {c.title}
                      <small>
                        {closing
                          ? c.figure + " · Closing card with QR code"
                          : c.key === "milestone"
                            ? [
                                c.figure,
                                c.dates?.[0] && dateText(c.dates[0]),
                                c.detail,
                              ]
                                .filter(Boolean)
                                .join(" · ")
                            : c.key === "rank"
                              ? c.detail
                              : c.figure}
                      </small>
                    </span>
                  </label>
                  {on && !closing && (
                    <>
                      <button
                        className="icon"
                        aria-label={"Move " + c.title + " up"}
                        disabled={!i}
                        onClick={() => reorder(i, -1)}
                      >
                        <ArrowUpIcon />
                      </button>
                      <button
                        className="icon"
                        aria-label={"Move " + c.title + " down"}
                        disabled={
                          i === cards.length - 1 ||
                          cards[i + 1]?.id === "closing"
                        }
                        onClick={() => reorder(i, 1)}
                      >
                        <ArrowDownIcon />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
            <button className="secondary" onClick={returnToCards}>
              Back to my recap
            </button>
          </section>
        )}
        {edit && (
          <>
            <ThemePicker value={style} change={changeStyle} />
            <ScrapbookButton book={scrapbook} card={active} />
          </>
        )}
        <FormatPicker
          value={format}
          change={(format) => savePrefs({ ...prefs, format })}
        />
        {active?.key === "cover" && birdChoice("Featured bird", "cover")}
        {active?.key === "photography" && (
          <label>
            Photographed bird
            <select
              value={picks.photograph ?? ""}
              onChange={(e) => update({ photograph: e.target.value })}
            >
              <option value="">Suggested bird</option>
              {stats.speciesMedia
                .filter((b) => b.photo)
                .map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        {stats.species > 0 && (
          <details open={edit || undefined}>
            <summary>Personalise your recap</summary>
            {birdChoice(
              scope === "year" ? "My bird of the year" : "My favourite bird",
              "favourite",
            )}
            {picks.favourite && (
              <label>
                Personal caption
                <input
                  maxLength={85}
                  key={choiceId + picks.favourite}
                  defaultValue={picks.caption ?? ""}
                  onBlur={(e) => update({ caption: e.target.value })}
                />
              </label>
            )}
            {(["firsts", "biggest"] as const).map((k) => {
              const options =
                k === "firsts" ? result.firstDates : result.bigDates;
              return (
                options.length > 1 && (
                  <label key={k}>
                    {k === "firsts" ? "Most first records" : "Biggest day"} ·{" "}
                    {options.length} tied
                    <select
                      value={picks[k] ?? options[0].date}
                      onChange={(e) => update({ [k]: e.target.value })}
                    >
                      {options.map((d) => (
                        <option key={d.date} value={d.date}>
                          {dateText(d.date)} · {d.birds.length} species ·{" "}
                          {d.firsts.length} firsts
                        </option>
                      ))}
                    </select>
                  </label>
                )
              );
            })}
            {!!stats.lifers.length && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={stats.lifers.every((b) =>
                    picks.confirmed?.includes(b.key),
                  )}
                  onChange={(e) =>
                    update({
                      confirmed: e.target.checked
                        ? stats.lifers.map((b) => b.key)
                        : [],
                    })
                  }
                />
                I confirm all {stats.lifers.length} first records were personal
                lifers
              </label>
            )}
            {eligible
              .filter((e) => e.birds.length > 1)
              .map((e) => {
                const id = "milestone-" + e.scope + "-" + e.level;
                return (
                  <label key={id}>
                    {levelName(e.level)} ·{" "}
                    {e.scope === "both"
                      ? "life and year lists"
                      : e.scope + " list"}{" "}
                    · {dateText(e.date!)}
                    <small>
                      Only choose your {e.level.toLocaleString("en-AU")}th
                      species if you know which bird it was.
                    </small>
                    <select
                      value={picks.milestoneBirds?.[id] ?? ""}
                      onChange={(ev) =>
                        update({
                          milestoneBirds: {
                            ...picks.milestoneBirds,
                            [id]: ev.target.value,
                          },
                        })
                      }
                    >
                      <option value="">Show the group</option>
                      {e.birds.map((k) => (
                        <option key={k} value={k}>
                          Confirm {data.species.find((b) => b.key === k)?.name}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            {!!prefs.patches?.length && (
              <label>
                My patch
                <select
                  value={picks.patch ?? ""}
                  onChange={(e) => update({ patch: e.target.value })}
                >
                  <option value="">Choose a patch</option>
                  {prefs.patches.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {scope === "year" && !!prefs.trips.length && (
              <label>
                Featured trip
                <select
                  value={picks.trip ?? ""}
                  onChange={(e) => update({ trip: e.target.value })}
                >
                  <option value="">Suggested trip</option>
                  {prefs.trips
                    .filter(
                      (t) => t.end >= period.start && t.start <= period.end,
                    )
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </details>
        )}
        {achievements.total > 0 && (
          <details>
            <summary>Milestone history</summary>
            <p>
              {achievements.total} species in your records · Next at{" "}
              {nextLevel(achievements.total)}
            </p>
            {achievements.events.map((e) => (
              <p key={e.scope + e.date + e.level}>
                <b>{levelName(e.level)}</b> · {e.level} ·{" "}
                {e.scope === "both" ? "life and year" : e.scope} ·{" "}
                {e.date ? dateText(e.date) : "Date unknown"}
              </p>
            ))}
          </details>
        )}
        {stats.routes.length > 0 && (
          <WalkingDistance
            key={selectionKey}
            routes={stats.routes}
            data={data}
            selected={walked}
            onChange={(ids) => setWalking({ key: selectionKey, ids })}
            preview={() => showCard("effort")}
            included={cards.some((c) => c.key === "effort")}
            visible={all.some((c) => c.key === "effort")}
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
            all.some((c) => c.key === "regional-rarity")
              ? () => showCard("regional-rarity")
              : undefined
          }
          included={cards.some((c) => c.key === "regional-rarity")}
          demo={reference?.demo === true}
          key={data.manifest.hash}
          regions={[
            ...new Set(data.places.map((p) => p.region).filter(Boolean)),
          ].sort()}
          value={prefs.rarityReference}
          onChange={(ref) => savePrefs({ ...prefs, rarityReference: ref })}
        />
      </div>
      {cards[ix] && (
        <Evidence
          key={identity(cards[ix])}
          evidencePeriod={cards[ix].evidencePeriod}
          date={cards[ix].dates?.[0]}
          card={identity(cards[ix])}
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
const emptyPicks: Picks = {};
function Mini(props: React.ComponentProps<typeof StoryCanvas>) {
  const ref = useRef<HTMLSpanElement>(null),
    [shown, setShown] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      setShown(entries[0].isIntersecting),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <span className="mini-card" aria-hidden ref={ref}>
      {shown && <StoryCanvas {...props} />}
    </span>
  );
}
