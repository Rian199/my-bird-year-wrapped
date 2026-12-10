import { gzipSync } from "node:zlib";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parseFile } from "../../packages/core/import.ts";
import { availableYears } from "../../packages/core/metrics.ts";

export async function processJob(db: pg.Pool, client: SupabaseClient) {
  const {
    rows: [job],
  } = await db.query(`with candidate as (
 select id from public.bird_imports where (status='queued' or (status='processing' and lease_until<now())) and attempts<3
 order by created_at for update skip locked limit 1
 ) update public.bird_imports j set status='processing',attempts=attempts+1,lease=gen_random_uuid(),lease_until=now()+interval '10 minutes'
 from candidate where j.id=candidate.id returning j.*`);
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
    const normalized = gzipSync(JSON.stringify(result.data));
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
      checklists: result.data.lists.length,
      species: result.data.species.length,
      years: availableYears(result.data),
    };
    const update = await db.query(
      `update public.bird_imports set status='preview',source_hash=$3,preview=$4,object_path=$5,lease=null,lease_until=null,expires_at=now()+interval '24 hours' where id=$1 and status='processing' and lease=$2`,
      [job.id, job.lease, result.data.manifest.hash, p, output],
    );
    if (!update.rowCount)
      await client.storage.from("bird-snapshots").remove([output]);
    if (update.rowCount)
      await client.storage.from("bird-imports").remove([input]);
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not process that upload.";
    const retry =
      job.attempts < 3 &&
      /retrieve the upload|save the validated journal/.test(message);
    const failure = await db.query(
      "update public.bird_imports set status=$3,error_message=$4,lease=null,lease_until=null where id=$1 and status='processing' and lease=$2",
      [job.id, job.lease, retry ? "queued" : "failed", message.slice(0, 240)],
    );
    if (!retry && failure.rowCount)
      await client.storage.from("bird-imports").remove([input]);
  }
  return true;
}

export async function cleanup(db: pg.Pool, client: SupabaseClient) {
  await db.query(`update public.bird_imports set status='discarded',lease=null,lease_until=null where
 (status in ('previous','preview') and expires_at<=now()) or (status in ('uploading','queued','processing') and created_at<now()-interval '23 hours');
 update public.bird_imports set status='failed',error_message='Processing timed out. Import again.',lease=null where status='processing' and lease_until<now() and attempts>=3;`);
  const { rows } =
    await db.query(`select o.bucket_id,o.name from storage.objects o
 where (o.bucket_id='bird-imports' and (o.created_at<now()-interval '23 hours' or not exists(
 select 1 from public.bird_imports j where o.name=j.owner_id::text||'/'||j.id::text and j.status in ('uploading','queued','processing'))))
 or (o.bucket_id='bird-snapshots' and o.created_at<now()-interval '15 minutes' and not exists(
 select 1 from public.bird_imports j where j.object_path=o.name and j.status in ('active','preview','previous')))
 limit 500`);
  for (const bucket of ["bird-imports", "bird-snapshots"]) {
    const paths = rows.filter((r) => r.bucket_id === bucket).map((r) => r.name);
    if (paths.length) {
      const result = await client.storage.from(bucket).remove(paths);
      if (result.error) throw Error("Storage cleanup failed.");
    }
  }
  await db.query(
    "delete from public.bird_imports where status in ('failed','discarded') and created_at<now()-interval '7 days'",
  );
}

async function main() {
  const { DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!DATABASE_URL || !SUPABASE_URL || !SUPABASE_SECRET_KEY)
    throw Error(
      "Set DATABASE_URL, SUPABASE_URL and SUPABASE_SECRET_KEY for the worker.",
    );
  const db = new pg.Pool({
    connectionString: DATABASE_URL,
    max: 2,
    application_name: "bird-year-import-worker",
  });
  const client = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  let running = true,
    lastClean = 0;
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
          lastClean = Date.now();
        }
        const worked = await processJob(db, client);
        if (!worked) await delay(1500);
      } catch {
        console.error("Bird worker could not reach a dependency; retrying.");
        await delay(5000);
      }
    }
  } finally {
    await db.end();
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
