"use client";

import { createContext, useEffect, useState, type ReactNode } from "react";
import { preload } from "react-dom";
import { styleThumbnail } from "./editions";
import { prepareStyles, startupImages } from "./render";

export const StylesReady = createContext(true);

export default function StyleStartup({ children }: { children: ReactNode }) {
  // These hints ship in the initial HTML so downloads can overlap hydration.
  for (const src of startupImages) preload(src, { as: "image" });
  const [progress, setProgress] = useState(0);
  const [state, setState] = useState<"loading" | "slow" | "failed" | "ready">(
    "loading",
  );
  const ready = state === "ready";

  useEffect(() => {
    if (ready) return;
    let active = true;
    const timer = window.setTimeout(() => setState("slow"), 15000);
    prepareStyles((value) => {
      if (active) setProgress(value);
    })
      .then(
        () => {
          if (active) setState("ready");
        },
        () => {
          if (active) setState("failed");
        },
      )
      .finally(() => window.clearTimeout(timer));
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [ready]);

  return (
    <>
      {!ready && (
        <div className="style-startup">
          <div>
            <div className="startup-prints" aria-hidden="true">
              {(["Poster", "Watercolour", "Field Journal"] as const).map(
                (style) => (
                  <img
                    key={style}
                    src={styleThumbnail(style)}
                    alt=""
                    width="106"
                    height="106"
                  />
                ),
              )}
            </div>
            <strong>My Bird Year Wrapped</strong>
            <p role="status">
              {state === "failed"
                ? "Some styles couldn’t load. Check your connection and try again."
                : state === "slow"
                  ? "Still loading styles. You can wait or open the journal now."
                  : "Getting your styles ready…"}
            </p>
            {state !== "failed" && (
              <progress
                aria-label="Loading recap styles"
                value={progress || undefined}
                max={1}
              />
            )}
            {(state === "failed" || state === "slow") && (
              <div className="startup-actions">
                <button
                  className="primary"
                  onClick={() => window.location.reload()}
                >
                  Try again
                </button>
                <button onClick={() => setState("ready")}>
                  Continue with available styles
                </button>
              </div>
            )}
            <noscript>Turn on JavaScript to open your journal.</noscript>
          </div>
        </div>
      )}
      <div hidden={!ready} inert={!ready}>
        <StylesReady value={ready}>{children}</StylesReady>
      </div>
    </>
  );
}
