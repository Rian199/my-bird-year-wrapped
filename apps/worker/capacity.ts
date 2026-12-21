import { task, type Backend } from "./tasks.ts";

type Usage = {
  emails?: {
    daily?: { used?: number; limit?: number };
    monthly?: { used?: number; limit?: number };
  };
};
export function limits(usage: Usage) {
  const used = (
    metric: { used?: number; limit?: number } | undefined,
    cap: number,
  ) =>
    metric?.limit === cap &&
    metric.used !== undefined &&
    Number.isSafeInteger(metric.used) &&
    metric.used >= 0 &&
    metric.used < 2147483648
      ? metric.used
      : null;
  return [used(usage.emails?.daily, 100), used(usage.emails?.monthly, 3000)];
}

// No messages, recipients or domain details are collected. A missing reading
// means unknown, never zero. Polling is infrequent.
export async function refreshMail(db: Backend, key?: string) {
  if (!key) return;

  const response = await fetch("https://api.resend.com/usage", {
    headers: { Authorization: "Bearer " + key },
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    return;
  }
  const [day, month] = limits(await response.json());
  await task(db, "quota", [day, month]);
}

export function lanes(backlog: number, cap = 2) {
  return Math.max(
    1,
    Math.min(
      Number.isInteger(cap) ? cap : 1,
      3,
      backlog >= 12 ? 3 : backlog >= 3 ? 2 : 1,
    ),
  );
}
