"use client";
import { useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CardComposition } from "./render";
import { formats, type Card, type Format } from "../../packages/core/stories";
import {
  CameraPlusIcon,
  CaretRightIcon,
  CheckIcon,
  ArrowCounterClockwiseIcon,
} from "@phosphor-icons/react";
import { sitePath } from "../../packages/core/app-address";
import { CloudImage } from "./CloudImage";
import {
  cloudPhotos,
  cloudCopy,
  readPhoto,
  photoPage,
  speciesKey,
  photoRequest,
  type Library,
} from "./photo-cloud";
import { photoImage } from "./local-photos";
import {
  communityPhotos,
  communityUrl,
  speciesPhoto,
} from "../../packages/core/photos";
import { identity } from "../../packages/core/recap";
import {
  PersonalPhotos,
  PhotoAccess,
  usePersonalPhotos,
} from "./PersonalPhotos";
import { preparePhoto } from "./local-photos";
import {
  localPicturesFor,
  photoSubjects,
  withLocalPictures,
  type LocalPicture,
} from "./card-pictures";

export type ChangePicture = (
  card: Card,
  name: string,
  photo?: LocalPicture,
) => void;

// A selection belongs to this recap and subject, independent of the style,
// output format and position of the card in the edited sequence.
export function useCardPhotos(source: Card[], period: string) {
  const access = usePersonalPhotos();
  const { openAccount, owner } = useContext(PhotoAccess);
  const [library, setLibrary] = useState<Library>();
  const [saved, setSaved] = useState(new Map<string, LocalPicture>());
  const [warning, warn] = useState("");
  const [revision, refresh] = useState(0);
  const images = useRef(new Map<string, Promise<HTMLImageElement>>());
  const pending = useRef(Promise.resolve());
  const active =
    cloudPhotos && access && owner && !source.some((c) => c.sample);
  const subjects = active
    ? JSON.stringify(
        source.map((c) => [identity(c), photoSubjects(c).map(speciesKey)]),
      )
    : "";
  useEffect(() => {
    if (!active || !owner) return;
    const onFocus = () => refresh((n) => n + 1);
    window.addEventListener("focus", onFocus);
    let stop = false;
    const matching = new Map<string, string[]>(JSON.parse(subjects));
    pending.current
      .then(() => photoRequest<Library>(owner, "list"))
      .then(async (list) => {
        if (stop) return;
        setLibrary(list);
        const live = new Set(list.items.map((p) => p.id));
        for (const id of images.current.keys())
          if (!live.has(id)) images.current.delete(id);
        const restored = new Map<string, LocalPicture>();
        await Promise.all(
          list.links
            .filter(
              (l) =>
                l.period === period &&
                matching.get(l.card)?.includes(l.species),
            )
            .map(async (link) => {
              const item = list.items.find((p) => p.id === link.photo_id);
              if (!item) return;
              if (!images.current.has(item.id))
                images.current.set(
                  item.id,
                  readPhoto(owner, item.id)
                    .then(photoImage)
                    .catch((e) => {
                      images.current.delete(item.id);
                      throw e;
                    }),
                );
              const image = await images.current.get(item.id)!;
              restored.set(JSON.stringify([period, link.card, item.label]), {
                image,
                cloudId: item.id,
                framed: link.framed,
              });
            }),
        );
        if (!stop) {
          setSaved(restored);
          setEdits((old) => new Map([...old].filter(([, p]) => !p?.cloudId)));
        }
      })
      .catch((e) => {
        if (!stop) warn(e.message || "Saved photos could not load.");
      });
    return () => {
      stop = true;
      window.removeEventListener("focus", onFocus);
    };
  }, [active, owner, period, revision, subjects]);
  const [edits, setEdits] = useState(new Map<string, LocalPicture | null>());
  const key = (card: Card, name: string) =>
    JSON.stringify([period, identity(card), name]);
  const cards = useMemo(
    () =>
      source.map((card) => {
        const base = localPicturesFor(card);
        const pictures = new Map(access ? base : undefined);
        for (const name of photoSubjects(card)) {
          const id = key(card, name);
          const edit = edits.has(id)
            ? edits.get(id)
            : active
              ? saved.get(id)
              : undefined;
          if (edit === null) pictures.delete(name);
          else if (edit && (access || (card.sample && edit.sample)))
            pictures.set(name, edit);
        }
        return pictures.size || base
          ? withLocalPictures({ ...card }, pictures)
          : card;
      }),
    [source, edits, period, access, saved, active],
  );
  const changePicture: ChangePicture = (card, name, photo) => {
    const species = speciesKey(name);
    if (
      active &&
      owner &&
      species &&
      (photo?.cloudId ||
        (!photo &&
          (localPicturesFor(card)?.get(name)?.cloudId ||
            saved.has(key(card, name)))))
    ) {
      if (photo?.cloudId)
        images.current.set(photo.cloudId, Promise.resolve(photo.image));
      const op = photo ? "link" : "unlink";
      pending.current = pending.current
        .then(async () => {
          await photoRequest(owner, op, {
            period,
            card: identity(card),
            species,
            id: photo?.cloudId,
            framed: photo?.framed,
          });
          refresh((n) => n + 1);
        })
        .catch((e) => warn("Card change only on this device. " + e.message));
    }
    setEdits((old) => {
      const next = new Map(old);
      // A removal also hides a saved outing photo for this recap only.
      next.set(key(card, name), photo ?? null);
      return next;
    });
  };
  const [editing, setEditing] = useState(false);
  const id = useId();
  const scrapbook = {
    library: active ? library : undefined,
    warning,
    editing,
    setEditing,
    id,
    available: cards.some(
      (c) => (access || openAccount || c.sample) && photoSubjects(c).length > 0,
    ),
  };
  return { cards, changePicture, scrapbook };
}

export type Scrapbook = ReturnType<typeof useCardPhotos>["scrapbook"];

export function ScrapbookButton({
  book,
  card,
}: {
  book: Scrapbook;
  card?: Card;
}) {
  const { signedIn } = useContext(PhotoAccess);
  if (!book.available) return null;
  return (
    <button
      type="button"
      className="scrapbook-button"
      aria-expanded={book.editing}
      aria-controls={book.id}
      onClick={() => book.setEditing(!book.editing)}
    >
      <span className="camera-mark">
        <CameraPlusIcon weight="bold" aria-hidden="true" />
      </span>
      <span>
        <strong>
          {book.editing
            ? "Scrapbook"
            : card?.sample && !signedIn
              ? "Try a sample photo"
              : "Personalise with your photos"}
        </strong>
        <small>
          {!book.editing
            ? card?.sample && !signedIn
              ? "Turn your recap into a scrapbook."
              : "Replace bird illustrations with your own photos."
            : card && photoSubjects(card).length
              ? signedIn
                ? "Use the photo controls beside each bird."
                : "Tap a camera on the card."
              : "No picture on this card."}
        </small>
      </span>
      {book.editing ? (
        <span className="scrapbook-done">
          <CheckIcon weight="bold" aria-hidden="true" /> Done
        </span>
      ) : (
        <CaretRightIcon aria-hidden="true" weight="bold" />
      )}
    </button>
  );
}

export function MissingArtwork({
  names,
  book,
}: {
  names: string[];
  book: Scrapbook;
}) {
  const { signedIn, openAccount } = useContext(PhotoAccess);
  const list = new Intl.ListFormat("en-AU").format(names);
  function showMissingBird() {
    book.setEditing(true);
    requestAnimationFrame(() => {
      document
        .getElementById(book.id)
        ?.querySelector<HTMLButtonElement>(".photo-row[data-missing] button")
        ?.focus();
    });
  }
  return (
    <div className="missing-artwork">
      <span role="status">
        {names.length === 1
          ? "No illustration available for "
          : "No illustrations available for "}
        <strong>{list}</strong>.{" "}
        {cloudPhotos && (
          <a
            href={photoPage("submit", speciesKey(names[0]))}
            target="_blank"
            rel="noreferrer"
          >
            Contribute a photo
          </a>
        )}
      </span>
      {(signedIn || openAccount) && (
        <button
          type="button"
          className="under"
          aria-controls={signedIn ? book.id : undefined}
          onClick={signedIn ? showMissingBird : openAccount}
        >
          <CameraPlusIcon aria-hidden="true" weight="bold" />
          {signedIn
            ? names.length === 1
              ? "Add your own photo"
              : "Add your own photos"
            : "Sign in to add your own photo"}
        </button>
      )}
    </div>
  );
}

type Pin = { layer: HTMLDivElement; left: string; top: string; size?: string };

export function CardPhotos({
  card,
  change,
  book,
  layer,
  layout,
  format,
  nextPicture,
}: {
  card: Card;
  change: ChangePicture;
  book: Scrapbook;
  layer: HTMLDivElement | null;
  layout?: CardComposition;
  format: Format;
  nextPicture: () => void;
}) {
  const names = photoSubjects(card);
  const { signedIn, openAccount } = useContext(PhotoAccess);
  const [unavailable, setUnavailable] = useState("");
  const invitation = useRef<HTMLDivElement>(null);
  const photos = localPicturesFor(card);
  const [w, h] = formats[format];
  const pins = new Map<string, Pin>();
  if (layer && layout) {
    // Special full-page scenes and rotated feathers paint directly.
    const portraits =
      layout.portraits ??
      (names.length === 1 && layout.artwork.length === 1
        ? [{ name: names[0], box: layout.artwork[0] }]
        : []);
    // In a vertical list the birds can be smaller than a touch target.
    // Keep the cameras along the left edge, clear of faces and each other.
    // Each subject also has its own full-sized control below the preview.
    const vertical =
      portraits.length > 1 && portraits.every(({ box }) => box.x < w * 0.4);
    const centre = ({ box }: (typeof portraits)[number]) =>
      ((box.y + box.height / 2) / h) * 100;
    if (vertical) {
      const first = centre(portraits[0]),
        last = centre(portraits[portraits.length - 1]);
      const step = `max(25px, ${(last - first) / (portraits.length - 1)}cqh)`;
      portraits.forEach(({ name, box }, i) => {
        pins.set(name, {
          layer,
          left: `max(13px, ${(box.x / w) * 100}%)`,
          top: `calc(${(first + last) / 2}% + ${i - (portraits.length - 1) / 2} * ${step})`,
          size: `min(44px, ${step} - 1px)`,
        });
      });
    } else {
      for (const { name, box } of portraits) {
        const gallery = portraits.length > 1;
        const left = ((box.x + box.width * (gallery ? 0.5 : 0.87)) / w) * 100;
        const top = (box.y / h) * 100;
        pins.set(name, {
          layer,
          left: gallery
            ? `clamp(17px, ${left}%, 100% - 17px)`
            : `clamp(22px, ${left}%, 100% - 22px)`,
          top: `max(20px, ${top}% - ${gallery ? 9 : 4}px)`,
          size: gallery ? `min(44px, ${85 / portraits.length}cqw)` : undefined,
        });
      }
    }
  }
  return (
    <div
      className="card-photos"
      id={book.id}
      hidden={!book.editing || !book.available}
    >
      {book.editing && book.available && (
        <>
          <div className="scrapbook-desktop-heading">
            <strong>Scrapbook</strong>
            <button className="under" onClick={() => book.setEditing(false)}>
              Done
            </button>
          </div>
          {!names.length ? (
            <button className="secondary" onClick={nextPicture}>
              Next card with a picture
            </button>
          ) : (
            <>
              {names.map((name) => (
                <PhotoRow
                  library={book.library}
                  key={identity(card) + name}
                  card={card}
                  name={name}
                  photo={photos?.get(name)}
                  missing={layout?.missingPictures?.includes(name)}
                  change={change}
                  demo={!!card.sample && !signedIn && !!speciesPhoto(name)}
                  signedIn={signedIn}
                  pin={pins.get(name)}
                  invite={() => {
                    if (openAccount) return openAccount();
                    if (card.sample) setUnavailable(name);
                    invitation.current?.focus();
                  }}
                />
              ))}
              <div ref={invitation} tabIndex={-1} className="scrapbook-info">
                {unavailable && (
                  <p role="status">
                    There’s no sample photo of {unavailable}. Try the cover
                    photo instead.
                  </p>
                )}
                {book.warning && <p role="alert">{book.warning}</p>}
                <PersonalPhotos>
                  <p>
                    {book.library
                      ? "Photos stay on this device unless you save them to My photos."
                      : "Photos stay on this device for this session."}{" "}
                    Pictures and videos include them. Public links use the
                    original artwork.
                  </p>
                </PersonalPhotos>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function PhotoRow({
  library,
  card,
  name,
  photo,
  missing,
  change,
  demo,
  signedIn,
  pin,
  invite,
}: {
  card: Card;
  name: string;
  photo?: LocalPicture;
  missing?: boolean;
  change: ChangePicture;
  demo: boolean;
  signedIn: boolean;
  pin?: Pin;
  invite: () => void;
  library?: Library;
}) {
  const file = useRef<HTMLInputElement>(null);
  const frame = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useRef(0);
  const [save, setSave] = useState(false);
  const species = speciesKey(name);
  const mine = library?.items.filter((p) => p.kind === "private") ?? [];
  const canSave = library?.canSave && mine.length < 10;
  const published = communityPhotos(
    name,
    card.featherSpecies ? "feather" : "bird",
  );
  async function usePicture(id: string, url?: string, credit?: string) {
    const current = ++run.current;
    setBusy(true);
    setError("");
    try {
      let image: HTMLImageElement;
      if (url) {
        image = new Image();
        image.src = url;
        await image.decode();
      } else image = await photoImage(await readPhoto(library!.owner, id));
      if (current === run.current)
        change(card, name, {
          image,
          framed: photo?.framed ?? true,
          cloudId: url ? undefined : id,
          credit,
        });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this photo.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );
  async function pick(f?: File) {
    const request = ++run.current;
    setBusy(true);
    setError("");
    try {
      let image: HTMLImageElement;
      let cloudId: string | undefined;
      if (f) {
        if (save && canSave && library) {
          try {
            const copy = await cloudCopy(f);
            image = await photoImage(copy.file);
            if (request !== run.current) return;
            cloudId = (
              await photoRequest<{ id: string }>(
                library.owner,
                "upload",
                { kind: "private", species },
                copy,
              )
            ).id;
          } catch (e) {
            ({ image } = await preparePhoto(f));
            setError(
              "Used on this device only. " +
                (e instanceof Error ? e.message : "Cloud save failed."),
            );
          }
        } else ({ image } = await preparePhoto(f));
      } else {
        image = new Image();
        image.src = sitePath(
          "/art/photographs/" + speciesPhoto(name)!.file + ".webp",
        );
        await image.decode();
      }
      if (request === run.current)
        change(card, name, {
          image,
          framed: photo?.framed ?? true,
          sample: !f,
          cloudId,
        });
    } catch {
      if (request === run.current)
        setError(
          f
            ? "Choose a photo up to 30 MB (JPG, PNG, AVIF or WebP)."
            : "The sample photo couldn’t load. Try again.",
        );
    } finally {
      if (request === run.current) setBusy(false);
    }
  }
  const action = signedIn
    ? photo
      ? "Change photo of "
      : "Choose photo of "
    : demo
      ? photo
        ? "Edit sample photo of "
        : "Try sample photo of "
      : "Account options for a photo of ";
  function activate() {
    if (signedIn) file.current?.click();
    else if (!demo) invite();
    else if (photo) frame.current?.focus();
    else void pick();
  }
  return (
    <>
      {pin &&
        createPortal(
          <button
            type="button"
            className="photo-pin"
            aria-label={action + name}
            title={action + name}
            disabled={busy}
            style={{
              left: pin.left,
              top: pin.top,
              height: pin.size,
              width: pin.size,
            }}
            onClick={activate}
          >
            <CameraPlusIcon weight="bold" aria-hidden="true" />
          </button>,
          pin.layer,
        )}
      {(signedIn || demo) && (
        <div
          className="photo-row"
          role="group"
          aria-label={name}
          data-missing={missing && !photo ? "" : undefined}
        >
          <div className="photo-actions">
            <strong>
              {photo && (
                <canvas
                  className="photo-thumb"
                  width={96}
                  height={96}
                  aria-hidden="true"
                  ref={(canvas) => {
                    const image = photo.image;
                    const scale = Math.min(
                      96 / image.naturalWidth,
                      96 / image.naturalHeight,
                    );
                    const w = image.naturalWidth * scale,
                      h = image.naturalHeight * scale;
                    const ctx = canvas?.getContext("2d");
                    ctx?.clearRect(0, 0, 96, 96);
                    ctx?.drawImage(image, (96 - w) / 2, (96 - h) / 2, w, h);
                  }}
                />
              )}
              <span>
                {name}
                {missing && !photo && <small> No illustration available</small>}
              </span>
            </strong>
            {signedIn && (
              <>
                <input
                  type="file"
                  hidden
                  ref={file}
                  accept="image/jpeg,image/webp,image/png,image/avif"
                  aria-label={"Choose your photo of " + name}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void pick(f);
                  }}
                />
                <button
                  type="button"
                  disabled={busy}
                  aria-label={
                    (photo ? "Change" : "Add") + " my photo of " + name
                  }
                  onClick={activate}
                >
                  {photo ? "Change" : "Add photo"}
                </button>
              </>
            )}
            {demo && !signedIn && !photo && (
              <button type="button" disabled={busy} onClick={() => void pick()}>
                Try a sample photo
              </button>
            )}
          </div>
          {signedIn && library && species && (
            <div className="photo-library">
              {photo?.cloudId && <strong>Saved privately</strong>}
              {canSave ? (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={save}
                    onChange={(e) => setSave(e.target.checked)}
                  />{" "}
                  Save my next photo privately ({mine.length}/10)
                </label>
              ) : (
                <span>
                  {mine.length >= 10
                    ? "All 10 spaces in use."
                    : "Cloud saves paused."}{" "}
                  You can still use a device photo.
                </span>
              )}
              {mine
                .filter((p) => p.species === species)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={busy}
                    onClick={() => usePicture(p.id)}
                  >
                    <CloudImage owner={library.owner} item={p} />{" "}
                    {p.id === photo?.cloudId ? "In use" : "Use saved photo"}
                  </button>
                ))}
              <a
                href={photoPage("library", species)}
                target="_blank"
                rel="noreferrer"
              >
                My photos
              </a>
              <a
                href={photoPage("submit", species, photo?.cloudId)}
                target="_blank"
                rel="noreferrer"
              >
                Contribute a photo
              </a>
            </div>
          )}
          {signedIn &&
            published.map((p) => (
              <div className="photo-library" key={p.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => usePicture(p.id, communityUrl(p), p.credit)}
                >
                  <img src={communityUrl(p)} alt={p.label} /> Use photo ©{" "}
                  {p.credit}
                </button>
              </div>
            ))}
          {card.featherSpecies && !photo && (
            <p>A bird photo replaces the feather on this card.</p>
          )}
          {photo && (
            <div className="photo-actions">
              <label className="check">
                <input
                  ref={frame}
                  type="checkbox"
                  checked={photo.framed}
                  disabled={busy}
                  onChange={(e) =>
                    change(card, name, { ...photo, framed: e.target.checked })
                  }
                />
                Instant photo frame
              </label>
              <button
                type="button"
                className="plain"
                disabled={busy}
                onClick={() => {
                  setError("");
                  change(card, name);
                }}
              >
                <ArrowCounterClockwiseIcon aria-hidden="true" /> Restore
                original
              </button>
            </div>
          )}
          {busy && <p role="status">Preparing photo…</p>}
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </>
  );
}
