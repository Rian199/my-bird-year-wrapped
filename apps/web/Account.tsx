"use client";
import { useEffect, useState } from "react";
import {
  cloud,
  jobs,
  getSnapshot,
  rpc,
  exportAccount,
  type Job,
} from "./cloud";
import { download } from "./render";
import type { Dataset } from "../../packages/core/types.ts";
export default function Account({
  email,
  notify,
  load,
}: {
  email: string | null;
  notify: (s: string) => void;
  load: (data: Dataset, importedAt: number) => void;
}) {
  const [address, setAddress] = useState(""),
    [list, setList] = useState<Job[]>([]),
    [shares, setShares] = useState<{ id: string; year: string }[]>([]),
    [status, setStatus] = useState(""),
    [exporting, setExporting] = useState(false),
    [deleting, setDeleting] = useState(false);
  async function refresh() {
    setList(await jobs());
    setShares(await rpc("bird_list_shares"));
  }
  useEffect(() => {
    if (!email || !cloud) return;
    let live = true;
    const tick = () => {
      if (live)
        refresh().catch((e) => {
          if (live) setStatus(e.message);
        });
    };
    tick();
    const handle = setInterval(tick, 4000);
    return () => {
      live = false;
      clearInterval(handle);
    };
  }, [email]);
  async function run(action: () => Promise<void>) {
    try {
      await action();
    } catch (e) {
      setStatus((e as Error).message);
    }
  }
  if (!cloud)
    return (
      <>
        <h2>Your journal</h2>
        <p>
          Choose Keep on this device on the Overview page to save your journal
          in this browser. You can export and share recap images here.
        </p>
      </>
    );
  if (!email)
    return (
      <>
        <h2>Sign in or create an account</h2>
        <p>Use your email or Google to add your own photos to your cards.</p>
        <form
          className="editor"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              const { error } = await cloud!.auth.signInWithOtp({
                email: address,
                options: {
                  emailRedirectTo: location.origin + location.pathname,
                },
              });
              if (error) throw error;
              setStatus("Check your email for a sign-in link.");
            });
          }}
        >
          <label>
            Email
            <input
              type="email"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </label>
          <button className="primary">Email me a sign-in link</button>
        </form>
        <button
          onClick={() =>
            void run(async () => {
              const { error } = await cloud!.auth.signInWithOAuth({
                provider: "google",
                options: { redirectTo: location.origin + location.pathname },
              });
              if (error) throw error;
            })
          }
        >
          Continue with Google
        </button>
        <p role="status">{status}</p>
      </>
    );
  return (
    <>
      <h2>Your account</h2>
      <p>{email}</p>
      <button
        onClick={() =>
          void run(async () => {
            const { error } = await cloud!.auth.signOut();
            if (error) throw error;
            notify("Signed out.");
          })
        }
      >
        Sign out
      </button>
      <h3>Cloud imports</h3>
      {!list.length && (
        <p>No uploads yet. Select cloud validation when importing a journal.</p>
      )}
      {list
        .filter((j) => j.status !== "discarded")
        .map((j) => (
          <div className="account-job" key={j.id}>
            <b>{j.status === "preview" ? "Ready to use" : j.status}</b> ·{" "}
            {new Date(j.created_at).toLocaleDateString()}{" "}
            {j.preview && (
              <span>
                {" "}
                · {j.preview.checklists} checklists · {j.preview.species}{" "}
                species
              </span>
            )}
            {j.status === "preview" && j.preview?.changes && (
              <p>
                Checklists · {j.preview.changes.added} added ·{" "}
                {j.preview.changes.changed} changed ·{" "}
                {j.preview.changes.removed} removed
              </p>
            )}
            {j.error_message && <p>{j.error_message}</p>}
            <div className="actions">
              {["preview", "active", "previous"].includes(j.status) && (
                <button
                  onClick={() =>
                    void run(async () => {
                      let target = j;
                      const action =
                        j.status === "previous"
                          ? "restore"
                          : j.status === "preview"
                            ? "activate"
                            : null;
                      if (action) {
                        const id = await rpc<string>("bird_import", {
                          action,
                          job: j.id,
                        });
                        target = (await jobs()).find((n) => n.id === id)!;
                      }
                      load(
                        await getSnapshot(target),
                        Date.parse(target.created_at),
                      );
                    })
                  }
                >
                  {j.status === "previous"
                    ? "Restore previous journal"
                    : j.status === "preview"
                      ? "Use saved journal"
                      : "Open journal"}
                </button>
              )}
              {["preview", "uploading", "queued", "processing"].includes(
                j.status,
              ) && (
                <button
                  onClick={() =>
                    void run(async () => {
                      await rpc("bird_import", { action: "cancel", job: j.id });
                      await refresh();
                    })
                  }
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      <h3>Published recaps</h3>
      {shares.length === 0 && <p>No public links.</p>}
      {shares.map((s) => (
        <div className="list-row" key={s.id}>
          <a href={"?share=" + s.id}>{s.year} recap</a>
          <button
            onClick={() =>
              void run(async () => {
                await rpc("bird_revoke_share", { token: s.id });
                await refresh();
              })
            }
          >
            Revoke link
          </button>
        </div>
      ))}
      <h3>Account data</h3>
      <button
        disabled={exporting}
        onClick={() =>
          void run(async () => {
            setExporting(true);
            try {
              download(await exportAccount());
            } finally {
              setExporting(false);
            }
          })
        }
      >
        {exporting ? "Preparing download…" : "Download account data"}
      </button>
      <details>
        <summary>Delete account</summary>
        <p>
          This revokes your links and permanently deletes your account, journals
          and settings.
        </p>
        <button
          disabled={deleting}
          onClick={() =>
            void run(async () => {
              setDeleting(true);
              try {
                await rpc("bird_delete_account");
                await cloud!.auth.signOut({ scope: "local" });
                notify(
                  "Deletion requested. Your public links have been revoked.",
                );
              } finally {
                setDeleting(false);
              }
            })
          }
        >
          Confirm permanent deletion
        </button>
      </details>
      <p role="status">{status}</p>
    </>
  );
}
