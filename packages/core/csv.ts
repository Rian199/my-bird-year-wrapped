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
export function rowReader(
  getOptionalTrailingFields: (headers: Set<string>) => readonly string[],
  consume: (row: Row, line: number) => void,
) {
  let columns: Map<string, number> | undefined;
  let minimumFields = 0;
  let rows = 0;
  return {
    accept(cells: string[]) {
      if (cells.every((c) => c.trim() === "")) return;
      if (!columns) {
        const names = cells.map(headerName);
        if (names.length > 150 || new Set(names).size !== names.length)
          throw new Error("CSV column names are invalid or repeated.");
        columns = new Map(names.map((name, i) => [name, i]));
        const optional = getOptionalTrailingFields(new Set(names));
        minimumFields =
          names.findLastIndex((name) => !optional.includes(name)) + 1;
        return;
      }
      if (++rows > MAX_ROWS)
        throw new Error("The file exceeds 500,000 data rows.");
      if (cells.length < minimumFields || cells.length > columns.size)
        throw new Error(
          `CSV record ${rows + 1} has an unexpected number of fields.`,
        );
      consume((key) => (cells[columns!.get(key) ?? -1] ?? "").trim(), rows + 1);
    },
    finish() {
      if (!columns) throw new Error("This file is empty.");
      return rows;
    },
  };
}

type RowReader = ReturnType<typeof rowReader>;
function parseChunk(
  text: string,
  newline: string,
  final: boolean,
  rows: RowReader,
) {
  const parser = new Papa.Parser({
    delimiter: ",",
    newline: newline === "\r" || newline === "\r\n" ? newline : "\n",
  });
  const result: Papa.ParseResult<string[]> = parser.parse(text, 0, !final);
  if (result.errors.length)
    throw Error("Invalid CSV: " + result.errors[0].message);
  for (const cells of result.data) rows.accept(cells);
  return text.slice(result.meta.cursor);
}
export function readRows(csv: string, rows: RowReader) {
  const text = csv.replace(/^\uFEFF/, "");
  parseChunk(text, text.match(/\r\n|\n|\r/)?.[0] ?? "\n", true, rows);
}
export async function readBlobRows(blob: Blob, rows: RowReader) {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const block = 256 * 1024;
  let pending = "",
    newline = "",
    offset = 0;
  while (offset < blob.size) {
    // A long quoted field may span blocks. Grow the next read with the unfinished
    // record so parsing work stays bounded even for unusually long field notes.
    const end = Math.min(blob.size, offset + Math.max(block, pending.length));
    const chunk = await blob.slice(offset, end).arrayBuffer();
    offset = end;
    const final = offset === blob.size;
    try {
      pending += decoder.decode(chunk, { stream: !final });
    } catch {
      throw Error("Save the spreadsheet as a UTF-8 CSV and try again.");
    }
    if (!newline) {
      const match = pending.match(/\r\n|\n|\r/);
      if (
        !final &&
        (!match || (match[0] === "\r" && match.index === pending.length - 1))
      )
        continue;
      newline = match?.[0] ?? "\n";
    }
    pending = parseChunk(pending, newline, final, rows);
  }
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
