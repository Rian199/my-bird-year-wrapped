import { task, type Backend } from "./tasks.ts";
import { refreshMail, lanes } from "./capacity.ts";
import { gzipSync, gunzipSync } from "node:zlib";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { checklistChanges } from "../../packages/core/changes.ts";
import type { Dataset } from "../../packages/core/types.ts";
import { parseFile } from "../../packages/core/import.ts";
import { availableYears } from "../../packages/core/metrics.ts";

export async function processJob(
  db: Backend,
  client: SupabaseClient,
  smallOnly = false,
) {
  const job = await task(db, "claim", [smallOnly]);
  if (!job) return false;
  const input = job.owner_id + "/" + job.id,
    output = input + "/" + job.lease + ".json.gz";
  try {
    const { data, error } = await client.storage
      .from("bird-imports")
      .download(input);
    if (error || !data) throw Error("Could not retrieve the upload.");
    const result = await parseFile(data, "journal.csv");
    if (result.kind !== "journal")
      throw Error("This upload requires the full eBird observation export.");
    let prior: Dataset | null = null;
    if (job.base_id) {
      const base = await task(db, "base", [job.owner_id, job.base_id]);
      if (!base?.object_path)
        throw Error("Journal changed since upload. Import again.");
      const previous = await client.storage
        .from("bird-snapshots")
        .download(base.object_path);
      if (previous.error || !previous.data)
        throw Error("Could not retrieve the previous journal.");
      prior = JSON.parse(
        gunzipSync(Buffer.from(await previous.data.arrayBuffer())).toString(
          "utf8",
        ),
      );
    }
    const normalized = gzipSync(JSON.stringify(result.data));
    if (normalized.length > 50_000_000)
      throw Error(
        "This journal is too large to save online. Use it in this browser instead.",
      );
    const save = await client.storage
      .from("bird-snapshots")
      .upload(output, normalized, {
        contentType: "application/octet-stream",
        upsert: false,
      });
    if (save.error) throw Error("Could not save the validated journal.");
    const p = {
      manifest: result.data.manifest,
      report: result.data.report,
      changes: checklistChanges(prior, result.data),
      checklists: result.data.lists.length,
      species: result.data.species.length,
      years: availableYears(result.data),
    };
    const update = await task(db, "complete", [
      job.id,
      job.lease,
      result.data.manifest.hash,
      p,
      output,
    ]);
    if (!update) await client.storage.from("bird-snapshots").remove([output]);
    if (update) await client.storage.from("bird-imports").remove([input]);
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not process that upload.";
    const retry =
      job.attempts < 3 &&
      /retrieve the upload|retrieve the previous journal|save the validated journal/.test(
        message,
      );
    const failure = await task(db, "failure", [
      job.id,
      job.lease,
      retry ? "queued" : "failed",
      message.slice(0, 240),
    ]);
    if (!retry && failure)
      await client.storage.from("bird-imports").remove([input]);
  }
  return true;
}

export async function cleanup(db: Backend, client: SupabaseClient) {
  const rows = await task(db, "cleanup");
  for (const bucket of [
    "bird-imports",
    "bird-snapshots",
    "bird-user-photos",
    "bird-contributions",
  ]) {
    const paths = rows.filter((r) => r.bucket_id === bucket).map((r) => r.name);
    if (paths.length) {
      const result = await client.storage.from(bucket).remove(paths);
      if (result.error) throw Error("Storage cleanup failed.");
    }
  }
}

export async function deletePendingAccount(
  db: Backend,
  client: SupabaseClient,
) {
  // A committed lease lets another worker resume if the Storage or Auth call fails.
  const request = await task(db, "delete");
  if (!request) return false;
  const rows = request.files;
  for (const bucket of [
    "bird-imports",
    "bird-snapshots",
    "bird-user-photos",
    "bird-contributions",
  ]) {
    const names = rows.filter((o) => o.bucket_id === bucket).map((o) => o.name);
    if (names.length) {
      const { error } = await client.storage.from(bucket).remove(names);
      if (error) throw Error("Account file deletion will retry.");
    }
  }
  if (rows.length === 100) {
    await task(db, "continue_delete", [request.owner_id]);
    return true;
  }
  const { error } = await client.auth.admin.deleteUser(request.owner_id);
  if (error) throw Error("Account deletion will retry.");
  return true;
}

async function main() {
  const { DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY)
    throw Error("Set SUPABASE_URL and SUPABASE_SECRET_KEY for the worker.");
  const pool = DATABASE_URL
    ? new pg.Pool({
        connectionString: DATABASE_URL,
        max: 4,
        connectionTimeoutMillis: 8000,
        statement_timeout: 30000,
        application_name: "bird-year-import-worker",
      })
    : null;
  pool?.on("error", () =>
    console.warn("Database connection interrupted. Reconnecting."),
  );
  const client = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const db = pool ?? client;
  let running = true,
    lastClean = 0,
    backlog = 0,
    idle = 0;
  process.on("SIGTERM", () => {
    running = false;
  });
  process.on("SIGINT", () => {
    running = false;
  });
  try {
    while (running) {
      try {
        if (Date.now() - lastClean > 60000) {
          await cleanup(db, client);
          const health = await task(db, "health");
          if (health.check_mail)
            await refreshMail(db, process.env.RESEND_MONITOR_KEY).catch(() =>
              console.warn("Email quota unavailable."),
            );
          console.info(
            JSON.stringify({ event: "bird_worker_health", ...health }),
          );
          backlog = health.queued;
          lastClean = Date.now();
        }
        const removed = await deletePendingAccount(db, client);
        const count = lanes(
          backlog,
          Number(process.env.IMPORT_CONCURRENCY ?? 2),
        );
        const batch = await Promise.allSettled(
          Array.from({ length: count }, (_, i) =>
            processJob(db, client, i > 0),
          ),
        );
        if (batch.some((r) => r.status === "rejected"))
          throw Error("Database unavailable");
        const worked = batch.filter(
          (r) => r.status === "fulfilled" && r.value,
        ).length;
        if (worked) {
          idle = 0;
          backlog = await task(db, "backlog");
        } else if (!removed) {
          backlog = 0;
          await delay(Math.min(5000, 1000 + 500 * idle++));
        }
      } catch {
        console.error("Bird worker could not reach a dependency; retrying.");
        await delay(5000);
      }
    }
  } finally {
    await pool?.end();
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
