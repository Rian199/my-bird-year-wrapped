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
  cards,
  index,
  year,
  style,
  format,
  canvas,
}: {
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
  async function native(items: File[], inline: boolean) {
    if (sharing) return;
    // Call share synchronously inside the click, with already encoded files.
    if (canShareFiles(items)) {
      setSharing(true);
      try {
        const caption = {
          files: items,
          text: "Make your own bird recap: " + appURL,
        };
        await navigator.share(
          navigator.canShare?.(caption) ? caption : { files: items },
        );
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      } finally {
        setSharing(false);
      }
    }
    if (inline) show("card");
    setError("Save the file and select it in your social app.");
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
          disabled={!cards.length}
          onClick={() =>
            show(typeof VideoEncoder === "function" ? "video" : "images")
          }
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
          className="icon close"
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
        <p role="status">{progress || error}</p>
        <div className="actions">
          {canShareFiles(chosen) && (
            <button
              className="primary"
              disabled={sharing}
              onClick={() => void native(chosen, false)}
            >
              <ShareNetworkIcon /> Choose an app
            </button>
          )}
          <button
            className={canShareFiles(chosen) ? "plain" : "primary"}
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
        </div>
        {copyAction}
        {open && copyResult}
        <details
          open={(mode === "card" && !canShareFiles(chosen)) || undefined}
        >
          <summary>Instagram, Facebook &amp; TikTok Stories</summary>
          <p>
            Choose your app in the share sheet when available. You can also save
            the image or video to Photos, then choose it when creating a Story. Use Copy app link for a caption or a link sticker.
          </p>
          {mode === "images" && (
            <p>
              Unzip a downloaded image set before selecting the cards in order.
            </p>
          )}
        </details>
      </dialog>
    </div>
  );
}
