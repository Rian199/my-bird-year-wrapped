"use client";
import { cloudPhotos, photoPage } from "./photo-cloud";
import { useEffect, useState } from "react";
import { rpc } from "./cloud";

type Health = {
  checked: string;
  heartbeat: string | null;
  mailChecked: string | null;
  daily: number | null;
  monthly: number | null;
  accounts: number;
  today: number;
  pending: number;
  deletions: number;
  database: number;
  storage: number;
  queue: {
    waiting: number;
    processing: number;
    oldest: number | null;
    success: number;
    failed: number;
    average: number | null;
  };
};

function duration(seconds: number | null) {
  if (seconds === null) return "—";
  return seconds < 1
    ? "< 1 sec"
    : seconds < 60
      ? Math.round(seconds) + " sec"
      : Math.ceil(seconds / 60) + " min";
}
function Meter({
  label,
  amount,
  max,
  unit = "",
}: {
  label: string;
  amount: number | null;
  max: number;
  unit?: string;
}) {
  return (
    <div className="ops-meter">
      <div>
        <strong>{label}</strong>
        <span>
          {amount === null
            ? "Unavailable"
            : Math.min(
                max,
                Math.max(0, Math.floor(max - amount)),
              ).toLocaleString() +
              " " +
              unit +
              " left"}
        </span>
      </div>
      {amount !== null && (
        <meter
          aria-label={label + " used"}
          min={0}
          low={max * 0.8}
          high={max * 0.95}
          optimum={0}
          max={max}
          value={amount}
        />
      )}
      <small>
        {amount === null
          ? "Limit"
          : amount.toLocaleString(undefined, { maximumFractionDigits: 1 }) +
            " of"}{" "}
        {max.toLocaleString()} {unit}
      </small>
    </div>
  );
}
export default function Operations() {
  const [data, set] = useState<Health | null>(null),
    [open, show] = useState(false),
    [failed, fail] = useState(false),
    [tick, reload] = useState(0);
  useEffect(() => {
    let live = true,
      timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const result = await rpc<Health | null>("bird_operations");
        if (!live) return;
        set(result);
        fail(false);
      } catch {
        if (live) {
          fail(true);
          set(null);
        }
      }
      if (live && open) timer = setTimeout(read, 60000);
    }
    void read();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [open, tick]);
  if (!data && !open) return null;
  const title = "Admin dashboard";
  if (!data)
    return failed ? (
      <p role="alert">
        Dashboard unavailable.{" "}
        <button onClick={() => reload(tick + 1)}>Retry</button>
      </p>
    ) : null;
  const q = data.queue,
    now = Date.parse(data.checked);
  const online = data.heartbeat && now - Date.parse(data.heartbeat) < 180000;
  const current =
    data.mailChecked &&
    now - Date.parse(data.mailChecked) < 600000 &&
    data.mailChecked.slice(0, 10) === data.checked.slice(0, 10);
  const alerts = [
    !online &&
      "The import worker hasn’t checked in recently. Guests can still use the journal.",
    (q.oldest ?? 0) > 120 && "An upload has waited over two minutes.",
    q.failed > 0 &&
      "Some files failed. Check the import service and file formats.",
    data.database >= 400e6 && "The database is at least 80% full.",
    data.storage >= 800e6 && "File storage is at least 80% full.",
    current &&
      ((data.daily ?? 0) >= 80 || (data.monthly ?? 0) >= 2400) &&
      "Email is near its free limit. Keep capacity for password resets.",
  ].filter(Boolean);
  return (
    <details
      className="ops"
      open={open}
      onToggle={(e) => show(e.currentTarget.open)}
    >
      <summary>{title}</summary>
      {cloudPhotos && (
        <p>
          <a href={photoPage("review")} target="_blank" rel="noreferrer">
            Review photos and storage
          </a>
        </p>
      )}
      {open && (
        <>
          <div className="ops-head">
            <span>Updated {new Date(data.checked).toLocaleTimeString()}</span>
            <button className="under" onClick={() => reload(tick + 1)}>
              Refresh
            </button>
          </div>
          <div
            role="status"
            className={alerts.length ? "ops-warn" : "ops-good"}
          >
            {alerts.length ? (
              <ul>
                {alerts.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            ) : (
              "Import worker online"
            )}
          </div>
          <h3>Accounts</h3>
          <dl>
            {[
              ["Verified", data.accounts],
              ["New today", data.today],
              ["Awaiting verification", data.pending],
              ["Awaiting deletion", data.deletions],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <small>New verified accounts created since midnight in Perth.</small>
          <h3>Private imports</h3>
          <dl>
            {[
              ["Waiting", q.waiting],
              ["Processing", q.processing],
              ["Longest wait", duration(q.oldest)],
              ["Ready · 24h", q.success],
              ["Failed · 24h", q.failed],
              ["Average processing · 24h", duration(q.average)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <small>
            Based on retained jobs. Excludes browser-only journals. Last worker
            check-in{" "}
            {data.heartbeat
              ? new Date(data.heartbeat).toLocaleString()
              : "unavailable"}
            .
          </small>
          <h3>Free plan capacity</h3>
          <Meter
            label="Database"
            amount={data.database / 1e6}
            max={500}
            unit="MB"
          />
          <Meter
            label="File storage"
            amount={data.storage / 1e6}
            max={1000}
            unit="MB"
          />
          <Meter
            label="Emails today"
            amount={current ? data.daily : null}
            max={100}
          />
          <Meter
            label="Emails this month"
            amount={current ? data.monthly : null}
            max={3000}
          />
          <small>
            {current && data.daily !== null
              ? "Resend usage as of " +
                new Date(data.mailChecked!).toLocaleTimeString() +
                ". Daily allowance resets at midnight UTC."
              : "Email usage unavailable. Check Resend before inviting more people."}
          </small>
          <p>
            <strong>Monthly budget · $0</strong>
            <br />
            Capacity estimates only. Check provider dashboards for actual usage
            and charges.
          </p>
          <div className="ops-head">
            <a
              href="https://supabase.com/dashboard"
              rel="noreferrer"
              target="_blank"
            >
              Supabase
            </a>
            <a
              href="https://resend.com/overview"
              rel="noreferrer"
              target="_blank"
            >
              Resend
            </a>
          </div>
        </>
      )}
    </details>
  );
}
