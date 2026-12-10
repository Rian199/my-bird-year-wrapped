import Papa from "papaparse";
import { MAX_ROWS } from "./files.ts";

const aliases: Record<string, string> = {
  durationmin: "durationmin",
  stateprovincecode: "stateprovince",
  distancetravelledkm: "distancetraveledkm",
  macaulaylibrarycatalognumber: "mlcatalognumber",
};
export function headerName(raw: string) {
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return aliases[key] ?? key;
}

export type Row = (field: string) => string;
export function readRows(
  csv: string,
  start: (headers: Set<string>) => void,
  consume: (row: Row, line: number) => void,
) {
  let columns: Map<string, number> | undefined;
  let rows = 0;
  Papa.parse<string[]>(csv.replace(/^\uFEFF/, ""), {
    delimiter: ",",
    skipEmptyLines: "greedy",
    step(result) {
      if (result.errors.length)
        throw new Error(`CSV record ${rows + 2}: ${result.errors[0].message}`);
      if (!columns) {
        const names = result.data.map(headerName);
        if (names.length > 150 || new Set(names).size !== names.length)
          throw new Error("CSV column names are invalid or repeated.");
        columns = new Map(names.map((name, i) => [name, i]));
        start(new Set(names));
        return;
      }
      if (++rows > MAX_ROWS)
        throw new Error("The file exceeds 500,000 data rows.");
      if (result.data.length !== columns.size)
        throw new Error(
          `CSV record ${rows + 1} has an unexpected number of fields.`,
        );
      const cells = result.data;
      consume((key) => (cells[columns!.get(key) ?? -1] ?? "").trim(), rows + 1);
    },
  });
  if (!columns) throw new Error("This file is empty.");
  return rows;
}

export function localDate(value: string): string | null {
  if (!value) return null;
  let iso = value;
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (us)
    iso = [us[3], us[1].padStart(2, "0"), us[2].padStart(2, "0")].join("-");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso))
    throw new Error("Expected a local calendar date.");
  const parsed = new Date(iso + "T12:00:00Z");
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== iso
  )
    throw new Error("Invalid calendar date.");
  return iso === "1900-01-01" ? null : iso;
}

export function numeric(
  value: string,
  minimum = 0,
  maximum = Number.MAX_SAFE_INTEGER,
): number | null {
  if (!value) return null;
  const n = Number(value);
  if (
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) ||
    !Number.isFinite(n) ||
    n < minimum ||
    n > maximum
  )
    throw new Error("A numeric field is outside its supported range.");
  return n;
}

export function localTime(value: string): string | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i.exec(value);
  if (!match) throw new Error("Invalid local clock time.");
  let hour = Number(match[1]);
  if (
    Number(match[2]) > 59 ||
    Number(match[3] ?? 0) > 59 ||
    hour > (match[4] ? 12 : 23) ||
    (match[4] && !hour)
  )
    throw new Error("Invalid local clock time.");
  if (match[4]) hour = (hour % 12) + (match[4].toUpperCase() === "PM" ? 12 : 0);
  return String(hour).padStart(2, "0") + ":" + match[2];
}
