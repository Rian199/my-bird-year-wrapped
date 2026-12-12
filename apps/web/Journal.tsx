"use client";
import { sitePath } from "../../packages/core/app-address";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BirdIcon,
  CalendarBlankIcon,
  ChartBarIcon,
  PlusIcon,
  UserCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import ListRecap from "./ListRecap";
import type {
  Dataset,
  MediaAsset,
  SightingsList,
} from "../../packages/core/types.ts";
import {
  availableYears,
  goalProgress,
  previousYear,
  summarize,
  supplementalSummary,
  yearPeriod,
} from "../../packages/core/metrics.ts";
import {
  changeLibrary,
  defaults,
  deviceLibrary,
  emptyLibrary,
  type Change,
  type Library,
  type Preferences,
} from "../../packages/core/library.ts";
import type { Story } from "../../packages/core/stories.ts";
import { birdCutout } from "../../packages/core/photos";
import Recaps, { StoryPlayer, ThemePicker } from "./Recaps";
import Explore from "./Explore";
import Goals from "./Goals";
import Imports from "./Imports";
import Account from "./Account";
import Calendar from "./Calendar";
import { YearComparison } from "./History";
import { download } from "./render";
import { cloud, getSnapshot, jobs, publish, rpc } from "./cloud";
const noRecordings: Library["recordings"] = [];
const tabs = ["Overview", "Explore", "Recaps", "Goals"] as const;
type Tab = (typeof tabs)[number];
type Modal = "Import" | "Account" | "About" | "Share" | null;
function tabFromRoute(route: string): Tab {
  return tabs.find((t) => t.toLowerCase() === route) ?? "Overview";
}
export default function Journal({
  demo,
  demoMedia,
  initialToday,
}: {
  demo: Dataset;
  demoMedia: MediaAsset[];
  initialToday: string;
}) {
  const [lib, setLib] = useState(emptyLibrary),
    state = useRef(lib),
    [isDemo, setIsDemo] = useState(false),
    [demoPrefs, setDemoPrefs] = useState(defaults),
    [tab, setTab] = useState<Tab>("Overview"),
    [recapTrip, setRecapTrip] = useState(""),
    [year, setYear] = useState(2026),
    [modal, setModal] = useState<Modal>(null),
    [toast, setToast] = useState(""),
    [remember, setRemember] = useState(false),
    [clientReady, setClientReady] = useState(false);
  const [account, setAccount] = useState<{
      id: string;
      email: string | null;
    } | null>(null),
    user = useRef<string | null>(null),
    cloudRevision = useRef(0),
    queue = useRef<Promise<unknown>>(Promise.resolve());
  const email = account?.email ?? null;
  const [publicMode, setPublicMode] = useState(false),
    [shared, setShared] = useState<Story | null>(null),
    [shareError, setShareError] = useState(""),
    [index, setIndex] = useState(0),
    [publicUrl, setPublicUrl] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [sightingsList, setSightingsList] = useState<SightingsList | null>(
    null,
  );
  const emptyData = useMemo<Dataset>(
    () => ({
      manifest: { ...demo.manifest, hash: "", sourceRows: 0 },
      report: {
        duplicates: 0,
        conflictingCounts: 0,
        excluded: 0,
        unresolved: 0,
        undatedLists: 0,
      },
      lists: [],
      species: [],
      places: [],
    }),
    [demo],
  );
  const hasJournal = Boolean(
    lib.active || lib.media.length || lib.recordings.length,
  );
  const welcome = !hasJournal && !isDemo;
  const visibleTab = welcome ? null : tab;
  const data = isDemo ? demo : (lib.active ?? emptyData);
  const recordings = isDemo ? noRecordings : lib.recordings;
  const media = isDemo ? demoMedia : lib.media;
  const prefs = isDemo ? demoPrefs : lib.preferences,
    years = useMemo(
      () => availableYears(data, media, recordings),
      [data, media, recordings],
    ),
    selected = years.includes(year) ? year : (years[0] ?? year);
  const stats = useMemo(
    () => summarize(data, yearPeriod(selected), media, recordings),
    [data, selected, media, recordings],
  );

  const coverBird = stats.birds.find((b) => birdCutout(b.name));
  const coverImage = coverBird && birdCutout(coverBird.name);
  const now = new Date(),
    today = clientReady
      ? [
          now.getFullYear(),
          String(now.getMonth() + 1).padStart(2, "0"),
          String(now.getDate()).padStart(2, "0"),
        ].join("-")
      : initialToday;
  const comp = useMemo(() => {
    const p = yearPeriod(selected, today);
    return {
      now: summarize(data, p),
      last: summarize(data, previousYear(p)),
      end: p.end,
    };
  }, [data, selected, today]);
  const setState = useCallback((value: Library) => {
    state.current = value;
    setLib(value);
  }, []);
  const notify = useCallback((s: string) => setToast(s), []);
  useEffect(() => setClientReady(true), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 5500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const token = new URL(location.href).searchParams.get("share");
    if (token) {
      setPublicMode(true);
      if (!/^[\da-f-]{36}$/i.test(token))
        setShareError("This recap link is invalid.");
      else
        rpc<Story | null>("bird_read_share", { token })
          .then((story) => {
            if (story) setShared(story);
            else
              setShareError("This recap has been revoked or is unavailable.");
          })
          .catch((e) => setShareError(e.message));
      return;
    }
    const route = () => {
      const hash = location.hash.slice(1);
      const sample = hash === "demo" || hash.startsWith("demo/");
      setIsDemo(sample);
      setTab(
        sample
          ? tabFromRoute(hash.split("/")[1] ?? "recaps")
          : tabFromRoute(hash),
      );
      if (hash === "import") setModal("Import");
      window.scrollTo({ top: 0 });
    };
    route();
    window.addEventListener("hashchange", route);
    let live = true,
      epoch = 0;
    async function sync(uid: string | null, address: string | null) {
      const local = ++epoch;
      if (user.current !== uid) {
        setPublicUrl("");
        setModal((current) => (current === "Account" ? current : null));
      }
      user.current = uid;
      setAccount(uid ? { id: uid, email: address } : null);
      setState(emptyLibrary());
      cloudRevision.current = 0;
      try {
        if (uid && cloud) {
          const [{ data: settings, error }, list] = await Promise.all([
            cloud
              .from("bird_settings")
              .select("revision,payload")
              .maybeSingle(),
            jobs(),
          ]);
          if (error) throw error;
          const active = list.find((j) => j.status === "active"),
            snapshot = active ? await getSnapshot(active) : null;
          if (!live || local !== epoch) return;
          cloudRevision.current = settings?.revision ?? 0;
          setState({
            ...emptyLibrary(),
            ...(settings?.payload ?? {}),
            active: snapshot,
            prior: null,
          });
        } else {
          const keep = localStorage.getItem("bird-remember") === "yes";
          setRemember(keep);
          const stored = keep ? await deviceLibrary() : emptyLibrary();
          if (live && local === epoch) setState(stored);
        }
      } catch (e) {
        if (live && local === epoch) notify((e as Error).message);
      }
    }
    let initialized = false;
    const sub = cloud?.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      if (!initialized || user.current !== (u?.id ?? null)) {
        initialized = true;
        setTimeout(() => {
          if (live) void sync(u?.id ?? null, u?.email ?? null);
        }, 0);
      }
    });
    if (!cloud) void sync(null, null);
    return () => {
      live = false;
      window.removeEventListener("hashchange", route);
      sub?.data.subscription.unsubscribe();
    };
  }, [notify, setState]);
  useEffect(() => {
    const d = dialog.current;
    if (modal && !d?.open) d?.showModal();
    else if (!modal && d?.open) d.close();
  }, [modal]);
  const apply = useCallback(
    (change: Change) => {
      const owner = user.current;
      const work = queue.current
        .catch(() => {})
        .then(async () => {
          if (user.current !== owner)
            throw Error("Account changed. Try again.");
          const old = state.current;
          let next: Library;
          if (!owner && localStorage.getItem("bird-remember") === "yes")
            next = await deviceLibrary(change, "guest", old);
          else next = changeLibrary(old, change);
          if (
            owner &&
            ["recording", "media", "preferences"].includes(change.type)
          ) {
            const revision = await rpc<number>("bird_save_settings", {
              expected: cloudRevision.current,
              settings: {
                preferences: next.preferences,
                media: next.media,
                recordings: next.recordings,
              },
            });
            if (user.current !== owner) return;
            cloudRevision.current = revision;
          }
          if (user.current !== owner) return;
          if (change.type !== "preferences") leaveDemoRoute();
          setState(next);
          if (change.type === "activate")
            setYear(availableYears(change.data)[0] ?? new Date().getFullYear());
        });
      queue.current = work;
      return work;
    },
    [setState],
  );
  function persist(p: Preferences) {
    if (isDemo) {
      setDemoPrefs(p);
      return;
    }
    void apply({
      type: "preferences",
      preferences: p,
      baseRevision: state.current.revision,
    }).catch((e) => notify(e.message));
  }
  function navigate(t: Tab) {
    setRecapTrip("");
    setTab(t);
    location.hash = (isDemo ? "demo/" : "") + t.toLowerCase();
    window.scrollTo({ top: 0 });
  }
  function leaveDemoRoute() {
    if (!location.hash.startsWith("#demo")) return;
    history.replaceState(
      null,
      "",
      "#" + (location.hash.split("/")[1] ?? "recaps"),
    );
    setIsDemo(false);
  }
  function toggleKeep(b: boolean) {
    setRemember(b);
    if (b) localStorage.setItem("bird-remember", "yes");
    else {
      localStorage.removeItem("bird-remember");
      void deviceLibrary()
        .then((l) => deviceLibrary({ type: "clear", baseRevision: l.revision }))
        .catch((e) => notify(e.message));
    }
  }
  async function share(story: Story) {
    const owner = user.current;
    const url = await publish(story);
    if (!owner || user.current !== owner) return;
    setPublicUrl(url);
    setModal("Share");
  }
  if (publicMode)
    return (
      <main className="shared">
        <a className="brand" href={sitePath("/")}>
          My Bird Year Wrapped
        </a>
        <a className="shared-start" href={sitePath("/#import")}>
          Make my recap
        </a>
        {shared ? (
          <>
            <h1>{shared.year} bird recap</h1>
            <StoryPlayer
              cards={shared.cards}
              year={shared.year}
              style={shared.style}
              format="Story"
              index={index}
              setIndex={setIndex}
            />
          </>
        ) : (
          <p role="status">{shareError || "Opening recap…"}</p>
        )}
      </main>
    );
  if (sightingsList)
    return (
      <ListRecap
        list={sightingsList}
        initialStyle={prefs.style}
        initialFormat={prefs.format}
        close={() => setSightingsList(null)}
      />
    );
  function importer(landing = false) {
    return (
      <Imports
        landing={landing}
        library={lib}
        onList={setSightingsList}
        apply={apply}
        account={Boolean(email)}
        remember={remember}
        setRemember={toggleKeep}
        notify={notify}
        onClose={() => {
          if (!landing)
            setModal((current) => (current === "Import" ? null : current));
        }}
      />
    );
  }
  const recapAction = isDemo ? "Open sample recap" : "Open my recap";
  const last = stats.lifers.slice(0, 3);
  const supplementalOnly =
    !isDemo &&
    !stats.checklists &&
    (!lib.active || Boolean(supplementalSummary(stats)));
  return (
    <>
      <a
        href="#main"
        className="skip"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className={welcome ? "mast welcome-mast" : "mast"}>
        <button
          className="brand"
          onClick={() => {
            location.hash = "overview";
            window.scrollTo({ top: 0 });
          }}
        >
          My Bird Year Wrapped
        </button>
        {!welcome && (
          <nav aria-label="Main navigation">
            {tabs.map((t) => (
              <button
                className={tab === t ? "active" : ""}
                aria-current={tab === t ? "page" : undefined}
                key={t}
                onClick={() => navigate(t)}
              >
                {t}
              </button>
            ))}
          </nav>
        )}
        <div className="header-tools">
          {!welcome && (
            <button
              aria-label="Import records"
              title="Import records"
              className="icon"
              onClick={() => setModal("Import")}
            >
              <PlusIcon weight="bold" />
            </button>
          )}
          <button
            aria-label="Account and data"
            title="Account and data"
            className="icon"
            onClick={() => setModal("Account")}
          >
            <UserCircleIcon />
          </button>
        </div>
      </header>
      <main id="main" className="main" tabIndex={-1}>
        {welcome && (
          <section className="welcome">
            <div className="welcome-import">
              <h1>Import your eBird data</h1>
              {modal !== "Import" && importer(true)}
              <a className="demo-link" href="#demo">
                Try the demo <span aria-hidden="true">→</span>
              </a>
            </div>
            <figure>
              <img
                src={birdCutout("Splendid Fairywren")}
                alt="Illustration of a male Splendid Fairywren"
              />
              <figcaption>Splendid Fairywren</figcaption>
            </figure>
          </section>
        )}
        {!welcome && (
          <div className="journal-tools">
            <span className={isDemo ? "sample-label" : undefined}>
              {isDemo ? "Fictional Perth journal" : "My journal"}
            </span>
            <label className="year">
              <span className="sr">Journal year</span>
              <select
                value={selected}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {(years.length ? years : [selected]).map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            {isDemo && hasJournal ? (
              <a className="link" href="#overview">
                Back to my journal
              </a>
            ) : (
              <button className="link" onClick={() => setModal("Import")}>
                {isDemo ? "Import your eBird data" : "Import records"}
              </button>
            )}
          </div>
        )}
        {visibleTab === "Overview" && supplementalOnly && (
          <section className="journal-hero">
            <div>
              <h1>Your {selected} recap</h1>
              <p className="journal-stats">
                {supplementalSummary(stats) || "No dated media for this year."}
              </p>
              {supplementalSummary(stats) && (
                <button className="primary" onClick={() => navigate("Recaps")}>
                  Open my recap
                </button>
              )}
              <button className="under" onClick={() => setModal("Import")}>
                Add observation export
              </button>
            </div>
          </section>
        )}
        {visibleTab === "Overview" && !supplementalOnly && (
          <>
            {prefs.style === "Poster" ? (
              <section className="poster-overview">
                <div
                  className="cover"
                  role="img"
                  aria-label={
                    selected +
                    " birding poster" +
                    (coverBird ? " with " + coverBird.name : "")
                  }
                >
                  <strong>
                    {isDemo ? "Sample bird year" : "My bird year"}
                  </strong>
                  <div className="cover-year">{selected}</div>
                  {coverImage && <img src={coverImage || undefined} alt="" />}
                </div>
                <div className="overview-numbers">
                  <h1>
                    {isDemo ? "Sample" : "Your"} {selected} recap
                  </h1>
                  <div className="totals">
                    <p>
                      <b>{stats.species}</b> species
                    </p>
                    <p>
                      <b>{stats.firstRecordedSpecies}</b>{" "}
                      {stats.firstRecordedSpecies === 1 ? "lifer" : "lifers"}
                    </p>
                    <p>
                      <b>{stats.birdingDays}</b> birding{" "}
                      {stats.birdingDays === 1 ? "day" : "days"}
                    </p>
                  </div>
                  <button
                    className="hero-action"
                    onClick={() => navigate("Recaps")}
                  >
                    {recapAction}
                  </button>
                  <button className="under" onClick={() => navigate("Explore")}>
                    Explore sightings
                  </button>
                </div>
              </section>
            ) : prefs.style !== "Calendar" ? (
              <section className="journal-hero" data-style={prefs.style}>
                <div>
                  <h1>
                    {isDemo ? "Sample bird year" : "Your bird year"}
                    <br />
                    {selected}
                  </h1>
                  <button
                    className="primary"
                    onClick={() => navigate("Recaps")}
                  >
                    {recapAction}
                  </button>
                  <p className="journal-stats">
                    {stats.species} species · {stats.firstRecordedSpecies}{" "}
                    {stats.firstRecordedSpecies === 1 ? "lifer" : "lifers"} ·{" "}
                    {stats.birdingDays} birding{" "}
                    {stats.birdingDays === 1 ? "day" : "days"}
                  </p>
                </div>
                {coverImage && <img src={coverImage} alt={coverBird!.name} />}
              </section>
            ) : (
              <section className="calendar-hero">
                <div className="heading-row">
                  <h1>
                    {isDemo ? "Sample bird year" : "Your bird year"} {selected}
                  </h1>
                  <button
                    className="primary"
                    onClick={() => navigate("Recaps")}
                  >
                    {recapAction}
                  </button>
                </div>
                <Calendar year={selected} entries={stats.calendar} />
                <p className="journal-stats">
                  {stats.species} species · {stats.firstRecordedSpecies}{" "}
                  {stats.firstRecordedSpecies === 1 ? "lifer" : "lifers"}·{" "}
                  {stats.birdingDays} birding{" "}
                  {stats.birdingDays === 1 ? "day" : "days"}
                </p>
              </section>
            )}
            <div className="dash-grid">
              <section>
                <h2>
                  <BirdIcon /> Recent discoveries
                </h2>
                {last.map((b) => (
                  <p className="list-row" key={b.key}>
                    <b>{b.name}</b>
                    <time>{b.first}</time>
                  </p>
                ))}
                {!last.length && <p>No first records in this period.</p>}
              </section>
              <section>
                <h2>
                  <ChartBarIcon /> Year comparison
                </h2>
                <table>
                  <caption>
                    Through{" "}
                    {new Date(comp.end + "T12:00:00Z").toLocaleDateString(
                      "en-AU",
                      { day: "numeric", month: "short", timeZone: "UTC" },
                    )}{" "}
                    each year
                  </caption>
                  <thead>
                    <tr>
                      <th>Measure</th>
                      <th>{selected - 1}</th>
                      <th>{selected}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(["species", "checklists", "birdingDays"] as const).map(
                      (k, i) => (
                        <tr key={k}>
                          <th>
                            {["Species", "Checklists", "Birding days"][i]}
                          </th>
                          <td>{comp.last[k]}</td>
                          <td>{comp.now[k]}</td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
                <YearComparison current={comp.now} previous={comp.last} />
              </section>
            </div>
            <section className="dash-section">
              <h2>
                <CalendarBlankIcon /> Birding days
              </h2>
              <Calendar year={selected} entries={stats.calendar} />
            </section>
            <div className="dash-grid">
              <section>
                <h2>Favourite places</h2>
                {stats.placeRows.slice(0, 3).map((p) => (
                  <p className="list-row" key={p.key}>
                    <b>{p.name}</b>
                    <span>
                      {p.lists} {p.lists === 1 ? "visit" : "visits"}
                    </span>
                  </p>
                ))}
                {!stats.places && <p>No places in this period.</p>}
              </section>
              <section>
                <h2>Goal progress</h2>
                {prefs.goals
                  .filter((g) => g.year === selected)
                  .map((g) => (
                    <p className="list-row" key={g.id}>
                      <b>
                        {
                          {
                            species: "Species",
                            placesFirstVisited: "New places",
                            birdingDays: "Birding days",
                          }[g.metric]
                        }
                      </b>
                      <span>
                        {goalProgress(data, stats, g)} of {g.target}
                      </span>
                    </p>
                  ))}
                <button className="under" onClick={() => navigate("Goals")}>
                  {prefs.goals.some((g) => g.year === selected)
                    ? "Manage goals"
                    : "Set a goal"}
                </button>
              </section>
            </div>
            <aside className="photo-call">
              <div>
                <h2>Have a bird or feather photo?</h2>
                <p>Help build a gallery photographed by birders.</p>
              </div>
              <a href={sitePath("/contribute/")}>Contribute a photo</a>
            </aside>
            <details>
              <summary>Change overview style</summary>
              <ThemePicker
                value={prefs.style}
                change={(s) => persist({ ...prefs, style: s })}
              />
            </details>
          </>
        )}
        {visibleTab === "Recaps" && (
          <Recaps
            key={data.manifest.hash}
            isDemo={isDemo}
            initialTrip={recapTrip}
            data={data}
            media={media}
            recordings={recordings}
            prefs={prefs}
            year={selected}
            savePrefs={persist}
            notify={notify}
            publish={email && !isDemo ? share : undefined}
          />
        )}
        {visibleTab === "Explore" && (
          <Explore
            openTrip={(id) => {
              navigate("Recaps");
              setRecapTrip(id);
            }}
            data={data}
            stats={stats}
            year={selected}
            prefs={prefs}
            save={persist}
            notify={notify}
          />
        )}
        {visibleTab === "Goals" && (
          <Goals
            data={data}
            year={selected}
            stats={stats}
            prefs={prefs}
            save={persist}
          />
        )}
      </main>
      <footer>
        <button onClick={() => setModal("About")}>Data & credits</button>
        <a href={sitePath("/art-packs/")}>Bird art packs</a>
        <a href={sitePath("/contribute/")}>Contribute a photo</a>
        <a href={sitePath("/source.tar.gz")} download>
          Download source
        </a>
      </footer>
      <dialog
        ref={dialog}
        onCancel={() => setModal(null)}
        onClose={() => setModal(null)}
        aria-label={modal ?? "Journal options"}
      >
        <button
          className="dialog-close icon"
          onClick={() => setModal(null)}
          aria-label="Close dialog"
        >
          <XIcon />
        </button>
        {modal === "Import" && importer()}
        {modal === "Account" && (
          <>
            <Account
              key={account?.id ?? "guest"}
              email={email}
              notify={notify}
              load={(active) => {
                if (!account || user.current !== account.id) return;
                leaveDemoRoute();
                setState({ ...state.current, active, prior: null });
                setYear(availableYears(active)[0] ?? selected);
                setModal(null);
                notify("Cloud journal opened.");
              }}
            />
            {!email && hasJournal && (
              <button
                onClick={() =>
                  download(
                    new File(
                      [
                        JSON.stringify({
                          version: 1,
                          exportedAt: new Date().toISOString(),
                          ...lib,
                          prior:
                            lib.prior && lib.prior.until > Date.now()
                              ? lib.prior
                              : null,
                        }),
                      ],
                      "my-bird-year-journal.json",
                      { type: "application/json" },
                    ),
                  )
                }
              >
                Download journal data
              </button>
            )}
            {!email && lib.prior && lib.prior.until > Date.now() && (
              <button
                onClick={() =>
                  void apply({
                    type: "restore",
                    base: lib.active?.manifest.hash ?? null,
                  })
                    .then(() => notify("Previous journal restored."))
                    .catch((e) => notify(e.message))
                }
              >
                Restore previous journal
              </button>
            )}
            {!email && hasJournal && (
              <details>
                <summary>Clear device data</summary>
                <button
                  onClick={() =>
                    void apply({ type: "clear", baseRevision: lib.revision })
                      .then(() => {
                        setModal(null);
                        notify("Device journal cleared.");
                      })
                      .catch((e) => notify(e.message))
                  }
                >
                  Confirm clear journal
                </button>
              </details>
            )}
          </>
        )}
        {modal === "Share" && (
          <>
            <h2>Published recap</h2>
            <label>
              Shareable link
              <input
                readOnly
                value={publicUrl}
                onFocus={(e) => e.target.select()}
              />
            </label>
            <a href={publicUrl} target="_blank" rel="noreferrer">
              Open published recap
            </a>
          </>
        )}
        {modal === "About" && (
          <>
            <h2>Data & credits</h2>
            <p>
              An independent open-source project for personal birding records.
            </p>
            <p>
              Species and lifers use the full imported history and{" "}
              {data.manifest.taxonomy}. A checklist contributes its duration
              once. Presence-only records count as sightings. Recording minutes
              come from imported WAVs.
            </p>
            <p>
              Regional standings are dated entries supplied by the birder. The
              demo contains invented observations around Perth.
            </p>
            <p>
              Birds combine AI illustrations checked against species references
              and public-domain photographs. Feather images are real
              photographs.
            </p>
            <p>
              Observation exports are provided by eBird, Cornell Lab of
              Ornithology.{" "}
              <a href="https://www.birds.cornell.edu/home/ebird-data-access-terms-of-use/">
                eBird data terms
              </a>
            </p>
            <a href={sitePath("/art/credits.txt")}>Artwork credits</a> ·{" "}
            <a href={sitePath("/source.tar.gz")}>
              AGPL source and self-hosting guide
            </a>
          </>
        )}
      </dialog>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
