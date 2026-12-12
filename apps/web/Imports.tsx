"use client";
import { sitePath } from "../../packages/core/app-address";
import { useEffect, useMemo, useRef, useState } from "react";
import { UploadSimpleIcon } from "@phosphor-icons/react";
import { availableYears } from "../../packages/core/metrics.ts";
import { listSpecies } from "../../packages/core/sightings-list";
import type {
  CommunityImport,
  SightingsList,
} from "../../packages/core/types.ts";
import type { Change, Library } from "../../packages/core/library.ts";
import { checklistChanges } from "../../packages/core/changes.ts";
import { startCloudImport } from "./cloud";
function GuideShot({
  image,
  label,
  alt,
  caption,
}: {
  image: string;
  label: string;
  alt: string;
  caption?: string;
}) {
  const url = sitePath("/guide/" + image + ".webp");
  return (
    <figure className="guide-shot">
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        aria-label={"Enlarge " + label + " screenshot (opens in a new tab)"}
      >
        <img loading="lazy" src={url} alt={alt} />
      </a>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
export default function Imports({
  landing = false,
  library,
  apply,
  remember,
  setRemember,
  account,
  notify,
  onList,
  onClose,
}: {
  landing?: boolean;
  library: Library;
  apply: (c: Change) => Promise<void>;
  remember: boolean;
  setRemember: (b: boolean) => void;
  account: boolean;
  notify: (s: string) => void;
  onList: (list: SightingsList) => void;
  onClose: () => void;
}) {
  const [entry, setEntry] = useState<CommunityImport | null>(null),
    [busy, setBusy] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [message, setMessage] = useState(""),
    [base, setBase] = useState<string | null>(null),
    [year, setYear] = useState(""),
    [cloudSave, setCloudSave] = useState(false);
  const PreviewHeading = landing ? "h2" : "h3";
  const [guideDevice, setGuideDevice] = useState<"phone" | "computer">(
    "computer",
  );
  useEffect(() => {
    if (window.matchMedia("(max-width: 660px)").matches)
      setGuideDevice("phone");
  }, []);
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  const changes = useMemo(
    () =>
      entry?.kind === "journal" && library.active
        ? checklistChanges(library.active, entry.data)
        : null,
    [entry, library.active],
  );
  function pick(f?: File) {
    worker.current?.terminate();
    setEntry(null);
    setMessage("");
    setBusy(false);
    if (!f) return;
    setBase(library.active?.manifest.hash ?? null);
    setFile(f);
    setYear("");
    setBusy(true);
    let w: Worker;
    try {
      w = new Worker(sitePath("/runtime/import-worker.js"), { type: "module" });
    } catch {
      setBusy(false);
      setMessage("Your browser could not start the importer.");
      return;
    }
    worker.current = w;
    w.onmessage = (e) => {
      setBusy(false);
      w.terminate();
      if (e.data.error) setMessage(e.data.error);
      else setEntry(e.data.result);
    };
    w.onerror = () => {
      setBusy(false);
      w.terminate();
      setMessage("The importer stopped. Try a smaller CSV.");
    };
    w.postMessage({ file: f });
  }
  async function confirm() {
    if (!entry || !file) return;
    setBusy(true);
    try {
      if (entry.kind === "sightings-list") {
        onList(entry);
        onClose();
        return;
      }
      if (entry.kind === "journal" && cloudSave && account) {
        await startCloudImport(file);
        notify("Uploaded. Review the validated journal in Account.");
      } else if (entry.kind === "journal") {
        await apply({ type: "activate", base, data: entry.data });
        notify("Journal imported.");
      } else if (entry.kind === "media") {
        await apply({ type: "media", assets: entry.assets });
        notify("Media added.");
      } else {
        const r = entry.recording,
          y = r.year ?? Number(year);
        if (!Number.isInteger(y) || y < 1800 || y > new Date().getFullYear())
          throw Error("Enter the recording year.");
        await apply({
          type: "recording",
          recording: { ...r, year: y, yearSource: r.yearSource ?? "assigned" },
        });
        notify("Recording duration added.");
      }
      setEntry(null);
      setFile(null);
      onClose();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      {!landing && <h2>Import your records</h2>}
      <p>
        {landing
          ? "Choose the ZIP or CSV from your eBird account."
          : "Choose your eBird export, Macaulay Library CSV, or a saved Merlin WAV."}
      </p>
      <details className="export-guide">
        <summary>How to export your eBird data</summary>
        <div
          className="guide-devices"
          role="group"
          aria-label="Screenshots for your device"
        >
          {(["computer", "phone"] as const).map((device) => (
            <button
              type="button"
              key={device}
              aria-pressed={device === guideDevice}
              onClick={() => setGuideDevice(device)}
            >
              {device === "phone" ? "Phone" : "Computer"}
            </button>
          ))}
        </div>
        <ol>
          <li>
            <strong>Ask eBird for your file.</strong>{" "}
            <a
              href="https://ebird.org/downloadMyData"
              target="_blank"
              rel="noreferrer"
            >
              Open eBird’s download page
            </a>{" "}
            in a new tab and sign in. Under <b>My eBird Observations</b>,{" "}
            {guideDevice === "phone" ? "tap" : "click"}{" "}
            <b>Request My Observations</b>.
            {guideDevice === "phone" && (
              <details className="export-help">
                <summary>What does sign-in look like?</summary>
                <GuideShot
                  image="phone-sign-in"
                  label="Cornell sign-in"
                  alt="Cornell mobile sign-in form with Username, Password and a green Sign in button"
                  caption="Use your eBird username and password. If eBird takes you to its homepage, open the download link above again."
                />
              </details>
            )}
            <GuideShot
              image={
                guideDevice === "phone"
                  ? "request-button"
                  : "request-observations"
              }
              label="eBird request button"
              alt="Blue Request My Observations button in eBird"
              caption={
                guideDevice === "phone"
                  ? "Button detail from the eBird website."
                  : "The first request button on Download My Data."
              }
            />
          </li>
          <li>
            <strong>Save the file from your email.</strong> eBird sends a link
            to the email address on your eBird account. Look for{" "}
            <b>Your eBird data are now available for download</b>. Open that
            email and follow its link to save the ZIP file. You can leave it
            zipped.
          </li>
          <li>
            <strong>Come back to My Bird Year.</strong> Select{" "}
            <b>Choose a file</b> below and pick the ZIP. If your device already
            opened it, pick <b>MyEBirdData.csv</b> instead. Check the preview,
            then select <b>Use this journal</b>.
            <GuideShot
              image={"choose-" + guideDevice}
              label="file picker"
              alt="Choose a file on the My Bird Year import page"
            />
            <GuideShot
              image={"import-" + guideDevice}
              label="import preview"
              alt="My Bird Year preview with Use this journal highlighted"
              caption="Select Use this journal to open your records."
            />
          </li>
        </ol>
        <details className="export-help">
          <summary>Can’t find the email or file?</summary>
          <p>
            <b>Email</b> · Search for “eBird” and check your spam or junk
            folder.
          </p>
          <p>
            <b>Computer</b> · Look in your Downloads folder.
          </p>
          <p>
            <b>iPhone or iPad</b> · Open Files and tap Browse. Look for
            Downloads there or under iCloud Drive.
          </p>
          <p>
            <b>Android</b> · Open your files app and look in Downloads.
          </p>
        </details>
      </details>
      <label className="file-pick">
        <UploadSimpleIcon size={36} />
        <b>Choose a file</b>
        <span>CSV, ZIP or WAV · up to 100 MB</span>
        <input
          aria-label="Choose import file"
          type="file"
          accept=".csv,.zip,.wav"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {busy && <p role="status">Processing file…</p>}
      {message && <p role="alert">{message}</p>}
      {entry && (
        <div className="preview">
          <PreviewHeading>Import preview</PreviewHeading>
          <p>{file?.name}</p>
          {entry.kind === "journal" && (
            <>
              <p>
                {entry.data.lists.length.toLocaleString()} checklists ·{" "}
                {entry.data.species.length.toLocaleString()} species ·{" "}
                {availableYears(entry.data).join(", ") || "Undated history"}
              </p>
              <details>
                <summary>Coverage and duplicates</summary>
                <p>
                  {entry.data.report.duplicates} duplicate rows ·{" "}
                  {entry.data.report.unresolved} unrecognized records ·{" "}
                  {entry.data.report.excluded} records outside species totals ·{" "}
                  {entry.data.report.undatedLists} undated checklists
                </p>
                <p>{entry.data.manifest.taxonomy}</p>
              </details>
              {library.active && (
                <p>
                  {library.active.manifest.hash === entry.data.manifest.hash &&
                  library.active.manifest.version ===
                    entry.data.manifest.version &&
                  library.active.manifest.taxonomy ===
                    entry.data.manifest.taxonomy
                    ? "This journal is already active."
                    : "This replaces your active observation history. You can restore it for seven days."}
                </p>
              )}
              {changes && (
                <p>
                  Checklists · {changes.added} added · {changes.changed} changed
                  · {changes.removed} removed
                </p>
              )}
              {account && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={cloudSave}
                    onChange={(e) => setCloudSave(e.target.checked)}
                  />{" "}
                  Upload this file to my private account for validation
                </label>
              )}
            </>
          )}
          {entry.kind === "sightings-list" && (
            <>
              <p>
                eBird sightings list · {listSpecies(entry.sightings).size}{" "}
                countable species · {entry.excluded} uncountable rows
              </p>
              <p>
                The recap uses the dates on this list. For checklist totals and
                field time, use Download My Data.
              </p>
              {!entry.sightings.some((r) => r.date) && (
                <p>No dated countable records for an annual recap.</p>
              )}
            </>
          )}
          {entry.kind === "media" && (
            <p>
              {entry.assets.length} media assets · Overlapping catalog IDs merge
              automatically.
            </p>
          )}
          {entry.kind === "recording" && (
            <>
              <p>
                {entry.recording.seconds.toFixed(1)} seconds ·{" "}
                {entry.recording.sampleRate.toLocaleString()} Hz
              </p>
              {entry.recording.year ? (
                <p>Recorded in {entry.recording.year}</p>
              ) : (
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
              )}
            </>
          )}
          {!account && entry.kind !== "sightings-list" && (
            <label className="check">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />{" "}
              Keep my journal on this device
            </label>
          )}
          <button
            className="primary"
            disabled={
              busy ||
              (entry.kind === "sightings-list" &&
                !entry.sightings.some((r) => r.date))
            }
            onClick={() => void confirm()}
          >
            {entry.kind === "sightings-list"
              ? "Open list recap"
              : entry.kind === "journal"
                ? cloudSave
                  ? "Upload for validation"
                  : "Use this journal"
                : "Add to my journal"}
          </button>
        </div>
      )}
    </div>
  );
}
