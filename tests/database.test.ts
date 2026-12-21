import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createServer } from "node:net";
import pg from "pg";
import EmbeddedPostgres from "embedded-postgres";
import type { SupabaseClient } from "@supabase/supabase-js";
import { gunzipSync } from "node:zlib";
import {
  processJob,
  cleanup,
  deletePendingAccount,
} from "../apps/worker/index.ts";
import { parseFile } from "../packages/core/import.ts";
import { makeCards, shareStory } from "../packages/core/stories.ts";
import { yearPeriod, summarize } from "../packages/core/metrics.ts";

async function freePort(): Promise<number> {
  const s = createServer();
  await new Promise<void>((r) => s.listen(0, "127.0.0.1", r));
  const addr = s.address();
  if (!addr || typeof addr === "string") throw Error("No test port");
  await new Promise<void>((r) => s.close(() => r()));
  return addr.port;
}
test("PostgreSQL ownership, queue leases, staging, rollback, cleanup and revocable redacted links", async () => {
  const dir = await mkdtemp(join(tmpdir(), "bird-year-pg-")),
    port = await freePort(),
    password = crypto.randomUUID();
  const cluster = new EmbeddedPostgres({
    databaseDir: dir,
    port,
    user: "postgres",
    password,
    persistent: true,
    onLog: () => {},
    onError: () => {},
    initdbFlags: ["--locale=C", "--encoding=UTF8"],
  });
  let db: pg.Pool | undefined;
  const disconnected: Promise<void>[] = [];
  try {
    await cluster.initialise();
    await cluster.start();
    db = new pg.Pool({
      host: "127.0.0.1",
      port,
      user: "postgres",
      password,
      database: "postgres",
    });
    // pg-pool can resolve end() before the last idle socket has closed.
    // Let every client finish before stopping the embedded PostgreSQL server.
    db.on("connect", (client) => {
      disconnected.push(
        new Promise<void>((resolve) => client.once("end", resolve)),
      );
    });
    const pool = db;
    await db.query(`create role anon;create role authenticated;create role service_role;create schema auth;create schema storage;
 create table auth.users(id uuid primary key,created_at timestamptz default now(), email_confirmed_at timestamptz default now()); create table auth.sessions(id uuid primary key,user_id uuid);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth,storage to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint);
 create table storage.objects(bucket_id text,name text,metadata jsonb,created_at timestamptz default now(),primary key(bucket_id,name));
 alter table storage.objects enable row level security; grant select,insert on storage.objects to authenticated;`);
    const migrations = new URL("../supabase/migrations/", import.meta.url);
    for (const name of (await readdir(migrations))
      .filter((n) => n.endsWith(".sql"))
      .sort()) {
      await db.query(await readFile(new URL(name, migrations), "utf8"));
    }
    const owner = crypto.randomUUID(),
      other = crypto.randomUUID();
    await db.query("insert into auth.users(id) values($1),($2)", [
      owner,
      other,
    ]);
    async function as(uid: string | null, sql: string, args: unknown[] = []) {
      const conn = await pool.connect();
      try {
        await conn.query("begin");
        await conn.query("set local role " + (uid ? "authenticated" : "anon"));
        await conn.query("select set_config('request.jwt.claim.sub',$1,true)", [
          uid ?? "",
        ]);
        const result = await conn.query(sql, args);
        await conn.query("commit");
        return result.rows;
      } catch (e) {
        await conn.query("rollback");
        throw e;
      } finally {
        conn.release();
      }
    }
    const objects = new Map<string, Blob>();
    function storage(bucket: string) {
      return {
        download: async (key: string) => ({
          data: objects.get(bucket + "/" + key),
          error: null,
        }),
        upload: async (key: string, b: Uint8Array) => {
          objects.set(bucket + "/" + key, new Blob([new Uint8Array(b)]));
          await pool.query(
            "insert into storage.objects(bucket_id,name) values($1,$2)",
            [bucket, key],
          );
          return { error: null };
        },
        remove: async (keys: string[]) => {
          for (const k of keys) objects.delete(bucket + "/" + k);
          await pool.query(
            "delete from storage.objects where bucket_id=$1 and name=any($2)",
            [bucket, keys],
          );
          return { error: null };
        },
      };
    }
    const client = { storage: { from: storage } } as unknown as SupabaseClient;
    const loadFixture = async (name: string) =>
      new Blob([
        new Uint8Array(
          await readFile(new URL("./fixtures/" + name, import.meta.url)),
        ),
      ]);
    async function stage(name: string) {
      const [{ id }] = await as(owner, "select bird_import('begin') as id");
      const key = owner + "/" + id;
      await as(
        owner,
        "insert into storage.objects(bucket_id,name) values('bird-imports',$1)",
        [key],
      );
      objects.set("bird-imports/" + key, await loadFixture(name));
      await as(owner, "select bird_import('queue',$1)", [id]);
      return id;
    }
    const a = await stage("mixed.csv");
    assert.equal((await as(other, "select * from bird_imports")).length, 0);
    await assert.rejects(
      as(other, "select bird_import('cancel',$1)", [a]),
      /unavailable/,
    );
    await assert.rejects(
      as(
        other,
        "insert into storage.objects(bucket_id,name) values('bird-imports',$1)",
        [owner + "/" + a],
      ),
      /row-level security/,
    );
    assert.deepEqual(
      (
        await Promise.all([processJob(pool, client), processJob(pool, client)])
      ).sort(),
      [false, true],
    );
    const [preview] = await as(
      owner,
      "select * from bird_imports where id=$1",
      [a],
    );
    assert.equal(preview.status, "preview");
    assert.equal(preview.preview.checklists, 5);
    const browser = await parseFile(
      await loadFixture("mixed.csv"),
      "mixed.csv",
    );
    assert.equal(browser.kind, "journal");
    assert.deepEqual(
      JSON.parse(
        gunzipSync(
          Buffer.from(
            await objects
              .get("bird-snapshots/" + preview.object_path)!
              .arrayBuffer(),
          ),
        ).toString(),
      ),
      browser.data,
    );
    assert.equal(
      (await as(other, "select name from storage.objects")).length,
      0,
    );
    assert.equal(
      (await as(owner, "select name from storage.objects")).length,
      1,
    );
    assert.equal(objects.has("bird-imports/" + owner + "/" + a), false);
    await as(owner, "select bird_import('activate',$1)", [a]);
    const repeat = await stage("mixed.csv");
    await processJob(pool, client);
    assert.equal(
      (await as(owner, "select bird_import('activate',$1) id", [repeat]))[0].id,
      a,
    );
    const b = await stage("replacement.csv"),
      stale = await stage("mixed.csv");
    await processJob(pool, client);
    await processJob(pool, client);
    await as(owner, "select bird_import('activate',$1)", [b]);
    await assert.rejects(
      as(owner, "select bird_import('activate',$1)", [stale]),
      /changed/,
    );
    await as(owner, "select bird_import('restore',$1)", [a]);
    assert.equal(
      (await as(owner, "select id from bird_imports where status='active'"))[0]
        .id,
      a,
    );
    const bad = await stage("partial-life-list.csv");
    await processJob(pool, client);
    assert.equal(
      (await as(owner, "select status from bird_imports where id=$1", [bad]))[0]
        .status,
      "failed",
    );
    const abandoned = await stage("mixed.csv");
    await as(owner, "select bird_import('cancel',$1)", [abandoned]);
    await cleanup(pool, client);
    assert(!objects.has("bird-imports/" + owner + "/" + abandoned));
    const crash = await stage("mixed.csv");
    await pool.query(
      "update bird_imports set status='processing',attempts=1,lease_until=now()-interval '1 minute' where id=$1",
      [crash],
    );
    await processJob(pool, client);
    assert.equal(
      (
        await as(owner, "select status from bird_imports where id=$1", [crash])
      )[0].status,
      "preview",
    );
    await as(owner, "select bird_save_settings(0,$1)", [
      { preferences: { goals: [] } },
    ]);
    await assert.rejects(
      as(owner, "select bird_save_settings(0,$1)", [{}]),
      /changed/,
    );
    assert.equal((await as(other, "select * from bird_settings")).length, 0);
    const period = yearPeriod(2026),
      story = shareStory(
        makeCards(summarize(browser.data, period), period),
        2026,
        "Poster",
      );
    if (!story.cards.some((c) => c.key === "distance"))
      story.cards.push({
        key: "distance",
        title: "Distance covered",
        figure: "5",
        detail: "km walked",
      });
    for (const style of [
      "Leafy Journal",
      "Watercolour",
      "Air Mail",
      "High Contrast",
      "In the Wild",
      "Instant Print",
    ]) {
      const themed = { ...story, style };
      const [{ id }] = await as(owner, "select bird_publish($1) id", [themed]);
      assert.deepEqual(
        (await as(null, "select bird_read_share($1) story", [id]))[0].story,
        themed,
      );
      await as(owner, "select bird_revoke_share($1)", [id]);
    }
    await assert.rejects(
      as(owner, "select bird_publish($1)", [{ ...story, style: "Other" }]),
      /Invalid recap/,
    );
    const summary = {
      key: "cover",
      layout: "summary",
      title: "My year",
      figure: "25",
      detail: "species",
      stats: [{ label: "days", value: "7" }],
    };
    const v2 = {
      version: 2,
      year: 2026,
      style: "Watercolour",
      cards: [summary],
    };
    const [published] = await as(owner, "select bird_publish($1) id", [v2]);
    assert.deepEqual(
      (await as(null, "select bird_read_share($1) story", [published.id]))[0]
        .story,
      v2,
    );
    for (const bad of [
      { notes: "PRIVATE" },
      { id: "S111" },
      { days: [[1]] },
      { stats: [{ label: "x", value: "2", note: "private" }] },
      { localPhoto: "blob:private" },
      { layout: "unknown" },
    ]) {
      await assert.rejects(
        as(owner, "select bird_publish($1)", [
          { ...v2, cards: [{ ...summary, ...bad }] },
        ]),
      );
    }
    await as(owner, "select bird_revoke_share($1)", [published.id]);
    const [{ token }] = await as(owner, "select bird_publish($1) token", [
      story,
    ]);
    assert.deepEqual(
      (await as(null, "select bird_read_share($1) story", [token]))[0].story,
      story,
    );
    await assert.rejects(
      as(null, "select * from bird_private.shares"),
      /permission denied/,
    );
    await assert.rejects(
      as(null, "select bird_list_shares()"),
      /permission denied/,
    );
    await assert.rejects(
      as(owner, "select bird_publish($1)", [{ ...story, coordinates: [1, 2] }]),
      /Invalid recap/,
    );
    await assert.rejects(
      as(null, "select * from bird_share_summary()"),
      /permission denied/,
    );
    assert.deepEqual(await as(other, "select * from bird_share_summary()"), []);
    const [shareInfo] = await as(owner, "select * from bird_share_summary()");
    assert.equal(shareInfo.card_count, story.cards.length);
    assert.equal(shareInfo.id, token);
    assert.ok(shareInfo.created_at);
    await as(other, "select bird_revoke_share($1)", [token]);
    assert.equal(
      (await as(owner, "select * from bird_list_shares()")).length,
      1,
    );
    await as(owner, "select bird_revoke_share($1)", [token]);
    assert.equal(
      (await as(null, "select bird_read_share($1) story", [token]))[0].story,
      null,
    );
    // The release check can exercise the production backup utilities against this isolated cluster.
    if (process.env.PG_BACKUP_BIN) {
      const env = {
        ...process.env,
        PGHOST: "127.0.0.1",
        PGPORT: String(port),
        PGUSER: "postgres",
        PGPASSWORD: password,
      };
      const archive = join(dir, "verify.dump");
      execFileSync(
        join(process.env.PG_BACKUP_BIN, "pg_dump"),
        ["-Fc", "-f", archive, "postgres"],
        { env },
      );
      await db.query("create database restored_bird");
      execFileSync(
        join(process.env.PG_BACKUP_BIN, "pg_restore"),
        ["--exit-on-error", "-d", "restored_bird", archive],
        { env },
      );
      const restored = new pg.Client({
        host: "127.0.0.1",
        port,
        user: "postgres",
        password,
        database: "restored_bird",
      });
      await restored.connect();
      try {
        const {
          rows: [active],
        } = await restored.query(
          "select id,object_path,source_hash from bird_imports where status='active' and owner_id=$1",
          [owner],
        );
        assert.equal(active.id, a);
        assert.equal(active.source_hash, browser.data.manifest.hash);
        const snapshot = objects.get("bird-snapshots/" + active.object_path)!;
        assert.deepEqual(
          JSON.parse(
            gunzipSync(Buffer.from(await snapshot.arrayBuffer())).toString(),
          ),
          browser.data,
        );
        assert.equal(
          (await restored.query("select bird_read_share($1) as story", [token]))
            .rows[0].story,
          null,
        );
      } finally {
        await restored.end();
      }
    }
    const exportData = (await as(owner, "select bird_export_account() data"))[0]
      .data;
    assert.equal(exportData.accountId, owner);
    assert(
      exportData.imports.some((j: { snapshot: string | null }) => j.snapshot),
    );
    assert.deepEqual(
      (await as(other, "select bird_export_account() data"))[0].data.imports,
      [],
    );
    await as(owner, "select bird_delete_account()");
    await as(owner, "select bird_delete_account()");
    await assert.rejects(
      as(owner, "select bird_import('begin')"),
      /deletion is in progress/,
    );
    assert.equal((await as(owner, "select * from bird_imports")).length, 0);
    const admin = {
      ...client,
      auth: {
        admin: {
          deleteUser: async (id: string) => {
            assert.equal(id, owner);
            await pool.query("delete from auth.users where id=$1", [id]);
            return { error: null };
          },
        },
      },
    } as unknown as SupabaseClient;
    assert.equal(await deletePendingAccount(pool, admin), true);
    assert.equal(await deletePendingAccount(pool, admin), false);
    assert.equal(
      (await pool.query("select id from auth.users")).rows[0].id,
      other,
    );
    assert.equal(
      (
        await pool.query(
          "select name from storage.objects where split_part(name,'/',1)=$1",
          [owner],
        )
      ).rowCount,
      0,
    );
  } finally {
    await db?.end();
    await Promise.all(disconnected);
    await cluster.stop().catch(() => {});
    await rm(dir, { recursive: true, force: true });
  }
});

test("free capacity readings retain zero, suppress unknown or changed allowances, and cap extra worker lanes", async () => {
  const { limits, lanes } = await import("../apps/worker/capacity.ts");
  assert.deepEqual(
    limits({
      emails: {
        daily: { used: 0, limit: 100 },
        monthly: { used: 2999, limit: 3000 },
      },
    }),
    [0, 2999],
  );
  assert.deepEqual(limits({ emails: { daily: { used: 0, limit: 1000 } } }), [
    null,
    null,
  ]);
  assert.deepEqual(
    [lanes(0), lanes(3), lanes(80), lanes(80, 99), lanes(80, NaN)],
    [1, 2, 2, 3, 1],
  );
});
