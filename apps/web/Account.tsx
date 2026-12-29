"use client";
import { JournalLink } from "./JournalLink";
import { cloudPhotos, photoPage } from "./photo-cloud";
import { useEffect, useState, useRef } from "react";
import {
  cloud,
  jobs,
  getSnapshot,
  rpc,
  exportAccount,
  type Job,
} from "./cloud";
import { download } from "./render";
import Operations from "./Operations";
import { SignIn } from "./SignIn";
import { authMessage, PasswordRequest } from "./Passwords";
import type { Dataset } from "../../packages/core/types.ts";

type Position = { ahead: number; seconds: number | null; online: boolean };
type Share = {
  id: string;
  year: string;
  created_at: string;
  card_count: number;
};
const date = (value: string) =>
  new Date(value).toLocaleString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const labels: Record<string, string> = {
  active: "Current journal",
  previous: "Previous journal",
  preview: "Ready to open",
  queued: "Waiting to process",
  processing: "Preparing your journal…",
  uploading: "Uploading…",
  failed: "Import failed",
};
const working = (job: Job) =>
  ["queued", "processing", "uploading"].includes(job.status);

export default function Account({
  email,
  notify,
  load,
  problem,
  saveGuest,
  hasGuest,
  returnGuest,
  upload,
  openHere,
}: {
  email: string | null;
  notify: (s: string) => void;
  load: (data: Dataset, importedAt: number) => void;
  problem: string;
  saveGuest?: () => Promise<boolean>;
  hasGuest: boolean;
  returnGuest?: () => void;
  upload: string;
  openHere?: () => Promise<void>;
}) {
  const [list, setList] = useState<Job[] | null>(null),
    [positions, setPositions] = useState<Record<string, Position>>({}),
    [shares, setShares] = useState<Share[]>([]),
    [status, setStatus] = useState(""),
    [failed, setFailed] = useState(false),
    [busy, setBusy] = useState(""),
    [refresh, setRefresh] = useState(0),
    [newEmail, setNewEmail] = useState("");
  const message = useRef<HTMLParagraphElement>(null);
  const reload = () => setRefresh((n) => n + 1);
  useEffect(() => {
    if (!email || !cloud) return;
    let live = true,
      timer: ReturnType<typeof setTimeout>;
    async function read(initial: boolean) {
      try {
        const [items, links] = await Promise.all([
          jobs(),
          initial ? rpc<Share[]>("bird_share_summary") : null,
        ]);
        if (!live) return;
        setFailed(false);
        setList(items);
        if (items.some((j) => j.status === "queued")) {
          const next = await rpc<Record<string, Position>>(
            "bird_queue_progress",
          ).catch(() => ({}));
          if (!live) return;
          setPositions(next);
        }
        if (links) setShares(links);
        if (items.some(working))
          timer = setTimeout(
            () => void read(false),
            document.hidden
              ? 30000
              : items.some((j) => j.status === "processing")
                ? 3000
                : 6000,
          );
      } catch {
        if (live) {
          setFailed(true);
          timer = setTimeout(() => void read(initial), 15000);
        }
      }
    }
    void read(true);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [email, refresh]);
  useEffect(() => {
    if (status) message.current?.focus();
  }, [status]);
  async function run(name: string, action: () => Promise<void>) {
    if (busy) return;
    setBusy(name);
    setStatus("");
    try {
      await action();
    } catch (e) {
      setStatus(
        name === "email"
          ? authMessage(e)
          : name === "open"
            ? "Couldn’t open this journal. Refresh the list and try again."
            : "Couldn’t complete that request. Check your connection and try again.",
      );
      if (name === "open") reload();
    } finally {
      setBusy("");
    }
  }
  if (!cloud)
    return (
      <>
        <p>
          Choose Keep on this device on Overview to save in this browser. On a
          shared computer, keep your journal open in this tab only.
        </p>
      </>
    );
  if (!email) return <SignIn {...{ problem, saveGuest, hasGuest }} />;
  const saveCopy = () =>
    void run("download", async () => download(await exportAccount()));
  return (
    <div className="account-panel">
      <p className="account-email">{email}</p>
      <Operations key={email} />
      {cloudPhotos && (
        <p>
          <a
            className="secondary"
            href={photoPage("library")}
            target="_blank"
            rel="noreferrer"
          >
            My photos
          </a>
          {" · "}
          <a href={photoPage("mine")} target="_blank" rel="noreferrer">
            My contributions
          </a>
        </p>
      )}
      {problem && <p role="alert">{problem}</p>}
      <p role="status" ref={message} tabIndex={-1}>
        {status}
      </p>
      {returnGuest && (
        <>
          <p>
            Your guest journal is still here. You can use your own photos
            without uploading the journal.
          </p>
          <button className="primary" onClick={returnGuest}>
            Return to guest journal
          </button>
        </>
      )}
      <div className="journal-heading">
        <h3>Private journals</h3>
        <button className="under" disabled={!!busy} onClick={reload}>
          Refresh list
        </button>
      </div>
      {failed ? (
        <p role="alert">
          We couldn’t refresh your account. Check your connection.
        </p>
      ) : !list ? (
        <p role="status">Loading your journals…</p>
      ) : !list.length ? (
        <p>No uploads yet. Choose “Save to my account” when importing.</p>
      ) : null}
      {[...(list ?? [])]
        .sort((a, b) => Number(b.id === upload) - Number(a.id === upload))
        .map((j) => {
          const place = positions[j.id];
          const expired =
            !!j.expires_at && Date.parse(j.expires_at) <= Date.now();
          return (
            <div className="account-job" key={j.id}>
              <b role="status">{expired ? "Expired" : labels[j.status]}</b>
              <time dateTime={j.created_at}>{date(j.created_at)}</time>
              {j.preview && (
                <p>
                  {j.preview.checklists} checklists · {j.preview.species}{" "}
                  species
                </p>
              )}
              {j.status === "queued" && place && (
                <p>
                  {place.ahead === 0
                    ? "Next in line."
                    : place.ahead + " ahead of you."}{" "}
                  {!place.online
                    ? "Processing is delayed. You can still use your file in this browser."
                    : place.seconds === null
                      ? ""
                      : place.seconds < 60
                        ? "Estimated time under a minute."
                        : "About " +
                          Math.ceil(place.seconds / 60) +
                          " minutes remaining."}
                </p>
              )}
              {openHere &&
                j.id === upload &&
                ["queued", "processing", "failed"].includes(j.status) && (
                  <>
                    <p>
                      Use a temporary copy now. Changes here stay in this tab.
                    </p>
                    <button
                      disabled={!!busy}
                      onClick={() => void run("open", openHere)}
                    >
                      Open in this browser
                    </button>
                  </>
                )}
              {j.status === "uploading" && (
                <p>
                  Keep the upload tab open. If you closed it, cancel this entry
                  and choose the file again.
                </p>
              )}
              {working(j) && j.status !== "uploading" && (
                <p>
                  You can close this window and return to My account.{" "}
                  {Date.now() - Date.parse(j.created_at) > 60000
                    ? "This is taking longer than usual. Your current journal is unchanged."
                    : ""}
                </p>
              )}
              {j.expires_at && !expired && (
                <p>
                  {j.status === "previous" ? "Restore by" : "Available until"}{" "}
                  <time dateTime={j.expires_at}>{date(j.expires_at)}</time>
                </p>
              )}
              {j.status === "preview" &&
                list?.some((item) => item.status === "active") &&
                j.preview?.changes && (
                  <p>
                    Checklists · {j.preview.changes.added} added ·{" "}
                    {j.preview.changes.changed} changed ·{" "}
                    {j.preview.changes.removed} removed
                  </p>
                )}
              {j.status === "failed" && (
                <p>
                  We couldn’t process this file. Your current journal is
                  unchanged. Try importing the original eBird export again.
                </p>
              )}
              <div className="actions">
                {!expired &&
                  ["preview", "active", "previous"].includes(j.status) && (
                    <button
                      className={j.status === "preview" ? "primary" : ""}
                      disabled={!!busy}
                      onClick={() =>
                        void run("open", async () => {
                          const action =
                            j.status === "previous"
                              ? "restore"
                              : j.status === "preview"
                                ? "activate"
                                : null;
                          let target: Job | undefined = j;
                          if (action) {
                            const id = await rpc<string>("bird_import", {
                              action,
                              job: j.id,
                            });
                            target = (await jobs()).find((n) => n.id === id);
                          }
                          if (!target) throw Error();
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
                {(working(j) ||
                  j.status === "preview" ||
                  j.status === "failed") && (
                  <button
                    disabled={!!busy}
                    onClick={() =>
                      void run("cancel", async () => {
                        await rpc("bird_import", {
                          action: "cancel",
                          job: j.id,
                        });
                        reload();
                      })
                    }
                  >
                    {j.status === "failed" ? "Dismiss" : "Cancel"}
                  </button>
                )}
              </div>
            </div>
          );
        })}

      <h3>Published recaps</h3>
      {list && !failed && !shares.length && <p>No public links.</p>}
      {shares.map((s) => (
        <div key={s.id} className="list-row">
          <JournalLink href={"?share=" + s.id}>
            {s.year} recap · {s.card_count}{" "}
            {s.card_count === 1 ? "card" : "cards"} · {date(s.created_at)}
          </JournalLink>
          <button
            disabled={!!busy}
            onClick={() =>
              void run("revoke", async () => {
                await rpc("bird_revoke_share", { token: s.id });
                reload();
              })
            }
          >
            Revoke link
          </button>
        </div>
      ))}
      <h3>Sign-in and data</h3>
      <p>Signing out leaves any guest journal saved in this browser.</p>
      <div className="actions">
        <button
          disabled={!!busy}
          onClick={() =>
            void run("logout", async () => {
              const { error } = await cloud!.auth.signOut({ scope: "local" });
              if (error) throw error;
              notify("Signed out on this browser.");
            })
          }
        >
          Sign out
        </button>
        <button
          disabled={!!busy}
          onClick={() =>
            void run("others", async () => {
              const { error } = await cloud!.auth.signOut({ scope: "others" });
              if (error) throw error;
              setStatus(
                "Other sessions will end when their current access expires.",
              );
            })
          }
        >
          Sign out other devices
        </button>
        <button disabled={!!busy} onClick={saveCopy}>
          {busy === "download"
            ? "Preparing download…"
            : "Download account data"}
        </button>
      </div>
      <PasswordRequest email={email} />
      <details>
        <summary>Change email</summary>
        <p>
          Keep access to both inboxes until the change is confirmed. If you’ve
          lost access, download your data first and contact your email provider.
        </p>
        <form
          className="editor"
          onSubmit={(e) => {
            e.preventDefault();
            void run("email", async () => {
              const { error } = await cloud!.auth.updateUser(
                { email: newEmail.trim() },
                { emailRedirectTo: location.origin + location.pathname },
              );
              if (error) throw error;
              setStatus(
                "Check both inboxes and follow the confirmation links to finish changing your email.",
              );
              setNewEmail("");
            });
          }}
        >
          <label>
            New email
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
            />
          </label>
          <button
            disabled={
              !!busy || newEmail.trim().toLowerCase() === email.toLowerCase()
            }
          >
            Send confirmation links
          </button>
        </form>
      </details>
      <details>
        <summary>Delete account</summary>
        <p>
          This immediately revokes public links and queues permanent deletion of
          your account, private journals and settings. Guest journals, local
          photos and downloaded files stay on this device.
          {cloudPhotos &&
            " Saved photos will be deleted. Contributions will be withdrawn from future releases. Existing downloads can remain."}
        </p>
        <div className="actions">
          <button disabled={!!busy} onClick={saveCopy}>
            Download a copy first
          </button>
          <button
            disabled={!!busy}
            onClick={() =>
              void run("delete", async () => {
                await rpc("bird_delete_account");
                notify(
                  "Deletion requested. Your public links have been revoked.",
                );
                const result = await cloud!.auth
                  .signOut({ scope: "local" })
                  .catch(() => ({ error: true }));
                if (result.error)
                  setStatus(
                    "Deletion requested. Sign out of this browser before leaving.",
                  );
              })
            }
          >
            Confirm permanent deletion
          </button>
        </div>
      </details>
    </div>
  );
}
