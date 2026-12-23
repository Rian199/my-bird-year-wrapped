import sharp from "sharp";
import { build } from "esbuild";
import { mkdir } from "node:fs/promises";
await mkdir("public/runtime", { recursive: true });
// Keep the catalogue and downloadable PNG intact. The welcome illustration
// appears on every cold start, so ship a lossless WebP at the same resolution.
await sharp("public/art/illustrated/malurus-splendens.png")
  .webp({ lossless: true })
  .toFile("public/runtime/malurus-splendens.webp");
await build({
  entryPoints: ["apps/web/import-worker.ts"],
  outfile: "public/runtime/import-worker.js",
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  legalComments: "eof",
});

// The sample catalogue includes the generated fairywren portrait above.
await import("./living-journal.mjs");
