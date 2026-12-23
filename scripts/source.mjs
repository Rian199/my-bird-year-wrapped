import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
const paths = [
  "app",
  "apps",
  "packages",
  "scripts",
  "docs",
  "tests",
  "supabase/migrations",
 "supabase/functions/bird-photos/index.ts",
 "supabase/functions/bird-photos/handler.js",
 "supabase/functions/bird-photos/deno.json",
  "public/art",
  "public/sample",
  "public/demo",
  "public/design-review",
  "public/licenses",
  "public/guide",
  "public/reference",
  "design-qa.md",
  "README.md",
  "CONTRIBUTING.md",
  "LICENSE",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "playwright.config.ts",
  "next.config.mjs",
  "Dockerfile",
  "Dockerfile.worker",
  "compose.yaml",
  "railway.toml",
  "railway.worker.toml",
  ".dockerignore",
  ".env.example",
  ".gitignore",
  ".github/workflows",
  ".github/ISSUE_TEMPLATE",
  "supabase/config.toml",
];
for (const path of paths)
  if (!existsSync(path)) throw Error("Missing release source: " + path);
mkdirSync("public", { recursive: true });
const { status, error } = spawnSync(
  "tar",
  ["-czf", "public/source.tar.gz", "--", ...paths],
  { stdio: "inherit" },
);
if (error || status !== 0) throw error ?? Error("Source archive failed.");
