// Run only on an isolated disposable Supabase stack, with the external worker stopped.
import pg from "pg";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { processJob } from "../../apps/worker/index.ts";
import { task } from "../../apps/worker/tasks.ts";
import { lanes } from "../../apps/worker/capacity.ts";
const {
  DATABASE_URL,
  SUPABASE_URL,
  SUPABASE_SECRET_KEY,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
} = process.env;
assert.equal(SUPABASE_URL, "http://127.0.0.1:54321");
assert.equal(new URL(DATABASE_URL).host, "127.0.0.1:54322");
const db = new pg.Pool({ connectionString: DATABASE_URL });
const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const browser = createClient(
  SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const email = randomUUID() + "@example.test",
  password = randomUUID();
const ok = (r) => {
  if (r.error) throw Error(r.error.message);
  return r.data;
};
const fixture = await readFile("tests/fixtures/MyEBirdData.zip");
const size = 250;
let owner;
try {
  assert.equal(await task(admin, "backlog"), 0);
  assert.equal((await browser.rpc("bird_operations")).error.code, "42501");
  owner = ok(
    await admin.auth.admin.createUser({ email, password, email_confirm: true }),
  ).user.id;
  ok(await browser.auth.signInWithPassword({ email, password }));
  assert.equal(ok(await browser.rpc("bird_operations")), null);
  assert.equal(
    (await browser.rpc("bird_worker_task", { task: "health", params: [] }))
      .error.code,
    "42501",
  );
  await db.query("insert into bird_private.operators values($1)", [owner]);
  const stats = async () => ok(await browser.rpc("bird_operations"));
  assert((await stats()).accounts >= 1);
  const ids = (
    await db.query(
      "insert into public.bird_imports(owner_id,status) select $1,'uploading' from generate_series(1,$2) returning id",
      [owner, size],
    )
  ).rows;
  for (let i = 0; i < size; i += 10)
    await Promise.all(
      ids
        .slice(i, i + 10)
        .map(async ({ id }) =>
          ok(
            await admin.storage
              .from("bird-imports")
              .upload(owner + "/" + id, fixture, {
                contentType: "application/octet-stream",
              }),
          ),
        ),
    );
  await db.query(
    "update public.bird_imports set status='queued' where owner_id=$1",
    [owner],
  );
  assert.equal((await stats()).queue.waiting, size);
  const positions = ok(await browser.rpc("bird_queue_progress"));
  assert.equal(Object.keys(positions).length, size);
  assert.equal(
    Math.max(...Object.values(positions).map((p) => p.ahead)),
    size - 1,
  );
  const lost = await task(admin, "claim", [false]);
  assert(lost);
  await db.query(
    "update public.bird_imports set lease_until=now()-interval '1 second' where id=$1",
    [lost.id],
  );
  const disconnected = new pg.Pool({ connectionString: DATABASE_URL });
  await disconnected.end();
  await assert.rejects(processJob(disconnected, admin));
  assert.equal((await stats()).queue.waiting, size - 1);
  const t = performance.now();
  let count = 0;
  while (count < size) {
    const batch = await Promise.all(
      Array.from({ length: lanes(size - count) }, (_, i) =>
        processJob(admin, admin, i > 0),
      ),
    );
    const n = batch.filter(Boolean).length;
    assert(n > 0, "queue stalled");
    count += n;
  }
  const elapsed = Math.round(performance.now() - t);
  const result = (
    await db.query(
      "select count(*)::int n,sum(attempts)::int attempts from public.bird_imports where owner_id=$1 and status='preview' and finished_at is not null and preview->>'checklists'='5'",
      [owner],
    )
  ).rows[0];
  assert.equal(result.n, size);
  assert.equal(result.attempts, size + 1);
  assert.equal(await task(admin, "backlog"), 0);
  console.log(
    JSON.stringify({
      ...result,
      elapsedMs: elapsed,
      crashedLeaseRecovered: true,
      roleChecks: true,
    }),
  );
  await db.query("delete from bird_private.operators where user_id=$1", [
    owner,
  ]);
  assert.equal(ok(await browser.rpc("bird_operations")), null);
} finally {
  if (owner) {
    for (const bucket of ["bird-imports", "bird-snapshots"]) {
      const names = (
        await db.query(
          "select name from storage.objects where bucket_id=$1 and split_part(name,'/',1)=$2",
          [bucket, owner],
        )
      ).rows;
      if (names.length)
        ok(await admin.storage.from(bucket).remove(names.map((r) => r.name)));
    }
    ok(await admin.auth.admin.deleteUser(owner));
  }
  await db.end();
}
