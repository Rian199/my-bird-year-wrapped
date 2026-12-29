import { useState, useMemo, useEffect, useRef } from "react";
import type { Dataset } from "../../packages/core/types";
import type { Preferences, Memory } from "../../packages/core/library";
import { summarize } from "../../packages/core/metrics";
import { dateText } from "../../packages/core/recap";
import { PersonalPhotos, usePersonalPhotos } from "./PersonalPhotos";
import { preparePhoto, localPhoto } from "./local-photos";
type Props = {
  data: Dataset;
  prefs: Preferences;
  save: (p: Preferences) => void | Promise<boolean>;
};
export function PlacesPicker({
  data,
  required = false,
}: {
  data: Dataset;
  required?: boolean;
}) {
  const [q, search] = useState(""),
    [ids, set] = useState<string[]>([]);
  return (
    <fieldset className="picker">
      <legend>
        Places {required ? "" : "(optional)"} · {ids.length} selected
      </legend>
      <input
        type="search"
        aria-label="Find a place"
        value={q}
        placeholder="Find a place"
        onChange={(e) => search(e.target.value)}
        ref={(el) => {
          el?.setCustomValidity(
            required && !ids.length ? "Choose at least one place." : "",
          );
          if (el?.form)
            el.form.onreset = () => {
              set([]);
              search("");
            };
        }}
      />
      {ids.map((id) => (
        <input key={id} type="hidden" name="places" value={id} />
      ))}
      <div>
        {data.places
          .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
          .map((p) => (
            <label key={p.key} className="check">
              <input
                type="checkbox"
                checked={ids.includes(p.key)}
                onChange={(e) =>
                  set(
                    e.target.checked
                      ? [...ids, p.key]
                      : ids.filter((x) => x !== p.key),
                  )
                }
              />
              {p.name}
            </label>
          ))}
      </div>
    </fieldset>
  );
}
export function SavedOutings({
  data,
  prefs,
  save,
  date: chosenDate,
  openCard,
  notify,
}: Props & {
  date: string;
  openCard: (id: string) => void;
  notify: (s: string) => void;
}) {
  const photoAccess = usePersonalPhotos();
  const list = prefs.memories ?? [],
    [editing, set] = useState<Memory>(),
    date = editing && !editing.review ? editing.date : chosenDate,
    current = list.find((m) => m.date === date);
  const heading = useRef<HTMLHeadingElement>(null);
  const [file, pick] = useState<File>(),
    [saved, showSaved] = useState<Blob>(),
    [preview, show] = useState("");
  const [saving, setSaving] = useState(false),
    [error, report] = useState("");
  const [revision, reset] = useState(0);
  const s = useMemo(
    () => summarize(data, { start: date, end: date }),
    [data, date],
  );
  const selected = editing ?? current;
  useEffect(() => {
    if (date) heading.current?.focus();
  }, [date, editing]);
  useEffect(() => {
    let live = true;
    pick(undefined);
    showSaved(undefined);
    report("");
    if (photoAccess && selected)
      void localPhoto(selected.id)
        .then((blob) => {
          if (live) showSaved(blob);
        })
        .catch(() => {
          if (live) report("Couldn’t check for a photo on this device.");
        });
    return () => {
      live = false;
    };
  }, [photoAccess, selected?.id, revision, editing]);
  useEffect(() => {
    const image = file ?? saved;
    if (!image) {
      show("");
      return;
    }
    const url = URL.createObjectURL(image);
    show(url);
    return () => URL.revokeObjectURL(url);
  }, [file, saved]);
  return (
    <section className="outings">
      {list.map((m) => (
        <div key={m.id} className="list-row">
          <div>
            <b>{dateText(m.date)}</b> ·{" "}
            {data.species.find((b) => b.key === m.bird)?.name ?? "Unknown bird"}
            <p>{m.note}</p>
            <div className="outing-buttons">
              {m.review ? (
                <strong>
                  Check this outing against your new file. Choose its date above
                  and reconnect.
                </strong>
              ) : (
                <button onClick={() => openCard("memory-" + m.id)}>
                  Make a card
                </button>
              )}
              <button
                disabled={saving || (m.review && !chosenDate)}
                onClick={() => {
                  set(m);
                  reset((n) => n + 1);
                  if (m === editing) heading.current?.focus();
                }}
              >
                {m.review ? "Reconnect" : "Edit"}
              </button>
              <button
                onClick={async () => {
                  try {
                    if (
                      (await save({
                        ...prefs,
                        memories: list.filter((v) => v.id !== m.id),
                      })) === false
                    )
                      return;
                    await localPhoto(m.id, null);
                    set(undefined);
                  } catch {
                    notify("Could not remove this local photo.");
                  }
                }}
              >
                Remove outing
              </button>
            </div>
          </div>
        </div>
      ))}
      {date && (
        <form
          className="editor"
          key={date + selected?.id + ":" + revision}
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              id = selected?.id ?? crypto.randomUUID(),
              bird = String(f.get("bird")),
              photo = f.get("photo") as File;
            if (!s.birds.some((b) => b.key === bird)) return;
            setSaving(true);
            report("");
            try {
              const prepared =
                photoAccess && photo?.size
                  ? await preparePhoto(photo)
                  : undefined;
              const memory = {
                id,
                date,
                bird,
                note: String(f.get("note") ?? "").trim(),
                lists: data.lists
                  .filter((l) => l.date === date)
                  .map((l) => l.id),
              };
              if (
                (await save({
                  ...prefs,
                  memories: [...list.filter((m) => m.id !== id), memory],
                })) === false
              )
                return;
              try {
                if (prepared) {
                  if (selected && !f.has("retain")) await localPhoto(id, null);
                  await localPhoto(id, prepared.blob, f.has("retain"));
                } else if (
                  f.has("remove") ||
                  (selected && selected.bird !== bird)
                )
                  await localPhoto(id, null);
              } catch {
                report(
                  "Your outing was saved, but the photo couldn’t be updated on this device. Check your browser storage and try again.",
                );
                return;
              }
              set(undefined);
              reset((n) => n + 1);
            } catch {
              report(
                "Couldn’t save the photo. Choose a photo up to 30 MB (JPG, PNG, AVIF or WebP).",
              );
            } finally {
              setSaving(false);
            }
          }}
        >
          <h3 ref={heading} tabIndex={-1}>
            {dateText(date)} · {s.species} species
          </h3>
          <p>{s.birds.map((b) => b.name).join(", ")}</p>
          <label>
            Remember this bird
            <select name="bird" defaultValue={selected?.bird} required>
              {s.birds.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Private note
            <textarea
              name="note"
              defaultValue={selected?.note}
              maxLength={1000}
            />
          </label>
          <PersonalPhotos>
            <div className="outing-photo">
              <label className="outing-pick">
                {saved || file ? "Change photo" : "Add a photo (optional)"}
                <input
                  name="photo"
                  type="file"
                  accept="image/jpeg,image/webp,image/png,image/avif"
                  disabled={saving}
                  onChange={(e) => pick(e.target.files?.[0])}
                />
              </label>
              {preview && (
                <img
                  src={preview}
                  alt={file ? "Selected photo" : "Photo saved on this device"}
                />
              )}
              {file && (
                <button
                  type="button"
                  className="under"
                  onClick={(e) => {
                    const input = e.currentTarget.form?.elements.namedItem(
                      "photo",
                    ) as HTMLInputElement;
                    input.value = "";
                    pick(undefined);
                  }}
                >
                  {saved ? "Keep previous photo" : "Clear selection"}
                </button>
              )}
              {file ? (
                <label className="check">
                  <input type="checkbox" name="retain" />
                  Keep the new photo on this device until removed
                </label>
              ) : saved ? (
                <label className="check">
                  <input type="checkbox" name="remove" />
                  Remove saved photo
                </label>
              ) : null}
              {(!saved || file) && (
                <p>
                  Photos stay in this tab unless you keep them on this device.
                </p>
              )}
            </div>
          </PersonalPhotos>
          {error && <p role="alert">{error}</p>}
          <div className="outing-buttons">
            <button className="primary" disabled={!s.species || saving}>
              {saving
                ? "Saving…"
                : selected
                  ? "Update outing"
                  : "Save as outing"}
            </button>
            {editing && (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  set(undefined);
                  reset((n) => n + 1);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
export function Targets({
  id,
  data,
  prefs,
  save,
  places,
  start,
  end,
}: Props & { id: string; places: string[]; start?: string; end?: string }) {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const seen = useMemo(
    () =>
      summarize(data, {
        start: start ?? "1800-01-01",
        end: end ?? "9999-12-31",
        places: places.length ? places : undefined,
      }),
    [data, start, end, places],
  );
  const birds = start
      ? seen.birds
      : seen.birds.filter((b) => b.monthly[month - 1] > 0),
    chosen = prefs.targets?.[id] ?? [],
    keys = new Set(birds.map((b) => b.key));
  const [query, setQuery] = useState("");
  return (
    <details>
      <summary>
        {start ? "Trip targets and results" : "Revisit my patch"}
      </summary>
      {!start && (
        <>
          <label>
            Month
            <select value={month} onChange={(e) => setMonth(+e.target.value)}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {new Date(2026, i).toLocaleString("en", { month: "long" })}
                </option>
              ))}
            </select>
          </label>
          <p>
            {seen.daily.filter((d) => +d.date.slice(5, 7) === month).length}{" "}
            days · {birds.length} species across your recorded years.
          </p>
        </>
      )}
      <p>
        {chosen.filter((k) => keys.has(k)).length} of {chosen.length} targets{" "}
        {start ? "recorded on this trip" : "previously recorded this month"}
      </p>
      <div className="print-targets">
        {chosen.map((k) => (
          <p key={k}>
            {keys.has(k) ? "✓" : "○"}{" "}
            {data.species.find((b) => b.key === k)?.name ?? "Unmatched species"}
          </p>
        ))}
      </div>
      {!!chosen.length && (
        <button onClick={() => window.print()}>Print target sheet</button>
      )}
      <label>
        Search your journal
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="target-list">
        {data.species
          .filter((b) => b.name.toLowerCase().includes(query.toLowerCase()))
          .sort(
            (a, b) =>
              Number(keys.has(b.key)) - Number(keys.has(a.key)) ||
              a.name.localeCompare(b.name),
          )
          .slice(0, 100)
          .map((b) => (
            <label className="check" key={b.key}>
              <input
                type="checkbox"
                checked={chosen.includes(b.key)}
                onChange={(e) =>
                  save({
                    ...prefs,
                    targets: {
                      ...prefs.targets,
                      [id]: e.target.checked
                        ? [...chosen, b.key]
                        : chosen.filter((k) => k !== b.key),
                    },
                  })
                }
              />
              {b.name}
              {keys.has(b.key) ? " · recorded" : ""}
            </label>
          ))}
      </div>
    </details>
  );
}
