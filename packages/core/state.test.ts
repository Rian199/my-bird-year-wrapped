import "fake-indexeddb/auto";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseFile } from "./import.ts";
import { changeLibrary, deviceLibrary, emptyLibrary, WEEK } from "./library.ts";
import { summarize, yearPeriod } from "./metrics.ts";
import { makeCards, shareStory, validRank } from "./stories.ts";
async function fixture(n: string) {
  const d = await parseFile(
    new Blob([
      new Uint8Array(
        await readFile(new URL("../../tests/fixtures/" + n, import.meta.url)),
      ),
    ]),
    n,
  );
  assert.equal(d.kind, "journal");
  return d.data;
}
test("atomic device swaps, retries, cancellation by abandoning preview, and seven-day undo", async () => {
  const a = await fixture("mixed.csv"),
    b = await fixture("replacement.csv"),
    scope = crypto.randomUUID();
  const first = await deviceLibrary(
    { type: "activate", data: a, base: null },
    scope,
  );
  assert.equal(
    (await deviceLibrary({ type: "activate", data: a, base: null }, scope))
      .revision,
    first.revision,
  );
  const results = await Promise.allSettled([
    deviceLibrary({ type: "activate", data: b, base: a.manifest.hash }, scope),
    deviceLibrary(
      {
        type: "activate",
        data: { ...a, manifest: { ...a.manifest, hash: "other" } },
        base: a.manifest.hash,
      },
      scope,
    ),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  const saved = await deviceLibrary(undefined, scope);
  assert.equal(saved.prior?.data.manifest.hash, a.manifest.hash);
  assert.throws(
    () =>
      changeLibrary(
        saved,
        { type: "restore", base: saved.active!.manifest.hash },
        Date.now() + WEEK + 1,
      ),
    /expired/,
  );
  assert.equal(
    (
      await deviceLibrary(
        { type: "restore", base: saved.active!.manifest.hash },
        scope,
      )
    ).active?.manifest.hash,
    a.manifest.hash,
  );
  assert.deepEqual(
    await deviceLibrary(undefined, crypto.randomUUID()),
    emptyLibrary(),
  );
});
test("recap ranks require a dated cited entry, and shared defaults exclude places and private fields", async () => {
  const data = await fixture("mixed.csv"),
    period = yearPeriod(2026),
    stats = summarize(data, period);
  const rank = {
    region: "Example district",
    year: 2026,
    asOf: "2026-03-01",
    position: 5,
    basis: "species" as const,
    source: "https://ebird.org/region/AU-WA",
  };
  assert(validRank(rank));
  assert(!validRank({ ...rank, source: "https://example.com" }));
  assert(!validRank({ ...rank, asOf: "2026-02-30" }));
  const cards = makeCards(stats, period, [
    rank,
    { ...rank, asOf: "2026-04-01", position: 9 },
  ]);
  const out = JSON.stringify(shareStory(cards, 2026, "Poster"));
  for (const secret of [
    "Example district",
    "Paperbark",
    "Banksia",
    "PRIVATE",
    "S9900",
    "latitude",
    "-31.9",
  ])
    assert(!out.includes(secret));
  const standing = cards.find((c) => c.key.startsWith("rank-"));
  assert.equal(standing?.figure, "#9");
  assert(cards.some((c) => c.key === "five"));
  assert(cards.some((c) => c.key === "minutes"));
  assert(!cards.some((c) => c.key === "recordings"));
});
