"use client";
import { JournalLink } from "./JournalLink";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ShareNetworkIcon,
  LinkIcon,
  DownloadSimpleIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { Card, Format, Style } from "../../packages/core/stories";
import { download } from "./render";
import {
  localPicturesFor,
  withLocalPictures,
  photoSubjects,
  describePictures,
} from "./card-pictures";
import {
  canShareFiles,
  imageName,
  makeShareFiles,
  zipFiles,
} from "./share-files";

import { appURL } from "../../packages/core/app-address";

import { printCard, publicStory, secondsFor } from "../../packages/core/recap";
import type { Story } from "../../packages/core/stories";
import StoryCanvas from "./StoryCanvas";
import { sitePath } from "../../packages/core/app-address";
type Destination = "Story" | "Post" | null;
type Mode = "link" | "card" | "images" | "video";
export default function ShareCards({
  publish,
  deckPending,
  cards,
  index,
  year,
  style,
  format,
  canvas,
}: {
  publish?: (s: Story) => Promise<void>;
  deckPending: boolean;
  cards: Card[];
  index: number;
  year: number;
  style: Style;
  format: Format;
  canvas: HTMLCanvasElement | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>("card"),
    [open, setOpen] = useState(false);
  const [exact, setExact] = useState(true),
    [places, setPlaces] = useState(false),
    [rank, setRank] = useState(false),
    [slower, setSlower] = useState(false),
    [omit, setOmit] = useState<string[]>([]),
    [done, setDone] = useState(false);
  const [prepare, setPrepare] = useState(false);
  const [destination, setDestination] = useState<Destination>(null);
  const postFormat = format === "Square" ? "Square" : "Portrait";
  const exportFormat =
    mode === "video" || mode === "link" || destination === "Story"
      ? "Story"
      : destination === "Post"
        ? postFormat
        : format;
  const selected = useMemo(
    () => (mode === "card" ? cards.slice(index, index + 1) : cards),
    [mode, cards, index],
  );
  const species = [...new Set(selected.flatMap(photoSubjects))];
  const output = useMemo(
    () =>
      selected
        .filter(
          (c) =>
            (!c.sensitive || (c.key === "rank" ? rank : places)) &&
            !photoSubjects(c).some((n) => omit.includes(n)),
        )
        .map((c) => {
          const clean = printCard(c, exact, places);
          return mode === "link"
            ? clean
            : withLocalPictures(clean, localPicturesFor(c) ?? new Map());
        }),
    [selected, exact, places, rank, omit, mode],
  );
  const duration =
    output.reduce((total, c) => total + secondsFor(c), 0) * (slower ? 1.5 : 1);
  const [files, setFiles] = useState<File[]>([]),
    [progress, setProgress] = useState(""),
    [error, setError] = useState(""),
    [sharing, setSharing] = useState(false);
  const [rejectedFile, setRejectedFile] = useState<File>();
  const [fileOffset, setFileOffset] = useState(0);
  const [batchLimit, setBatchLimit] = useState(Infinity);
  const [shareStatus, setShareStatus] = useState("");
  const [linkStatus, setLinkStatus] = useState<"idle" | "copied" | "manual">(
    "idle",
  );
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(appURL);
      setLinkStatus("copied");
    } catch {
      setLinkStatus("manual");
    }
  }
  const copyAction = (
    <button className="plain save-card" onClick={() => void copyLink()}>
      <LinkIcon />
      Copy app link
    </button>
  );
  const copyResult = linkStatus !== "idle" && (
    <p role="status" className="copy-result">
      {linkStatus === "copied" ? (
        "App link copied."
      ) : (
        <>
          Copy this address{" "}
          <a
            href={appURL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={appURL + " (opens in a new tab)"}
          >
            {appURL}
          </a>
        </>
      )}
    </p>
  );
  const [ready, setReady] = useState<Card[]>();
  const current = ready === output ? files[0] : undefined;
  useEffect(() => {
    if (!open || !prepare || mode === "link") return;
    const ctrl = new AbortController();
    setReady(undefined);
    setRejectedFile(undefined);
    setError("");
    setFiles([]);
    setFileOffset(0);
    setBatchLimit(Infinity);
    setShareStatus("");
    setDone(false);
    setProgress("");
    if (!output.length) return;
    makeShareFiles(
      output,
      year,
      style,
      exportFormat,
      ctrl.signal,
      (s) => {
        if (!ctrl.signal.aborted) setProgress(s);
      },
      mode === "video",
      slower,
      mode === "card" ? index : 0,
    )
      .then((f) => {
        if (!ctrl.signal.aborted) {
          setFiles(f);
          setReady(output);
        }
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setProgress("");
      });
    return () => ctrl.abort();
  }, [open, prepare, mode, output, year, style, exportFormat, slower, index]);
  const [saving, setSaving] = useState(false);
  function show(next: Mode, save = false, to: Destination = null) {
    setDestination(to);
    setFileOffset(0);
    setBatchLimit(Infinity);
    setSaving(save);
    setReady(undefined);
    setFiles([]);
    setDone(false);
    setPrepare(next === "card" || !!to);
    setShareStatus("");
    setProgress("");
    setError("");
    setRank(false);
    setExact(true);
    setPlaces(false);
    setOmit([]);
    setMode(next);
    setOpen(true);
    dialog.current?.showModal();
    dialog.current?.querySelector(".dialog-body")?.scrollTo(0, 0);
  }
  function change(next: Mode) {
    if (next !== mode) {
      setFiles([]);
      setError("");
      setMode(next);
      setPrepare(next === "card");
      setReady(undefined);
      setProgress("");
    }
  }
  const chosen = ready === output ? files : [];
  const remaining = chosen.slice(fileOffset);
  let batch =
    remaining[0] === rejectedFile ? [] : remaining.slice(0, batchLimit);
  while (batch.length && !canShareFiles(batch)) batch = batch.slice(0, -1);
  const partial =
    mode === "images" && batch.length > 0 && batch.length < chosen.length;
  const needsDownload =
    !saving && mode !== "link" && remaining.length > 0 && !batch.length;
  const downloadGuide = (
    <div role="status" aria-atomic="true">
      {needsDownload && (
        <DownloadGuide
          count={chosen.length}
          video={mode === "video"}
          destination={destination}
          rejected={remaining[0] === rejectedFile}
          offset={fileOffset}
        />
      )}
    </div>
  );
  useEffect(() => {
    if (needsDownload && rejectedFile) {
      dialog.current?.querySelector(".dialog-body")?.scrollTo(0, 0);
    }
  }, [needsDownload, rejectedFile]);
  async function native(items: File[]) {
    if (sharing) return;
    // Call share synchronously inside the click, with already encoded files.
    if (items[0] !== rejectedFile && canShareFiles(items)) {
      setSharing(true);
      try {
        await navigator.share({ files: items });
        setDone(!partial || fileOffset + items.length === chosen.length);
        if (partial) {
          setFileOffset(fileOffset + items.length);
          setShareStatus(
            fileOffset + items.length === chosen.length
              ? "All photos handed to the share menu."
              : "Next photos are ready to share.",
          );
        }
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        if (mode === "images" && items.length > 1) {
          setBatchLimit(Math.ceil(items.length / 2));
          setError(
            "Your device couldn’t share that many photos. Try the smaller group below, or save the full set.",
          );
          return;
        }
        setRejectedFile(items[0]);
        setShareStatus("");
      } finally {
        setSharing(false);
      }
    } else {
      setRejectedFile(items[0]);
      setShareStatus("");
    }
  }
  async function copyImage() {
    if (!current) return;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": current }),
      ]);
      setShareStatus("Picture copied. Paste it into your post.");
    } catch {
      setError("Couldn’t copy the picture. Choose Download picture instead.");
    }
  }
  function downloadReviewed(file: File) {
    // Native close() hides the dialog before React receives the close event.
    if (!dialog.current?.open) return false;
    download(file);
    setDone(true);
    return true;
  }
  async function saveChosen(signal?: AbortSignal) {
    try {
      if (!chosen.length) return;
      const file =
        chosen.length === 1
          ? chosen[0]
          : await zipFiles(chosen, `my-bird-year-${year}-images.zip`, signal);
      if (!signal?.aborted) downloadReviewed(file);
    } catch {
      if (!signal?.aborted) setError("Couldn’t save the file. Try again.");
    }
  }
  return (
    <div className="social-share">
      <div className="sequence-actions">
        <strong>
          {cards.length === 1
            ? "Share this card"
            : "Share all " + cards.length + " cards"}
        </strong>
        <div>
          <button
            className="primary"
            disabled={deckPending}
            onClick={() => show("images", false, "Story")}
          >
            Share as a Story
            <small>Full screen · 9:16</small>
          </button>
          <button
            className="primary"
            disabled={deckPending}
            onClick={() => show("images", false, "Post")}
          >
            Share as a Post
            <small>
              {postFormat === "Square" ? "Square · 1:1" : "Portrait · 4:5"}
            </small>
          </button>
        </div>
      </div>
      <div className="actions">
        <button
          className="plain"
          disabled={!canvas}
          onClick={() => show("card")}
        >
          <ShareNetworkIcon /> Share picture
        </button>
        <button
          className="plain"
          disabled={!canvas}
          onClick={() => show("card", true)}
        >
          <DownloadSimpleIcon /> Save picture
        </button>
        <button
          className="plain"
          disabled={deckPending}
          onClick={() => show("images")}
        >
          More options
        </button>
        {!open && copyAction}
      </div>
      {deckPending && <p role="status">Finishing your bird comparison…</p>}
      {!open && copyResult}
      {!open && error && <p role="status">{error}</p>}
      <dialog
        ref={dialog}
        className="sharing-dialog"
        data-destination={destination ?? undefined}
        onClose={() => {
          setOpen(false);
          setReady(undefined);
          setFiles([]);
          setRejectedFile(undefined);
          setError("");
        }}
        aria-label="Share your recap"
      >
        <div className="dialog-bar">
          <h2>
            {mode === "card"
              ? saving
                ? "Save this picture"
                : "Share this picture"
              : destination
                ? "Share as a " + destination
                : "Share your recap"}
          </h2>
          <button
            className="icon dialog-close"
            aria-label="Close sharing"
            onClick={() => dialog.current?.close()}
          >
            <XIcon />
          </button>
        </div>
        <div className="dialog-body">
          {mode !== "card" && !destination && (
            <div className="formats">
              <button
                aria-pressed={mode === "images"}
                onClick={() => change("images")}
              >
                Pictures
              </button>
              {typeof VideoEncoder === "function" && (
                <button
                  aria-pressed={mode === "video"}
                  onClick={() => change("video")}
                >
                  Story video
                </button>
              )}
              {publish && (
                <button
                  aria-pressed={mode === "link"}
                  onClick={() => change("link")}
                >
                  Public link
                </button>
              )}
            </div>
          )}
          {!destination && downloadGuide}
          {destination && (
            <p className="review-summary">
              {exact || places || rank
                ? "Sharing " +
                  [
                    exact && "exact dates",
                    places && "place names",
                    rank && "standings",
                  ]
                    .filter(Boolean)
                    .join(", ") +
                  "."
                : "Exact dates and places hidden."}{" "}
              Notes stay private.
            </p>
          )}
          {open && (
            <details
              className="review-privacy"
              open={!destination || undefined}
            >
              <summary>Privacy options</summary>
              <div className="privacy">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={exact}
                    onChange={(e) => setExact(e.target.checked)}
                  />
                  Show exact dates
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={places}
                    onChange={(e) => setPlaces(e.target.checked)}
                  />
                  Include place names
                </label>
                {selected.some((c) => c.key === "rank") && (
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={rank}
                      onChange={(e) => setRank(e.target.checked)}
                    />
                    Include regional standings and area
                  </label>
                )}
                {!!species.length && (
                  <details>
                    <summary>Omit sensitive birds</summary>
                    <p>
                      To protect a nest or roost, select a bird to leave out
                      cards featuring it. Your journal and totals stay the same.
                    </p>
                    {species.map((n) => (
                      <label className="check" key={n}>
                        <input
                          type="checkbox"
                          checked={omit.includes(n)}
                          onChange={(e) => {
                            setOmit(
                              e.target.checked
                                ? [...omit, n]
                                : omit.filter((v) => v !== n),
                            );
                          }}
                        />
                        {n}
                      </label>
                    ))}
                  </details>
                )}
              </div>
            </details>
          )}
          {/* Keep the Story and Post privacy controls above the late-arriving guide. */}
          {destination && downloadGuide}
          {mode === "link" && (
            <p>
              Public links leave out personal photos. Check the artwork or text
              that everyone with the link can see.
            </p>
          )}
          {mode === "video" && (
            <label className="check">
              <input
                type="checkbox"
                checked={slower}
                onChange={(e) => {
                  setReady(undefined);
                  setSlower(e.target.checked);
                }}
              />
              Slower playback · {duration} seconds
            </label>
          )}
          <p>
            {output.length} of {selected.length} selected pictures included
          </p>
          {open && output.length > 0 && (
            <Review
              cards={output}
              year={year}
              style={style}
              format={exportFormat}
              sequence={destination && chosen.length > 1 ? chosen : undefined}
            />
          )}
          {!output.length && (
            <p role="status">
              Nothing to share yet. Change the options above or choose another
              card.
            </p>
          )}
          {mode === "link" && publish && (
            <button
              className="primary"
              disabled={!output.length || sharing}
              onClick={async () => {
                setSharing(true);
                try {
                  await publish(publicStory(output, year, style));
                  dialog.current?.close();
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setSharing(false);
                }
              }}
            >
              Publish selected cards
            </button>
          )}
          {(mode === "video" || mode === "images") && !prepare && (
            <button
              className="primary"
              disabled={!output.length}
              onClick={() => setPrepare(true)}
            >
              {mode === "video" ? "Prepare video" : "Prepare pictures"}
            </button>
          )}
          {destination && batch.length > 0 && (
            <p className="handoff-tip">
              {partial
                ? "Your device accepts smaller groups. Send each group in turn or save all the pictures."
                : "Pick " +
                  destination +
                  " in your app." +
                  (chosen.length > 1 ? " Check the order before posting." : "")}
            </p>
          )}
          <div
            className={
              destination && (batch.length || !chosen.length)
                ? "send-sequence"
                : undefined
            }
          >
            <p role="status">{progress || error || shareStatus}</p>
            <div className="actions">
              {batch.length > 0 && (
                <button
                  className={saving ? "plain" : "primary"}
                  disabled={sharing}
                  onClick={() => {
                    setError("");
                    void native(batch);
                  }}
                >
                  <ShareNetworkIcon />{" "}
                  {partial
                    ? "Share photos " +
                      (fileOffset + 1) +
                      "–" +
                      (fileOffset + batch.length) +
                      " of " +
                      chosen.length
                    : "Choose an app"}
                </button>
              )}
              {mode !== "link" &&
                prepare &&
                !(mode === "images" && chosen.length) &&
                !!output.length && (
                  <button
                    className={batch.length && !saving ? "plain" : "primary"}
                    disabled={!chosen.length}
                    aria-describedby={
                      needsDownload ? "download-guide" : undefined
                    }
                    onClick={() => void saveChosen()}
                  >
                    <DownloadSimpleIcon />{" "}
                    {mode === "video" ? "Save video" : "Download picture"}
                  </button>
                )}
              {mode === "card" &&
                current &&
                typeof ClipboardItem !== "undefined" &&
                typeof navigator.clipboard?.write === "function" && (
                  <button className="plain" onClick={() => void copyImage()}>
                    Copy picture
                  </button>
                )}
            </div>
          </div>
          {open && mode === "images" && chosen.length > 0 && (
            <SequenceDownloads
              cards={output}
              year={year}
              style={style}
              needsDownload={needsDownload}
              savePictures={saveChosen}
              downloadVideo={downloadReviewed}
            />
          )}
          {mode === "images" && chosen.length > 1 && (
            <details
              className="individual-files"
              key={batch.length ? "share" : "save"}
              open={!batch.length || undefined}
            >
              <summary>Save individual pictures</summary>
              <p>Each button downloads one card as a separate picture.</p>
              {chosen.map((file, i) => (
                <button
                  className="plain"
                  key={file.name}
                  onClick={() => download(file)}
                >
                  <DownloadSimpleIcon /> Save {i + 1}. {output[i].title}
                </button>
              ))}
            </details>
          )}
          {open && copyAction}
          {open && copyResult}
          {done && (
            <details>
              <summary>Thank you for sharing your year</summary>
              <JournalLink href={sitePath("/contribute/")}>
                Offer a photo for the public artwork collection
              </JournalLink>
              <video
                controls
                playsInline
                preload="none"
                className="closing-video"
                src={sitePath("/art/thank-you.mp4")}
              />
            </details>
          )}
          {!destination && (
            <div className="share-instructions">
              {batch.length > 0 && (
                <p>
                  Pick Instagram or Facebook if it appears in your device’s
                  share menu. You review the post in that app.
                </p>
              )}
              {mode === "images" && batch.length > 0 && chosen.length > 1 && (
                <p>
                  To share several pictures in one post, open the downloaded
                  file and select the pictures in order.
                </p>
              )}
              {mode === "card" && !needsDownload && (
                <p>
                  For a Story, save the picture to Photos or Gallery and select
                  it when creating the Story.
                </p>
              )}
              <div className="social-links">
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Instagram
                </a>
                <a
                  href="https://www.facebook.com/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Facebook
                </a>
              </div>
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
// Mounted only while the reviewed images are current. Changing privacy
// settings or closing the dialog unmounts this and cancels the old export.
function SequenceDownloads({
  cards,
  year,
  style,
  needsDownload,
  savePictures,
  downloadVideo,
}: {
  cards: Card[];
  year: number;
  style: Style;
  needsDownload: boolean;
  savePictures: (signal: AbortSignal) => Promise<void>;
  downloadVideo: (file: File) => boolean;
}) {
  const job = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [slower, setSlower] = useState(false);
  const duration =
    cards.reduce((sum, card) => sum + secondsFor(card), 0) * (slower ? 1.5 : 1);
  const supportsVideo = typeof VideoEncoder === "function";
  // Invalidate the old review synchronously, even if a ZIP finishes while
  // the replacement preview is still drawing.
  useLayoutEffect(() => () => job.current?.abort(), []);

  async function saveImages() {
    if (job.current) return;
    const ctrl = new AbortController();
    job.current = ctrl;
    setBusy(true);
    setStatus(cards.length > 1 ? "Saving the pictures together…" : "");
    try {
      await savePictures(ctrl.signal);
    } finally {
      job.current = null;
      if (!ctrl.signal.aborted) {
        setStatus("");
        setBusy(false);
      }
    }
  }

  async function saveMovie() {
    if (job.current) return;
    const ctrl = new AbortController();
    job.current = ctrl;
    setBusy(true);
    setStatus("Preparing video…");
    try {
      const { makeMovie } = await import("./story-video");
      ctrl.signal.throwIfAborted();
      const movie = await makeMovie(
        cards,
        year,
        style,
        ctrl.signal,
        (text) => {
          if (!ctrl.signal.aborted) setStatus(text);
        },
        slower,
      );
      ctrl.signal.throwIfAborted();
      if (downloadVideo(movie))
        setStatus(
          "Video download started. Upload the video in your chosen app.",
        );
    } catch {
      if (!ctrl.signal.aborted)
        setStatus(
          "This browser couldn’t create the video. You can still download the pictures.",
        );
    } finally {
      job.current = null;
      if (!ctrl.signal.aborted) setBusy(false);
    }
  }
  return (
    <div
      className={
        needsDownload
          ? "sequence-downloads send-sequence"
          : "sequence-downloads"
      }
    >
      <div className="download-choices">
        <button
          className={needsDownload ? "primary" : undefined}
          aria-describedby={needsDownload ? "download-guide" : undefined}
          disabled={busy}
          onClick={() => void saveImages()}
        >
          {cards.length > 1 ? "Download all pictures" : "Download picture"}
        </button>
        {supportsVideo && (
          <button
            className="download-video"
            disabled={busy}
            onClick={() => void saveMovie()}
            aria-describedby="video-info"
          >
            Download video
          </button>
        )}
      </div>
      {supportsVideo ? (
        <div className="video-settings">
          <span id="video-info">Vertical video · {duration} sec</span>
          <label className="check">
            <input
              type="checkbox"
              checked={slower}
              disabled={busy}
              onChange={(e) => {
                setSlower(e.target.checked);
                setStatus("");
              }}
            />
            Slower playback
          </label>
        </div>
      ) : (
        <p>
          This browser can save pictures only. Video download is unavailable.
        </p>
      )}
      <p role="status">{status}</p>
    </div>
  );
}
function DownloadGuide({
  count,
  video,
  destination,
  rejected,
  offset,
}: {
  count: number;
  video: boolean;
  destination: Destination;
  rejected: boolean;
  offset: number;
}) {
  const file = video ? "video" : "picture";
  const target =
    destination === "Story"
      ? "a story"
      : destination === "Post"
        ? "a post"
        : "a story or post";
  return (
    <div className="download-guide" id="download-guide">
      <strong>
        {rejected
          ? "Your browser couldn’t open direct sharing."
          : count > 1
            ? "Your browser can’t share these cards directly."
            : `Your browser can’t share this ${file} directly.`}
      </strong>
      <ol>
        <li>
          {count > 1
            ? `Open the file in Downloads to see all ${count} pictures. You can also save individual pictures below.`
            : `Save the ${file} to your device.`}
        </li>
        <li>
          Open your preferred app, start {target} and upload{" "}
          {count > 1 ? "the pictures in number order." : `the saved ${file}.`}
          {offset > 0 && ` Start with card ${offset + 1} to avoid repeats.`}
        </li>
      </ol>
    </div>
  );
}
function Review({
  cards,
  year,
  style,
  format,
  sequence,
}: {
  sequence?: File[];
  cards: Card[];
  year: number;
  style: Style;
  format: Format;
}) {
  const [at, setAt] = useState(0),
    i = Math.min(cards.length - 1, at);
  return (
    <div className="review">
      <StoryCanvas card={cards[i]} year={year} style={style} format={format} />
      {sequence ? (
        <ExportStrip
          files={sequence}
          cards={cards}
          current={i}
          choose={setAt}
        />
      ) : (
        cards.length > 1 && (
          <div className="actions">
            <button disabled={!i} onClick={() => setAt(i - 1)}>
              Back
            </button>
            {i + 1} / {cards.length}
            <button
              disabled={i === cards.length - 1}
              onClick={() => setAt(i + 1)}
            >
              Next
            </button>
          </div>
        )
      )}
      <details>
        <summary>Picture description</summary>
        {describePictures(cards[i], style)}
      </details>
    </div>
  );
}

// Use the privacy-reviewed files themselves so every thumbnail matches the handoff.
function ExportStrip({
  files,
  cards,
  current,
  choose,
}: {
  files: File[];
  cards: Card[];
  current: number;
  choose: (index: number) => void;
}) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const previews = files.map((file) => URL.createObjectURL(file));
    setUrls(previews);
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);
  return (
    <div
      className="export-strip"
      role="group"
      aria-label="Pictures in sharing order"
    >
      {urls.map((url, i) => (
        <button
          key={url}
          aria-label={`Picture ${i + 1} of ${files.length}, ${cards[i].title}`}
          aria-pressed={current === i}
          onClick={() => choose(i)}
        >
          <img src={url} alt="" loading="lazy" />
        </button>
      ))}
    </div>
  );
}
