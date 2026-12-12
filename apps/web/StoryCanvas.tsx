"use client";
import { useEffect, useRef, useState } from "react";
import { drawCard } from "./render";
import { birdArtwork } from "../../packages/core/photos";
import {
  formats,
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
  renderKey,
}: {
  card: Card;
  year: number;
  style: Style;
  format: Format;
  onReady?: (canvas: HTMLCanvasElement | null) => void;
  renderKey?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const buffer = document.createElement("canvas");
    onReady?.(null);
    setError("");
    drawCard(buffer, card, year, style, format)
      .then(() => {
        if (!live || !ref.current) return;
        const output = ref.current;
        output.width = buffer.width;
        output.height = buffer.height;
        output.getContext("2d")!.drawImage(buffer, 0, 0);
        output.dataset.renderKey = renderKey ?? card.key;
        output.dataset.card = card.key;
        buffer.dataset.renderKey = output.dataset.renderKey;
        onReady?.(buffer);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [card, year, style, format, onReady, renderKey]);
  const [w, h] = formats[format];
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <canvas
        className="story-print"
        ref={ref}
        style={{ aspectRatio: w + "/" + h }}
        role="img"
        aria-label={[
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
          card.monthlyDays && (style === "Calendar" || card.key === "season")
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
                : "Photograph: ") + card.photoSpecies
            : "",
          card.featherSpecies
            ? "Feather photograph: " + card.featherSpecies
            : "",
        ]
          .filter(Boolean)
          .join(". ")}
      />
    </>
  );
}
