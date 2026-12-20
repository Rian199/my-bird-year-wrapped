"use client";
import { useRef } from "react";
import {
  CheckIcon,
  MagnifyingGlassPlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import { styleThumbnail } from "./editions";
import { styles, type Style } from "../../packages/core/stories";

const notes: Record<Style, string> = {
  Poster: "Make big numbers stand out",
  "Field Journal": "Show off bird illustrations",
  Calendar: "Compare months at a glance",
  "Leafy Journal": "Frame birds with foliage",
  Watercolour: "A soft, painted keepsake",
  "Air Mail": "A vintage postcard",
  "High Contrast": "Bold, easy-to-read totals",
  "In the Wild": "A full-page background",
  "Instant Print": "A scrapbook frame",
};
type Props = { value: Style; change: (s: Style) => void };

function StyleArt({ style, selected }: { style: Style; selected: boolean }) {
  return (
    <span aria-hidden="true" className="theme-art" data-style={style}>
      <img src={styleThumbnail(style)} alt="" width="220" height="220" />
      {selected && (
        <i>
          <CheckIcon weight="bold" />
        </i>
      )}
    </span>
  );
}

export function QuickStyles({ value, change }: Props) {
  const grid = useRef<HTMLDialogElement>(null);
  return (
    <div className="quick-styles" role="group" aria-label="Quick style choices">
      <strong>Choose your style</strong>
      <div className="style-tiles">
        {styles.map((s) => (
          <button
            key={s}
            type="button"
            aria-label={"Use " + s + " style"}
            aria-pressed={s === value}
            title={s + " · " + notes[s]}
            onClick={() => change(s)}
          >
            <StyleArt style={s} selected={s === value} />
          </button>
        ))}
      </div>
      <button
        className="see-styles"
        type="button"
        aria-haspopup="dialog"
        onClick={() => grid.current?.showModal()}
      >
        <MagnifyingGlassPlusIcon weight="bold" /> Larger previews
      </button>
      <dialog
        className="style-grid"
        aria-label="Choose your style"
        ref={grid}
        onClick={(e) => {
          if (e.target === grid.current) grid.current?.close();
        }}
      >
        <div>
          <header>
            <h2>Choose your style</h2>
            <button
              className="round"
              type="button"
              aria-label="Close styles"
              onClick={() => grid.current?.close()}
            >
              <XIcon />
            </button>
          </header>
          <div className="style-cards">
            {styles.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={s === value}
                aria-label={s}
                onClick={() => {
                  grid.current?.close();
                  change(s);
                }}
              >
                <StyleArt style={s} selected={s === value} />
                <span>
                  {s === "Watercolour" ? (
                    <>
                      Water
                      <wbr />
                      colour
                    </>
                  ) : (
                    s
                  )}
                </span>
              </button>
            ))}
          </div>
          <p>One choice updates all your cards.</p>
        </div>
      </dialog>
    </div>
  );
}

export function ThemePicker({ value, change }: Props) {
  return (
    <fieldset className="theme-picker picture-options">
      <legend>Choose your style</legend>
      <div className="themes">
        {styles.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === value}
            onClick={() => change(s)}
          >
            <StyleArt style={s} selected={s === value} />
            <span className="option-caption">
              {s}
              <small>{notes[s]}</small>
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
