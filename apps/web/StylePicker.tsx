"use client";
import { useContext, useRef, useState } from "react";
import {
  CheckIcon,
  LockSimpleIcon,
  MagnifyingGlassPlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import { sitePath } from "../../packages/core/app-address";
import { styles, type Style, photoStyle } from "../../packages/core/stories";
import { PhotoAccess } from "./PersonalPhotos";

const notes: Record<Style, string> = {
  Poster: "Make big numbers stand out",
  "Field Journal": "Show off bird illustrations",
  Calendar: "Compare months at a glance",
  "Leafy Journal": "Frame birds with foliage",
  Watercolour: "A soft, painted keepsake",
  "Air Mail": "A vintage postcard",
  "High Contrast": "Bold, easy-to-read totals",
  "In the Wild": "A full-page photo",
  "Instant Print": "A scrapbook photo",
};
type Props = { value: Style; change: (s: Style) => void; demo?: boolean };

function thumb(s: Style) {
  return sitePath(
    "/art/styles/preview-" + s.toLowerCase().replaceAll(" ", "-") + ".webp",
  );
}

function usePicker({ value, change, demo }: Props, closeGrid?: () => void) {
  const { signedIn, openAccount } = useContext(PhotoAccess);
  const [requested, request] = useState<Style>();
  const locked = (s: Style) => photoStyle(s) && !signedIn && !demo;
  const prompt = useRef<HTMLDialogElement>(null);
  function pick(s: Style) {
    if (locked(s)) {
      request(s);
      prompt.current?.showModal();
      return;
    }
    change(s);
  }
  function art(s: Style) {
    return (
      <span aria-hidden="true" className="theme-art" data-style={s}>
        <img src={thumb(s)} alt="" width="220" height="220" />
        {s === value ? (
          <i>
            <CheckIcon weight="bold" />
          </i>
        ) : locked(s) ? (
          <i className="style-lock">
            <LockSimpleIcon weight="fill" />
          </i>
        ) : null}
      </span>
    );
  }
  const invitation = (
    <dialog
      ref={prompt}
      className="style-invite"
      aria-label="Photo style"
      onClose={() => request(undefined)}
    >
      {requested && (
        <>
          <button
            className="round"
            aria-label="Close photo style"
            onClick={() => prompt.current?.close()}
          >
            <XIcon />
          </button>
          <h2>{requested}</h2>
          <img src={thumb(requested)} alt={"Sample " + requested + " card"} />
          <p>
            {openAccount
              ? "Use this style with a free account. Your own photos stay on this device."
              : "This photo style needs an account. Sign-in is unavailable here. You can try it in the sample recap."}
          </p>
          {openAccount && (
            <button
              className="primary"
              onClick={() => {
                prompt.current?.close();
                closeGrid?.();
                openAccount();
              }}
            >
              Sign in or create an account
            </button>
          )}
          <button className="secondary" onClick={() => prompt.current?.close()}>
            Keep {value}
          </button>
        </>
      )}
    </dialog>
  );
  return { pick, art, invitation, locked };
}

export function QuickStyles(props: Props) {
  const { value } = props;
  const grid = useRef<HTMLDialogElement>(null);
  const { pick, art, invitation, locked } = usePicker(props, () =>
    grid.current?.close(),
  );
  return (
    <div className="quick-styles" role="group" aria-label="Quick style choices">
      <strong>Choose your style</strong>
      <div className="style-tiles">
        {styles.map((s) => (
          <button
            key={s}
            type="button"
            aria-label={
              "Use " + s + " style" + (locked(s) ? ", account required" : "")
            }
            aria-pressed={s === value}
            title={s + " · " + notes[s]}
            onClick={() => pick(s)}
          >
            {art(s)}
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
                aria-label={s + (locked(s) ? ", account required" : "")}
                onClick={() => {
                  if (!locked(s)) grid.current?.close();
                  pick(s);
                }}
              >
                {art(s)}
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
          <p>
            {locked("Instant Print")
              ? "Photo styles require a free account."
              : "One choice updates all your cards."}
          </p>
        </div>
      </dialog>
      {invitation}
    </div>
  );
}

export function ThemePicker(props: Props) {
  const { pick, art, invitation, locked } = usePicker(props);
  return (
    <fieldset className="theme-picker picture-options">
      <legend>Choose your style</legend>
      <div className="themes">
        {styles.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === props.value}
            onClick={() => pick(s)}
          >
            {art(s)}
            <span className="option-caption">
              {s}
              <small>{locked(s) ? "Free account required" : notes[s]}</small>
            </span>
          </button>
        ))}
      </div>
      {invitation}
    </fieldset>
  );
}
