// Exercise only the local static server. No live host or redirects.
import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
const server = spawn(process.execPath, ["scripts/serve.mjs"], {
  env: { ...process.env, HOST: "127.0.0.1", PORT: "4697" },
});
try {
  await once(server.stdout, "data");
  const url = "http://127.0.0.1:4697";
  for (const n of [100, 500, 1000]) {
    const begin = performance.now();
    const samples = await Promise.all(
      Array.from({ length: n }, async () => {
        const t = performance.now(),
          res = await fetch(url, { redirect: "error" });
        assert.equal(res.status, 200);
        assert.match(await res.text(), /My Bird Year/);
        return Math.round(performance.now() - t);
      }),
    );
    samples.sort((a, b) => a - b);
    console.log(
      JSON.stringify({
        htmlRequests: n,
        p95ms: samples[Math.ceil(n * 0.95) - 1],
        elapsedMs: Math.round(performance.now() - begin),
      }),
    );
  }
} finally {
  server.kill();
}
