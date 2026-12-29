"use client";
import { sitePath } from "../../packages/core/app-address";
import { useEffect, useRef, useState } from "react";
import { UploadSimpleIcon } from "@phosphor-icons/react";
import { availableYears } from "../../packages/core/metrics.ts";

import type {
  CommunityImport,
  SightingsList,
} from "../../packages/core/types.ts";
import type { Change, Library } from "../../packages/core/library.ts";
import { checklistChanges } from "../../packages/core/changes.ts";
import { accountLimit, cloud, startCloudImport } from "./cloud";

// Reserve the actual screenshot shape before lazy loading. Otherwise the
// download help can move between pressing and releasing a tap.
const guideSizes = {
  "phone-sign-in": [732, 749],
  "request-button": [474, 142],
  "request-observations": [1050, 266],
  "import-phone": [358, 370],
  "import-computer": [753, 407],
} as const;

function GuideShot({
  image,
  label,
  alt,
  caption,
}: {
  image: keyof typeof guideSizes;
  label: string;
  alt: string;
  caption?: string;
}) {
  const url = sitePath("/guide/" + image + ".webp");
  const [width, height] = guideSizes[image];
  return (
    <figure className="guide-shot">
      <a
        href={url}
        style={{ width: `min(100%, ${width}px, ${(12 * width) / height}rem)` }}
        target="_blank"
        rel="noreferrer"
        aria-label={"Enlarge " + label + " screenshot (opens in a new tab)"}
      >
        <img loading="lazy" src={url} alt={alt} width={width} height={height} />
      </a>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
const downloadURL = "https://ebird.org/downloadMyData";

function FilePrompt() {
  return (
    <>
      <UploadSimpleIcon size={36} aria-hidden="true" />
      <b>Choose my sightings file</b>
      <span>eBird download (ZIP or CSV) · up to 100 MB</span>
    </>
  );
}

function ExportGuide({ onReady }: { onReady: () => void }) {
  const [guideDevice, setGuideDevice] = useState<"phone" | "computer">(
    "computer",
  );
  useEffect(() => {
    if (window.matchMedia("(max-width: 660px)").matches)
      setGuideDevice("phone");
  }, []);
  const [copyMessage, setCopyMessage] = useState("");
  const guide = useRef<HTMLDetailsElement>(null);
  const phone = guideDevice === "phone";
  const action = phone ? "Tap" : "Click";
  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(downloadURL);
      setCopyMessage("Address copied.");
    } catch {
      setCopyMessage(
        "Select the address above to copy it, or use the link to open eBird.",
      );
    }
  }
  return (
    <details className="export-guide" ref={guide}>
      <summary>Get my eBird or Merlin file</summary>
      <p>
        Both apps use the same Cornell Lab account. Request your file on eBird
        and you’ll get a download link by email. Keep this page open so you can
        bring the file back here.
      </p>
      <button
        type="button"
        className="link guide-skip"
        onClick={() => {
          if (guide.current) guide.current.open = false;
          onReady();
        }}
      >
        I already have my file
      </button>
      <div
        className="guide-devices"
        role="group"
        aria-label="Instructions for your device"
      >
        {(["computer", "phone"] as const).map((device) => (
          <button
            type="button"
            key={device}
            aria-pressed={device === guideDevice}
            onClick={() => setGuideDevice(device)}
          >
            {device === "phone" ? "Phone or tablet" : "Computer"}
          </button>
        ))}
      </div>
      <ol>
        <li>
          <strong>Open eBird in your browser</strong>
          <a
            className="guide-open"
            href={downloadURL}
            target="_blank"
            rel="noreferrer"
          >
            Open eBird’s download page&nbsp;<span aria-hidden="true">↗</span>
          </a>
          <div className="guide-address">
            <span>{downloadURL}</span>
            <button type="button" onClick={copyAddress}>
              Copy address
            </button>
            <span role="status">{copyMessage}</span>
          </div>
          <p>
            The link opens in a new tab. Sign in there with the account you use
            for eBird or Merlin.
          </p>
          <details className="export-help">
            <summary>Need help signing in?</summary>
            <p>
              Use your eBird or Merlin username and password. If you’ve
              forgotten them, use the help links below the sign-in button.
            </p>
            {phone && (
              <GuideShot
                image="phone-sign-in"
                label="Cornell sign-in"
                alt="Cornell sign-in screen with username and password fields and recovery links below Sign in"
              />
            )}
            <p>
              If you land on the eBird home page, {phone ? "tap" : "click"}{" "}
              <b>My eBird</b>,{" "}
              {phone && (
                <>
                  then <b>Manage</b>,{" "}
                </>
              )}
              then <b>Download My Data</b>.
            </p>
          </details>
        </li>
        <li>
          <strong>Request your own sightings</strong>
          <p>
            In Merlin, only birds you saved to your Life List are included.
            Sound ID suggestions alone don’t count.
          </p>
          <p>
            Find <b>My eBird Observations</b>. {action} the blue{" "}
            <b>Request My Observations</b> button.
          </p>
          <GuideShot
            image={phone ? "request-button" : "request-observations"}
            label="eBird request button"
            alt="Blue Request My Observations button under My eBird Observations"
            caption={action + " the picture to enlarge it."}
          />
          <details className="export-help">
            <summary>Seeing a sample or a research form?</summary>
            <p>
              That page offers records from many birders. Return to step 1 and
              open the personal download page. Choose <b>Download My Data</b>{" "}
              for your own sightings.
            </p>
          </details>
        </li>
        <li>
          <strong>Save the file from your email</strong>
          <p>
            Open your email on the same {phone ? "phone or tablet" : "computer"}
            . Look for <b>Your eBird data are now available for download</b>.
          </p>
          <p>
            {action} the download link in that email. If asked, choose{" "}
            <b>Download</b> or <b>Save</b>. Leave the file closed.
          </p>
          <details className="export-help">
            <summary>Still waiting for the email?</summary>
            <p>
              It may take a while. Check the inbox for the address you use with
              eBird or Merlin. Search for “eBird” and look in Junk or Spam too.
            </p>
          </details>
        </li>
        <li>
          <strong>Bring the file back here</strong>
          <p>
            Return to My Bird Year. {action} <b>Choose my sightings file</b>{" "}
            below. Look in <b>Downloads</b> for <b>MyEBirdData.zip</b>.{" "}
            {phone ? "Tap the file." : "Select it and click Open."}
          </p>
          <details className="export-help">
            <summary>Where is my download?</summary>
            {phone ? (
              <>
                <p>
                  <b>iPhone or iPad</b> · Open the Files app. Tap Browse, then
                  look for Downloads under iCloud Drive or On My iPhone or iPad.
                </p>
                <p>
                  <b>Android</b> · Open Files or My Files, then tap Downloads.
                  If you used Chrome, you can also tap the three dots and choose
                  Downloads.
                </p>
              </>
            ) : (
              <>
                <p>
                  <b>Windows</b> · Open File Explorer using the yellow folder
                  icon. Choose Downloads on the left.
                </p>
                <p>
                  <b>Mac</b> · Open Finder using the smiling face icon. Choose
                  Downloads on the left.
                </p>
              </>
            )}
            <p>
              Search for <b>MyEBirdData</b>. If your download opened as a
              folder, choose <b>MyEBirdData.csv</b> inside it.
            </p>
          </details>
          <p>
            Your journal opens automatically. {action} <b>View my recap</b> to
            see your illustrated cards.
          </p>
          <details className="export-help">
            <summary>Show me the buttons</summary>
            <div className="file-pick guide-picker" aria-hidden="true">
              <FilePrompt />
            </div>
            <GuideShot
              image={`import-${guideDevice}`}
              label="journal recap"
              alt="The View my recap button below the recap heading"
              caption="Your year and bird counts will appear here."
            />
          </details>
        </li>
      </ol>
    </details>
  );
}

export default function Imports({
  landing = false,
  library,
  apply,
  account,
  localOnly,
  uploaded,
  notify,
  onList,
  onClose,
}: {
  landing?: boolean;
  library: Library;
  apply: (c: Change) => Promise<void>;
  account: boolean;
  localOnly: boolean;
  uploaded: (id: string, openHere: () => Promise<void>) => void;
  notify: (s: string) => void;
  onList: (list: SightingsList) => void;
  onClose: () => void;
}) {
  const [pending, setPending] = useState<{
      result: Extract<CommunityImport, { kind: "journal" | "recording" }>;
      base: string | null;
      changes?: ReturnType<typeof checklistChanges>;
      upload: boolean;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [message, setMessage] = useState(""),
    [year, setYear] = useState(""),
    [progress, setProgress] = useState(0),
    [cloudSave, setCloudSave] = useState(false);
  const StepHeading = landing ? "h2" : "h3";
  const filePicker = useRef<HTMLInputElement>(null);
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  const actionPanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pending || message) actionPanel.current?.focus();
  }, [pending, message]);
  async function openFile(
    result: CommunityImport,
    source: File,
    base: string | null,
    upload = false,
  ) {
    setBusy(true);
    setMessage("");
    try {
      switch (result.kind) {
        case "sightings-list":
          if (!result.sightings.some((r) => r.date))
            throw new Error(
              "This list has no dated records for a yearly recap.",
            );
          onList(result);
          break;
        case "journal":
          if (account && upload) {
            setProgress(0);
            const id = await startCloudImport(
              source,
              setProgress,
              result.data.manifest,
            );
            if (!id) {
              setMessage(
                "This file already matches your saved journal. No upload needed.",
              );
              setPending(null);
              setFile(null);
              return;
            }
            uploaded(id, () =>
              apply({
                type: "activate",
                base,
                data: result.data,
                fileName: source.name,
              }),
            );
          } else {
            await apply({
              type: "activate",
              base,
              data: result.data,
              fileName: source.name,
            });
          }
          break;
        case "media":
          await apply({ type: "media", assets: result.assets });
          notify("Media added.");
          break;
        case "recording": {
          const r = result.recording,
            y = r.year ?? Number(year);
          if (!Number.isInteger(y) || y < 1800 || y > new Date().getFullYear())
            throw Error("Enter the recording year.");
          await apply({
            type: "recording",
            recording: {
              ...r,
              year: y,
              yearSource: r.yearSource ?? "assigned",
            },
          });
          notify("Recording duration added.");
        }
      }
      setPending(null);
      setFile(null);
      onClose();
    } catch (e) {
      setMessage(
        upload
          ? "Couldn’t finish the upload. You can open this file here now. Check My account before trying again."
          : (e as Error).message,
      );
    } finally {
      setBusy(false);
    }
  }
  function pick(f?: File) {
    worker.current?.terminate();
    setPending(null);
    setMessage("");
    setBusy(false);
    if (!f) return;
    const base = library.active?.manifest.hash ?? null;
    setFile(f);
    setYear("");
    setBusy(true);
    let w: Worker;
    try {
      w = new Worker(sitePath("/runtime/import-worker.js"), { type: "module" });
    } catch {
      setBusy(false);
      setMessage(
        "Your browser couldn’t open the file. Reload the page and try again.",
      );
      return;
    }
    worker.current = w;
    w.onmessage = (e) => {
      if (worker.current !== w) return;
      w.terminate();
      setBusy(false);
      if (e.data.error) {
        setMessage(e.data.error);
        return;
      }
      const result: CommunityImport = e.data.result;
      if (result.kind === "journal") {
        const changes = library.active
          ? checklistChanges(library.active, result.data)
          : undefined;
        const upload = account && cloudSave;
        if (upload && f.size > accountLimit) {
          setMessage(
            "You can save files up to 50 MB to your account. Open larger files up to 100 MB in this browser only.",
          );
          setPending({ result, base, changes, upload: false });
          return;
        }
        if (upload || changes?.removed || changes?.changed) {
          setPending({ result, base, changes, upload });
          return;
        }
      }
      if (result.kind === "recording" && result.recording.year === null) {
        setPending({ result, base, upload: false });
        return;
      }
      void openFile(result, f, base);
    };
    w.onerror = () => {
      if (worker.current !== w) return;
      setBusy(false);
      w.terminate();
      setMessage(
        "Couldn’t read the file. Check your connection, reload this page and try again.",
      );
    };
    w.postMessage({ file: f });
  }
  return (
    <div>
      {!landing && <h2>Import your records</h2>}
      <p className="sightings-intro">
        Use your eBird checklists or birds you’ve saved to your Merlin Life
        List. If you only use Merlin, sign in to eBird with your Merlin account
        to download your sightings.
      </p>
      <ExportGuide onReady={() => filePicker.current?.focus()} />
      {account && (
        <fieldset className="import-destination" disabled={busy}>
          <legend>Where should your journal go?</legend>
          {[false, true].map((value) => (
            <label className="check" key={String(value)}>
              <input
                type="radio"
                name="destination"
                checked={cloudSave === value}
                onChange={() => {
                  setCloudSave(value);
                  setPending(null);
                }}
              />
              {value ? "Save to my account" : "Use in this browser only"}
            </label>
          ))}
          <p>
            {cloudSave
              ? "We’ll upload your sightings file (up to 50 MB) without your photos. You can open your private journal, notes, settings and media details on your other devices."
              : "Your sightings file and new journal edits stay in this tab until you leave or sign out."}
          </p>
        </fieldset>
      )}
      <label className="file-pick">
        <FilePrompt />
        <input
          ref={filePicker}
          aria-label="Choose my sightings file"
          type="file"
          disabled={busy}
          accept=".csv,.zip"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {landing && !account && (
        <p className="local-file-note">
          It’s free. No sign-up needed. Your file stays on this device.
        </p>
      )}
      <details className="other-files">
        <summary>Other files</summary>
        {account && (
          <p>
            {localOnly
              ? "New media details stay with this local journal."
              : "Adding a file here saves its media details to your account. The photo or sound file stays on your device."}
          </p>
        )}
        <label>
          Macaulay Library spreadsheet (CSV) or Merlin sound recording (WAV)
          <input
            type="file"
            disabled={busy}
            accept=".csv,.wav"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </details>
      {busy && (
        <p role="status">
          {pending?.upload ? (
            <>
              Uploading your file… {progress > 0 ? progress + "%" : ""} Keep
              this tab open.
            </>
          ) : (
            "Reading your file…"
          )}
        </p>
      )}
      {(message || pending) && (
        <div className="import-action" ref={actionPanel} tabIndex={-1}>
          {message && (
            <p role="alert">
              {message}{" "}
              {!pending && !message.includes("already matches") && (
                <a href={downloadURL} target="_blank" rel="noreferrer">
                  Get the full eBird file
                </a>
              )}
            </p>
          )}
          {pending && file && (
            <>
              {pending.result.kind === "recording" ? (
                <>
                  <StepHeading>When did you make this recording?</StepHeading>
                  <label>
                    Recording year
                    <input
                      type="number"
                      min="1800"
                      max={new Date().getFullYear()}
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                    />
                  </label>
                </>
              ) : (
                <>
                  <StepHeading>
                    {pending.upload
                      ? "Upload to your account?"
                      : file.size > accountLimit && cloudSave
                        ? "Use in this browser only?"
                        : "Replace your current records?"}
                  </StepHeading>
                  <p>{file.name}</p>
                  {pending.upload && (
                    <p>
                      We’ll process your file and keep the journal privately in
                      your account. You choose when to open it. You can restore
                      the previous saved journal for seven days.
                    </p>
                  )}
                  {pending.changes && (
                    <p>
                      Checklists · {pending.changes.added} added ·{" "}
                      {pending.changes.changed} changed ·{" "}
                      {pending.changes.removed} removed
                    </p>
                  )}
                  {!pending.upload && pending.changes && (
                    <p>
                      {account ? (
                        "This replaces the records open in this browser. Keep your original file so you can reopen it."
                      ) : (
                        <>
                          To undo, open{" "}
                          <strong>{cloud ? "Sign in" : "Your journal"}</strong>{" "}
                          and choose <strong>Restore previous journal</strong>.
                          {cloud && " You don’t need to sign in."} Saved
                          journals can be restored for up to seven days.
                        </>
                      )}
                    </p>
                  )}
                </>
              )}
              <div className="actions">
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    void openFile(
                      pending.result,
                      file,
                      pending.base,
                      pending.upload,
                    )
                  }
                >
                  {pending.upload
                    ? "Upload to my account"
                    : pending.result.kind === "journal"
                      ? file.size > accountLimit && cloudSave
                        ? "Open in this browser"
                        : "Replace records"
                      : "Add to my journal"}
                </button>
                {pending.upload && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void openFile(pending.result, file, pending.base, false)
                    }
                  >
                    Open here without uploading
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => {
                    setPending(null);
                    setFile(null);
                    setMessage("");
                    filePicker.current?.focus();
                  }}
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function ImportDetails({ library }: { library: Library }) {
  const data = library.active;
  return (
    <>
      <h2>Import details</h2>
      {data && (
        <>
          <p>{library.fileName || "eBird observations"}</p>
          <p>These totals cover all years in your file.</p>
          <dl className="import-counts">
            {[
              ["Checklists", data.lists.length.toLocaleString()],
              ["Species", data.species.length.toLocaleString()],
              ["Years", availableYears(data).join(", ") || "Undated history"],
              ["Rows in file", data.manifest.sourceRows.toLocaleString()],
              ["Duplicate rows", data.report.duplicates],
              ["Unrecognised records", data.report.unresolved],
              ["Outside species totals", data.report.excluded],
              ["Undated checklists", data.report.undatedLists],
              ["Conflicting counts", data.report.conflictingCounts],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p>Bird classification · {data.manifest.taxonomy}</p>
        </>
      )}
      {!!library.media.length && (
        <p>
          {library.media.length.toLocaleString()} media files. Repeated
          catalogue numbers count once.
        </p>
      )}
      {!!library.recordings.length && (
        <details>
          <summary>Recordings ({library.recordings.length})</summary>
          {library.recordings.map((r) => (
            <p key={r.id}>
              {r.year} · {r.seconds.toFixed(1)} seconds ·{" "}
              {r.sampleRate.toLocaleString()} Hz
            </p>
          ))}
        </details>
      )}
    </>
  );
}
