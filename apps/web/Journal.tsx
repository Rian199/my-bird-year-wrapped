"use client";
import { JournalLink } from "./JournalLink";
import { PhotoAccess } from "./PersonalPhotos";
import { sitePath } from "../../packages/core/app-address";
import { StylesReady } from "./StyleStartup";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowBendDownRightIcon,
  BirdIcon,
  CalendarBlankIcon,
  ChartBarIcon,
  PlayIcon,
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
  deviceLibrary,
  emptyLibrary,
  type Change,
  type Library,
  type Preferences,
} from "../../packages/core/library.ts";
import {
  samplePreferences,
  sampleYear,
  unpackDemo,
  type PackedDemo,
} from "../../packages/core/demo.ts";
import type { Card, Story } from "../../packages/core/stories.ts";
import { birdCutout } from "../../packages/core/photos";
import { levelName } from "../../packages/core/achievements";
import {
  latestDate,
  sinceImport,
  reconcile,
} from "../../packages/core/changes";
import { dateText, deck } from "../../packages/core/recap";
import { localPhoto } from "./local-photos";
import StoryCanvas from "./StoryCanvas";
import Recaps, { StoryPlayer, ThemePicker } from "./Recaps";
import Explore from "./Explore";
import Goals, { GoalMeter } from "./Goals";
import Imports, { ImportDetails } from "./Imports";
import Account from "./Account";
import { trackAccountViewport } from "./accountViewport";
import Calendar from "./Calendar";
import { YearComparison } from "./History";
import { download } from "./render";
import { ChoosePassword } from "./Passwords";
import {
  authReturn,
  recoveryAccount,
  cloud,
  getSnapshot,
  jobs,
  publish,
  rpc,
} from "./cloud";
const noRecordings: Library["recordings"] = [];
const tabs = ["Overview", "Explore", "Recaps", "Goals"] as const;
type Tab = (typeof tabs)[number];
type Modal = "Import details" | "Import" | "Account" | "About" | "Share" | null;
function tabFromRoute(route: string): Tab {
  return tabs.find((t) => t.toLowerCase() === route) ?? "Overview";
}
export default function Journal({
  demo,
  sampleCover,
  demoMedia,
  initialToday,
}: {
  demo: PackedDemo;
  sampleCover: Card;
  demoMedia: MediaAsset[];
  initialToday: string;
}) {
  const [lib, setLib] = useState(emptyLibrary),
    state = useRef(lib),
    [isDemo, setIsDemo] = useState(false),
    [demoPrefs, setDemoPrefs] = useState(() => samplePreferences(demo)),
    [tab, setTab] = useState<Tab>("Overview"),
    [recapTrip, setRecapTrip] = useState(""),
    [year, setYear] = useState(sampleYear),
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
  const guest = useRef<Library | null>(null),
    accountBase = useRef<Library | null>(null),
    usingGuest = useRef(false),
    [upload, setUpload] = useState(""),
    localUpload = useRef<null | (() => Promise<void>)>(null),
    [resetAccount, setResetAccount] = useState<string | null>(null),
    [authProblem, setAuthProblem] = useState(""),
    [loadingAccount, setLoadingAccount] = useState(false);
  const accountLabel = !cloud
    ? "Your journal"
    : email
      ? "My account"
      : "Sign in";
  const [publicMode, setPublicMode] = useState(false),
    [shared, setShared] = useState<Story | null>(null),
    [shareError, setShareError] = useState(""),
    [index, setIndex] = useState(0),
    [publicUrl, setPublicUrl] = useState("");
  const stylesReady = useContext(StylesReady);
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
  // An empty account can still have a guest journal waiting in this tab.
  const protectJournal = !welcome || !!account;
  const visibleTab = welcome ? null : tab;
  const data = useMemo(
    () => (isDemo ? unpackDemo(demo) : (lib.active ?? emptyData)),
    [isDemo, demo, lib.active, emptyData],
  );
  const recordings = isDemo ? noRecordings : lib.recordings;
  const media = isDemo ? demoMedia : lib.media;
  const signedIn = Boolean(account && email);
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

  const [exploreStart, setExploreStart] = useState("Birds"),
    [initialCard, setInitialCard] = useState("");
  const [cloudChanges, setCloudChanges] = useState<ReturnType<
    typeof sinceImport
  > | null>(null);
  const initialKeep = useRef(false);
  const [pending, setPending] = useState<Preferences | null>(null),
    asked = useRef(false);
  const preview = useMemo(
    () =>
      visibleTab === "Overview" &&
      deck(
        data,
        stats,
        media,
        prefs,
        prefs.choices?.[selected] ?? {},
        "year",
        undefined,
        undefined,
        isDemo,
      ).all[0],
    [visibleTab, data, stats, media, prefs, selected, isDemo],
  );
  const latest = useMemo(() => latestDate(data), [data]);
  const changes = useMemo(
    () =>
      account
        ? cloudChanges
        : lib.prior && lib.active && lib.prior.until > Date.now()
          ? sinceImport(lib.prior.data, lib.active)
          : null,
    [lib.prior, lib.active, account, cloudChanges],
  );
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
  const comparable =
    comp.last.checklists > 0 &&
    comp.now.checklists > 0 &&
    [comp.last, comp.now].every(
      (r) =>
        new Set(r.daily.map((d) => d.date.slice(5, 7))).size ===
        Number(comp.end.slice(5, 7)),
    );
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
    if (authReturn && authReturn !== "return") {
      // Firefox may reapply a redirect fragment when the document finishes loading.
      history.replaceState(history.state, "", location.pathname);
      setAuthProblem(authReturn);
      setModal("Account");
    }
    route();
    window.addEventListener("hashchange", route);
    let live = true,
      epoch = 0;
    async function sync(uid: string | null, address: string | null) {
      const local = ++epoch;
      // Some browsers reapply the original fragment while completing navigation.
      if (
        authReturn === "return" &&
        /(^#|&)(access_token|refresh_token)=/.test(location.hash)
      )
        history.replaceState(history.state, "", location.pathname);
      if (user.current !== uid) {
        if (!user.current && uid) {
          const old = state.current;
          if (old.active || old.media.length || old.recordings.length)
            guest.current = old;
        }
        if (user.current && uid) guest.current = null;
        usingGuest.current = false;
        accountBase.current = null;
        setSightingsList(null);
        setUpload("");
        localUpload.current = null;
        setInitialCard("");
        setRecapTrip("");
        setExploreStart("Birds");
        setYear(new Date().getFullYear());
        setPublicUrl("");
        setCloudChanges(null);
        setPending(null);
        asked.current = false;
        setModal((current) => (current === "Account" ? current : null));
      }
      const justSignedIn =
        !!uid &&
        !user.current &&
        (authReturn === "return" || !!guest.current || dialog.current?.open);
      let reopenGuest = false;
      if (uid && authReturn === "return") {
        try {
          const routeName = sessionStorage.getItem("mby-return");
          if (
            routeName &&
            /^#(demo\/)?(overview|recaps|explore|goals)$/.test(routeName)
          ) {
            history.replaceState(null, "", location.pathname + routeName);
            route();
          }
          reopenGuest =
            sessionStorage.getItem("mby-guest") === "yes" &&
            localStorage.getItem("bird-remember") === "yes";
          sessionStorage.removeItem("mby-return");
          sessionStorage.removeItem("mby-guest");
        } catch {
          /* The normal landing page is still available. */
        }
      }
      if (!uid && authReturn === "return" && !user.current) {
        setAuthProblem("We couldn’t complete sign-in. Request a new link.");
        setModal("Account");
      }
      if (justSignedIn) {
        setAuthProblem("");
        setToast("");
        if (!guest.current) setModal(null);
      }
      setLoadingAccount(!!uid);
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
          const loaded: Library = {
            ...emptyLibrary(),
            ...(settings?.payload ?? {}),
            active: snapshot,
            importedAt: active ? Date.parse(active.created_at) : undefined,
            prior: null,
          };
          accountBase.current = loaded;
          setState(loaded);
          if (reopenGuest && !guest.current) {
            const saved = await deviceLibrary().catch(() => null);
            if (!live || local !== epoch) return;
            if (
              saved &&
              (saved.active || saved.media.length || saved.recordings.length)
            ) {
              setRemember(true);
              guest.current = saved;
              setModal("Account");
            }
          }
        } else {
          const keep = localStorage.getItem("bird-remember") === "yes";
          setRemember(keep);
          const stored = keep
            ? await deviceLibrary()
            : (guest.current ?? emptyLibrary());
          if (live && local === epoch) {
            setState(stored);
            guest.current = null;
          }
        }
      } catch (e) {
        if (live && local === epoch) {
          const message = uid
            ? "We couldn’t open your account. Check your connection and reload this page."
            : "We couldn’t open the journal saved in this browser.";
          notify(message);
          if (uid) {
            setAuthProblem(message);
            setModal("Account");
          }
        }
      } finally {
        if (live && local === epoch) setLoadingAccount(false);
      }
    }
    let initialized = false,
      scheduled: string | null = null;
    const sub = cloud?.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      if (
        u &&
        (event === "PASSWORD_RECOVERY" || event === "INITIAL_SESSION") &&
        recoveryAccount === u.id
      )
        setResetAccount(u.id);
      else if (!u || u.id !== user.current)
        setResetAccount((current) => (current === u?.id ? current : null));
      if (!initialized || scheduled !== (u?.id ?? null)) {
        scheduled = u?.id ?? null;
        initialized = true;
        setTimeout(() => {
          if (live && scheduled === (u?.id ?? null))
            void sync(u?.id ?? null, u?.email ?? null);
        }, 0);
      } else if (u && user.current === u.id) {
        setAccount({ id: u.id, email: u.email ?? null });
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
    if (resetAccount && account?.id === resetAccount) setModal("Account");
  }, [resetAccount, account?.id]);
  useEffect(() => {
    // A modal opened behind the loading screen would steal keyboard focus.
    if (!stylesReady) return;
    const d = dialog.current;
    if (modal && !d?.open) d?.showModal();
    if (modal === "Account" && d) {
      if (
        authReturn &&
        authReturn !== "return" &&
        /(^#|&)error(_code)?=/.test(location.hash)
      )
        history.replaceState(history.state, "", location.pathname);
      d.scrollTop = 0;
      d.querySelector<HTMLInputElement>(
        "input[name=email],input[name=password]",
      )?.focus({ preventScroll: true });
      return trackAccountViewport(d);
    } else if (!modal && d?.open) d.close();
  }, [modal, stylesReady]);
  const [focusImported, setFocusImported] = useState(false);
  useEffect(() => {
    if (!focusImported || modal || visibleTab !== "Overview" || isDemo) return;
    // Focus after React has mounted the result and the import dialog has closed.
    const heading = document.querySelector<HTMLElement>("main h1");
    heading?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    setFocusImported(false);
  }, [focusImported, modal, visibleTab, isDemo]);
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
          if (
            (!owner || usingGuest.current) &&
            localStorage.getItem("bird-remember") === "yes"
          ) {
            next = await deviceLibrary(
              change,
              "guest",
              old,
              initialKeep.current,
            );
            initialKeep.current = false;
          } else next = changeLibrary(old, change);
          if (
            owner &&
            !usingGuest.current &&
            !old.fileName &&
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
          if (change.type === "clear")
            for (const m of old.preferences.memories ?? [])
              await localPhoto(m.id, null);
          if (owner) {
            if (usingGuest.current) guest.current = next;
            else if (!next.fileName) accountBase.current = next;
          }
          setState(next);
          if (
            change.type === "activate" ||
            change.type === "restore" ||
            (!old.active &&
              change.type !== "preferences" &&
              change.type !== "clear")
          ) {
            setInitialCard("");
            setRecapTrip("");
            setExploreStart("Birds");
            location.hash = "overview";
            setIsDemo(false);
            setTab("Overview");
            setFocusImported(true);
          }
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
    if (
      !account &&
      !remember &&
      !asked.current &&
      (p.goals !== prefs.goals ||
        p.notes !== prefs.notes ||
        p.memories !== prefs.memories)
    ) {
      setPending(p);
      return;
    }
    return apply({
      type: "preferences",
      preferences: p,
      baseRevision: state.current.revision,
    }).then(
      () => true,
      (e) => {
        notify(e.message);
        return false;
      },
    );
  }
  function navigate(t: Tab, demoRoute = isDemo) {
    setInitialCard("");
    setExploreStart("Birds");
    setRecapTrip("");
    setTab(t);
    location.hash = (demoRoute ? "demo/" : "") + t.toLowerCase();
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
    initialKeep.current = b;
    setRemember(b);
    if (b) localStorage.setItem("bird-remember", "yes");
    else {
      localStorage.removeItem("bird-remember");
      void deviceLibrary()
        .then((l) => deviceLibrary({ type: "clear", baseRevision: l.revision }))
        .catch((e) => notify(e.message));
    }
  }
  async function keepJournal() {
    if (user.current || remember) return false;
    try {
      toggleKeep(true);
      await apply({
        type: "preferences",
        preferences: state.current.preferences,
        baseRevision: state.current.revision,
      });
      notify("Journal saved on this device.");
      return true;
    } catch (e) {
      initialKeep.current = false;
      localStorage.removeItem("bird-remember");
      setRemember(false);
      notify((e as Error).message);
      return false;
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
      <PhotoAccess.Provider
        key={account?.id ?? "guest"}
        value={{ signedIn, owner: account?.id }}
      >
        <ListRecap
          list={sightingsList}
          initialStyle={prefs.style}
          initialFormat={prefs.format}
          close={() => setSightingsList(null)}
        />
      </PhotoAccess.Provider>
    );
  function importer(landing = false) {
    return (
      <Imports
        key={account?.id ?? "guest"}
        landing={landing}
        library={lib}
        onList={setSightingsList}
        apply={apply}
        account={Boolean(account)}
        localOnly={!!lib.fileName || usingGuest.current}
        uploaded={(id, openHere) => {
          if (!account || user.current !== account.id) return;
          localUpload.current = openHere;
          setUpload(id);
          setModal("Account");
        }}
        notify={notify}
        onClose={() => {
          if (!landing)
            setModal((current) => (current === "Import" ? null : current));
        }}
      />
    );
  }
  const recapButton = (label: string) => (
    <div className="recap-invitation">
      <ArrowBendDownRightIcon weight="bold" aria-hidden="true" />
      <button className="primary" onClick={() => navigate("Recaps")}>
        {label}
      </button>
    </div>
  );
  const importActions = !isDemo && !welcome && (
    <div className="import-actions">
      <button className="link" onClick={() => setModal("Import details")}>
        View import details
      </button>
      {!account && !remember && (
        <button className="link" onClick={() => void keepJournal()}>
          Keep on this device
        </button>
      )}
    </div>
  );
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
            className="account-trigger"
            onClick={() => setModal("Account")}
          >
            <UserCircleIcon aria-hidden="true" />
            {accountLabel}
          </button>
        </div>
      </header>
      <main id="main" className="main" tabIndex={-1}>
        {email && (
          <p className={welcome ? "signed-in" : "sr"} role="status">
            Signed in as {email}
          </p>
        )}
        {loadingAccount && <p role="status">Opening your account…</p>}
        {welcome && !loadingAccount && (
          <section className="welcome">
            <div className="welcome-import">
              <h1>
                Your year,
                <br />
                <em>in birds.</em>
              </h1>
              <h2>Start with eBird or Merlin</h2>
              {modal !== "Import" && importer(true)}
              <aside className="welcome-sample" aria-labelledby="sample-title">
                <span className="sample-print" aria-hidden="true">
                  <StoryCanvas
                    year={sampleYear}
                    style="Leafy Journal"
                    format={demoPrefs.format}
                    card={sampleCover}
                  />
                </span>
                <div>
                  <h2 id="sample-title">What will my journal look like?</h2>
                  <p>
                    Take a look before you add your file. These examples use
                    fictional sightings from south-west WA.
                  </p>
                </div>
                <div className="welcome-actions">
                  <JournalLink
                    separate={protectJournal}
                    href={sitePath("/sample/#overview")}
                  >
                    <BirdIcon weight="bold" aria-hidden="true" />
                    Open sample journal
                  </JournalLink>
                  <JournalLink
                    separate={protectJournal}
                    href={sitePath("/sample/#recaps")}
                  >
                    <PlayIcon weight="fill" aria-hidden="true" />
                    Play sample recap
                  </JournalLink>
                </div>
              </aside>
            </div>
            <figure className="welcome-art">
              <img
                className="welcome-branch"
                src={sitePath("/art/journal-branch.png")}
                alt=""
              />
              <img
                className="welcome-bird"
                src={birdCutout("Splendid Fairywren")}
                alt="Illustration of a male Splendid Fairywren"
              />
              <figcaption>
                Splendid
                <br />
                Fairywren
              </figcaption>
            </figure>
          </section>
        )}
        {!welcome && (
          <div className="journal-tools">
            <span className={isDemo ? "sample-label" : undefined}>
              {isDemo ? "Fictional south-west WA journal" : "My journal"}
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
                {isDemo
                  ? "Add your eBird or Merlin sightings"
                  : "Update from eBird or Merlin"}
              </button>
            )}
          </div>
        )}
        {!isDemo && !welcome && (
          <div className="storage-state">
            <span>
              {account && !usingGuest.current
                ? lib.fileName
                  ? "This session only"
                  : "Saved to your account"
                : remember
                  ? "Saved on this device"
                  : "This session only"}
            </span>
            {visibleTab === "Overview" && (
              <>
                {latest && <span>Latest sighting {dateText(latest)}</span>}
                {lib.importedAt && (
                  <span>
                    Imported{" "}
                    {new Date(lib.importedAt).toLocaleDateString("en-AU", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                )}
              </>
            )}
          </div>
        )}
        {pending && (
          <dialog
            ref={(d) => {
              if (d && !d.open) d.showModal();
            }}
            onCancel={() => {
              for (const m of pending.memories ?? [])
                if (!prefs.memories?.some((old) => old.id === m.id))
                  void localPhoto(m.id, null).catch(() =>
                    notify("Could not clear the local photo."),
                  );
              setPending(null);
            }}
            aria-label="Keep your journal"
          >
            <h2>Keep your journal?</h2>
            <p>
              Session-only changes disappear on reload. Keeping your journal
              stores it in this browser.
            </p>
            <div className="actions">
              {[true, false].map((keep) => (
                <button
                  key={String(keep)}
                  className={keep ? "primary" : "secondary"}
                  onClick={() => {
                    asked.current = true;
                    if (keep) toggleKeep(true);
                    persist(pending);
                    setPending(null);
                  }}
                >
                  {keep ? "Keep on this device" : "Continue for now"}
                </button>
              ))}
            </div>
          </dialog>
        )}
        {visibleTab === "Overview" && supplementalOnly && (
          <section className="journal-hero">
            <div>
              <h1 tabIndex={-1}>Your {selected} recap</h1>
              <p className="journal-stats">
                {supplementalSummary(stats) || "No dated media for this year."}
              </p>
              {supplementalSummary(stats) && recapButton("Open my recap")}
              {importActions}
              <button className="under" onClick={() => setModal("Import")}>
                Add observation export
              </button>
            </div>
          </section>
        )}
        {visibleTab === "Overview" && !supplementalOnly && (
          <>
            {preview ? (
              <section className="overview-result" data-style={prefs.style}>
                <div>
                  <h1 tabIndex={-1}>
                    {isDemo ? "Sample" : "Your"} {selected} recap is ready
                  </h1>
                  {recapButton(isDemo ? "Open sample recap" : "View my recap")}
                  <div className="overview-links journal-stats">
                    {[
                      [stats.species, "species", "Birds"],
                      [stats.firstRecordedSpecies, "first records", "Firsts"],
                      [stats.birdingDays, "birding days", "Calendar"],
                    ].map(([n, l, t]) => (
                      <button
                        key={l}
                        onClick={() => {
                          navigate("Explore");
                          setExploreStart(String(t));
                        }}
                      >
                        <b>{n}</b> {l}
                      </button>
                    ))}
                  </div>
                  <p>
                    {stats.checklists} of {data.lists.length} imported
                    checklists fall in {selected}.
                  </p>
                  {importActions}
                </div>
                <button
                  className="cover-link"
                  aria-label="Open first picture"
                  onClick={() => navigate("Recaps")}
                >
                  <StoryCanvas
                    card={preview}
                    year={selected}
                    style={prefs.style}
                    format={prefs.format}
                  />
                </button>
              </section>
            ) : (
              <section className="empty">
                <h1 tabIndex={-1}>No dated records for {selected}</h1>
                {importActions}
                <p>
                  Try another year or choose an eBird observation export with
                  dates.
                </p>
                <button onClick={() => setModal("Import")}>
                  Update from eBird or Merlin
                </button>
              </section>
            )}
            {!isDemo && changes && (
              <section className="since">
                <h2>Since my last import</h2>
                <p>
                  {changes.later} later birding days · {changes.newBirds} new
                  species · {changes.backfills} older or undated additions ·{" "}
                  {changes.changed} edits · {changes.removed} removed
                </p>
                {changes.milestones.map((e) => (
                  <p key={e.scope + e.date + e.level}>
                    {levelName(e.level)} ·{" "}
                    {e.scope === "both" ? "life and year" : e.scope} ·{" "}
                    {dateText(e.date!)}
                  </p>
                ))}
              </section>
            )}
            {!!prefs.milestoneReview?.length && (
              <details>
                <summary>Review changed milestones</summary>
                <p>{prefs.milestoneReview.join(", ")}</p>
                <button
                  onClick={() => persist({ ...prefs, milestoneReview: [] })}
                >
                  Mark reviewed
                </button>
              </details>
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
                          <td>
                            {comp.last.checklists ? comp.last[k] : "No records"}
                          </td>
                          <td>
                            {comp.now.checklists ? comp.now[k] : "No records"}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
                {!comparable && (
                  <p>Coverage is incomplete. These are recorded totals only.</p>
                )}
                {comparable && (
                  <YearComparison current={comp.now} previous={comp.last} />
                )}
              </section>
            </div>
            <section className="dash-section">
              <h2>
                <CalendarBlankIcon /> Birding days
              </h2>
              <Calendar data={data} year={selected} entries={stats.calendar} />
            </section>
            <div className="dash-grid">
              <section>
                <h2>Places by checklist count</h2>
                {stats.placeRows.slice(0, 3).map((p) => (
                  <p className="list-row" key={p.key}>
                    <b>{p.name}</b>
                    <span>
                      {p.lists} {p.lists === 1 ? "checklist" : "checklists"}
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
                    <GoalMeter
                      key={g.id}
                      goal={g}
                      value={goalProgress(data, stats, g, media)}
                    />
                  ))}
                <button className="under" onClick={() => navigate("Goals")}>
                  {prefs.goals.some((g) => g.year === selected)
                    ? "Manage goals"
                    : "Set a goal"}
                </button>
              </section>
            </div>
            <details>
              <summary>Change overview style</summary>
              <ThemePicker
                value={prefs.style}
                change={(s) => persist({ ...prefs, style: s })}
              />
            </details>
          </>
        )}
        <PhotoAccess.Provider
          key={account?.id ?? "guest"}
          value={{
            signedIn: Boolean(account && email),
            owner: account?.id,
            openAccount: cloud ? () => setModal("Account") : undefined,
          }}
        >
          {visibleTab === "Recaps" && (
            <Recaps
              key={data.manifest.hash + selected}
              initialCard={initialCard}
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
              initial={exploreStart}
              openCard={(id) => {
                const memory = prefs.memories?.find(
                  (m) => "memory-" + m.id === id,
                );
                if (memory) setYear(Number(memory.date.slice(0, 4)));
                navigate("Recaps");
                setInitialCard(id);
              }}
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
        </PhotoAccess.Provider>
        {visibleTab === "Goals" && (
          <Goals
            key={selected}
            media={media}
            data={data}
            year={selected}
            stats={stats}
            prefs={prefs}
            save={persist}
          />
        )}
      </main>
      <footer className="journal-links">
        <JournalLink href={sitePath("/help/")}>Help</JournalLink>
        <JournalLink href={sitePath("/privacy/")}>Privacy</JournalLink>
        <button onClick={() => setModal("About")}>Data & credits</button>
        {welcome ? (
          <a href="#demo">Sample recap editor</a>
        ) : (
          <JournalLink href={sitePath("/sample/")}>Sample journal</JournalLink>
        )}
        <JournalLink href={sitePath("/art-packs/")} separate={protectJournal}>
          Bird art packs
        </JournalLink>
        <JournalLink href={sitePath("/contribute/")} separate={protectJournal}>
          Contribute a photo
        </JournalLink>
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
        <div className={modal === "Account" ? "dialog-bar" : undefined}>
          {modal === "Account" && (
            <h2>
              {!cloud
                ? "Your journal"
                : email
                  ? resetAccount === account?.id
                    ? "Choose a new password"
                    : "Your account"
                  : "Sign in or create an account"}
            </h2>
          )}
          <button
            className="dialog-close icon"
            onClick={() => setModal(null)}
            aria-label="Close dialog"
          >
            <XIcon />
          </button>
        </div>
        {modal === "Import" && importer()}
        {modal === "Import details" && <ImportDetails library={lib} />}
        {modal === "Account" && (
          <div className="dialog-body" key={account?.id ?? "guest"}>
            {email && resetAccount === account?.id ? (
              <ChoosePassword
                email={email}
                done={() => setResetAccount(null)}
              />
            ) : (
              <Account
                key={account?.id ?? "guest"}
                email={email}
                upload={upload}
                openHere={
                  account && !usingGuest.current && localUpload.current
                    ? async () => {
                        if (user.current !== account.id || !localUpload.current)
                          return;
                        await localUpload.current();
                        localUpload.current = null;
                        setModal(null);
                        notify(
                          "Open in this tab. Check My account for the saved copy.",
                        );
                      }
                    : undefined
                }
                problem={authProblem}
                hasGuest={hasJournal}
                saveGuest={
                  !account && hasJournal && !remember ? keepJournal : undefined
                }
                returnGuest={
                  !loadingAccount &&
                  account &&
                  guest.current &&
                  !usingGuest.current
                    ? () => {
                        if (!guest.current || user.current !== account.id)
                          return;
                        usingGuest.current = true;
                        setState(guest.current);
                        setCloudChanges(null);
                        setModal(null);
                        leaveDemoRoute();
                        navigate("Recaps", false);
                      }
                    : undefined
                }
                notify={notify}
                load={(active, importedAt) => {
                  localUpload.current = null;
                  if (!account || user.current !== account.id) return;
                  leaveDemoRoute();
                  const old = accountBase.current;
                  if (!old) {
                    notify("Reload the page to open your private journal.");
                    return;
                  }
                  usingGuest.current = false;
                  const preferences = old.active
                    ? reconcile(old.active, active, old.preferences)
                    : old.preferences;
                  setState({
                    ...old,
                    active,
                    preferences,
                    importedAt,
                    fileName: undefined,
                    prior: null,
                  });
                  accountBase.current = state.current;
                  const replaced =
                    old.active &&
                    (old.active.manifest.hash !== active.manifest.hash ||
                      old.active.manifest.taxonomy !==
                        active.manifest.taxonomy);
                  setCloudChanges(
                    replaced && old.active
                      ? sinceImport(old.active, active)
                      : null,
                  );
                  if (replaced)
                    void apply({
                      type: "preferences",
                      preferences,
                      baseRevision: old.revision,
                    }).catch((e) => notify(e.message));
                  setInitialCard("");
                  setExploreStart("Birds");
                  setRecapTrip("");
                  location.hash = "overview";
                  setTab("Overview");
                  setFocusImported(true);
                  setYear(availableYears(active)[0] ?? selected);
                  setModal(null);
                }}
              />
            )}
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
              <>
                <p>
                  Restore by{" "}
                  {new Date(lib.prior.until).toLocaleString("en-AU", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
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
              </>
            )}
            <p className="account-guides">
              <JournalLink href={sitePath("/privacy/")}>
                Privacy and data
              </JournalLink>
              <JournalLink href={sitePath("/help/")}>Get help</JournalLink>
            </p>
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
          </div>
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
              First records use the supplied history. Only you can confirm a
              lifer. Species follow {data.manifest.taxonomy}. A checklist
              contributes its duration once. Presence-only records count as
              sightings. Recording time comes from the sound recordings you add.
            </p>
            <p>
              Regional standings are dated entries supplied by the birder. The
              sample journal uses fictional sightings in south-west Western
              Australia.
            </p>
            <p>
              Feather images are photographs. For birds, we use our own AI
              illustrations and public-domain photos. Credited community photos
              remain the property of their photographers. Additional bird
              illustrations are resized AI artwork from{" "}
              <JournalLink href="https://github.com/alchaincyf/huashu-bird-sticker">
                Bird Album by Huashu
              </JournalLink>{" "}
              (
              <JournalLink href="https://creativecommons.org/licenses/by/4.0/">
                CC BY 4.0
              </JournalLink>
              ).
            </p>
            <p>
              Observation exports are provided by eBird, Cornell Lab of
              Ornithology.{" "}
              <JournalLink href="https://www.birds.cornell.edu/home/ebird-data-access-terms-of-use/">
                eBird data terms
              </JournalLink>
            </p>
            <JournalLink href={sitePath("/contribute/")}>
              Contribute a bird or feather photo
            </JournalLink>{" "}
            ·{" "}
            <JournalLink href={sitePath("/art/credits.txt")}>
              Artwork credits
            </JournalLink>{" "}
            ·{" "}
            <a href={sitePath("/source.tar.gz")} download>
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
