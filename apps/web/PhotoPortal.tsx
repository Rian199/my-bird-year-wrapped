"use client";
import { useEffect, useState, useMemo, type FormEvent } from "react";
import { sitePath } from "../../packages/core/app-address";
import { birdArtwork, speciesFeather } from "../../packages/core/photos";
import lookup from "../../packages/taxonomy/lookup.json";
import { speciesName, resolveTaxon } from "../../packages/taxonomy/index";
import { cloud } from "./cloud";
import { CameraPlusIcon } from "@phosphor-icons/react";
import { SignIn } from "./SignIn";
import {
  cloudCopy,
  photoPage,
  photoRequest,
  readPhoto,
  speciesKey,
  type Library,
  type PhotoItem,
} from "./photo-cloud";
import { CloudImage } from "./CloudImage";

const species = lookup.entries.filter((row) => row[2] === "species");
const labels: Record<string, string> = {
  pending: "Awaiting review",
  flagged: "Under review",
  question: "More information needed",
  approved: "Approved",
  staged: "Ready for release",
  published: "Published",
  withdrawn: "Withdrawn",
  declined: "Declined",
};
const tabs = {
  submit: "Contribute a photo",
  library: "My photos",
  mine: "My contributions",
  review: "Review photos",
};
type View = keyof typeof tabs;
type Queue = {
  actual: number;
  reserved: number;
  library: number;
  pending: number;
  accepted: number;
  writable: boolean;
  items: PhotoItem[];
  budget: {
    rollout: string;
    submissions: boolean;
    checked: string;
    other_bytes: number;
    other_egress: number;
    delivered: number;
    library_limit: number;
    accepted_limit: number;
    pending_limit: number;
  };
};
type Action = (fn: () => Promise<unknown>, message: string) => Promise<boolean>;
const problem = (e: unknown) =>
  e instanceof Error ? e.message : "Please try again.";
const open = (p: PhotoItem) =>
  !["declined", "withdrawn", "published"].includes(p.state);
export default function PhotoPortal() {
  const [user, setUser] = useState<string | null>(),
    [query, setQuery] = useState(new URLSearchParams());
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (location.hash.startsWith("#photo?"))
      for (const [k, v] of new URLSearchParams(location.hash.slice(7)))
        params.set(k, v);
    setQuery(params);
    const change = cloud?.auth.onAuthStateChange((_, session) =>
      setUser(session?.user.id ?? null),
    );
    return () => change?.data.subscription.unsubscribe();
  }, []);
  const key = query.get("view") ?? "submit";
  const view = Object.hasOwn(tabs, key) ? (key as View) : "submit";
  return (
    <>
      <header className="mast">
        <a className="brand" href={sitePath("/")}>
          My Bird Year Wrapped
        </a>
        <a href={sitePath("/")}>Journal</a>
      </header>
      <main className="photo-portal">
        {user === undefined ? (
          <p role="status">Opening photos…</p>
        ) : user ? (
          <Workspace key={user} owner={user} view={view} query={query} />
        ) : (
          <>
            <div className="photo-welcome">
              <div>
                <h1>{tabs[view]}</h1>
                <p>
                  {view === "submit"
                    ? "Share a bird or feather photo for others to use in their recaps. You keep the copyright and choose the credit."
                    : "Save photos privately and use them in recaps on any device."}
                </p>
                <p>Sign in with your free My Bird Year account.</p>
              </div>
              <img alt="" src={birdArtwork("Northern Cardinal")?.url} />
            </div>
            <div className="account-panel">
              <SignIn problem="" hasGuest={false} />
            </div>
          </>
        )}
      </main>
    </>
  );
}
function Workspace({
  owner,
  view,
  query,
}: {
  owner: string;
  view: View;
  query: URLSearchParams;
}) {
  const [data, setData] = useState<Library>(),
    [queue, setQueue] = useState<Queue>(),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState(""),
    [error, setError] = useState("");
  async function refresh() {
    const library = await photoRequest<Library>(owner, "list");
    setData(library);
    if (view === "review" && library.admin)
      setQueue(await photoRequest<Queue>(owner, "queue"));
  }
  useEffect(() => {
    void refresh().catch((e) => setError(problem(e)));
  }, [owner, view]);
  const run: Action = async (fn, message) => {
    if (busy) return false;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await fn();
      setStatus(message);
      await refresh();
      return true;
    } catch (e) {
      setError(problem(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const saved = data?.items.filter((p) => p.kind === "private") ?? [],
    mine = data?.items.filter((p) => p.kind !== "private") ?? [];
  const [replace, setReplace] = useState<PhotoItem>(),
    [version, setVersion] = useState(0);
  const personal = view === "library",
    count = mine.filter(open).length;
  const canAdd = personal
    ? data?.canSave && (!!replace || saved.length < 10)
    : data?.canSubmit && count < 3;
  return (
    <>
      <nav aria-label="Photo tools">
        {(Object.keys(tabs) as View[])
          .filter((t) => t !== "review" || data?.admin)
          .map((t) => (
            <a
              key={t}
              href={photoPage(t)}
              aria-current={view === t ? "page" : undefined}
            >
              {tabs[t]}
            </a>
          ))}
      </nav>
      <div className="photo-heading">
        <h1>{tabs[view]}</h1>
        {data && view !== "submit" && (
          <button
            type="button"
            className="under"
            disabled={busy}
            onClick={() => run(async () => {}, "Up to date.")}
          >
            Refresh
          </button>
        )}
      </div>
      <div className="photo-feedback" aria-live="polite">
        {busy ? "Working…" : status}
        {error && (
          <p role="alert">
            {error}{" "}
            <button
              type="button"
              className="under"
              onClick={() => run(async () => {}, "Updated.")}
            >
              Refresh
            </button>
          </p>
        )}
      </div>
      {!data && !error && <p>Opening photos…</p>}
      {data && (
        <fieldset disabled={busy}>
          {personal && (
            <>
              <p>
                <strong>{saved.length} of 10 saved</strong> · Private to your
                account
              </p>
              <p>
                In a recap, open the scrapbook and pick a matching bird below
                its name. Your other photos stay on this device.
              </p>
            </>
          )}
          {view === "submit" && (
            <p>
              Share a bird or feather photo. We’ll check the species and credit
              before publication.{" "}
              <a href={photoPage("mine")}>{count} of 3 open submissions</a>
            </p>
          )}
          {(personal || view === "submit") &&
            (canAdd ? (
              <Upload
                key={version + (replace?.id ?? "")}
                owner={owner}
                personal={personal}
                saved={saved}
                query={query}
                replace={replace}
                cancel={() => setReplace(undefined)}
                run={run}
                done={() => {
                  setVersion((v) => v + 1);
                  setReplace(undefined);
                  window.scrollTo(0, 0);
                }}
              />
            ) : (
              <p className="photo-note">
                {personal && saved.length >= 10
                  ? "All ten spaces are in use. Replace or delete a photo to add another."
                  : !personal && count >= 3
                    ? "You have three open contributions. Check My contributions for updates."
                    : personal
                      ? "Cloud saves are paused. You can still add a photo on this device in the recap editor."
                      : "We’re not taking new submissions right now."}
              </p>
            ))}
          {view === "mine" && (
            <p>
              {mine.length
                ? "Check here for questions and updates. Withdrawing a published photo removes it from the next site release."
                : "No submissions yet. You can contribute a bird or feather photo."}
            </p>
          )}
          {(personal || view === "mine") && (
            <div className="photo-grid">
              {(personal ? saved : mine).map((p) => (
                <Entry
                  key={p.id}
                  p={p}
                  owner={owner}
                  run={run}
                  replace={
                    data.canSave
                      ? () => {
                          setReplace(p);
                          window.scrollTo(0, 0);
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          )}
          {view === "review" &&
            (data.admin ? (
              queue && <Review queue={queue} owner={owner} run={run} />
            ) : (
              <p>Only reviewers can open this page.</p>
            ))}
        </fieldset>
      )}
    </>
  );
}
function Upload({
  owner,
  personal,
  saved,
  query,
  replace,
  cancel,
  run,
  done,
}: {
  owner: string;
  personal: boolean;
  saved: PhotoItem[];
  query: URLSearchParams;
  replace?: PhotoItem;
  cancel: () => void;
  run: Action;
  done: () => void;
}) {
  const initial = saved.find((p) => p.id === query.get("id"));
  const [source, setSource] = useState(personal ? "" : (initial?.id ?? "")),
    [name, setName] = useState(
      replace?.label ??
        initial?.label ??
        speciesName(query.get("species") ?? ""),
    ),
    [file, setFile] = useState<File>(),
    [preview, setPreview] = useState(""),
    [kind, setKind] = useState("bird"),
    [credit, setCredit] = useState("");
  const selected = saved.find((p) => p.id === source);
  const key = speciesKey(name);
  const matches = useMemo(
    () =>
      name.trim().length >= 2 && !key
        ? species
            .filter(([s, c]) =>
              (s + " " + c).toLowerCase().includes(name.trim().toLowerCase()),
            )
            .slice(0, 8)
        : [],
    [name, key],
  );
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (
      await run(
        async () => {
          if (!key) throw Error("Choose the exact species from the list.");
          if (!selected && !file) throw Error("Choose a photo first.");
          const copy = selected
            ? {
                file: await readPhoto(owner, selected.id),
                thumb: await readPhoto(owner, selected.id, true),
              }
            : await cloudCopy(file!);
          await photoRequest(
            owner,
            "upload",
            {
              ...fields,
              kind: personal ? "private" : kind,
              species: key,
              id: replace?.id,
            },
            copy,
          );
        },
        personal
          ? "Saved privately. Open a recap to use your photo."
          : "Submitted for review. Check My contributions for updates.",
      )
    )
      done();
  }
  return (
    <form className="photo-form" onSubmit={send}>
      <div className="photo-fields">
        {replace && (
          <strong>Replace {replace.label} on every linked card</strong>
        )}
        {!personal && saved.length > 0 && (
          <label>
            Choose from
            <select
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setFile(undefined);
                setName(
                  saved.find((p) => p.id === e.target.value)?.label ?? "",
                );
              }}
            >
              <option value="">This device</option>
              {saved.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} · {new Date(p.created_at).toLocaleDateString()}
                </option>
              ))}
            </select>
          </label>
        )}
        {!selected && (
          <label>
            Photo
            <input
              required
              type="file"
              accept="image/jpeg,image/webp,image/png,image/avif"
              onChange={(e) => setFile(e.target.files?.[0])}
            />
            <small>
              Choose a photo up to 30 MB (JPG, PNG, AVIF or WebP). We remove
              location data and save a smaller copy.
            </small>
          </label>
        )}
        {!personal && (
          <label>
            Subject
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="bird">Bird</option>
              <option value="feather">Feather</option>
            </select>
          </label>
        )}
        <label>
          Species
          <input
            required
            autoComplete="off"
            value={name}
            readOnly={!!replace || !!selected}
            placeholder="Common or scientific name"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {key ? (
          <i>{resolveTaxon("", name).scientificName}</i>
        ) : (
          name.length > 1 && (
            <div className="photo-matches">
              {matches.length
                ? matches.map(([s, c, , id]) => (
                    <button key={id} type="button" onClick={() => setName(c)}>
                      {c} <i>{s}</i>
                    </button>
                  ))
                : "No exact match. Try the scientific name."}
            </div>
          )
        )}
        {!personal && (
          <>
            <label>
              Photographer credit
              <input
                required
                name="credit"
                maxLength={48}
                value={credit}
                onChange={(e) => setCredit(e.target.value)}
                placeholder="Your public name"
              />
            </label>
            <details open={kind === "feather"}>
              <summary>
                {kind === "feather"
                  ? "Feather identification"
                  : "Add details (optional)"}
              </summary>
              <label>
                Public link (optional)
                <input
                  type="url"
                  pattern="https://.+"
                  name="source_url"
                  maxLength={250}
                  placeholder="https://"
                />
              </label>
              <label>
                General region (optional)
                <input
                  name="region"
                  maxLength={90}
                  placeholder="e.g. Western Australia"
                />
              </label>
              <label>
                How did you identify it?
                <textarea
                  name="evidence"
                  required={kind === "feather"}
                  maxLength={1000}
                />
                <small>
                  For reviewers only. Leave out nest sites and exact locations.
                </small>
              </label>
            </details>
          </>
        )}
      </div>
      <div className="photo-preview">
        {selected ? (
          <CloudImage key={selected.id} owner={owner} item={selected} full />
        ) : preview ? (
          <img src={preview} alt="Selected photo" />
        ) : (
          <CameraPlusIcon
            className="example-art"
            size={64}
            aria-hidden="true"
          />
        )}
        <strong>
          {preview || selected
            ? key
              ? name
              : "Choose a species"
            : "Photo preview"}
        </strong>
        {!personal && credit && <span>Photo © {credit}</span>}
      </div>
      {!personal && (
        <label className="photo-consent">
          <input type="checkbox" name="consent" value="mby-photo-v1" required />
          <span>
            I took this photo and keep the copyright. I allow My Bird Year to
            crop, resize, display and distribute it with my credit, including in
            downloadable cards, social posts and videos. I can withdraw it from
            future releases. Copies already shared or downloaded can remain.
          </span>
        </label>
      )}
      <div className="photo-tools">
        <button className="primary" disabled={!key || (!selected && !file)}>
          {personal
            ? replace
              ? "Replace photo"
              : "Save privately"
            : "Submit for review"}
        </button>
        {replace && (
          <button type="button" className="under" onClick={cancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
function gap(p: PhotoItem) {
  return p.kind === "bird" ? !birdArtwork(p.label) : !speciesFeather(p.label);
}
function Entry({
  p,
  owner,
  run,
  replace,
  review = false,
}: {
  p: PhotoItem;
  owner: string;
  run: Action;
  replace?: () => void;
  review?: boolean;
}) {
  const [ready, setReady] = useState(false),
    [full, setFull] = useState(false),
    [message, setMessage] = useState("");
  const personal = p.kind === "private";
  function act(op: string, state?: string) {
    if (
      ["remove", "withdraw"].includes(op) &&
      !confirm(
        personal
          ? "Delete this private copy and restore the original artwork on linked cards? Submitted copies won’t change."
          : "Withdraw this submission? Published photos leave the site at its next release. Existing downloads can remain.",
      )
    )
      return;
    void run(
      () => photoRequest(owner, op, { id: p.id, state, message }),
      "Updated " + p.label + ".",
    ).then((ok) => {
      if (ok) setMessage("");
    });
  }
  const current = birdArtwork(p.label),
    feather = speciesFeather(p.label);
  return (
    <article className="photo-entry">
      {!p.expired && (
        <button
          className="photo-expand"
          onClick={() => {
            setReady(false);
            setFull(!full);
          }}
          aria-expanded={full}
        >
          <CloudImage
            key={String(full)}
            owner={owner}
            item={p}
            full={full}
            onLoad={() => setReady(true)}
          />
          <span>{full ? "Show thumbnail" : "View full photo"}</span>
        </button>
      )}
      <div>
        <h2>{p.label}</h2>
        <i>{resolveTaxon("", p.label).scientificName}</i>
        {!personal && (
          <>
            <p>
              <b>{labels[p.state]}</b> · {p.kind} ·{" "}
              {new Date(p.updated_at).toLocaleDateString()}
            </p>
            <p>
              ©{" "}
              {p.source_url ? (
                <a href={p.source_url} target="_blank" rel="noreferrer">
                  {p.credit}
                </a>
              ) : (
                p.credit
              )}
            </p>
            {p.message && <p className="photo-note">{p.message}</p>}
          </>
        )}
        {review && (
          <>
            {gap(p) ? (
              <strong>No existing image</strong>
            ) : (
              <figure>
                <img
                  alt="Current artwork"
                  src={
                    p.kind === "bird"
                      ? current?.url
                      : (feather?.url ??
                        sitePath("/art/feathers/" + feather?.file + ".webp"))
                  }
                />
                <figcaption>
                  Current image ·{" "}
                  {current?.album && p.kind === "bird"
                    ? "Bird Album · CC BY 4.0"
                    : ((p.kind === "bird"
                        ? current?.credit
                        : feather?.credit) ?? "My Bird Year")}
                </figcaption>
              </figure>
            )}
            <p>
              {p.region} {p.evidence}
            </p>
            <small>
              Permission {p.consent} ·{" "}
              {new Date(p.consent_at).toLocaleDateString()}
            </small>
          </>
        )}
        {((review && open(p) && p.state !== "staged") ||
          (!review && p.state === "question")) && (
          <label>
            {review ? "Message to photographer" : "Your reply"}
            <textarea
              value={message}
              maxLength={500}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
        )}
        <div className="photo-tools">
          {personal ? (
            <>
              {replace && (
                <button className="secondary" onClick={replace}>
                  Replace
                </button>
              )}
              <a href={photoPage("submit", p.species, p.id)}>
                Contribute a copy
              </a>
              <button className="under" onClick={() => act("remove")}>
                Delete
              </button>
            </>
          ) : (
            <>
              {review && open(p) && p.state !== "staged" && (
                <>
                  {p.state === "approved" ? (
                    <button
                      className="primary"
                      onClick={() => act("review", "staged")}
                    >
                      Queue for release
                    </button>
                  ) : (
                    <button
                      className="primary"
                      disabled={!full || !ready}
                      title="View the full photo before approval"
                      onClick={() => act("review", "approved")}
                    >
                      Approve
                    </button>
                  )}
                  <button
                    className="secondary"
                    onClick={() => act("review", "question")}
                  >
                    Ask for details
                  </button>
                  <button
                    className="under"
                    onClick={() => act("review", "flagged")}
                  >
                    Flag
                  </button>
                  <button
                    className="under"
                    onClick={() => act("review", "declined")}
                  >
                    Decline
                  </button>
                </>
              )}
              {!review && p.state === "question" && (
                <button
                  className="primary"
                  disabled={!message.trim()}
                  onClick={() => act("reply")}
                >
                  Send reply
                </button>
              )}
              {(open(p) || p.state === "published") &&
                (!review || ["staged", "published"].includes(p.state)) && (
                  <button className="under" onClick={() => act("withdraw")}>
                    {review ? "Retire" : "Withdraw"}
                  </button>
                )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
function Review({
  owner,
  queue,
  run,
}: {
  owner: string;
  queue: Queue;
  run: Action;
}) {
  const [term, search] = useState(""),
    [state, setState] = useState(""),
    [gaps, setGaps] = useState(false),
    [page, setPage] = useState(1);
  const { budget: b, items } = queue;
  const missing = useMemo(
    () => species.filter(([, name]) => !birdArtwork(name)).length,
    [],
  );
  const visible = items
    .filter(
      (p) =>
        (!gaps || gap(p)) &&
        (!state || p.state === state) &&
        [p.label, p.region, p.credit, resolveTaxon("", p.label).scientificName]
          .join(" ")
          .toLowerCase()
          .includes(term.toLowerCase()),
    )
    .sort((a, b) => Number(gap(b)) - Number(gap(a)));
  const meter = (label: string, value: number, max: number) => (
    <p>
      <strong>{label}</strong> · {(value / 1e6).toFixed(1)} / {max / 1e6} MB{" "}
      {value >= max * 0.7 && <b> · Check usage</b>}
      <meter min={0} max={max} high={max * 0.7} optimum={0} value={value} />
    </p>
  );
  function configure(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void run(
      () =>
        photoRequest(owner, "configure", {
          rollout: fields.get("rollout"),
          submissions: fields.has("submissions"),
          external: Math.ceil(Number(fields.get("external")) * 1e6),
          egress: Math.ceil(Number(fields.get("egress")) * 1e6),
        }),
      "Usage verified and settings saved.",
    );
  }
  return (
    <>
      <p>
        {missing.toLocaleString()} of {species.length.toLocaleString()} species
        without bird artwork ·{" "}
        {items.filter((p) => p.state === "published").length} published ·{" "}
        {items.filter((p) => p.state === "staged").length} queued
      </p>
      <details className="photo-note">
        <summary>
          Free tier · {queue.writable ? "Saves enabled" : "Saves paused"} ·{" "}
          {b.rollout}
        </summary>
        {meter("Library", queue.library, b.library_limit)}
        {meter("Review", queue.pending, b.pending_limit)}
        {meter("Approved", queue.accepted, b.accepted_limit)}
        {meter(
          "Shared storage",
          queue.actual + queue.reserved + (b.other_bytes ?? 0),
          800e6,
        )}
        {meter("Photo downloads", b.delivered, 1e9)}
        {meter("Shared transfers", b.delivered + (b.other_egress ?? 0), 4e9)}
        <form onSubmit={configure}>
          <p>
            Check the organisation’s usage every seven days and at the start of
            each UTC month. Last checked{" "}
            {b.checked ? new Date(b.checked).toLocaleString() : "never"}.
          </p>
          <label>
            Other projects’ storage (MB)
            <input
              type="number"
              required
              step="any"
              min="0"
              name="external"
              defaultValue={b.other_bytes == null ? "" : b.other_bytes / 1e6}
            />
          </label>
          <label>
            Monthly transfer outside this photo counter (MB)
            <input
              type="number"
              required
              step="any"
              min="0"
              name="egress"
              defaultValue={b.other_egress == null ? "" : b.other_egress / 1e6}
            />
          </label>
          <label>
            Cloud saves
            <select name="rollout" defaultValue={b.rollout}>
              <option value="off">Off</option>
              <option value="trial">Reviewers and testers</option>
              <option value="open">Everyone with an account</option>
            </select>
          </label>
          <label className="photo-consent">
            <input
              type="checkbox"
              name="submissions"
              defaultChecked={b.submissions}
            />
            Accept contributions
          </label>
          <button className="primary">Confirm usage and save settings</button>
        </form>
      </details>
      <p>
        Check identity, credit, rights and image quality at full size. Approval
        holds the photo for a second decision. Queue it, then{" "}
        <a
          href="https://github.com/Rian199/my-bird-year-wrapped/actions/workflows/pages.yml"
          target="_blank"
          rel="noreferrer"
        >
          run a site release
        </a>
        .
      </p>
      <div className="photo-tools">
        <input
          aria-label="Search submissions"
          value={term}
          placeholder="Species, region or credit"
          onChange={(e) => {
            search(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Review status"
          value={state}
          onChange={(e) => {
            setState(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All active submissions</option>
          {Object.entries(labels)
            .filter(([k]) => !["withdrawn", "declined"].includes(k))
            .map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
        </select>
        <label className="photo-consent">
          <input
            type="checkbox"
            checked={gaps}
            onChange={(e) => {
              setGaps(e.target.checked);
              setPage(1);
            }}
          />
          Missing images only
        </label>
      </div>
      <p>
        {visible.length} {visible.length === 1 ? "match" : "matches"} · Missing
        images first
      </p>
      <div className="photo-grid">
        {visible.slice(0, 12 * page).map((p) => (
          <Entry key={p.id} p={p} owner={owner} run={run} review />
        ))}
      </div>
      {visible.length > 12 * page && (
        <button className="secondary" onClick={() => setPage(page + 1)}>
          Show more
        </button>
      )}
    </>
  );
}
