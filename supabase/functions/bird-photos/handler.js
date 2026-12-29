// The gateway accepts account JWTs and a separate, release-only credential.
// All object keys are derived from a verified session and database rows.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info, x-photo-release",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const json = (body, status = 200) =>
  Response.json(body, { headers: cors, status });
function check(ok, message = "Invalid photo request.") {
  if (!ok) throw Error(message);
}
function field(value, max = 120) {
  check(typeof value === "string" && value.length <= max);
  return value.trim();
}
// Accept a single opaque lossy VP8 frame. Reject animation, extra chunks,
// EXIF, XMP, oversized dimensions and bytes after the end of the frame.
export function webp(bytes, max = 1800) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const str = (i) => String.fromCharCode(...bytes.subarray(i, i + 4));
  const problem = "Choose a still photo that can be saved as WebP.";
  check(
    bytes.length >= 30 &&
      str(0) === "RIFF" &&
      str(8) === "WEBP" &&
      str(12) === "VP8 " &&
      v.getUint32(4, true) + 8 === bytes.length,
    problem,
  );
  const n = v.getUint32(16, true);
  check(
    20 + n + (n % 2) === bytes.length &&
      !(bytes[20] & 1) &&
      bytes[23] === 157 &&
      bytes[24] === 1 &&
      bytes[25] === 42,
    problem,
  );
  const width = v.getUint16(26, true) & 16383,
    height = v.getUint16(28, true) & 16383;
  check(width > 0 && height > 0 && width <= max && height <= max, problem);
  return { width, height };
}
export function makeHandler({
  url,
  key,
  releaseKey,
  releaseDigest = "",
  species,
  request = fetch,
}) {
  const admin = {
    apikey: key,
    ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}),
  };
  return async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return json({ error: "Use POST." }, 405);
    try {
      // The publishing environment can hold the only copy of the token.
      // In digest mode even the function configuration cannot issue releases.
      const supplied = req.headers.get("x-photo-release") ?? "";
      let publisher = false;
      if (supplied.length >= 32 && supplied.length <= 256) {
        if (releaseDigest) {
          const digest = await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(supplied),
          );
          publisher =
            Array.from(new Uint8Array(digest), (n) =>
              n.toString(16).padStart(2, "0"),
            ).join("") === releaseDigest;
        } else {
          publisher = supplied === releaseKey;
        }
      }
      let actor = null,
        sid = null;
      if (!publisher) {
        const auth = req.headers.get("authorization") || "";
        if (!auth.startsWith("Bearer "))
          return json({ error: "Sign in first." }, 401);
        const user = await request(url + "/auth/v1/user", {
          headers: { apikey: key, Authorization: auth },
        });
        if (!user.ok) return json({ error: "Sign in again." }, 401);
        actor = (await user.json()).id;
        sid = JSON.parse(
          atob(auth.split(".")[1].replaceAll("-", "+").replaceAll("_", "/")),
        ).session_id;
        check(actor && sid, "Sign in again.");
      }
      const call = async (op, arg) => {
        const r = await request(url + "/rest/v1/rpc/bird_photo_task", {
          method: "POST",
          headers: { ...admin, "Content-Type": "application/json" },
          body: JSON.stringify({ op, actor, sid, arg }),
        });
        const result = await r.json();
        if (!r.ok)
          throw Error(
            result.code === "P0001"
              ? result.message
              : "Photo service unavailable. Please try again.",
          );
        return result;
      };
      const input = req.body?.getReader();
      check(input);
      const parts = [];
      let size = 0;
      while (true) {
        const { value, done } = await input.read();
        if (done) break;
        size += value.length;
        check(size <= 1100000, "This photo is too large.");
        parts.push(value);
      }
      const body = new Response(new Blob(parts), {
        headers: { "Content-Type": req.headers.get("content-type") || "" },
      });
      const form = body.headers.get("content-type").startsWith("multipart/")
        ? await body.formData()
        : null;
      const { op, arg = {} } = form
        ? JSON.parse(String(form.get("data")))
        : await body.json();
      if (publisher) check(["release", "asset", "confirm"].includes(op));
      else
        check(
          [
            "list",
            "queue",
            "configure",
            "upload",
            "read",
            "link",
            "unlink",
            "remove",
            "withdraw",
            "review",
            "reply",
          ].includes(op),
        );
      if (op === "read" || op === "asset") {
        const thumb = arg.thumb === true;
        const r = await call(op, { id: arg.id, thumb });
        const path =
          (r.kind === "private" ? "bird-user-photos" : "bird-contributions") +
          "/" +
          r.owner +
          "/" +
          r.id +
          (thumb ? "-thumb" : "") +
          ".webp";
        const file = await request(
          url + "/storage/v1/object/authenticated/" + path,
          { headers: admin },
        );
        check(file.ok, "Photo unavailable. Try refreshing your library.");
        return new Response(file.body, {
          headers: { ...cors, "Content-Type": "image/webp" },
        });
      }
      if (op === "upload") {
        const file = form?.get("file"),
          thumb = form?.get("thumb");
        check(
          file?.size > 0 &&
            file.size <= 1000000 &&
            thumb?.size > 0 &&
            thumb.size <= 32000,
          "Choose a smaller photo.",
        );
        const pixels = webp(new Uint8Array(await file.arrayBuffer()));
        webp(new Uint8Array(await thumb.arrayBuffer()), 240);
        const label = species.get(arg.species);
        check(label, "Choose a recognised species.");
        const kind = arg.kind;
        check(["private", "bird", "feather"].includes(kind));
        const payload = {
          kind,
          label,
          species: arg.species,
          bytes: file.size,
          thumb: thumb.size,
          ...pixels,
        };
        if (kind === "private") {
          payload.id = arg.id || null;
        } else {
          const credit = field(arg.credit, 48),
            source_url = field(arg.source_url || "", 250),
            region = field(arg.region || "", 90),
            evidence = field(arg.evidence || "", 1000);
          check(
            credit && !/[\r\n]/.test(credit) && arg.consent === "mby-photo-v1",
            "Confirm your credit and permission.",
          );
          if (source_url) {
            const link = new URL(source_url);
            check(
              link.protocol === "https:" &&
                !link.username &&
                !link.password &&
                source_url.startsWith("https://"),
              "Use a public https link.",
            );
          }
          check(
            kind !== "feather" || evidence,
            "Explain how you identified this feather.",
          );
          Object.assign(payload, {
            credit,
            source_url,
            region,
            evidence,
            consent: arg.consent,
          });
        }
        const { id } = await call("reserve", payload);
        const path =
          url +
          "/storage/v1/object/" +
          (kind === "private" ? "bird-user-photos" : "bird-contributions") +
          "/" +
          actor +
          "/" +
          id;
        try {
          for (const [suffix, data] of [
            [".webp", file],
            ["-thumb.webp", thumb],
          ]) {
            const res = await request(path + suffix, {
              method: "POST",
              headers: {
                ...admin,
                "Content-Type": "image/webp",
                "x-upsert": "false",
              },
              body: data,
            });
            check(res.ok, "The photo could not be saved. Try again.");
          }
          return json(await call("finish", { id }));
        } catch (e) {
          await call("cancel", { id }).catch(() => {});
          throw e;
        }
      }
      if (op === "review" || op === "reply")
        arg.message = field(arg.message || "", 500);
      if (op === "link" || op === "unlink") {
        check(
          species.has(arg.species) &&
            field(arg.card, 200) &&
            field(arg.period, 150) &&
            (op === "unlink" || typeof arg.framed === "boolean"),
        );
      }
      if (op === "configure")
        check(
          ["external", "egress"].every(
            (k) => Number.isSafeInteger(arg[k]) && arg[k] >= 0,
          ) && typeof arg.submissions === "boolean",
        );
      return json(await call(op, arg));
    } catch (e) {
      return json(
        {
          error:
            e instanceof Error && /^[A-Z][^<>]{0,110}\.$/.test(e.message)
              ? e.message
              : "Unable to process the photo. Please try again.",
        },
        400,
      );
    }
  };
}
