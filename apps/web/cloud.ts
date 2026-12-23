import { createClient } from "@supabase/supabase-js";
import type { Dataset } from "../../packages/core/types.ts";
import type { Story } from "../../packages/core/stories.ts";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
// Capture only the outcome before the auth client consumes the callback.
function callbackState() {
  if (!url || !key || typeof window === "undefined") return null;
  const params = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  const error =
    params.get("error_code") ||
    query.get("error_code") ||
    params.get("error") ||
    query.get("error");
  if (error) {
    history.replaceState(null, "", location.pathname);
    return error === "otp_expired"
      ? "This link has expired or has already been used."
      : error === "access_denied"
        ? "Sign-in was cancelled. You can try again."
        : "We couldn’t complete sign-in. Request a new link.";
  }
  return params.has("access_token") ? "return" : null;
}
export const authReturn = callbackState();
const recoveryCallback =
  authReturn === "return" &&
  new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
export const cloud =
  url && key
    ? createClient(url, key, {
        auth: {
          detectSessionInUrl: (callback, params) => {
            if (!params.access_token) return false;
            // Supabase has already parsed the callback. Replace this history entry
            // before it opens a session, including when a link proves invalid.
            history.replaceState(history.state, "", callback.pathname);
            return true;
          },
        },
      })
    : null;
// Auth can finish processing the email before the journal mounts. Only the
// tab that opened the reset link should prompt, even when other tabs sync.
export let recoveryAccount: string | null = null;
if (cloud && recoveryCallback) {
  const { data } = cloud.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY" && session) {
      recoveryAccount = session.user.id;
      data.subscription.unsubscribe();
    }
  });
}
export async function rpc<T>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  if (!cloud) throw Error("Cloud accounts are unavailable on this host.");
  const { data, error } = await cloud.rpc(name, args);
  if (error) throw Error(error.message);
  return data as T;
}
export type Job = {
  id: string;
  status: string;
  object_path: string | null;
  created_at: string;
  expires_at: string | null;
  error_message: string | null;
  preview: {
    checklists: number;
    species: number;
    years: number[];
    changes?: { added: number; changed: number; removed: number };
  } | null;
};
export async function jobs() {
  if (!cloud) return [];
  const { data, error } = await cloud
    .from("bird_imports")
    .select("id,status,object_path,created_at,expires_at,error_message,preview")
    .in("status", [
      "active",
      "previous",
      "preview",
      "processing",
      "queued",
      "uploading",
      "failed",
    ])
    .order("created_at", { ascending: false })
    .limit(80);
  if (error) throw Error(error.message);
  const visible = (data ?? []) as Job[];
  if (visible.length < 80) return visible;
  const history = await cloud
    .from("bird_imports")
    .select("id,status,object_path,created_at,expires_at,error_message,preview")
    .in("status", ["active", "previous"]);
  if (history.error) throw Error(history.error.message);
  const found = new Set(visible.map((j) => j.id));
  return [
    ...visible,
    ...(history.data as Job[]).filter((j) => !found.has(j.id)),
  ];
}
export const accountLimit = 50_000_000;
export async function startCloudImport(
  file: File,
  progress: (percent: number) => void,
  manifest: Dataset["manifest"],
) {
  if (file.size > accountLimit)
    throw Error("Account uploads are limited to 50 MB.");
  if (!cloud) throw Error("Sign in first.");
  const { data, error } = await cloud.auth.getUser();
  if (error || !data.user) throw Error("Sign in first.");
  const current = await cloud
    .from("bird_imports")
    .select("source_hash,preview")
    .eq("status", "active")
    .eq("owner_id", data.user.id)
    .maybeSingle();
  const saved = current.data;
  if (
    manifest.hash &&
    saved?.source_hash === manifest.hash &&
    saved.preview?.manifest?.taxonomy === manifest.taxonomy &&
    saved.preview?.manifest?.version === manifest.version
  )
    return null;
  const id = await rpc<string>("bird_import", { action: "begin" });
  try {
    if (file.size > 6 * 1024 * 1024) {
      const client = cloud;
      const { Upload } = await import("tus-js-client");
      const endpoint = new URL("/storage/v1/upload/resumable", url);
      if (endpoint.hostname.endsWith(".supabase.co"))
        endpoint.hostname = endpoint.hostname.replace(
          ".supabase.co",
          ".storage.supabase.co",
        );
      await new Promise<void>((resolve, reject) => {
        const task = new Upload(file, {
          endpoint: endpoint.href,
          chunkSize: 6 * 1024 * 1024,
          retryDelays: [0, 1500, 3000, 6000, 12000, 24000],
          storeFingerprintForResuming: false,
          metadata: {
            bucketName: "bird-imports",
            objectName: data.user.id + "/" + id,
            contentType: "application/octet-stream",
          },
          onBeforeRequest: async (req) => {
            const session = (await client.auth.getSession()).data.session;
            if (
              !session ||
              session.user.id !== data.user.id ||
              new URL(req.getURL()).origin !== endpoint.origin
            )
              throw Error("Sign in again.");
            req.setHeader("Authorization", "Bearer " + session.access_token);
            req.setHeader("apikey", key!);
          },
          onProgress: (sent, total) =>
            progress(Math.floor((sent * 100) / total)),
          onError: reject,
          onSuccess: () => resolve(),
        });
        task.start();
      });
    } else {
      const { error: upload } = await cloud.storage
        .from("bird-imports")
        .upload(data.user.id + "/" + id, file, {
          contentType: "application/octet-stream",
        });
      if (upload) throw Error(upload.message);
    }
    await rpc("bird_import", { action: "queue", job: id });
    return id;
  } catch (e) {
    await rpc("bird_import", { action: "cancel", job: id }).catch(() => {});
    throw e;
  }
}
export async function getSnapshot(job: Job): Promise<Dataset> {
  if (!cloud || !job.object_path) throw Error("The journal is unavailable.");
  const { data, error } = await cloud.storage
    .from("bird-snapshots")
    .download(job.object_path);
  if (error) throw Error(error.message);
  return new Response(
    data.stream().pipeThrough(new DecompressionStream("gzip")),
  ).json();
}
export async function publish(story: Story) {
  const id = await rpc<string>("bird_publish", { story });
  return location.origin + location.pathname + "?share=" + id;
}

export async function exportAccount() {
  if (!cloud) throw Error("Sign in first.");
  const { data, error } = await cloud.auth.getUser();
  if (error || !data.user)
    throw Error("Sign in again to download your account.");
  const report = await rpc<{
    accountId: string;
    imports: { id: string; snapshot: string | null }[];
  }>("bird_export_account");
  if (!report || report.accountId !== data.user.id)
    throw Error("Account changed. Try again.");
  const { ZipWriter, BlobWriter, BlobReader, TextReader } =
    await import("@zip.js/zip.js");
  const zip = new ZipWriter(new BlobWriter("application/zip"), {
    useWebWorkers: false,
  });
  await zip.add(
    "account.json",
    new TextReader(
      JSON.stringify(
        {
          ...report,
          email: data.user.email,
          imports: report.imports.map(({ snapshot, ...job }) => ({
            ...job,
            snapshot: snapshot ? "datasets/" + job.id + ".json.gz" : null,
          })),
        },
        null,
        2,
      ),
    ),
  );
  if (process.env.NEXT_PUBLIC_CLOUD_PHOTOS === "true") {
    const { photoRequest, readPhoto } = await import("./photo-cloud");
    const library = await photoRequest<import("./photo-cloud").Library>(
      data.user.id,
      "list",
    );
    await zip.add(
      "photos.json",
      new TextReader(
        JSON.stringify({ items: library.items, links: library.links }, null, 2),
      ),
    );
    for (const p of library.items)
      if (!p.expired)
        await zip.add(
          "photos/" + p.id + ".webp",
          new BlobReader(await readPhoto(data.user.id, p.id)),
          { level: 0 },
        );
  }
  for (const job of report.imports) {
    if (!job.snapshot) continue;
    const result = await cloud.storage
      .from("bird-snapshots")
      .download(job.snapshot);
    if (result.error)
      throw Error("The journal changed during export. Download it again.");
    await zip.add(
      "datasets/" + job.id + ".json.gz",
      new BlobReader(result.data),
      { level: 0 },
    );
  }
  return new File([await zip.close()], "my-bird-year-account.zip", {
    type: "application/zip",
  });
}
