// Disposable local Supabase and Mailpit only. Never send mail to real people.
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
const {
  SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
  MAILPIT_URL: inbox,
  ACCOUNT_TEST_URL: site,
  DATABASE_URL: db,
} = process.env;
const check = (b, name) => {
  if (!b) throw Error(name);
};
check(
  url === "http://127.0.0.1:54321" &&
    inbox === "http://127.0.0.1:54324" &&
    site === "http://127.0.0.1:4173" &&
    new URL(db).host === "127.0.0.1:54322",
  "local only",
);
await mkdir("test-results/account-load", { recursive: true });
const pool = new pg.Pool({ connectionString: db });
const client = () =>
  createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
const n = Number(process.argv[2] || 20);
check(Number.isInteger(n) && n > 0 && n <= 25, "small local group");
const run = randomUUID().slice(0, 8),
  users = Array.from({ length: n }, (_, i) => ({
    i,
    mail: "flock-" + run + "-" + i + "@example.test",
    c: client(),
  })),
  result = { n, stages: [] };
const started = Date.now();
const ok = ({ data, error }) => {
  if (error)
    throw Error(
      (error.code || error.status || "error") +
        " " +
        error.message.slice(0, 95),
    );
  return data;
};
const rpc = async (a, name, args) => ok(await a.c.rpc("bird_" + name, args));
const anon = { c: client() };
async function stage(name, fn, group = users) {
  const times = [],
    errors = {};
  await Promise.all(
    group.map(async (a) => {
      let start = performance.now();
      try {
        await fn(a);
        times.push(Math.round(performance.now() - start));
      } catch (e) {
        let msg = e.message
          .replace(/https?:\S+|[A-Za-z0-9_-]{18,}|\S+@\S+/g, "…")
          .slice(0, 130);
        errors[msg] = (errors[msg] || 0) + 1;
      }
    }),
  );
  times.sort((a, b) => a - b);
  const rec = {
    name,
    attempted: group.length,
    passed: times.length,
    median: times[Math.ceil(times.length / 2) - 1],
    p95: times[Math.ceil(times.length * 0.95) - 1],
    max: times.at(-1),
    errors,
  };
  if (times.length !== n) process.exitCode = 1;
  result.stages.push(rec);
  console.log(JSON.stringify(rec));
  await writeFile(
    "test-results/account-load/load-" + run + ".json",
    JSON.stringify(result, null, 2),
  );
}
async function login(a) {
  ok(
    await a.c.auth.signInWithOtp({
      email: a.mail,
      options: { emailRedirectTo: site + "/" },
    }),
  );
  let msg;
  for (let i = 0; i < 35; i++) {
    let r = await (
      await fetch(
        inbox + "/api/v1/search?query=" + encodeURIComponent("to:" + a.mail),
      )
    ).json();
    msg = r.messages.find((x) => x.ID !== a.last);
    if (msg) break;
    await delay(150);
  }
  check(msg, "test mail missing");
  a.last = msg.ID;
  let html = (await (await fetch(inbox + "/api/v1/message/" + msg.ID)).json())
    .HTML;
  const href = html.match(/href="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
  check(href && new URL(href).origin === url, "unexpected email destination");
  const res = await fetch(href, { redirect: "manual" }),
    dest = new URL(res.headers.get("location"));
  check(dest.origin === site, "wrong callback");
  let hash = new URLSearchParams(dest.hash.slice(1));
  check(hash.has("access_token"), hash.get("error_code") || "no session");
  const { user } = ok(
    await a.c.auth.setSession({
      access_token: hash.get("access_token"),
      refresh_token: hash.get("refresh_token"),
    }),
  );
  check(user.email === a.mail && (!a.id || a.id === user.id), "wrong identity");
  a.id = user.id;
  a.in = true;
}
const jobs = async (a) =>
  ok(
    await a.c
      .from("bird_imports")
      .select("id,status,preview,object_path")
      .order("created_at", { ascending: false }),
  );
async function upload(a, file) {
  const job = await rpc(a, "import", { action: "begin" });
  ok(
    await a.c.storage
      .from("bird-imports")
      .upload(a.id + "/" + job, file, {
        contentType: "application/octet-stream",
      }),
  );
  await rpc(a, "import", { action: "queue", job });
  for (let i = 0; i < 100; i++) {
    const j = (await jobs(a)).find((j) => j.id === job);
    check(j && j.status !== "failed", "worker rejected file");
    if (j.status === "preview") {
      const id = await rpc(a, "import", { action: "activate", job });
      return id;
    }
    await delay(400);
  }
  throw Error("queue timeout");
}
const f1 = await readFile("tests/fixtures/MyEBirdData.zip"),
  f2 = await readFile("tests/fixtures/replacement.csv");
await stage("Create and follow email link", login);
const created = users.filter((a) => a.in);
if (!created.length) {
  await pool.end();
  process.exit(1);
}
await stage(
  "Empty account",
  async (a) => {
    check(
      !(await jobs(a)).length && !(await rpc(a, "share_summary")).length,
      "nonempty",
    );
  },
  created,
);
await stage(
  "Settings save and concurrent edit",
  async (a) => {
    const save = (k) =>
      a.c.rpc("bird_save_settings", {
        expected: 1,
        settings: { preferences: { target: 1000 + a.i, copy: k } },
      });
    await rpc(a, "save_settings", {
      expected: 0,
      settings: { preferences: { target: a.i } },
    });
    const r = await Promise.all([save(1), save(2)]);
    check(
      r.filter((x) => x.data === 2).length === 1 &&
        r.filter((x) => x.error?.message.includes("Settings changed"))
          .length === 1,
      "conflict handling",
    );
  },
  created,
);
await stage(
  "Private upload, process and activate",
  async (a) => {
    a.active = await upload(a, f1);
    check(a.active, "activation");
  },
  created,
);
await stage(
  "Replacement and restore",
  async (a) => {
    let newer = await upload(a, f2);
    check(newer !== a.active, "replacement");
    await rpc(a, "import", { action: "restore", job: a.active });
    check(
      (await jobs(a)).find((j) => j.status === "active")?.id === a.active,
      "restore",
    );
  },
  created,
);
const story = {
  version: 2,
  style: "Field Journal",
  year: 2026,
  cards: [
    {
      key: "cover",
      layout: "summary",
      title: "My year in birds",
      detail: "species",
      figure: "4",
    },
  ],
};
await stage(
  "Publish and read selected recap",
  async (a) => {
    a.token = await rpc(a, "publish", { story });
    const shares = await rpc(a, "share_summary");
    check(
      shares.length === 1 &&
        shares[0].id === a.token &&
        shares[0].card_count === 1,
      "owner share summary",
    );
    check(
      (await rpc(anon, "read_share", { token: a.token }))?.cards?.[0]
        ?.figure === "4",
      "public copy",
    );
  },
  created,
);
await stage(
  "Export and verify own journal",
  async (a) => {
    const e = await rpc(a, "export_account");
    check(
      e.accountId === a.id &&
        e.settings.preferences.target === 1000 + a.i &&
        e.shares.length === 1 &&
        e.shares[0].id === a.token &&
        e.imports.length === 2,
      "incorrect manifest",
    );
    const j = e.imports.find((x) => x.status === "active");
    check(
      j.id === a.active && j.snapshot.startsWith(a.id + "/"),
      "matching snapshot",
    );
    const blob = ok(
      await a.c.storage.from("bird-snapshots").download(j.snapshot),
    );
    check(
      JSON.parse(gunzipSync(Buffer.from(await blob.arrayBuffer()))).lists
        .length === 5,
      "dataset",
    );
  },
  created,
);
await stage(
  "Revoke published link",
  async (a) => {
    await rpc(a, "revoke_share", { token: a.token });
    check(
      (await rpc(anon, "read_share", { token: a.token })) === null,
      "link still available",
    );
  },
  created,
);
await stage(
  "Sign out",
  async (a) => {
    ok(await a.c.auth.signOut());
    check(!ok(await a.c.auth.getSession()).session, "session remains");
    a.c = client();
    a.in = false;
  },
  created,
);
await delay(Math.max(0, 65000 - (Date.now() - started)));
await stage(
  "Returning sign-in and reload",
  async (a) => {
    await login(a);
    const e = await rpc(a, "export_account");
    check(
      e.settings.preferences.target === 1000 + a.i &&
        e.imports.find((x) => x.status === "active")?.id === a.active &&
        e.shares.length === 0,
      "lost state",
    );
  },
  created,
);
const returned = created.filter((a) => a.in);
await stage(
  "Delete and check immediate revocation",
  async (a) => {
    a.token = await rpc(a, "publish", { story });
    await rpc(a, "delete_account");
    check(
      (await rpc(anon, "read_share", { token: a.token })) === null,
      "still public",
    );
  },
  returned,
);
await stage(
  "Verify worker removed identity and files",
  async (a) => {
    for (let j = 0; j < 85; j++) {
      let left = await pool.query(
        "select exists(select 1 from auth.users where id=$1::uuid) or exists(select 1 from storage.objects where split_part(name,'/',1)=$1::text) or exists(select 1 from public.bird_imports where owner_id=$1::uuid) or exists(select 1 from public.bird_settings where owner_id=$1::uuid) or exists(select 1 from bird_private.shares where owner_id=$1::uuid) as remain",
        [a.id],
      );
      if (!left.rows[0].remain) return;
      await delay(300);
    }
    throw Error("still pending after 25s");
  },
  returned,
);
await pool.end();
