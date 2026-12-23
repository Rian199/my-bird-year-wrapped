import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  CameraPlus,
  LockSimple,
  ArrowCounterClockwise,
} from "@phosphor-icons/react";
import { preparePhoto } from "../../web/local-photos";
import { photoKey } from "./photo-edits";
import { get } from "../data.js";
import { photoSubjects, localPicturesFor } from "../../web/card-pictures";

function Thumb({ photo, name }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!photo) return;
    const image = photo.image,
      scale = Math.min(128 / image.naturalWidth, 128 / image.naturalHeight);
    const w = image.naturalWidth * scale,
      h = image.naturalHeight * scale;
    const ctx = ref.current.getContext("2d");
    ctx.clearRect(0, 0, 128, 128);
    ctx.drawImage(image, (128 - w) / 2, (128 - h) / 2, w, h);
  }, [photo]);
  return photo ? (
    <canvas width={128} height={128} aria-hidden="true" ref={ref} />
  ) : (
    <img src={get(name)?.art} alt="" />
  );
}

export default function PhotoEditor({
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
  hasSamples,
}) {
  const [errorKey, fail] = useState(null);
  const request = useRef(0);
  const heading = useRef(null);
  useEffect(() => {
    heading.current.focus({ preventScroll: true });
    return () => {
      request.current++;
    };
  }, []);
  const names = card ? photoSubjects(card) : [];
  function change(key, value) {
    fail(null);
    setEdits((old) => {
      const next = new Map(old);
      if (value === undefined) next.delete(key);
      else next.set(key, value);
      return next;
    });
  }
  async function pick(event, key, frame) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    const token = ++request.current;
    fail(null);
    setLoading(true);
    try {
      const { image } = await preparePhoto(file);
      if (token === request.current) change(key, { image, framed: frame });
    } catch {
      if (token === request.current) fail(key);
    } finally {
      if (token === request.current) setLoading(false);
    }
  }
  return (
    <fieldset className="setup photoEditor" disabled={busy || loading}>
      <div className="setupLabel">
        <strong tabIndex={-1} ref={heading}>
          Your photos
        </strong>
        <button className="returnStyle" onClick={back}>
          <Check weight="bold" />
          Done
        </button>
      </div>
      <p className="photoNote">
        <LockSimple />
        Photos stay in this tab until you reload. Saved cards and videos include
        them.
      </p>
      {names.length === 0 && (
        <p>
          This card has no bird picture. Use the arrows to choose another card.
        </p>
      )}
      {names.map((name) => {
        const key = photoKey(period, card, name);
        const picture = localPicturesFor(card)?.get(name);
        const custom = edits.get(key);
        const noArt = !picture && missing.includes(name);
        return (
          <div className="photoEntry" key={key}>
            <div className="photoRow">
              {noArt ? (
                <span className="missingThumb" aria-hidden="true">
                  <CameraPlus />
                </span>
              ) : (
                <Thumb photo={picture} name={name} />
              )}
              <div>
                <b>{name}</b>
                <small>
                  {custom
                    ? "Your photo"
                    : picture
                      ? "Sample photo"
                      : noArt
                        ? "No illustration available"
                        : "Artwork"}
                </small>
              </div>
              <label className="pickPhoto">
                <CameraPlus />
                {custom ? "Change" : "Add photo"}
                <input
                  type="file"
                  aria-label={
                    (custom ? "Change photo of " : "Add photo of ") + name
                  }
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => pick(e, key, custom?.framed ?? true)}
                />
              </label>
            </div>
            {errorKey === key && (
              <p role="alert">
                Choose a readable JPG, PNG, WebP or AVIF up to 30 MB.
              </p>
            )}
            {custom && (
              <div className="photoActions">
                <label>
                  <input
                    type="checkbox"
                    aria-label={"Photo frame for " + name}
                    checked={custom.framed}
                    onChange={() =>
                      change(key, { ...custom, framed: !custom.framed })
                    }
                  />
                  Photo frame
                </label>
                <button
                  aria-label={"Remove photo of " + name}
                  onClick={() => change(key, undefined)}
                >
                  <ArrowCounterClockwise />
                  Remove
                </button>
              </div>
            )}
          </div>
        );
      })}
      {loading && <p role="status">Preparing photo…</p>}
      {hasSamples && (
        <label className="samplePhotos">
          <input
            type="checkbox"
            checked={framed}
            onChange={() => setPhotos(!framed)}
          />
          Use sample photos for other birds
        </label>
      )}
    </fieldset>
  );
}
