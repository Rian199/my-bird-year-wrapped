// Integration test for an isolated local stack. Run before starting the worker.
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import sharp from "sharp";
import { cleanup, deletePendingAccount } from "../../apps/worker/index.ts";
import { randomUUID } from "node:crypto";
import { makeHandler } from "../../supabase/functions/bird-photos/handler.js";
import lookup from "../../packages/taxonomy/lookup.json" with { type: "json" };
const {
  SUPABASE_URL: url,
  SUPABASE_SECRET_KEY: key,
  DATABASE_URL: dbURL,
} = process.env;
for (const address of [url, dbURL])
  assert.ok(["127.0.0.1", "localhost"].includes(new URL(address).hostname));
const db = new pg.Client({ connectionString: dbURL });
await db.connect();
const client = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const species = new Map(
  lookup.entries
    .filter((row) => row[2] === "species")
    .map((row) => [row[3], row[1]]),
);
const releaseKey = randomUUID(),
  handler = makeHandler({ url, key, species, releaseKey });
const saved = [],
  settings = (await db.query("select * from bird_private.photo_budget"))
    .rows[0];
async function login() {
  const email = randomUUID() + "@example.test",
    password = randomUUID();
  const user = await client.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (user.error) throw user.error;
  saved.push(user.data.user.id);
  const session = await createClient(
    url,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  ).auth.signInWithPassword({ email, password });
  if (session.error) throw session.error;
  return session.data.session.access_token;
}
const file = new Blob(
  [
    await sharp("public/art/photographs/todiramphus-sanctus.webp")
      .resize(200)
      .webp()
      .toBuffer(),
  ],
  { type: "image/webp" },
);
const bird = { species: "avibase-D3BC0A03", kind: "private" };
async function call(token, op, arg = {}, image = file) {
  const headers =
    token === releaseKey
      ? { "x-photo-release": token }
      : { authorization: "Bearer " + token };
  let body = JSON.stringify({ op, arg });
  if (op === "upload") {
    const f = new FormData();
    f.set("data", body);
    f.set("file", image);
    f.set("thumb", file);
    body = f;
  }
  const res = await handler(
    new Request("http://localhost/", { method: "POST", headers, body }),
  );
  if (res.headers.get("Content-Type") === "image/webp")
    return (await res.blob()).size;
  const out = await res.json();
  if (!res.ok) throw Error(out.error);
  return out;
}
try {
  assert.equal(settings.rollout, "off", "Use a fresh test-only database");
  assert.equal(
    Number(
      (await db.query("select count(*) n from bird_private.account_deletions"))
        .rows[0].n,
    ),
    0,
  );
  const a = await login(),
    b = await login();
  await db.query("insert into bird_private.operators values($1)", [saved[1]]);
  await assert.rejects(call(a, "upload", bird), /paused/);
  await assert.rejects(call(a, "queue"));
  const cfg = { rollout: "open", submissions: true, external: 0, egress: 0 };
  await assert.rejects(call(a, "configure", cfg));
  await call(b, "configure", { ...cfg, rollout: "trial" });
  assert.equal((await call(a, "list")).canSave, false);
  assert.equal((await call(b, "list")).canSave, true);
  await call(b, "configure", cfg);
  await assert.rejects(call(a, "upload", { ...bird, species: "unknown" }));
  const metadata = new Blob([
    await sharp(await file.arrayBuffer())
      .withMetadata()
      .webp()
      .toBuffer(),
  ]);
  await assert.rejects(call(a, "upload", bird, metadata));
  await assert.rejects(call(a, "upload", bird, new Blob(["invalid"])));
  const uploads = await Promise.allSettled(
    Array.from({ length: 11 }, () => call(a, "upload", bird)),
  );
  const photos = uploads
    .filter((x) => x.status === "fulfilled")
    .map((x) => x.value);
  if (photos.length !== 10)
    throw (
      uploads.find((x) => x.status === "rejected")?.reason ??
      Error("Limit exceeded")
    );
  const { id } = photos[0];
  assert.equal(await call(a, "read", { id }), file.size);
  await assert.rejects(call(b, "read", { id }));
  await assert.rejects(call(releaseKey, "asset", { id }));
  const headers = {
    authorization: "Bearer " + a,
    apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
  const raw = await fetch(
    url +
      "/storage/v1/object/authenticated/bird-user-photos/" +
      saved[0] +
      "/" +
      id +
      ".webp",
    { headers },
  );
  assert(!raw.ok, "Even the owner must go through the photo endpoint");
  const direct = await fetch(url + "/rest/v1/rpc/bird_photo_task", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ op: "release", actor: null, sid: null, arg: {} }),
  });
  assert(!direct.ok, "The release function cannot be called with a user token");
  await assert.rejects(call(b, "remove", { id }));
  await assert.rejects(call(a, "release"));
  const link = {
    id,
    period: "2026",
    card: "cover",
    species: bird.species,
    framed: true,
  };
  await call(a, "link", link);
  const updated = await call(a, "upload", { ...bird, id });
  const list = await call(a, "list");
  assert.equal(list.links[0].photo_id, updated.id);
  assert.equal(list.items.length, 10);
  await assert.rejects(call(a, "read", { id }));
  await assert.rejects(call(a, "upload", { ...bird, kind: "bird" }));
  const submission = {
    ...bird,
    kind: "bird",
    credit: "Test Birder",
    consent: "mby-photo-v1",
  };
  await assert.rejects(call(a, "upload", { ...submission, kind: "feather" }));
  const first = await call(a, "upload", submission);
  const second = await call(a, "upload", {
    ...submission,
    kind: "feather",
    evidence: "Test evidence",
  });
  const third = await call(a, "upload", submission);
  await assert.rejects(call(a, "upload", submission), /three/);
  assert.equal((await call(b, "queue")).items.length, 3);
  await assert.rejects(call(a, "review", { id: first.id, state: "approved" }));
  await call(b, "review", {
    id: first.id,
    state: "question",
    message: "More details?",
  });
  await call(a, "reply", { id: first.id, message: "Details" });
  await call(b, "review", {
    id: second.id,
    state: "declined",
    message: "Example",
  });
  await call(a, "withdraw", { id: third.id });
  await call(b, "review", { id: first.id, state: "approved" });
  assert.equal((await call(releaseKey, "release")).length, 0);
  await call(b, "review", { id: first.id, state: "staged" });
  const entries = await call(releaseKey, "release");
  assert.equal(entries.length, 1);
  assert.equal(await call(releaseKey, "asset", { id: first.id }), file.size);
  await assert.rejects(call(releaseKey, "confirm", { entries: [] }));
  await call(releaseKey, "confirm", { entries });
  assert.equal((await call(b, "queue")).items[0].state, "published");
  await call(a, "withdraw", { id: first.id });
  assert.equal((await call(releaseKey, "release")).length, 0);
  await call(a, "remove", { id: updated.id });
  assert.equal((await call(a, "list")).links.length, 0);
  await cleanup(client, client);
  const contents = await client.storage
    .from("bird-contributions")
    .list(saved[0]);
  assert.equal(
    contents.data?.length,
    2,
    "Only the declined copy and its thumbnail remain during the grace period",
  );
  await call(b, "configure", { ...cfg, external: 800000000 });
  await assert.rejects(call(a, "upload", bird), /paused/);
  await db.query(
    "update bird_private.photo_budget set checked=now()-interval '8 days', other_bytes=0",
  );
  assert.equal((await call(a, "list")).canSave, false);
  await db.query(
    "insert into bird_private.account_deletions(owner_id) values($1)",
    [saved[0]],
  );
  await assert.rejects(call(a, "list"));
  assert(await deletePendingAccount(client, client));
  assert.equal((await client.auth.admin.getUserById(saved[0])).data.user, null);
  for (const bucket of ["bird-user-photos", "bird-contributions"])
    assert.equal(
      (await client.storage.from(bucket).list(saved[0])).data?.length,
      0,
    );
  console.log(
    "Passed private uploads, cross-account isolation, concurrent limits, approvals, archive inventory, withdrawal and deletion.",
  );
} finally {
  for (const id of saved) {
    for (const bucket of ["bird-user-photos", "bird-contributions"]) {
      const api = client.storage.from(bucket);
      const { data } = await api.list(id);
      if (data?.length) await api.remove(data.map((f) => id + "/" + f.name));
    }
    await client.auth.admin.deleteUser(id);
  }
  await db.query(
    "update bird_private.photo_budget set rollout=$1,submissions=$2,checked=$3,other_bytes=$4,other_egress=$5,delivered=$6",
    [
      settings.rollout,
      settings.submissions,
      settings.checked,
      settings.other_bytes,
      settings.other_egress,
      settings.delivered,
    ],
  );
  await db.end();
}
