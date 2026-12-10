import { build } from "esbuild";
import { mkdir } from "node:fs/promises";
await mkdir("public/runtime", { recursive: true });
await build({
  entryPoints: ["apps/web/import-worker.ts"],
  outfile: "public/runtime/import-worker.js",
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  legalComments: "eof",
});
