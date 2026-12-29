import React, {
  useState,
  useMemo,
  useRef,
  useEffect,
  useLayoutEffect,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  ArrowUp,
  ArrowsOut,
  ArrowsIn,
  Cards,
  PaintBrush,
  FrameCorners,
  Check,
  DownloadSimple,
  FilmStrip,
  ShareNetwork,
  LockSimple,
  CameraPlus,
} from "@phosphor-icons/react";
import { styles as themes, formats } from "../../../packages/core/stories";
import { secondsFor, identity } from "../../../packages/core/recap";
import { styleThumbnail } from "../../web/editions";
import { birds, king, get } from "../data.js";
import { photoSubjects, describePictures } from "../../web/card-pictures";
import { drawCard, download, warmCardFonts } from "../../web/render";
import { canShareFiles, makeShareFiles, zipFiles } from "../../web/share-files";
import {
  label,
  selectCards,
  review,
  styleDeck,
  defaultStyle,
  styleName,
} from "./selection";
import decks from "./decks.json";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/archivo-black/latin-400.css";
import "@fontsource/special-elite/latin-400.css";
import "@fontsource/dm-serif-display/latin-400-italic.css";
import "@fontsource/caveat/latin-700.css";
import "@fontsource/dm-sans/latin-500-italic.css";
import "@fontsource/dm-sans/latin-600.css";
import PhotoEditor from "./PhotoEditor";
import { composePhotos, photoKey } from "./photo-edits";
import "./studio.css";

function useSamplePhotos() {
  const [photos, setPhotos] = useState(null);
  useEffect(() => {
    let live = true;
    const images = birds
      .filter((b) => b.pic)
      .map(async (b) => {
        const image = new Image();
        image.src = b.pic;
        await image.decode();
        return [b.name, { image, framed: true, sample: true }];
      });
    Promise.allSettled(images).then((results) => {
      if (live)
        setPhotos(
          new Map(
            results.filter((r) => r.status === "fulfilled").map((r) => r.value),
          ),
        );
    });
    return () => {
      live = false;
    };
  }, []);
  return photos;
}
const styles = [...themes, "Cinematic"];
const presets = ["All cards", "Highlights", "One picture"];
const ratio = { Story: "9:16", Portrait: "4:5", Square: "1:1" };
const periodName = (k) =>
  k === "2026"
    ? "Full year · 2026"
    : new Date(k + "-01T12:00:00Z").toLocaleDateString("en-AU", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
function Pick({ items, chosen, select, label, children }) {
  return (
    <div className="options" role="group" aria-label={label}>
      {items.map((n) => (
        <button key={n} aria-pressed={chosen === n} onClick={() => select(n)}>
          {children(n)}
        </button>
      ))}
    </div>
  );
}
// The system share sheet needs a direct user gesture. Encode locally before
// enabling Share, and never expose a previous selection while settings change.
function useSharePictures(cards, style, format, paused) {
  const supported =
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function";
  const selection = useMemo(
    () => ({ cards, style, format }),
    [cards, style, format],
  );
  const [prepared, setPrepared] = useState(null);
  const current = prepared?.selection === selection ? prepared : null;
  const pictures = current?.pictures;
  useEffect(() => {
    if (!supported || pictures) return;
    setPrepared(null);
    if (paused || !selection.cards.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    // Skip intermediate choices while the birder is comparing styles.
    const timer = setTimeout(async () => {
      let number = 0;
      try {
        const files = await makeShareFiles(
          selection.cards,
          2026,
          selection.style,
          selection.format,
          signal,
          async () => {
            if (signal.aborted) return;
            setPrepared({ selection, number: ++number });
            // Some phone browsers encode several pictures in one long task.
            // Give the preview and new taps a turn between pictures.
            await new Promise((resolve) => setTimeout(resolve, 32));
          },
          false,
        );
        if (!signal.aborted) setPrepared({ selection, pictures: files });
      } catch {
        if (!signal.aborted) setPrepared({ selection, failed: true });
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selection, paused, supported, pictures]);
  return {
    supported,
    pictures,
    number: current?.number,
    failed: current?.failed,
  };
}
function Proof({ card, style, format, onReady, onMissing }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    onMissing([]);
    if (!card) return;
    let live = true;
    const canvas = document.createElement("canvas");
    drawCard(canvas, card, 2026, style, format)
      .then((layout) => {
        if (!live) return;
        ref.current.getContext("2d").drawImage(canvas, 0, 0);
        onMissing(layout.missingPictures ?? []);
        onReady(true);
      })
      .catch(() => {
        if (live) onReady(false);
      })
      .finally(() => {
        // Release the full-size scratch bitmap promptly on memory-limited phones.
        canvas.width = canvas.height = 0;
      });
    return () => {
      live = false;
    };
  }, [card, style, format, onReady, onMissing]);
  return card ? (
    <canvas
      ref={ref}
      role="img"
      aria-label={describePictures(card, style)}
      width={formats[format][0]}
      height={formats[format][1]}
    />
  ) : (
    <p>No cards to export. Check your selection and privacy settings.</p>
  );
}
function orderSwap(ids, i, by) {
  const next = ids.slice();
  next.splice(i + by, 0, ...next.splice(i, 1));
  return next;
}
function usePreference(key, options, initial) {
  const [value, set] = useState(() => {
    try {
      const v = localStorage.getItem("mbyp-" + key);
      return options.includes(v) ? v : initial;
    } catch {
      return initial;
    }
  });
  return [
    value,
    (v) => {
      set(v);
      try {
        localStorage.setItem("mbyp-" + key, v);
      } catch {}
    },
  ];
}
export default function Studio({ edits, setEdits }) {
  const [editing, edit] = useState(false),
    [loading, setLoading] = useState(false);
  const photoButton = useRef(null);
  const [missing, onMissing] = useState([]);
  function back() {
    edit(false);
    requestAnimationFrame(() =>
      photoButton.current?.focus({ preventScroll: true }),
    );
  }
  const previewButton = useRef(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(warmCardFonts, []);
  useLayoutEffect(() => {
    if (!expanded) return;
    const button = previewButton.current;
    const dialog = button.closest("dialog");
    const mobile = window.matchMedia(
      "(max-width: 700px), (pointer: coarse) and (max-height: 500px)",
    );
    function collapse(event) {
      if (event.type === "cancel") {
        event.preventDefault();
        event.stopPropagation();
      }
      setExpanded(false);
      if (mobile.matches) button.focus({ preventScroll: true });
    }
    button.focus({ preventScroll: true });
    dialog.addEventListener("cancel", collapse, true);
    mobile.addEventListener("change", collapse);
    return () => {
      dialog.removeEventListener("cancel", collapse, true);
      mobile.removeEventListener("change", collapse);
    };
  }, [expanded]);
  const [style, setStyle] = usePreference("style", styles, defaultStyle);
  const [format, setFormat] = usePreference(
    "format",
    Object.keys(formats),
    "Story",
  );
  const [mode, setMode] = useState("All cards"),
    [period, setPeriod] = useState("2026");
  const [one, setOne] = useState("cover"),
    [custom, setCustom] = useState([]);
  const [omit, setOmit] = useState([]),
    [exact, setExact] = useState(true),
    [places, setPlaces] = useState(false);
  const [current, setCurrent] = useState("cover"),
    [slower, setSlower] = useState(false);
  const [progress, status] = useState(""),
    [error, setError] = useState(""),
    [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false),
    [ready, onReady] = useState(null);
  const settings = useRef(null);
  function jumpTo(group, focus = true) {
    const pane = settings.current;
    const target = pane.querySelector(group);
    const selected =
      target.querySelector('[aria-pressed="true"]') ??
      target.querySelector("button");
    const offset =
      target.getBoundingClientRect().top - pane.getBoundingClientRect().top;
    pane.scrollTop += offset - (group === ".swatches" ? 3 : 8);
    if (target.scrollWidth > target.clientWidth) {
      target.scrollLeft +=
        selected.getBoundingClientRect().left -
        target.getBoundingClientRect().left -
        (target.clientWidth - selected.offsetWidth) / 2;
    }
    if (focus) selected.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!window.matchMedia("(max-width: 700px)").matches) return;
    // The parent opens its native dialog after the children mount.
    const frame = requestAnimationFrame(() => {
      if (
        settings.current &&
        !settings.current.contains(document.activeElement)
      )
        jumpTo(".swatches", false);
    });
    return () => cancelAnimationFrame(frame);
  }, [period]);
  const job = useRef(null);

  const source = useMemo(
    () => styleDeck(decks[period], period, style),
    [period, style],
  );
  const chosen = useMemo(
    () => selectCards(source, mode, custom, one),
    [source, mode, custom, one],
  );
  const photos = useSamplePhotos();
  const [photoChoice, setPhotos] = useState(null);
  const framed = photoChoice ?? style === "Cinematic";
  const cards = useMemo(() => {
    if (framed && !photos) return [];
    const safe = review(chosen, omit, exact, places);
    return safe.map((c) =>
      composePhotos(c, period, edits, framed ? photos : null),
    );
  }, [chosen, omit, exact, places, framed, photos, period, edits]);
  const share = useSharePictures(
    cards,
    style,
    format,
    busy || loading || !ready,
  );
  const subjects = [
    ...new Set([...omit, ...source.all.flatMap(photoSubjects)]),
  ].sort();
  const ids = chosen.map(identity);
  const index = Math.max(
      0,
      cards.findIndex((c) => identity(c) === current),
    ),
    card = cards[index];
  const names = card ? photoSubjects(card) : [];
  const photoCard = names.length
    ? card
    : cards.find((c) => photoSubjects(c).length > 0);
  const hasCustom = cards.some((c) =>
    photoSubjects(c).some((n) => edits.has(photoKey(period, c, n))),
  );
  const duration =
    cards.reduce((s, c) => s + secondsFor(c), 0) * (slower ? 1.5 : 1);
  const ordered = [
    ...chosen,
    ...source.all.filter((c) => !ids.includes(identity(c))),
  ];
  const cancel = useRef(null);
  const returnFocus = useRef(null);
  useLayoutEffect(() => () => job.current?.abort(), []);
  useLayoutEffect(() => {
    const trigger = returnFocus.current;
    if (!trigger) return;
    if (busy) {
      cancel.current?.focus();
    } else {
      // Respect a user who tabbed away from Cancel while the file was built.
      if (document.activeElement === document.body) trigger.focus();
      returnFocus.current = null;
    }
  }, [busy]);
  useLayoutEffect(() => onReady(null), [card, style, format]);
  useEffect(() => {
    status("");
    setError("");
  }, [card, style, format, cards, slower]);
  const prev = () => setCurrent(identity(cards[index - 1]));
  const next = () => setCurrent(identity(cards[index + 1]));
  function reset(mode) {
    setMode(mode);
    setCurrent("cover");
    setOne("cover");
    setCustom([]);
  }
  function manual(list) {
    setCustom(list);
    setMode("Custom");
  }
  async function make(kind, trigger) {
    if (job.current || loading || !card) return;
    if (document.activeElement === trigger) returnFocus.current = trigger;
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    status("Preparing…");
    setError("");
    try {
      const isVideo = kind === "video",
        single = kind === "single";
      const result =
        !isVideo && share.pictures
          ? single
            ? [share.pictures[index]]
            : share.pictures
          : await makeShareFiles(
              single ? [card] : cards,
              2026,
              style,
              isVideo ? "Story" : format,
              controller.signal,
              status,
              isVideo,
              slower,
              single ? index : 0,
            );
      controller.signal.throwIfAborted();
      if (kind === "zip") status("Saving the pictures together…");
      const file =
        kind === "zip"
          ? await zipFiles(
              result,
              "MyBirdYear-" + period + "-" + format + ".zip",
              controller.signal,
            )
          : result[0];
      controller.signal.throwIfAborted();
      const output =
        period.length === 4 || kind === "zip"
          ? file
          : new File([file], file.name.replace("2026", period), {
              type: file.type,
            });
      download(output);
      status(
        kind === "zip"
          ? "Download started. Open the file in Downloads to see all your pictures."
          : output.name + " · Download started",
      );
    } catch (err) {
      if (controller.signal.aborted) status("Export cancelled.");
      else {
        status("");
        setError(err.message || "Export failed. Please try again.");
      }
    } finally {
      job.current = null;
      setBusy(false);
    }
  }
  async function send() {
    const files = share.pictures;
    if (loading || sharing || !ready || !files) return;
    setError("");
    status("");
    if (!canShareFiles(files)) {
      setError(
        files.length > 1 && canShareFiles([files[0]])
          ? "This device can’t share that many pictures at once. Choose fewer cards or download them all."
          : "This device can’t share pictures directly. Save them and share from your photos instead.",
      );
      return;
    }
    setSharing(true);
    try {
      await navigator.share({ files });
      status("Shared.");
    } catch (e) {
      if (e.name !== "AbortError")
        setError("Sharing failed. You can still download the pictures.");
    } finally {
      setSharing(false);
    }
  }
  return (
    <div className={expanded ? "studio expanded" : "studio"}>
      <div className="studioTitle">
        <h2>
          Customise<span> &amp; export</span>
        </h2>
        <select
          aria-label="Recap period"
          disabled={busy || loading}
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value);
            reset("All cards");
            setPlaces(false);
          }}
        >
          {Object.keys(decks).map((k) => (
            <option key={k} value={k}>
              {periodName(k)}
            </option>
          ))}
        </select>
      </div>
      <div className="studioGrid">
        <section className="proof" aria-label="Export preview">
          <div className="canvasBox" aria-busy={!!card && ready === null}>
            {framed && !photos ? (
              <p role="status">Loading photographs…</p>
            ) : (
              <Proof {...{ card, style, format, onReady, onMissing }} />
            )}
            {ready === null && card && (
              <p role="status">Preparing {styleName(style)}…</p>
            )}
            {ready === false && card && (
              <p role="alert">Preview unavailable. Choose another style.</p>
            )}
          </div>
          {(card || expanded) && (
            <button
              type="button"
              className="previewToggle"
              ref={previewButton}
              aria-label={expanded ? "Done viewing preview" : "Enlarge preview"}
              aria-expanded={expanded}
              disabled={!expanded && (busy || loading || ready === false)}
              onClick={() => setExpanded(!expanded)}
            >
              <span>
                {expanded ? <ArrowsIn /> : <ArrowsOut />}
                {expanded && "Done"}
              </span>
            </button>
          )}
          <div className="flip">
            <button
              className="icon"
              aria-label="Previous export card"
              disabled={busy || loading || !index}
              onClick={prev}
            >
              <ArrowLeft />
            </button>
            <span className="desktopIndex" aria-live="polite">
              {card ? index + 1 : 0} / {cards.length}
            </span>
            <b className="photoCardTitle">{card?.title}</b>
            <button
              className="icon"
              aria-label="Next export card"
              disabled={busy || loading || index + 1 >= cards.length}
              onClick={next}
            >
              <ArrowRight />
            </button>
          </div>
          <small className="proofCaption">
            <span aria-live="polite">
              {card ? index + 1 : 0} / {cards.length}
            </span>
            <span>
              {styleName(style)} · {formats[format].join(" × ")} px
            </span>
          </small>
        </section>
        {editing && (
          <PhotoEditor
            key={period + ":" + (card ? identity(card) : "empty")}
            {...{
              card,
              period,
              edits,
              setEdits,
              back,
              busy,
              loading,
              setLoading,
              missing,
              framed,
              setPhotos,
            }}
            hasSamples={photos?.size > 0}
          />
        )}
        <fieldset
          hidden={editing}
          key={period}
          disabled={busy || loading}
          className="setup"
        >
          <div
            className="settingsLinks"
            role="group"
            aria-label="Jump to settings"
          >
            <button type="button" onClick={() => jumpTo(".options")}>
              <Cards aria-hidden="true" /> Cards · {cards.length}
            </button>
            <button type="button" onClick={() => jumpTo(".swatches")}>
              <PaintBrush aria-hidden="true" /> Styles
            </button>
            <button type="button" onClick={() => jumpTo(".options:last-child")}>
              <FrameCorners aria-hidden="true" /> Shape
            </button>
          </div>
          <div className="cardOptions" ref={settings}>
            <div className="setupLabel">
              <strong>Cards</strong>
              <span>
                {chosen.length !== cards.length
                  ? chosen.length - cards.length + " hidden · "
                  : ""}
                {cards.length} included
              </span>
            </div>
            <Pick
              label="Card selection"
              items={presets}
              chosen={mode}
              select={reset}
            >
              {(n) => (
                <>
                  {n}
                  <small>
                    {n === "All cards"
                      ? source.all.length
                      : n === "Highlights"
                        ? source.highlights.length
                        : 1}
                  </small>
                </>
              )}
            </Pick>
            {mode === "One picture" && (
              <select
                aria-label="Choose one picture"
                value={one}
                onChange={(e) => {
                  setOne(e.target.value);
                  setCurrent(e.target.value);
                }}
              >
                {source.all.map((c) => (
                  <option key={identity(c)} value={identity(c)}>
                    {label(c)}
                  </option>
                ))}
              </select>
            )}
            {mode !== "One picture" && (
              <details className="order">
                <summary>
                  {mode === "Custom" ? "Custom set · " : ""}Choose and reorder
                  cards
                </summary>
                <div>
                  {ordered.map((c, i) => {
                    const id = identity(c),
                      on = ids.includes(id);
                    return (
                      <div className="reorder" key={id}>
                        <label>
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() =>
                              manual(
                                on ? ids.filter((x) => x !== id) : [...ids, id],
                              )
                            }
                          />
                          {label(c)}
                        </label>
                        {on && (
                          <>
                            <button
                              className="icon"
                              aria-label={"Move " + label(c) + " up"}
                              disabled={i === 0}
                              onClick={() => manual(orderSwap(ids, i, -1))}
                            >
                              <ArrowUp />
                            </button>
                            <button
                              className="icon"
                              aria-label={"Move " + label(c) + " down"}
                              disabled={i === ids.length - 1}
                              onClick={() => manual(orderSwap(ids, i, 1))}
                            >
                              <ArrowDown />
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </details>
            )}
            <div className="setupLabel">
              <strong>Style</strong>
              <span>{styleName(style)}</span>
            </div>
            <div
              className="swatches"
              onFocus={({ currentTarget, target }) => {
                // WebKit can leave a partially visible swatch clipped on Tab.
                if (
                  target.matches(":focus-visible") &&
                  currentTarget.scrollWidth > currentTarget.clientWidth
                )
                  target.scrollIntoView({ block: "nearest", inline: "center" });
              }}
            >
              {styles.map((s) => (
                <button
                  key={s}
                  aria-pressed={style === s}
                  onClick={() => {
                    if (s !== style) setPlaces(false);
                    setStyle(s);
                  }}
                >
                  {s === "Cinematic" ? (
                    <div className="cinematicSwatch" aria-hidden="true">
                      <b>218</b>
                      <img src={get(king).pic} alt="" />
                    </div>
                  ) : (
                    <img src={styleThumbnail(s)} alt="" />
                  )}
                  <span>{styleName(s)}</span>
                  {s === style && <Check weight="bold" />}
                </button>
              ))}
            </div>
            <div className="setupLabel">
              <strong>Picture shape</strong>
            </div>
            <Pick
              items={Object.keys(formats)}
              chosen={format}
              label="Picture shape"
              select={setFormat}
            >
              {(n) => (
                <>
                  {n}
                  <small>{ratio[n]}</small>
                </>
              )}
            </Pick>
          </div>
          {(!photos || photos.size > 0) && (
            <label className="samplePhotos">
              <input
                type="checkbox"
                disabled={!photos}
                checked={framed}
                onChange={() => setPhotos(!framed)}
              />
              Use sample photos where available
            </label>
          )}
          <div className="photoPrompt">
            <button
              type="button"
              className="editPhotos"
              ref={photoButton}
              disabled={!photoCard}
              onClick={() => {
                setCurrent(identity(photoCard));
                edit(true);
              }}
            >
              <CameraPlus size={23} weight="bold" aria-hidden="true" />
              {card && missing.length ? (
                <span className="missingArt" aria-live="polite">
                  <span>
                    {missing.length === 1
                      ? "No illustration available for " + missing[0]
                      : "No illustrations available for " +
                        missing.length +
                        " birds on this card"}
                  </span>
                  {missing.length === 1
                    ? "Add your own photo"
                    : "Add your own photos"}
                </span>
              ) : hasCustom ? (
                "Add or edit your photos"
              ) : (
                "Replace illustrations with your own photos"
              )}
              {!hasCustom && photoCard && (
                <svg
                  className="photoArrow"
                  aria-hidden="true"
                  width="46"
                  height="28"
                  viewBox="0 0 52 28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M49 4Q40 23 5 16M16 7 5 16 17 25" />
                </svg>
              )}
            </button>
            {!photoCard && cards.length > 0 && (
              <small>Choose a card with a bird picture to add a photo.</small>
            )}
          </div>
          <details className="privacy">
            <summary>
              <LockSimple aria-hidden="true" /> <span>Privacy</span>
              <span className="privacyState">
                {exact ? "Exact dates on" : "Exact dates off"}
                {places && " · Places on"}
                {omit.length > 0 && " · " + omit.length + " omitted"}
              </span>
            </summary>
            <p>Private notes never appear in exports. Totals stay unchanged.</p>
            <label>
              <input
                type="checkbox"
                checked={exact}
                onChange={() => setExact(!exact)}
              />
              Show exact dates
            </label>
            {source.all.some((c) => c.placeLabel) && (
              <label>
                <input
                  type="checkbox"
                  checked={places}
                  onChange={() => setPlaces(!places)}
                />
                Show place names
              </label>
            )}
            <h4>Omit species</h4>
            <p>Hide every card featuring a ticked species.</p>
            <div>
              {subjects.map((n) => (
                <label key={n}>
                  <input
                    type="checkbox"
                    checked={omit.includes(n)}
                    onChange={() =>
                      setOmit(
                        omit.includes(n)
                          ? omit.filter((x) => x !== n)
                          : [...omit, n],
                      )
                    }
                  />
                  {n}
                </label>
              ))}
            </div>
          </details>
        </fieldset>
      </div>
      <div className="studioFoot">
        {busy && (
          <div className="exportActions">
            <span role="status">{progress}</span>
            <button
              ref={cancel}
              className="outlined"
              onClick={() => job.current?.abort()}
            >
              Cancel
            </button>
          </div>
        )}
        <div className="exportActions" hidden={busy}>
          <button
            className="primary"
            disabled={loading || !card || !ready}
            onClick={(e) =>
              make(cards.length > 1 ? "zip" : "single", e.currentTarget)
            }
          >
            <DownloadSimple />
            {cards.length > 1
              ? "Download all " + cards.length + " pictures"
              : "Save picture"}
          </button>
          {cards.length > 1 && (
            <button
              className="outlined"
              disabled={loading || !ready}
              onClick={(e) => make("single", e.currentTarget)}
            >
              Save current picture
            </button>
          )}
          {typeof VideoEncoder === "function" && (
            <button
              className="outlined"
              disabled={loading || !card || !ready}
              onClick={(e) => make("video", e.currentTarget)}
            >
              <FilmStrip />
              Download video
            </button>
          )}
          {share.supported && (
            <button
              className="outlined pictureShare"
              disabled={loading || !ready || !share.pictures || sharing}
              aria-busy={!!card && !share.pictures && !share.failed}
              onClick={send}
            >
              <ShareNetwork aria-hidden="true" />
              {sharing
                ? "Sharing…"
                : share.pictures || !card || share.failed
                  ? cards.length === 1
                    ? "Share picture"
                    : "Share pictures"
                  : share.number
                    ? "Preparing " + share.number + "/" + cards.length
                    : "Preparing…"}
            </button>
          )}
        </div>
        {typeof VideoEncoder === "function" ? (
          <div className="videoInfo">
            <span>
              Vertical video · {Math.floor(duration / 60)}:
              {String(duration % 60).padStart(2, "0")}
            </span>
            <label>
              <input
                type="checkbox"
                checked={slower}
                disabled={busy}
                onChange={() => setSlower(!slower)}
              />
              Slower playback
            </label>
          </div>
        ) : (
          <div className="videoInfo">
            Video export is unavailable in this browser.
          </div>
        )}
        {!busy && progress && <div role="status">{progress}</div>}
        {!busy && share.failed && !error && (
          <div role="status">
            Couldn’t prepare pictures for sharing. You can still download them.
          </div>
        )}
        {error && <div role="alert">{error}</div>}
      </div>
    </div>
  );
}
