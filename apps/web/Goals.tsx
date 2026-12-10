import type { Preferences, Goal } from "../../packages/core/library.ts";
import type { MetricResult } from "../../packages/core/metrics.ts";
const names = {
  species: "Species recorded",
  placesFirstVisited: "New places",
  birdingDays: "Birding days",
};
export default function Goals({
  year,
  prefs,
  stats,
  save,
}: {
  year: number;
  prefs: Preferences;
  stats: MetricResult;
  save: (p: Preferences) => void;
}) {
  const goals = prefs.goals.filter((g) => g.year === year);
  return (
    <section className="page">
      <h1>Your {year} goals</h1>
      {goals.map((g) => (
        <div className="goal" key={g.id}>
          <span>
            <b>{names[g.metric]}</b> · {stats[g.metric]} of {g.target}
          </span>
          <progress
            value={Math.min(stats[g.metric], g.target)}
            max={g.target}
          />
          <button
            onClick={() =>
              save({
                ...prefs,
                goals: prefs.goals.filter((v) => v.id !== g.id),
              })
            }
          >
            Remove
          </button>
        </div>
      ))}
      <form
        className="editor"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            metric = f.get("metric") as Goal["metric"],
            target = Number(f.get("target"));
          if (!Number.isInteger(target) || target < 1) return;
          save({
            ...prefs,
            goals: [
              ...prefs.goals.filter(
                (g) => !(g.year === year && g.metric === metric),
              ),
              { id: crypto.randomUUID(), year, metric, target },
            ],
          });
        }}
      >
        <h2>Set a goal</h2>
        <div className="pair">
          <label>
            Measure
            <select name="metric">
              {Object.entries(names).map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Target
            <input type="number" name="target" min={1} max={100000} required />
          </label>
        </div>
        <button className="primary">Save goal</button>
      </form>
    </section>
  );
}
