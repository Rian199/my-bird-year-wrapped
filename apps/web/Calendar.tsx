import { useMemo } from "react";
export default function Calendar({
  year,
  entries,
  compact = false,
}: {
  year: number;
  entries: MetricEntries;
  compact?: boolean;
}) {
  const days = useMemo(
    () => new Map(entries.map(([d, n]) => [String(d), Number(n)])),
    [entries],
  );
  return (
    <div
      className={compact ? "calendar miniature" : "calendar"}
      role={compact ? undefined : "img"}
      aria-label={
        compact
          ? undefined
          : "Checklists by day in " +
            year +
            ". " +
            entries.map(([d, n]) => d + " · " + n).join(", ")
      }
    >
      {Array.from({ length: 12 }, (_, month) => {
        const start = new Date(Date.UTC(year, month, 1)),
          total = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
        return (
          <div className="cal-month" key={month}>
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
  );
}
type MetricEntries = (string | number)[][];
