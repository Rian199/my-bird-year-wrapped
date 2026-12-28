import { resolveTaxon, taxonomyVersion } from "../taxonomy/index.ts";
import { fingerprint, MAX_BYTES, unzipJournal } from "./files.ts";
import {
  readRows,
  readBlobRows,
  rowReader,
  localDate,
  localTime,
  numeric,
  type Row,
} from "./csv.ts";
import { readRecording } from "./wav.ts";
import type {
  Checklist,
  CommunityImport,
  Dataset,
  ImportReport,
  MediaAsset,
  ListSighting,
  Observation,
  Place,
  Species,
} from "./types.ts";

const required = [
  "submissionid",
  "commonname",
  "scientificname",
  "count",
  "date",
  "location",
  "protocol",
  "allobsreported",
];
const fullExportHint =
  "Choose MyEBirdData.csv from eBird → Download My Data. A filtered list lacks the checklist history needed for a recap.";

const months = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];
function listSighting(row: Row): ListSighting | null {
  if (row("countable") === "0") return null;
  if (row("countable") !== "1")
    throw Error("Unknown eBird countability value.");
  const scientificName = row("scientificname");
  if (!scientificName) throw Error("A countable row needs a scientific name.");
  let date = row("date");
  const parts = /^(\d{1,2}) ([a-z]{3}) (\d{4})$/i.exec(date);
  if (parts) {
    const month = months.indexOf(parts[2].toLowerCase()) + 1;
    date = [
      parts[3],
      String(month).padStart(2, "0"),
      parts[1].padStart(2, "0"),
    ].join("-");
  }
  return {
    scientificName,
    name: row("commonname") || scientificName,
    date: localDate(date),
    region: row("sp"),
  };
}

function checklist(row: Row, place: string | null): Checklist {
  const rawComplete = row("allobsreported").toLowerCase();
  if (
    !["", "0", "1", "y", "n", "yes", "no", "true", "false"].includes(
      rawComplete,
    )
  )
    throw new Error("Unknown checklist completeness value.");
  const area = numeric(row("areacoveredha"));
  const observers = numeric(row("numberofobservers"));
  if (observers !== null && !Number.isInteger(observers))
    throw Error("Observer counts must be whole numbers.");
  return {
    id: row("submissionid"),
    date: localDate(row("date")),
    time: localTime(row("time")),
    place,
    protocol: row("protocol"),
    complete: ["1", "y", "yes", "true"].includes(rawComplete),
    duration: numeric(row("durationmin")),
    distance: numeric(row("distancetraveledkm")),
    ...(area !== null ? { areaHectares: area } : {}),
    ...(observers !== null ? { observers } : {}),
    ...(row("checklistcomments") ? { note: row("checklistcomments") } : {}),
    observations: [],
  };
}

function mediaAsset(row: Row): MediaAsset {
  const id = row("mlcatalognumber").replace(/^ML\s*/i, "");
  const format = row("format").toLowerCase();
  if (
    !/^\d+$/.test(id) ||
    (format !== "audio" && format !== "photo" && format !== "video")
  )
    throw new Error("Invalid Macaulay catalog number or format.");
  const year = row("year"),
    month = row("month"),
    day = row("day");
  const inferred =
    year && month && day
      ? [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-")
      : "";
  return {
    id,
    format,
    date: localDate(inferred || row("date")),
    checklist: row("ebirdchecklistid") || null,
    species: resolveTaxon(row("scientificname"), row("commonname")).key,
  };
}

export async function parseFile(
  blob: Blob,
  name: string,
): Promise<CommunityImport> {
  if (blob.size > MAX_BYTES)
    throw new Error("Select a file smaller than 100 MB.");
  const signature = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  if (signature[0] === 80 && signature[1] === 75)
    blob = await unzipJournal(blob);
  else if (
    /\.wav$/i.test(name) ||
    String.fromCharCode(...signature.slice(0, 4)) === "RIFF"
  ) {
    return {
      kind: "recording",
      recording: await readRecording(await blob.arrayBuffer()),
    };
  }
  const hash = await fingerprint(await blob.arrayBuffer());
  const importer = createImporter(hash);
  await readBlobRows(blob, importer.rows);
  return importer.finish();
}

export function parseCsv(csv: string, hash: string) {
  const importer = createImporter(hash);
  readRows(csv, importer.rows);
  return importer.finish();
}

function createImporter(hash: string) {
  const lists = new Map<string, Checklist>();
  const observations = new Map<string, Map<string, Observation>>();
  const places = new Map<string, Place>();
  const species = new Map<string, Species>();
  const resolved = new Map<string, ReturnType<typeof resolveTaxon>>();
  const assets = new Map<string, MediaAsset>();
  const report: ImportReport = {
    duplicates: 0,
    conflictingCounts: 0,
    excluded: 0,
    unresolved: 0,
    undatedLists: 0,
  };
  let media = false,
    sightingsList = false;
  const sightings: ListSighting[] = [];
  const rows = rowReader(
    (headers) => {
      media = headers.has("mlcatalognumber") && headers.has("format");
      sightingsList = [
        "subid",
        "sp",
        "category",
        "countable",
        "date",
        "scientificname",
        "commonname",
      ].every((key) => headers.has(key));
      if (
        !sightingsList &&
        !media &&
        !required.every((key) => headers.has(key))
      )
        throw new Error(fullExportHint);
      // eBird can omit empty trailing annotation fields from observation rows.
      return media || sightingsList
        ? []
        : [
            "breedingcode",
            "observationdetails",
            "checklistcomments",
            "mlcatalognumbers",
          ];
    },
    (row, record) => {
      try {
        if (sightingsList) {
          const sighting = listSighting(row);
          if (sighting) sightings.push(sighting);
          else report.excluded++;
          return;
        }
        if (media) {
          const asset = mediaAsset(row);
          assets.set(asset.id, asset);
          return;
        }
        const id = row("submissionid"),
          common = row("commonname"),
          scientific = row("scientificname");
        if (!id || (!common && !scientific))
          throw new Error("A checklist ID and bird name are required.");
        const sourceTaxon = scientific || common;
        const locationId = row("locationid"),
          name = row("location"),
          region = row("stateprovince"),
          county = row("county");
        const place =
          locationId ||
          (name
            ? JSON.stringify([
                region,
                county,
                name,
                row("latitude"),
                row("longitude"),
              ])
            : null);
        if (place && !places.has(place)) {
          places.set(place, {
            key: place,
            name: name || "Unnamed place",
            region,
            county,
            latitude: numeric(row("latitude"), -90, 90),
            longitude: numeric(row("longitude"), -180, 180),
          });
        }
        let list = lists.get(id);
        if (!list) {
          list = checklist(row, place);
          lists.set(id, list);
          observations.set(id, new Map());
          if (!list.date) report.undatedLists++;
        } else if (
          list.date !== localDate(row("date")) ||
          list.place !== place
        ) {
          throw new Error(
            "Rows in the same checklist disagree on date or location.",
          );
        }
        const rawCount = row("count");
        const count =
          rawCount.toUpperCase() === "X" || !rawCount
            ? null
            : numeric(rawCount);
        if (count !== null && !Number.isSafeInteger(count))
          throw new Error("Bird counts must be whole numbers or X.");
        if (count === 0) return;
        const taxon =
          resolved.get(sourceTaxon) ?? resolveTaxon(scientific, common);
        resolved.set(sourceTaxon, taxon);
        if (taxon.key && !species.has(taxon.key))
          species.set(taxon.key, {
            key: taxon.key,
            name: taxon.commonName,
            scientificName: taxon.scientificName,
          });
        const ml = Array.from(
          new Set(row("mlcatalognumbers").match(/\d+/g) ?? []),
        );
        const byTaxon = observations.get(id)!;
        const existing = byTaxon.get(sourceTaxon);
        if (existing) {
          report.duplicates++;
          if (existing.count !== count) {
            report.conflictingCounts++;
            existing.count = Math.max(existing.count ?? 0, count ?? 0) || null;
          }
          if (ml.length)
            existing.media = Array.from(new Set([...existing.media, ...ml]));
          return;
        }
        if (taxon.status === "excluded") report.excluded++;
        if (taxon.status === "unresolved") report.unresolved++;
        const observation = {
          sourceTaxon,
          ...(row("taxonomicorder")
            ? { taxonomicOrder: row("taxonomicorder") }
            : {}),
          ...(row("observationdetails")
            ? { note: row("observationdetails") }
            : {}),
          ...(row("breedingcode") ? { breedingCode: row("breedingcode") } : {}),
          species: taxon.key,
          count,
          media: ml,
        };
        byTaxon.set(sourceTaxon, observation);
        list.observations.push(observation);
      } catch (e) {
        throw new Error(`CSV record ${record}: ${(e as Error).message}`);
      }
    },
  );
  function finish(): Exclude<CommunityImport, { kind: "recording" }> {
    const sourceRows = rows.finish();
    if (!sourceRows)
      throw Error(
        "This CSV has column headings but no records. Choose a file with data rows.",
      );
    if (sightingsList)
      return { kind: "sightings-list", sightings, excluded: report.excluded };
    if (media) return { kind: "media", assets: [...assets.values()] };
    const data: Dataset = {
      manifest: { version: 3, taxonomy: taxonomyVersion, hash, sourceRows },
      report,
      lists: [...lists.values()],
      species: [...species.values()],
      places: [...places.values()],
    };
    return { kind: "journal", data };
  }
  return { rows, finish };
}

export function mergeMedia(existing: MediaAsset[], additions: MediaAsset[]) {
  const byId = new Map(existing.map((asset) => [asset.id, asset]));
  for (const asset of additions) byId.set(asset.id, asset);
  return [...byId.values()];
}
