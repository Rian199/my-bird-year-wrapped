import { dateText, months } from "../../packages/core/recap";
import type { Dataset } from "../../packages/core/types";
import { useState, useMemo } from "react";
export default function Calendar({
  year,
  entries,
  data,
  selectDay,
  compact = false,
}: {
  year: number;
  entries: MetricEntries;
  compact?: boolean;
  data?: Dataset;
  selectDay?: (date: string) => void;
}) {
  const days = useMemo(
    () => new Map(entries.map(([d, n]) => [String(d), Number(n)])),
    [entries],
  );
  const [selected, setSelected] = useState<number>();
  const dates = entries.filter(
    ([date]) => Number(String(date).slice(5, 7)) === selected,
  );
  return (
    <>
      <div
        className={compact ? "calendar miniature" : "calendar"}
        role="group"
        aria-label={entries.length + " birding days in " + year}
      >
        {Array.from({ length: 12 }, (_, month) => {
          const start = new Date(Date.UTC(year, month, 1)),
            count = entries.filter(
              ([d]) => +String(d).slice(5, 7) === month + 1,
            ).length,
            total = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
          return (
            <div className="cal-month" key={month}>
              {!compact && (
                <button
                  className="cal-open"
                  aria-label={
                    months[month] +
                    " " +
                    year +
                    " · " +
                    count +
                    (count === 1 ? " day" : " days")
                  }
                  aria-expanded={selected === month + 1}
                  onClick={() =>
                    setSelected(selected === month + 1 ? undefined : month + 1)
                  }
                />
              )}
              {!compact && (
                <small>
                  {start.toLocaleString("en", {
                    month: "short",
                    timeZone: "UTC",
                  })}
                </small>
              )}
              <div>
                {Array.from({ length: (start.getUTCDay() + 6) % 7 }, (_, i) => (
                  <i key={"gap" + i} />
                ))}
                {Array.from({ length: total }, (_, i) => {
                  const d = [
                      year,
                      String(month + 1).padStart(2, "0"),
                      String(i + 1).padStart(2, "0"),
                    ].join("-"),
                    n = days.get(d) ?? 0;
                  return (
                    <i
                      key={d}
                      className={"day d" + Math.min(n, 3)}
                      title={d + " · " + n + " checklists"}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {!compact && (
        <small>Checklists per day · 0 · 1 · 2 · 3+ · Select a month</small>
      )}
      {!compact && selected && (
        <section>
          <h3>
            {months[selected - 1]} · {dates.length} birding{" "}
            {dates.length === 1 ? "day" : "days"}
          </h3>
          {dates.map(([day, n]) => {
            const lists = data?.lists.filter((l) => l.date === day) ?? [],
              species = new Set(
                lists.flatMap((l) =>
                  l.observations.flatMap((o) => o.species ?? []),
                ),
              ),
              timed = lists.filter((l) => l.duration !== null);
            return (
              <div key={day} className="list-row calendar-day">
                <span>
                  {dateText(String(day))} · {n}{" "}
                  {+n === 1 ? "checklist" : "checklists"}
                  {data && " · " + species.size + " species"}
                  {timed.length > 0 &&
                    " · " + timed.reduce((a, l) => a + l.duration!, 0) + " min"}
                </span>
                {selectDay && (
                  <button onClick={() => selectDay(String(day))}>
                    View day
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
type MetricEntries = (string | number)[][];
