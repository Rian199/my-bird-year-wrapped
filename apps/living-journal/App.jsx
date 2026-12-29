import { cards } from "./player.js";
import Studio from "./export/Studio";
import React, {
  useState as state,
  useEffect as effect,
  useRef as ref,
} from "react";
import { flushSync } from "react-dom";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Play,
  Pause,
  X,
  List,
  Heart,
  MagnifyingGlass,
  ArrowCounterClockwise,
  Camera,
  CaretLeft,
  CaretRight,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  CaretDown,
} from "@phosphor-icons/react";
import {
  birds,
  days,
  months,
  checklists,
  wren,
  king,
  cock,
  robin,
  rosella,
  april,
  august,
  get,
  dateAt,
  indexOfDate,
  pretty,
  dayBirds,
  firsts,
  places,
  collection,
} from "./data";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/dm-serif-display/latin-400.css";
import "@fontsource/caveat/latin-600.css";
const storage = (key, initial) => {
  const [v, set] = state(() => {
    try {
      return JSON.parse(localStorage.getItem("mbyp-" + key)) ?? initial;
    } catch {
      return initial;
    }
  });
  effect(() => {
    try {
      localStorage.setItem("mbyp-" + key, JSON.stringify(v));
    } catch {}
  }, [v]);
  return [v, set];
};
const full = "2026-12-31",
  nav = ["Overview", "Explore", "Recaps", "Goals"];
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
const stopWhenHidden = (stop) => {
  const fn = () => {
    if (document.hidden) stop();
  };
  document.addEventListener("visibilitychange", fn);
  return () => document.removeEventListener("visibilitychange", fn);
};
function gesture(step) {
  let start;
  return {
    onTouchStart: (e) => {
      start = e.touches[0];
    },
    onTouchEnd: (e) => {
      if (!start) return;
      let t = e.changedTouches[0],
        dx = t.clientX - start.clientX;
      if (
        Math.abs(dx) > 55 &&
        Math.abs(dx) > Math.abs(t.clientY - start.clientY) * 1.5
      )
        step(dx < 0 ? 1 : -1);
      start = null;
    },
  };
}
function Art({ name, photo = false, cls = "", alt = name }) {
  const b = get(name),
    url = (photo && b?.pic) || b?.art,
    [failed, fail] = state(null);
  return url && url !== failed ? (
    <img
      className={"art " + cls}
      src={url}
      alt={alt}
      onError={() => fail(url)}
    />
  ) : (
    <i>{name}</i>
  );
}
function Count({ n, animate }) {
  const [v, set] = state(n);
  effect(() => {
    if (!animate) return;
    let frame,
      start = performance.now();
    function tick(t) {
      let p = Math.min(1, Math.max(0, (t - start) / 820));
      set(Math.round(n * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, n]);
  return (
    <>
      <span aria-hidden="true">{animate ? v : n}</span>
      <span className="sr">{n}</span>
    </>
  );
}
function Modal({ close, children, label, wide = false }) {
  const el = ref(null);
  effect(() => {
    let d = el.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      aria-label={label}
      ref={el}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === el.current) close();
      }}
    >
      <div className="inside">
        <button className="icon close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
function Home({ go }) {
  return (
    <main
      tabIndex={-1}
      className="hero"
      onPointerMove={(e) => {
        if (e.pointerType === "mouse")
          e.currentTarget.style.setProperty(
            "--drift",
            (e.clientX / innerWidth - 0.5) * 10 + "px",
          );
      }}
    >
      <div className="illustration">
        <img className="branch" src="../art/journal-branch.png" alt="" />
        <Art name={wren} cls="heroBird" />
        <div className="label">
          Splendid
          <br />
          <span>Fairywren</span>
        </div>
      </div>
      <div className="intro">
        <h1>
          Your year,
          <br />
          <em>in birds.</em>
        </h1>
        <button className="primary" onClick={() => go("Overview")}>
          <BookOpen />
          Open sample journal
        </button>
        <button className="link" onClick={() => go("Recaps")}>
          See sample recap <ArrowUpRight />
        </button>
        <small>Fictional journal · South-west WA</small>
      </div>
    </main>
  );
}
function Stats({ animate = false }) {
  return (
    <div className="stats">
      <span>
        <b>
          <Count n={218} animate={animate} />
        </b>{" "}
        species
      </span>
      <span>
        <b>111</b> birding days
      </span>
      <span>
        <b>42</b> first records
      </span>
    </div>
  );
}
function Calendar({ pick }) {
  return (
    <div className="months">
      {months.map((m, i) => (
        <button
          key={m.name}
          style={{ "--i": i }}
          title={m.dates.length + " birding days in " + m.name}
          onClick={() => pick(m)}
        >
          <span>{m.name}</span>
          <div className="squares" aria-hidden="true">
            {Array.from({ length: Number(m.end.slice(-2)) }, (_, j) => (
              <i
                key={j}
                className={
                  m.dates.some((d) => Number(d.slice(-2)) === j + 1)
                    ? "seen"
                    : ""
                }
              />
            ))}
          </div>
          <small>{m.dates.length} days</small>
        </button>
      ))}
    </div>
  );
}
function Overview({ show, go, animate, replay, reduce }) {
  const [all, expand] = state(false);
  const featured = [april, august, days.at(-1)];
  return (
    <main tabIndex={-1} className={"journal " + (animate ? "arrive" : "")}>
      <img className="sprig" src="../art/botanical/gum.webp" alt="" />
      <div className="heading">
        <h1>
          <em>My 2026 journal</em>
        </h1>
        <button className="primary" onClick={() => go("Recaps")}>
          View recap <ArrowUpRight />
        </button>
        <Stats animate={animate} />
      </div>
      <section className="memories">
        <button
          className="print"
          aria-label="Open Sacred Kingfisher photo"
          onClick={() => show({ type: "photo" })}
        >
          <Art name={king} photo cls="cover" />
          <span>Sacred Kingfisher</span>
        </button>
        <div className="moments">
          {featured.map((d, i) => (
            <button key={d} onClick={() => show({ type: "day", d })}>
              <time>{pretty(d)}</time>
              <Art name={[rosella, robin, dayBirds(d)[0].name][i]} alt="" />
              <span>
                <em>
                  {
                    [
                      "Three firsts in a day",
                      "My 200th species",
                      "Last outing of the year",
                    ][i]
                  }
                </em>
                <small>
                  {
                    [
                      "41 species across three places",
                      "Scarlet Robin at Saltwater Inlet",
                      "21 species at Karri Creek",
                    ][i]
                  }
                </small>
              </span>
              <ArrowRight />
            </button>
          ))}
        </div>
      </section>
      <section className="year">
        <div className="row">
          <h2>Birding days</h2>
          <div className="row">
            {!reduce && (
              <button className="plain" onClick={replay}>
                <ArrowCounterClockwise /> {animate ? "Skip" : "Replay"}
              </button>
            )}
            <button className="link" onClick={() => expand(!all)}>
              {all ? "Hide days" : "Show all 111"}
            </button>
          </div>
        </div>
        <Calendar pick={(m) => show({ type: "month", m })} />
        {all && <DayList dates={days} show={show} />}
      </section>
    </main>
  );
}
function DayList({ dates, show }) {
  return (
    <div className="dayList">
      {dates.map((d) => (
        <button key={d} onClick={() => show({ type: "day", d })}>
          <b>{pretty(d)}</b>
          <span>{places(d).join(", ")}</span>
          <small>{dayBirds(d).length} species</small>
          <ArrowRight />
        </button>
      ))}
    </div>
  );
}
function Day({ d, show, explore }) {
  const seen = dayBirds(d),
    newOnes = firsts(d);
  return (
    <>
      <p className="kicker">{pretty(d, true)} 2026</p>
      <h2>
        {d === april
          ? "Three firsts in a day"
          : d === august
            ? "My 200th species"
            : seen.length + " species"}
      </h2>
      <p>
        {seen.length} species · {places(d).join(", ")}
      </p>
      <button className="primary" onClick={() => explore(d)}>
        Explore through {pretty(d)} <ArrowRight />
      </button>
      {newOnes.length > 0 && (
        <>
          <h3>New to my records</h3>
          <div className="firsts">
            {newOnes.map((b) => (
              <button
                key={b.name}
                onClick={() => show({ type: "bird", b, list: seen, d })}
              >
                <Art name={b.name} alt="" />
                {b.name}
              </button>
            ))}
          </div>
        </>
      )}
      <h3>All sightings</h3>
      <div className="lines">
        {seen.map((b) => (
          <button
            key={b.name}
            onClick={() => show({ type: "bird", b, list: seen, d })}
          >
            {b.name}
            <CaretRight />
          </button>
        ))}
      </div>
    </>
  );
}
function Explore({ show, settings, change, saved, reduce, credits }) {
  const { d, q, filter, page: requestedPage } = settings,
    [playing, play] = state(false);
  const set = (s) => {
    play(false);
    change({ page: 0, ...s });
  };
  const next = days.find((x) => x > d),
    prev = days.findLast((x) => x < d);
  effect(() => {
    if (!playing) return;
    if (!next || reduce) {
      play(false);
      return;
    }
    let id = setTimeout(() => change({ d: next, page: 0 }), 470);
    return () => clearTimeout(id);
  }, [playing, d, reduce]);
  effect(() => stopWhenHidden(() => play(false)), []);
  const visible = collection(d, q, filter, saved),
    // A favourite can disappear while its detail dialog is open.
    page = Math.min(
      requestedPage,
      Math.max(0, Math.ceil(visible.length / 3) - 1),
    ),
    newToday = birds.filter((b) => b.date === d),
    total = birds.filter((b) => b.date <= d).length;
  const [announcement, say] = state("");
  effect(() => {
    let id = setTimeout(
      () =>
        say(
          pretty(d, true) +
            ", " +
            total +
            " species. " +
            visible.length +
            " shown by filters.",
        ),
      350,
    );
    return () => clearTimeout(id);
  }, [d, total, visible.length]);
  const open = (b, trigger) => {
    play(false);
    show({ type: "bird", b, list: visible, d }, trigger);
  };
  return (
    <main tabIndex={-1} className="explore">
      <img src="../art/botanical/silver.webp" className="engraving" alt="" />
      <div className="searchRow">
        <h1>
          <em>Birds</em>
        </h1>
        <label className="search">
          <MagnifyingGlass />
          <input
            type="search"
            placeholder="Search birds"
            aria-label="Search birds"
            value={q}
            onChange={(e) => set({ q: e.target.value })}
          />
        </label>
        <select
          aria-label="Filter species"
          value={filter}
          onChange={(e) => set({ filter: e.target.value })}
        >
          {[
            "All species",
            "First records",
            "Favourites",
            "With photos",
            "Added today",
          ].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <strong className="kicker">2026 · {total} species</strong>
      </div>
      <section className="scrub">
        <div className="row">
          <strong>Through {pretty(d, true)}</strong>
          <span className="sr" aria-live="polite">
            {announcement}
          </span>
          <div className="row">
            <button className="link" onClick={() => set({ d: april })}>
              8 Apr · Three firsts
            </button>
            <button className="link" onClick={() => set({ d: full })}>
              Full year
            </button>
          </div>
        </div>
        <div className="transport">
          {!reduce && (
            <button
              className="icon dark"
              aria-label={playing ? "Pause timeline" : "Play timeline"}
              onClick={() => {
                if (!next) change({ d: days[0], page: 0 });
                play(!playing);
              }}
            >
              {playing ? <Pause weight="fill" /> : <Play weight="fill" />}
            </button>
          )}
          <button
            className="icon"
            disabled={!prev}
            aria-label="Previous birding day"
            onClick={() => set({ d: prev })}
          >
            <CaretLeft />
          </button>
          <div className="track">
            <input
              type="range"
              min="0"
              max="364"
              aria-label="Explore through date"
              aria-valuetext={pretty(d, true)}
              value={indexOfDate(d)}
              onChange={(e) => set({ d: dateAt(e.target.value) })}
            />
            <div>
              {months.map((m) => (
                <button
                  aria-label={"Through " + m.name}
                  key={m.name}
                  onClick={() => set({ d: m.end })}
                >
                  {m.name}
                </button>
              ))}
            </div>
          </div>
          <button
            className="icon"
            disabled={!next}
            aria-label="Next birding day"
            onClick={() => set({ d: next })}
          >
            <CaretRight />
          </button>
        </div>
        {d !== full && (
          <p className="summary">
            {newToday.length} added to the year list · {firsts(d).length} new to
            my records{" "}
            {days.includes(d) && (
              <button
                className="link"
                onClick={() => {
                  play(false);
                  show({ type: "day", d });
                }}
              >
                View day
              </button>
            )}
          </p>
        )}
      </section>
      <div className="plates">
        {visible.slice(page * 3, page * 3 + 3).map((b) => (
          <button
            className="plate"
            key={b.name}
            onClick={(event) => open(b, event.currentTarget)}
          >
            <Art name={b.name} alt="" />
            <div>
              <small className="kicker">
                {d !== full && b.date === d
                  ? b.first === d
                    ? "First record"
                    : "New this year"
                  : "Pl. " + String(birds.indexOf(b) + 1).padStart(2, "0")}
              </small>
              <h2>{b.name}</h2>
              <i>{b.scientificName}</i>
              <span>
                {b.encounters.filter((e) => e[0] <= d).length}{" "}
                {b.encounters.filter((e) => e[0] <= d).length === 1
                  ? "checklist"
                  : "checklists"}
              </span>
            </div>
            <CaretRight className="mobile" />
          </button>
        ))}
      </div>
      {!visible.length && (
        <div className="empty">
          <h2>No birds found</h2>
          <button
            className="link"
            onClick={() => set({ q: "", filter: "All species" })}
          >
            Clear filters
          </button>
        </div>
      )}
      <div className="row pagination">
        <button className="link" onClick={credits}>
          Art credits
        </button>
        <span>
          {visible.length} {visible.length === 1 ? "result" : "results"}
        </span>
        <div className="row">
          <button
            className="icon"
            aria-label="Previous plates"
            disabled={!page}
            onClick={() => set({ page: page - 1 })}
          >
            <ArrowLeft />
          </button>
          {visible.length ? page + 1 : 0} of {Math.ceil(visible.length / 3)}
          <button
            className="icon"
            aria-label="Next plates"
            disabled={page * 3 + 3 >= visible.length}
            onClick={() => set({ page: page + 1 })}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
    </main>
  );
}
function Bird({ b, list, d = full, saved, favourite, show }) {
  const [idx, select] = state(list.indexOf(b)),
    bird = list[idx],
    name = bird.name,
    [pic, switchPic] = state(false);
  const [notes, save] = storage("notes", {}),
    enc = bird.encounters.filter((e) => e[0] <= d);
  const step = (n) => {
    if (list[idx + n]) {
      select(idx + n);
      switchPic(false);
      document.querySelector("dialog").scrollTop = 0;
    }
  };
  effect(() => {
    const key = (e) => {
      if (e.target.tagName === "TEXTAREA") return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [idx]);
  return (
    <section className="detail" {...gesture(step)}>
      <div>
        <div className="row">
          <button
            className="icon"
            aria-label="Previous bird"
            disabled={idx === 0}
            onClick={() => step(-1)}
          >
            <ArrowLeft />
          </button>
          {idx + 1} / {list.length}
          <button
            className="icon"
            aria-label="Next bird"
            disabled={idx === list.length - 1}
            onClick={() => step(1)}
          >
            <ArrowRight />
          </button>
        </div>
        <Art
          key={name + pic}
          name={name}
          photo={pic}
          cls={pic ? "framed" : ""}
        />
        {bird.pic && (
          <button className="plain" onClick={() => switchPic(!pic)}>
            <Camera />
            {pic ? "View artwork" : "View sample photo"}
          </button>
        )}
        <a
          className="source"
          href={pic ? bird.photoCredit : bird.credit}
          target="_blank"
          rel="noreferrer"
        >
          {pic
            ? "Sample photo · CC0"
            : bird.album
              ? "Bird Album · Huashu · CC BY 4.0"
              : "Artwork reference · MyBirdYear"}
        </a>
      </div>
      <div>
        <h2>{name}</h2>
        <i>{bird.scientificName}</i>
        <button
          className="plain fav"
          aria-pressed={saved.includes(name)}
          onClick={() =>
            favourite(
              saved.includes(name)
                ? saved.filter((x) => x !== name)
                : [...saved, name],
            )
          }
        >
          <Heart weight={saved.includes(name) ? "fill" : "regular"} />
          {saved.includes(name) ? "Favourited" : "Favourite"}
        </button>
        <label>
          Private note <small>· Stored on this device</small>
          <textarea
            value={notes[name] || ""}
            onChange={(e) => save({ ...notes, [name]: e.target.value })}
            placeholder="What do you remember?"
          />
        </label>
        <h3>
          {enc.length} {enc.length === 1 ? "checklist" : "checklists"} through{" "}
          {pretty(d)}
        </h3>
        <div className="lines">
          {enc.map(([date, where], i) => (
            <button key={i} onClick={() => show({ type: "day", d: date })}>
              <b>{pretty(date)}</b>
              {where}
              <CaretRight />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
function Frame({ card: c, animate = true }) {
  const { name, names, title, id, metric, unit } = c;
  return (
    <article className={"frame " + id + (animate ? " moving" : "")}>
      <div className="storyText">
        <h1>{title}</h1>
        {metric && (
          <>
            <strong>
              <Count n={metric} animate={animate} />
              {id === "milestone" ? "th" : ""}
            </strong>
            <em>{unit}</em>
          </>
        )}
        {id === "cover" && (
          <div className="facts">
            <span>
              <b>111</b> birding days
            </span>
            <span>
              <b>42</b> first records
            </span>
          </div>
        )}
        {id === "calendar" && <p>{checklists} checklists · 171 h 5 min</p>}
        {name && id !== "cover" && <h2>{name}</h2>}
        {id === "firsts" && <p>41 species in a single day</p>}
        {c.date && (
          <p>{[pretty(c.date, true), c.place].filter(Boolean).join(" · ")}</p>
        )}
      </div>
      {name && (
        <figure>
          <Art
            name={name}
            photo={id === "cover"}
            cls={id === "cover" ? "cover" : ""}
          />
          <figcaption>{name}</figcaption>
        </figure>
      )}
      {names && (
        <div className="gallery">
          {names.map((n, i) => (
            <figure key={n} style={{ "--i": i }}>
              <Art name={n} photo={id === "photos"} />
              <figcaption>{n}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {id === "calendar" && (
        <div className="bars">
          {months.map((m, i) => (
            <div key={m.name}>
              <b>{m.dates.length}</b>
              <div style={{ height: m.dates.length * 5 + "%", "--i": i }} />
              <small>{m.name}</small>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
function Recap({ deck, index, setIndex, show, close, reduce, blocked }) {
  const [playing, play] = state(false);
  const step = (n) => {
    play(false);
    if (deck[index + n]) setIndex(index + n);
  };
  effect(() => {
    if (blocked || reduce) {
      play(false);
      return;
    }
    if (!playing) return;
    let id = setTimeout(() => {
      if (deck[index + 1]) setIndex(index + 1);
      else play(false);
    }, 4500);
    return () => clearTimeout(id);
  }, [playing, index, blocked, reduce]);
  effect(() => stopWhenHidden(() => play(false)), []);
  effect(() => {
    if (blocked) return;
    const key = (e) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <main tabIndex={-1} className="player">
      <div className="row">
        <button className="plain" onClick={close}>
          <ArrowLeft /> Journal
        </button>
        <button
          className="plain"
          onClick={(event) => {
            play(false);
            show({ type: "edit" }, event.currentTarget);
          }}
        >
          <SlidersHorizontal /> Edit story
        </button>
      </div>
      <div
        className="stage"
        onClick={() => play(false)}
        {...gesture(step)}
        aria-live={playing ? "off" : "polite"}
      >
        <Frame key={deck[index].id} card={deck[index]} animate={!reduce} />
      </div>
      <div className="controls">
        <button
          className="icon"
          aria-label="Previous card"
          disabled={!index}
          onClick={() => step(-1)}
        >
          <ArrowLeft />
        </button>
        {!reduce && (
          <button
            className="icon"
            aria-label={playing ? "Pause recap" : "Play recap"}
            onClick={() => {
              if (!playing && index === deck.length - 1) setIndex(0);
              play(!playing);
            }}
          >
            {playing ? <Pause weight="fill" /> : <Play weight="fill" />}
          </button>
        )}
        <span>
          {index + 1} / {deck.length}
        </span>
        <div className="segments">
          {deck.map((c, i) => (
            <button
              key={c.id}
              aria-label={c.title}
              aria-current={index === i}
              className={i <= index ? "filled" : ""}
              onClick={() => step(i - index)}
            />
          ))}
        </div>
        <button
          className="icon"
          aria-label="Next card"
          disabled={index === deck.length - 1}
          onClick={() => step(1)}
        >
          <ArrowRight />
        </button>
        <button
          className="primary"
          onClick={(event) => {
            play(false);
            show({ type: "share" }, event.currentTarget);
          }}
        >
          Customise &amp; export <ArrowUpRight />
        </button>
      </div>
    </main>
  );
}
function Editor({ deck, apply }) {
  const [order, orderBy] = state([
      ...deck,
      ...cards.filter((c) => !deck.includes(c)),
    ]),
    [active, use] = state(deck);
  function move(i, n) {
    const out = [...order];
    out.splice(i + n, 0, ...out.splice(i, 1));
    orderBy(out);
  }
  return (
    <>
      <h2>Edit story</h2>
      <p>Choose and reorder the screens in your animated recap.</p>
      {order.map((c, i) => (
        <div key={c.id} className="edit">
          <label>
            <input
              type="checkbox"
              checked={active.includes(c)}
              onChange={() =>
                use(
                  active.includes(c)
                    ? active.filter((x) => x !== c)
                    : [...active, c],
                )
              }
            />
            {c.title}
          </label>
          <button
            className="icon"
            disabled={!i}
            aria-label={"Move " + c.title + " up"}
            onClick={() => move(i, -1)}
          >
            <ArrowUp />
          </button>
          <button
            className="icon"
            disabled={i === order.length - 1}
            aria-label={"Move " + c.title + " down"}
            onClick={() => move(i, 1)}
          >
            <ArrowDown />
          </button>
        </div>
      ))}
      <button
        className="primary"
        disabled={!active.length}
        onClick={() => apply(order.filter((x) => active.includes(x)))}
      >
        Done
      </button>
    </>
  );
}
function Goals() {
  const [target, set] = storage("goal", 250),
    [draft, enter] = state(target);
  return (
    <main tabIndex={-1} className="goals">
      <Art name={robin} />
      <h1>
        <em>My 2026 goal</em>
      </h1>
      <h2>218 of {target} species</h2>
      <progress
        aria-label="Species goal"
        max={target}
        value={Math.min(target, 218)}
      />
      <p>
        {target > 218 ? target - 218 + " more species to go." : "Goal reached."}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          set(Number(draft));
        }}
      >
        <label>
          Species target{" "}
          <input
            type="number"
            min="1"
            max="12000"
            value={draft}
            required
            onChange={(e) => enter(e.target.value)}
          />
        </label>
        <button className="primary">Save goal</button>
      </form>
    </main>
  );
}
export function App() {
  const [edits, setEdits] = state(() => new Map());
  const [page, setPage] = state(
      nav.find((n) => location.hash === "#" + n.toLowerCase()) || "Home",
    ),
    [stack, push] = state([]),
    [settings, update] = state({
      d: full,
      q: "",
      filter: "All species",
      page: 0,
    }),
    [saved, favourite] = storage("favourites", []),
    [deck, setDeck] = state(cards),
    [index, setIndex] = state(0),
    [still, prefer] = storage("still", false),
    [os, system] = state(motionQuery.matches),
    [animate, run] = state(false),
    seen = ref(false),
    scroll = ref(0),
    opener = ref(null);
  const modal = stack.at(-1),
    reduce = still || os,
    change = (s) => update((prev) => ({ ...prev, ...s }));
  function show(m, trigger = document.activeElement) {
    if (!stack.length) {
      opener.current = trigger;
      history.pushState({ layer: true }, "", location.href);
    }
    push([...stack, m]);
  }
  function close() {
    if (stack.length > 1) push(stack.slice(0, -1));
    else history.back();
  }
  function go(dest, d) {
    if (stack.length && history.state?.layer)
      history.replaceState(null, "", "#" + page.toLowerCase());
    if (page === "Overview" && dest === "Recaps") scroll.current = scrollY;
    const swap = () => {
      flushSync(() => {
        push([]);
        setPage(dest);
        if (d) update({ d, q: "", page: 0, filter: "All species" });
        if (dest === "Recaps") setIndex(0);
        run(dest === "Overview" && !seen.current && !reduce);
        if (dest === "Overview") seen.current = true;
      });
      window.scrollTo(
        0,
        page === "Recaps" && dest === "Overview" ? scroll.current : 0,
      );
      document.querySelector("main")?.focus({ preventScroll: true });
    };
    history.pushState(null, "", "#" + dest.toLowerCase());
    if (
      !reduce &&
      document.startViewTransition &&
      ((page === "Overview" && dest === "Recaps") ||
        (dest === "Overview" && page === "Recaps"))
    )
      document.startViewTransition(swap);
    else swap();
  }
  effect(() => {
    let fn = () => {
      if (stack.length) {
        push([]);
        requestAnimationFrame(() => {
          const target = opener.current?.isConnected
            ? opener.current
            : document.querySelector(".plates button, .empty button");
          target?.focus({ preventScroll: true });
        });
        return;
      }
      setPage(
        nav.find((n) => location.hash === "#" + n.toLowerCase()) || "Home",
      );
      run(false);
    };
    window.addEventListener("popstate", fn);
    return () => window.removeEventListener("popstate", fn);
  }, [stack]);
  effect(() => {
    const fn = () => system(motionQuery.matches);
    motionQuery.addEventListener("change", fn);
    return () => motionQuery.removeEventListener("change", fn);
  }, []);
  effect(() => {
    if (!animate) return;
    const stop = (e) => {
      if (!e?.target?.closest?.(".year .plain")) run(false);
    };
    let id = setTimeout(stop, 1150);
    window.addEventListener("keydown", stop);
    window.addEventListener("pointerdown", stop);
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", stop);
      window.removeEventListener("pointerdown", stop);
    };
  }, [animate]);
  const credits = () => show({ type: "credits" }),
    home = page === "Home";
  const navigation = nav.map((n) => (
    <button
      key={n}
      aria-current={n === page ? "page" : undefined}
      onClick={() => go(n)}
    >
      {n}
    </button>
  ));
  const guides = (
    <>
      <a
        className="link"
        href="../help/#recap"
        target="_blank"
        rel="noopener noreferrer"
      >
        Help<span className="sr"> (opens in a new tab)</span>
      </a>
      <a
        className="link"
        href="../privacy/"
        target="_blank"
        rel="noopener noreferrer"
      >
        Privacy<span className="sr"> (opens in a new tab)</span>
      </a>
    </>
  );
  const motion = (
    <label className="motion">
      <input
        type="checkbox"
        checked={reduce}
        disabled={os}
        onChange={() => prefer(!still)}
      />{" "}
      Reduce motion{os ? " (system)" : ""}
    </label>
  );
  return (
    <div className={"site " + page + (reduce ? " still" : "")}>
      <header>
        <button className="brand" onClick={() => go("Home")}>
          MyBirdYear
        </button>
        {!home && <nav>{navigation}</nav>}
        {home ? (
          <button className="outlined" onClick={() => show({ type: "about" })}>
            About the sample
          </button>
        ) : (
          <button className="location" onClick={() => show({ type: "about" })}>
            <span>Sample journal</span>
            <span className="sample-region">· South-west WA · 2026</span>
            <CaretDown />
          </button>
        )}
        <button
          className="mobile icon"
          aria-label="Menu"
          onClick={() => show({ type: "menu" })}
        >
          <List />
        </button>
      </header>
      {home && <Home go={go} />}
      {page === "Overview" && (
        <Overview
          {...{ show, go, animate, reduce }}
          replay={() => {
            if (!animate) window.scrollTo(0, 0);
            run(!animate);
          }}
        />
      )}
      {page === "Explore" && (
        <Explore {...{ show, settings, change, saved, reduce, credits }} />
      )}
      {page === "Recaps" && (
        <Recap
          {...{ deck, index, setIndex, show, reduce }}
          blocked={!!modal}
          close={() => go("Overview")}
        />
      )}
      {page === "Goals" && <Goals />}
      <footer>
        <a className="link" href="../">
          MyBirdYear home
        </a>
        {page !== "Explore" && (
          <button className="link" onClick={credits}>
            Art credits
          </button>
        )}
        <button className="link" onClick={() => show({ type: "about" })}>
          About this journal
        </button>
        {guides}
        {motion}
      </footer>
      {modal && (
        <Modal
          key={stack.length}
          close={close}
          label={modal.type === "share" ? "Customise and export" : modal.type}
          wide={["bird", "photo", "share"].includes(modal.type)}
        >
          {modal.type === "share" && (
            <Studio edits={edits} setEdits={setEdits} />
          )}
          {modal.type === "menu" && (
            <div className="menu">
              <h2>MyBirdYear</h2>
              {navigation}
              <button onClick={() => show({ type: "about" })}>
                About this journal
              </button>
              <div className="row">{guides}</div>
              {motion}
            </div>
          )}
          {modal.type === "about" && (
            <>
              <h2>South-west WA</h2>
              <p>
                This fictional journal follows a birder through 2026. Explore
                218 species and 111 days in the field without uploading a file.
              </p>
              <p>
                Favourites, goals and private notes are saved only in this
                browser. Photos added to your recap stay in this tab until you
                reload.
              </p>
              <button className="primary" onClick={() => go("Overview")}>
                Open journal <ArrowRight />
              </button>
              <p>
                <button className="link" onClick={() => go("Recaps")}>
                  See sample recap
                </button>
              </p>
              {motion}
            </>
          )}
          {modal.type === "day" && (
            <Day d={modal.d} show={show} explore={(d) => go("Explore", d)} />
          )}
          {modal.type === "month" && (
            <>
              <h2>{modal.m.name} 2026</h2>
              <DayList dates={modal.m.dates} show={show} />
            </>
          )}
          {modal.type === "bird" && (
            <Bird
              key={modal.b.name}
              {...modal}
              {...{ saved, favourite, show }}
            />
          )}
          {modal.type === "photo" && (
            <>
              <h2>Sacred Kingfisher</h2>
              <Art name={king} photo cls="bigPhoto" />
              <p>
                Sample photograph ·{" "}
                <a
                  href={get(king).photoCredit}
                  target="_blank"
                  rel="noreferrer"
                >
                  iNaturalist, CC0
                </a>
              </p>
              <button
                className="link"
                onClick={() =>
                  show({ type: "bird", list: birds, b: get(king) })
                }
              >
                See all 15 checklists <ArrowRight />
              </button>
            </>
          )}
          {modal.type === "credits" && (
            <>
              <h2>Art credits</h2>
              <p>
                MyBirdYear illustrations and iNaturalist photos · CC0. Botanical
                branch generated for this prototype.
              </p>
              <p>
                <a href="https://github.com/alchaincyf/huashu-bird-sticker">
                  Bird Album by Huashu
                </a>{" "}
                · AI illustrations ·{" "}
                <a href="../licenses/bird-album-CC-BY-4.0.txt">CC BY 4.0</a>.
                Artwork displayed at different sizes.
              </p>
              <p>
                <a href="https://github.com/Rian199/my-bird-year-wrapped">
                  MyBirdYear sample data
                </a>{" "}
                ·{" "}
                <a href="https://github.com/Rian199/my-bird-year-wrapped/blob/main/LICENSE">
                  AGPL
                </a>
              </p>
              <div className="lines">
                {birds.map((b) => (
                  <a
                    key={b.name}
                    href={b.credit}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {b.name} · {b.album ? "Bird Album" : "Reference"}
                  </a>
                ))}
              </div>
            </>
          )}
          {modal.type === "edit" && (
            <Editor
              deck={deck}
              apply={(next) => {
                setIndex(Math.max(0, next.indexOf(deck[index])));
                setDeck(next);
                close();
              }}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
