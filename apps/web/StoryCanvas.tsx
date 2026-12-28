"use client";
import { describePictures, localPicturesFor } from "./card-pictures";
import { useEffect, useRef, useState } from "react";
import { drawCard, type CardComposition } from "./render";
import { birdArtwork } from "../../packages/core/photos";
import {
  formats,
  photoStyle,
  type Card,
  type Format,
  type Style,
} from "../../packages/core/stories.ts";
export default function StoryCanvas({
  card,
  year,
  style,
  format,
  onReady,
  onLayout,
  renderKey,
}: {
  card: Card;
  year: number;
  style: Style;
  format: Format;
  onReady?: (canvas: HTMLCanvasElement | null) => void;
  renderKey?: string;
  onLayout?: (layout?: CardComposition) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [error, setError] = useState("");
  useEffect(() => {
    const output = ref.current;
    if (!output) return;
    let live = true;
    const buffer = document.createElement("canvas");
    onReady?.(null);
    onLayout?.();
    setError("");
    drawCard(buffer, card, year, style, format)
      .then((layout) => {
        if (!live || ref.current !== output) return;
        output.width = buffer.width;
        output.height = buffer.height;
        output.getContext("2d")!.drawImage(buffer, 0, 0);
        output.dataset.renderKey = renderKey ?? card.key;
        output.dataset.card = card.key;
        buffer.dataset.renderKey = output.dataset.renderKey;
        onLayout?.(layout);
        onReady?.(buffer);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [card, year, style, format, onReady, onLayout, renderKey]);
  const [w, h] = formats[format];
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {/* A new style must never expose the last style’s canvas while it draws. */}
      <canvas
        key={style}
        className="story-print"
        ref={ref}
        style={{ aspectRatio: w + "/" + h }}
        role="img"
        aria-label={
          localPicturesFor(card)?.size
            ? (card.sample ? "Sample recap. " : "") +
              describePictures(card, style)
            : card.layout
              ? [
                  card.sample ? "Sample recap" : "",
                  describePictures(card, style),
                  (card.key === "photography" || photoStyle(style)) &&
                    card.photoSpecies &&
                    (birdArtwork(card.photoSpecies)?.kind === "illustration"
                      ? "Illustration"
                      : birdArtwork(card.photoSpecies)
                        ? "Reference photograph"
                        : ""),
                ]
                  .filter(Boolean)
                  .join(". ")
              : [
                  card.sample && "Sample recap",
                  card.title,
                  card.figure +
                    (card.figure &&
                    ["lifers", "least", "regional-rarity"].includes(card.key)
                      ? " species"
                      : ""),
                  ...(card.rows ?? []),
                  card.detail,
                  card.periodLabel ?? year,
                  card.monthlyDays &&
                  (style === "Calendar" || card.key === "season")
                    ? "Birding days by month. " +
                      card.monthlyDays
                        .map(
                          (n, i) =>
                            "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
                              " ",
                            )[i] +
                            " " +
                            n,
                        )
                        .join(", ")
                    : "",
                  card.photoSpecies
                    ? (birdArtwork(card.photoSpecies)?.kind === "illustration"
                        ? "Illustration: "
                        : birdArtwork(card.photoSpecies)
                          ? "Photograph: "
                          : "") + card.photoSpecies
                    : "",
                  card.featherSpecies
                    ? "Feather photograph: " + card.featherSpecies
                    : "",
                ]
                  .filter(Boolean)
                  .join(". ")
        }
      />
    </>
  );
}
