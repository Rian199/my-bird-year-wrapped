// The release credential can only read the approved batch and confirm publication.
import { mkdir, readFile, readdir, writeFile, stat } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";
import sharp from "sharp";
import lookup from "../packages/taxonomy/lookup.json" with { type: "json" };
import { webp } from "../supabase/functions/bird-photos/handler.js";

const {
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
  PHOTO_RELEASE_TOKEN: token,
  NEXT_PUBLIC_APP_URL: site,
} = process.env;
const mode = process.argv[2],
  folder = "public/community",
  manifest = "catalogue.json";
const taxonomy = new Map(
  lookup.entries.filter((r) => r[2] === "species").map((r) => [r[3], r[1]]),
);
function checkURL(address) {
  const u = new URL(address);
  assert(
    u.protocol === "https:" || ["127.0.0.1", "localhost"].includes(u.hostname),
    "HTTPS required",
  );
}
async function call(op, arg = {}) {
  checkURL(url);
  assert(key && token?.length >= 32, "Set the photo release credentials.");
  const response = await fetch(url + "/functions/v1/bird-photos", {
    method: "POST",
    redirect: "error",
    headers: {
      apikey: key,
      "x-photo-release": token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ op, arg }),
  });
  assert(
    response.ok,
    "Could not " +
      op +
      " photo batch. Check the release settings, consent and remaining budget.",
  );
  return op === "asset"
    ? Buffer.from(await response.arrayBuffer())
    : response.json();
}
async function bytes(root) {
  let total = 0;
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    total += entry.isDirectory() ? await bytes(path) : (await stat(path)).size;
  }
  return total;
}
function validate(entries) {
  assert(Array.isArray(entries));
  for (const p of entries) {
    assert.deepEqual(Object.keys(p).sort(), [
      "credit",
      "id",
      "kind",
      "label",
      "source_url",
      "species",
    ]);
    assert(/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(p.id));
    assert(
      p.label &&
        taxonomy.get(p.species) === p.label &&
        ["bird", "feather"].includes(p.kind),
      "Recheck species identity.",
    );
    assert(
      p.credit.trim() && p.credit.length <= 48 && !/[\r\n]/.test(p.credit),
    );
    assert(!p.source_url || new URL(p.source_url).protocol === "https:");
  }
}
if (mode === "prepare") {
  const entries = await call("release");
  validate(entries);
  await mkdir(folder, { recursive: true });
  assert.equal(
    (await readdir(folder)).length,
    0,
    "Build from a fresh checkout to exclude retired assets.",
  );
  for (const p of entries) {
    const data = await call("asset", { id: p.id });
    webp(data);
    const image = await sharp(data, {
      limitInputPixels: 1800 * 1800,
      failOn: "warning",
    })
      .rotate()
      .webp({ quality: 90 })
      .toBuffer();
    assert(image.length <= 1000000, "Image too large for publication.");
    await writeFile(join(folder, p.id + ".webp"), image, { flag: "wx" });
  }
  assert(
    (await bytes(folder)) <= 50000000,
    "Public photo batch exceeds 50 MB.",
  );
  const inventory = JSON.stringify(entries) + "\n";
  await writeFile(join(folder, manifest), inventory);
  await writeFile("packages/core/community.json", inventory);
  console.log("Prepared", entries.length, "credited community photos.");
} else if (mode === "size") {
  const size = await bytes("out");
  console.log("Static site bytes", size);
  assert(size < 900000000, "Site exceeds the 900 MB publication ceiling.");
} else if (mode === "check" || mode === "confirm") {
  const entries = JSON.parse(
    await readFile(join("out/community", manifest), "utf8"),
  );
  validate(entries);
  assert.deepEqual(
    await call("release"),
    entries,
    "Submissions changed. Build a new batch.",
  );
  if (mode === "confirm") {
    checkURL(site);
    const get = async (name) => {
      const res = await fetch(
        site.replace(/\/$/, "") +
          "/community/" +
          name +
          "?release=" +
          Date.now(),
        { cache: "no-store", redirect: "error" },
      );
      assert(
        res.ok,
        "Published photo unavailable. Retry verification after Pages updates.",
      );
      return Buffer.from(await res.arrayBuffer());
    };
    assert.deepEqual(JSON.parse((await get(manifest)).toString()), entries);
    for (const p of entries) {
      const file = p.id + ".webp";
      assert(
        (await get(file)).equals(await readFile(join("out/community", file))),
        "Published photo differs from the approved batch.",
      );
    }
    await call("confirm", { entries });
    console.log("Verified publication of", entries.length, "community photos.");
  }
} else throw Error("Choose prepare, size, check or confirm.");
