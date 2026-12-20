// Keep the archive and its reference data off the client. Publish only verified
// species portraits, with stable URLs suitable for offline canvas exports.
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import sharp from "sharp";
import lookup from "../packages/taxonomy/lookup.json" with { type: "json" };
import { resolveTaxon } from "../packages/taxonomy/index.ts";

const revision = "42b4c9fd9a8501d1e36f898929f3f932fdfa83cc";
const registry = "packages/core/bird-album.json";
const target = "public/album";
const marker = join(target, "release.txt");
const fingerprint = createHash("sha256")
  .update(await readFile(import.meta.filename))
  .update(await readFile(registry).catch(() => ""))
  .update(JSON.stringify(lookup))
  .digest("hex");
const existing = await readFile(registry, "utf8").catch(() => "");
const manifest = existing && JSON.parse(existing);
const cached = new Set(await readdir(target).catch(() => []));
if (
  !process.argv[2] &&
  existing &&
  (await readFile(marker, "utf8").catch(() => "")) === fingerprint &&
  manifest.ids.every((id) => cached.has(id + ".webp"))
) {
  console.log("Bird Album ready", manifest.ids.length);
  process.exit(0);
}

async function download(dir) {
  const response = await fetch(
    "https://codeload.github.com/alchaincyf/huashu-bird-sticker/tar.gz/" +
      revision,
  );
  if (!response.ok) throw Error("Bird Album archive HTTP " + response.status);
  const tar = spawn(
    "tar",
    [
      "-xzf",
      "-",
      "--strip-components=1",
      "-C",
      dir,
      ...(process.platform === "darwin" ? [] : ["--wildcards"]),
      "*/stickers/*.webp",
      "*/data/species.json",
      "*/data/stickers.json",
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  await Promise.all([
    pipeline(response.body, tar.stdin),
    new Promise((resolve, reject) => {
      tar.once("error", reject);
      tar.once("close", (code) =>
        code === 0 ? resolve() : reject(Error("Bird Album extraction failed")),
      );
    }),
  ]);
}
const source =
  process.argv[2] || (await mkdtemp(join(tmpdir(), "bird-album-")));
try {
  if (!process.argv[2]) await download(source);
  const readData = async (name) =>
    JSON.parse(await readFile(join(source, "data", name + ".json"), "utf8"));
  const birds = new Map();
  for (const bird of (await readData("species")).species) {
    const key = bird.ids.avibase;
    if (key) birds.set(key, birds.has(key) ? null : bird);
  }
  const pages = new Map(
    (await readData("stickers")).stickers.map((b) => [b.id, b.page]),
  );
  const assets = new Map(),
    exceptions = {};
  for (const [sci, name, category, key] of lookup.entries) {
    const bird = birds.get(key);
    if (
      category !== "species" ||
      bird?.scientificName !== sci ||
      resolveTaxon("", name).key !== key
    )
      continue;
    const { file, license, meetsQualityBar } = bird.sticker;
    if (
      !/^avibase-[A-F0-9]{8}$/.test(key) ||
      license !== "CC-BY-4.0" ||
      !meetsQualityBar ||
      !/^stickers\/[a-z]+\/[a-z]+\/[a-z]+_[a-z-]+\.webp$/i.test(file) ||
      !file.endsWith("/" + sci.replace(" ", "_") + ".webp")
    )
      throw Error("Unexpected Bird Album entry " + sci);
    const id = key.slice(8);
    assets.set(id, join(source, file));
    const slug =
      pages
        .get(bird.id)
        ?.match(/^https:\/\/birdalbum\.com\/birds\/([a-z0-9-]+)\/$/)?.[1] ??
      null;
    if (slug !== name.toLowerCase().replaceAll("'", "").replaceAll(" ", "-"))
      exceptions[id] = slug;
  }
  const ids = [...assets.keys()].sort();
  const index = JSON.stringify({ revision, ids, exceptions }) + "\n";
  if (process.argv.includes("--index")) {
    await writeFile(registry, index);
    console.log("Indexed", ids.length, "verified Bird Album species");
  } else {
    if (existing !== index)
      throw Error(
        "Bird Album registry mismatch. Review taxonomy and archive before regenerating.",
      );
    await rm(target, { recursive: true, force: true });
    await mkdir(target, { recursive: true });
    const work = assets.entries();
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (const [id, path] of work) {
          await sharp(path)
            .resize(640, 640, { fit: "inside", withoutEnlargement: true })
            .webp({ quality: 81, effort: 3 })
            .toFile(join(target, id + ".webp"));
        }
      }),
    );
    await writeFile(marker, fingerprint);
    console.log("Prepared", assets.size, "Bird Album portraits");
  }
} finally {
  if (!process.argv[2]) await rm(source, { recursive: true, force: true });
}
