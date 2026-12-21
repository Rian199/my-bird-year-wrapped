// Cloudflare Pages limits individual assets to 25 MiB. Keep the full
// corresponding source available from the immutable public Git commit.
import { readdir, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

const sha = process.env.CF_PAGES_COMMIT_SHA;
if (!sha || !/^[0-9a-f]{40}$/.test(sha))
  throw Error("Set CF_PAGES_COMMIT_SHA to the public commit being built.");
const repo = process.env.SOURCE_REPOSITORY || "Rian199/my-bird-year-wrapped";
if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(repo))
  throw Error("Use a GitHub owner/repository for SOURCE_REPOSITORY.");
const entries = await readdir("out", { recursive: true, withFileTypes: true });
const files = entries.filter((entry) => entry.isFile());
if (files.length + 1 > 20000)
  throw Error("Cloudflare Pages free file limit exceeded.");
await writeFile(
  "out/_headers",
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: DENY
/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
/album/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
/art/*
  Cache-Control: public, max-age=3600, stale-while-revalidate=86400
/runtime/*
  Cache-Control: no-cache
`,
);
const assetLimit = 25 * 1024 * 1024;
let largest = 0;
for (const file of files) {
  const name = join(file.parentPath, file.name);
  if (name === join("out", "source.tar.gz")) continue;
  const { size } = await stat(name);
  if (size > assetLimit)
    throw Error("Cloudflare Pages asset too large " + name);
  largest = Math.max(largest, size);
}
await writeFile(
  "out/_redirects",
  `/source.tar.gz https://github.com/${repo}/archive/${sha}.tar.gz 302\n`,
  { flag: "wx" },
);
await rm("out/source.tar.gz");
console.log(
  `Cloudflare Pages ready. ${files.length} files, largest ${largest} bytes.`,
);
