import http from "node:http";
import { open, stat } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
const root = resolve("out");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".map": "application/json",
  ".json": "application/json",
  ".webp": "image/webp",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".gz": "application/gzip",
  ".mp4": "video/mp4",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml",
};
const server = http.createServer(async (req, res) => {
  let file;
  try {
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    const path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    let local = resolve(root, "." + path);
    if (local !== root && !local.startsWith(root + sep)) {
      res.writeHead(404).end();
      return;
    }
    if ((await stat(local)).isDirectory()) local = resolve(local, "index.html");
    file = await open(local);
    const s = await file.stat();
    const headers = {
      "Content-Type": types[extname(local)] ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY",
      "Cache-Control": path.includes("/_next/static/")
        ? "public,max-age=31536000,immutable"
        : "no-cache",
      "Accept-Ranges": "bytes",
    };
    let start = 0,
      end = s.size - 1,
      code = 200;
    if (req.headers.range) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
      if (!match || Number(match[1]) >= s.size) {
        await file.close();
        res.writeHead(416, { "Content-Range": "bytes */" + s.size }).end();
        return;
      }
      start = Number(match[1]);
      end = match[2] ? Math.min(Number(match[2]), end) : end;
      if (end < start) {
        await file.close();
        res.writeHead(416).end();
        return;
      }
      code = 206;
      headers["Content-Range"] = "bytes " + start + "-" + end + "/" + s.size;
    }
    headers["Content-Length"] = end - start + 1;
    res.writeHead(code, headers);
    if (req.method === "HEAD" || !s.size) {
      await file.close();
      res.end();
      return;
    }
    const stream = file.createReadStream({ start, end });
    stream.on("error", () => res.destroy());
    res.on("close", () => stream.destroy());
    stream.pipe(res);
  } catch {
    await file?.close().catch(() => {});
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
});
server.listen(
  Number(process.env.PORT ?? 4173),
  process.env.HOST ?? "0.0.0.0",
  () =>
    console.log("My Bird Year Wrapped serving on port", server.address().port),
);
