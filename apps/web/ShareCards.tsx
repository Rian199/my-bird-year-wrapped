"use client";
import { useEffect, useRef, useState } from "react";
import {
  ShareNetworkIcon,
  LinkIcon,
  DownloadSimpleIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { Card, Format, Style } from "../../packages/core/stories";
import { download, savePng } from "./render";
import {
  canShareFiles,
  imageName,
  makeShareFiles,
  zipFiles,
} from "./share-files";

import { appURL } from "../../packages/core/app-address";

type Mode = "card" | "images" | "video";
export default function ShareCards({
  deckPending,
  cards,
  index,
  year,
  style,
  format,
  canvas,
}: {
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
  const [prepared, setPrepared] = useState<{
    file: File;
    canvas: HTMLCanvasElement;
  } | null>(null);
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
          Copy this address <a href={appURL}>{appURL}</a>
        </>
      )}
    </p>
  );
  const card = cards[index];
  const current = prepared?.canvas === canvas ? prepared?.file : undefined;
  useEffect(() => {
    let live = true;
    setPrepared(null);
    setError("");
    if (canvas && card)
      savePng(canvas, imageName(card, year, index))
        .then((file) => {
          if (live) setPrepared({ file, canvas });
        })
        .catch(() => {
          if (live) setError("Image export failed. Try another format.");
        });
    return () => {
      live = false;
    };
  }, [canvas, card, year, index]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setFiles([]);
    setError("");
    setProgress("");
    setFileOffset(0);
    setBatchLimit(Infinity);
    setShareStatus("");
    if (mode !== "card") {
      makeShareFiles(
        cards,
        year,
        style,
        format,
        controller.signal,
        (s) => {
          if (!controller.signal.aborted) setProgress(s);
        },
        mode === "video",
      )
        .then((result) => {
          if (!controller.signal.aborted) setFiles(result);
        })
        .catch((e) => {
          if (!controller.signal.aborted) setError(e.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setProgress("");
        });
    }
    return () => controller.abort();
  }, [open, mode, cards, year, style, format]);
  function show(next: Mode) {
    setFiles([]);
    setMode(next);
    setOpen(true);
    dialog.current?.showModal();
  }
  function change(next: Mode) {
    if (next !== mode) {
      setFiles([]);
      setError("");
      setMode(next);
    }
  }
  const chosen = mode === "card" ? (current ? [current] : []) : files;
  const remaining = chosen.slice(fileOffset);
  let batch =
    remaining[0] === rejectedFile ? [] : remaining.slice(0, batchLimit);
  while (batch.length && !canShareFiles(batch)) batch = batch.slice(0, -1);
  const partial =
    mode === "images" && batch.length > 0 && batch.length < chosen.length;
  async function native(items: File[], inline: boolean) {
    if (sharing) return;
    // Call share synchronously inside the click, with already encoded files.
    if (items[0] !== rejectedFile && canShareFiles(items)) {
      setSharing(true);
      try {
        await navigator.share({ files: items });
        if (!inline && partial) {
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
        if (!inline && mode === "images" && items.length > 1) {
          setBatchLimit(Math.ceil(items.length / 2));
          setError(
            "Your device couldn’t share that many photos. Try the smaller group below, or save the full set.",
          );
          return;
        }
        setRejectedFile(items[0]);
        if (!inline) {
          setError(
            "Your device couldn’t open sharing. Save the file below and add it to a post.",
          );
          return;
        }
      } finally {
        setSharing(false);
      }
    }
    if (inline) show("card");
  }
  async function copyImage() {
    if (!current) return;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": current }),
      ]);
      setShareStatus("Image copied. Paste it into a post that accepts images.");
    } catch {
      setError("Copying was unavailable. Use Save image below.");
    }
  }
  async function saveChosen() {
    try {
      if (chosen.length === 1) download(chosen[0]);
      else if (chosen.length)
        download(await zipFiles(chosen, `my-bird-year-${year}-images.zip`));
    } catch {
      setError("Couldn’t save the file. Try again.");
    }
  }
  return (
    <div className="social-share">
      <div className="actions">
        <button
          className="primary"
          disabled={!current || sharing}
          onClick={() => void native(current ? [current] : [], true)}
        >
          <ShareNetworkIcon /> Share card
        </button>
        <button
          className="secondary"
          disabled={!cards.length || deckPending}
          onClick={() => show("images")}
        >
          Share recap
        </button>
        <button
          className="plain save-card"
          disabled={!current}
          onClick={() => current && download(current)}
        >
          <DownloadSimpleIcon /> Save this card
        </button>
        {copyAction}
      </div>
      {deckPending && <p role="status">Preparing the rarity comparison…</p>}
      {!open && copyResult}
      {!open && error && <p role="status">{error}</p>}
      <dialog
        ref={dialog}
        className="sharing-dialog"
        onClose={() => {
          setOpen(false);
          setError("");
        }}
        aria-label="Share your recap"
      >
        <button
          className="icon dialog-close"
          aria-label="Close sharing"
          onClick={() => dialog.current?.close()}
        >
          <XIcon />
        </button>
        <h2>{mode === "card" ? "Share this card" : "Share your recap"}</h2>
        {mode !== "card" && (
          <>
            <p>
              {cards.length} selected {cards.length === 1 ? "card" : "cards"}
            </p>
            <div className="formats">
              {typeof VideoEncoder === "function" && (
                <button
                  aria-pressed={mode === "video"}
                  onClick={() => change("video")}
                >
                  Story video
                </button>
              )}
              <button
                aria-pressed={mode === "images"}
                onClick={() => change("images")}
              >
                Images
              </button>
            </div>
          </>
        )}
        <p role="status">{progress || error || shareStatus}</p>
        <div className="actions">
          {batch.length > 0 && (
            <button
              className="primary"
              disabled={sharing}
              onClick={() => {
                setError("");
                void native(batch, false);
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
          <button
            className={batch.length ? "plain" : "primary"}
            disabled={!chosen.length}
            onClick={() => void saveChosen()}
          >
            <DownloadSimpleIcon />{" "}
            {mode === "video"
              ? "Save video"
              : chosen.length > 1
                ? "Download images as ZIP"
                : "Save image"}
          </button>
          {mode === "card" &&
            current &&
            typeof ClipboardItem !== "undefined" &&
            typeof navigator.clipboard?.write === "function" && (
              <button className="plain" onClick={() => void copyImage()}>
                Copy image
              </button>
            )}
        </div>
        {copyAction}
        {open && copyResult}
        <div className="share-instructions">
          {batch.length > 0 && (
            <p>
              Pick Instagram or Facebook if it appears in your device’s share
              menu. You review the post in that app.
            </p>
          )}
          {chosen.length > 0 && !batch.length && fileOffset === 0 && (
            <p>
              {remaining[0] === rejectedFile
                ? "Your device couldn’t hand off this file. Save it below to use in a post."
                : "Save the file, then open your social app."}
            </p>
          )}
          {mode === "images" && !progress && (
            <p>
              For a carousel, unzip the download and select the numbered photos
              together.
              {typeof VideoEncoder === "function" &&
                " For one file, choose Story video."}
            </p>
          )}
          {mode === "card" && (
            <p>
              For a Story, save the image to Photos or Gallery and select it
              when creating the Story.
            </p>
          )}
          <p>
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
            >
              Open Instagram
            </a>{" "}
            ·{" "}
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noreferrer"
            >
              Open Facebook
            </a>
          </p>
        </div>
      </dialog>
    </div>
  );
}
