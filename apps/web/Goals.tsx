import { useState, useRef, useEffect } from "react";
import type { Preferences, Goal } from "../../packages/core/library.ts";
import type { Dataset } from "../../packages/core/types.ts";
import {
  goalProgress,
  type MetricResult,
} from "../../packages/core/metrics.ts";
import { dateText } from "../../packages/core/recap";
const names = {
  species: "Species recorded",
  placesFirstVisited: "New places",
  birdingDays: "Birding days",
  photographed: "Species photographed",
};
export function GoalMeter({ goal: g, value }: { goal: Goal; value: number }) {
  const progress = value + " of " + g.target;
  return (
    <div className="goal-meter">
      <div className="meter-heading">
        <b>{names[g.metric]}</b>
        <strong>
          {value >= g.target
            ? "Reached"
            : Math.floor((value * 100) / g.target) + "%"}
        </strong>
      </div>
      <progress
        aria-label={names[g.metric] + " target " + g.target}
        aria-valuetext={progress}
        value={Math.min(value, g.target)}
        max={g.target}
      />
      <span>
        {progress}
        {g.patch ? " · " + g.patch.name : ""}
      </span>
      {(g.start || g.end) && (
        <small>
          {dateText(g.start ?? g.year + "-01-01")} –{" "}
          {dateText(g.end ?? g.year + "-12-31")}
        </small>
      )}
    </div>
  );
}
export default function Goals({
  media,
  data,
  year,
  prefs,
  stats,
  save,
}: {
  media: import("../../packages/core/types").MediaAsset[];
  data: Dataset;
  year: number;
  prefs: Preferences;
  stats: MetricResult;
  save: (p: Preferences) => void | Promise<boolean>;
}) {
  const [editing, edit] = useState<Goal>(),
    [undo, remember] = useState<Goal[]>();
  const goals = prefs.goals.filter((g) => g.year === year);
  const form = useRef<HTMLFormElement>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [busy, setBusy] = useState(false);
  async function update(goals: Goal[], undoing = false) {
    setBusy(true);
    try {
      if ((await save({ ...prefs, goals })) === false) return false;
      remember(undoing ? undefined : prefs.goals);
      return true;
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    setDuplicate(false);
    if (editing) {
      form.current
        ?.querySelector("input[name=target]")
        ?.scrollIntoView({ block: "center" });
      form.current
        ?.querySelector<HTMLInputElement>("input[name=target]")
        ?.focus({ preventScroll: true });
    }
  }, [editing]);
  return (
    <section className="page goals-page">
      <h1>Your {year} goals</h1>
      <div className="goal-columns">
        <div className="goal-list" aria-live="polite">
          {!goals.length && (
            <p>
              Choose a target to see how your {year} records count towards it.
              Progress updates when you import new records.
            </p>
          )}
          {goals.map((g) => (
            <div className="goal" key={g.id}>
              <GoalMeter goal={g} value={goalProgress(data, stats, g, media)} />
              <div className="goal-actions">
                <button disabled={busy} onClick={() => edit(g)}>
                  Edit
                </button>
                <button
                  aria-label={"Remove " + names[g.metric] + " goal"}
                  disabled={busy}
                  onClick={async () => {
                    if (
                      (await update(
                        prefs.goals.filter((v) => v.id !== g.id),
                      )) &&
                      editing?.id === g.id
                    )
                      edit(undefined);
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          {undo && (
            <button
              className="under"
              disabled={busy}
              onClick={async () => {
                if (await update(undo, true)) edit(undefined);
              }}
            >
              Undo goal change
            </button>
          )}
        </div>
        <form
          ref={form}
          key={editing?.id ?? "new"}
          className="editor"
          onChange={() => setDuplicate(false)}
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              metric = f.get("metric") as Goal["metric"],
              target = Number(f.get("target"));
            if (!Number.isInteger(target) || target < 1) return;
            const start = String(f.get("start") || "") || undefined,
              end = String(f.get("end") || "") || undefined;
            if (start && end && start > end) {
              const control = e.currentTarget.elements.namedItem(
                "end",
              ) as HTMLInputElement;
              control.setCustomValidity(
                "Choose an end date on or after the start.",
              );
              control.reportValidity();
              return;
            }
            const patch = (prefs.patches ?? []).find(
              (p) => p.id === f.get("patch"),
            );
            if (
              goals.some(
                (g) =>
                  g.id !== editing?.id &&
                  g.metric === metric &&
                  g.start === start &&
                  g.end === end &&
                  g.patch?.name === patch?.name,
              )
            ) {
              setDuplicate(true);
              return;
            }
            const editor = e.currentTarget;
            if (
              await update([
                ...prefs.goals.filter((g) => g.id !== editing?.id),
                {
                  id: editing?.id ?? crypto.randomUUID(),
                  year,
                  metric,
                  target,
                  start,
                  end,
                  patch: patch && { name: patch.name, places: patch.places },
                },
              ])
            ) {
              editor.reset();
              edit(undefined);
            }
          }}
        >
          <h2>{editing ? "Edit goal" : "Set a goal"}</h2>
          <div className="pair">
            <label>
              Measure
              <select name="metric" defaultValue={editing?.metric}>
                {Object.entries(names).map(([k, n]) => (
                  <option key={k} value={k}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Target
              <input
                type="number"
                inputMode="numeric"
                name="target"
                defaultValue={editing?.target}
                min={1}
                max={100000}
                required
              />
            </label>
          </div>
          <details open={!!(editing?.start || editing?.end || editing?.patch)}>
            <summary>Dates and patch</summary>
            <label>
              From
              <input
                type="date"
                name="start"
                defaultValue={editing?.start}
                min={year + "-01-01"}
                max={year + "-12-31"}
                onChange={(e) => {
                  const end = e.target.form?.elements.namedItem(
                    "end",
                  ) as HTMLInputElement;
                  end?.setCustomValidity("");
                }}
              />
            </label>
            <label>
              Through
              <input
                type="date"
                name="end"
                defaultValue={editing?.end}
                min={year + "-01-01"}
                max={year + "-12-31"}
                onChange={(e) => e.target.setCustomValidity("")}
              />
            </label>
            <label>
              Patch
              <select
                name="patch"
                defaultValue={
                  prefs.patches?.find((p) => p.name === editing?.patch?.name)
                    ?.id
                }
              >
                <option value="">All places</option>
                {(prefs.patches ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </details>
          {duplicate && (
            <p role="alert">
              You already have this goal for the same dates and places. Choose
              Edit on that goal to change its target.
            </p>
          )}
          <div className="goal-actions">
            <button className="primary" disabled={busy}>
              {busy ? "Saving…" : "Save goal"}
            </button>
            {editing && (
              <button type="button" onClick={() => edit(undefined)}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
