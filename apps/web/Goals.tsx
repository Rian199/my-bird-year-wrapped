import { useState } from "react";
import type { Preferences, Goal } from "../../packages/core/library.ts";
import type { Dataset } from "../../packages/core/types.ts";
import {
  goalProgress,
  type MetricResult,
} from "../../packages/core/metrics.ts";
const names = {
  species: "Species recorded",
  placesFirstVisited: "New places",
  birdingDays: "Birding days",
  photographed: "Species photographed",
};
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
  save: (p: Preferences) => void;
}) {
  const [editing, edit] = useState<Goal>(),
    [undo, remember] = useState<Goal[]>();
  const goals = prefs.goals.filter((g) => g.year === year);
  return (
    <section className="page">
      <h1>Your {year} goals</h1>
      {goals.map((g) => {
        const value = goalProgress(data, stats, g, media);
        return (
          <div className="goal" key={g.id}>
            <span>
              <b>{names[g.metric]}</b> · {value} of {g.target}
              {g.patch ? " · " + g.patch.name : ""}
              {g.start || g.end
                ? " · " +
                  (g.start ?? year + "-01-01") +
                  " to " +
                  (g.end ?? year + "-12-31")
                : ""}
            </span>
            <progress
              aria-label={names[g.metric] + " target " + g.target}
              value={Math.min(value, g.target)}
              max={g.target}
            />
            <button onClick={() => edit(g)}>Edit</button>
            <button
              aria-label={"Remove " + names[g.metric] + " goal"}
              onClick={() => {
                remember(prefs.goals);
                edit(undefined);
                save({
                  ...prefs,
                  goals: prefs.goals.filter((v) => v.id !== g.id),
                });
              }}
            >
              Remove
            </button>
          </div>
        );
      })}
      {undo && (
        <button
          onClick={() => {
            save({ ...prefs, goals: undo });
            remember(undefined);
          }}
        >
          Undo goal change
        </button>
      )}
      <form
        key={editing?.id ?? "new"}
        className="editor"
        onSubmit={(e) => {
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
          remember(prefs.goals);
          edit(undefined);
          save({
            ...prefs,
            goals: [
              ...prefs.goals.filter(
                (g) =>
                  g.id !== editing?.id &&
                  !(
                    g.year === year &&
                    g.metric === metric &&
                    g.start === start &&
                    g.end === end &&
                    g.patch?.name === patch?.name
                  ),
              ),
              {
                id: editing?.id ?? crypto.randomUUID(),
                year,
                metric,
                target,
                start,
                end,
                patch: patch && { name: patch.name, places: patch.places },
              },
            ],
          });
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
              name="target"
              defaultValue={editing?.target}
              min={1}
              max={100000}
              required
            />
          </label>
        </div>
        <details>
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
                prefs.patches?.find((p) => p.name === editing?.patch?.name)?.id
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
        <button className="primary">Save goal</button>
      </form>
    </section>
  );
}
