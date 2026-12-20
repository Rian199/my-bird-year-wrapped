import { BlobReader, ZipReader, type FileEntry } from "@zip.js/zip.js";

export const MAX_BYTES = 100_000_000;
export const MAX_ROWS = 500_000;

export async function fingerprint(bytes: ArrayBuffer) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(hash, (n) => n.toString(16).padStart(2, "0")).join("");
}

export async function unzipJournal(blob: Blob): Promise<Blob> {
  const reader = new ZipReader(new BlobReader(blob), { useWebWorkers: false });
  try {
    let csv: FileEntry | undefined;
    let researchDataset = false;
    let entries = 0;
    let inflated = 0;
    for await (const entry of reader.getEntriesGenerator()) {
      inflated += entry.uncompressedSize;
      if (++entries > 64 || inflated > MAX_BYTES)
        throw new Error("This archive exceeds the import limit.");
      const name = entry.filename.replaceAll("\\", "/");
      if (
        entry.encrypted ||
        name.startsWith("/") ||
        name.split("/").includes("..")
      )
        throw new Error(
          "Use the original eBird ZIP or extract its CSV yourself.",
        );
      if (
        entry.directory ||
        name.startsWith("__MACOSX/") ||
        name.split("/").pop()?.startsWith(".")
      )
        continue;
      if (
        /(?:^|\/)(?:ebd_[^/]+\.txt|ebird_basic_dataset_metadata[^/]*\.pdf)$/i.test(
          name,
        )
      )
        researchDataset = true;
      if (!/\.csv$/i.test(name)) continue;
      if (csv)
        throw new Error(
          "This ZIP has several spreadsheets. Select MyEBirdData.csv directly.",
        );
      csv = entry;
    }
    if (!csv && researchDataset)
      throw new Error(
        "This eBird research file contains community records. For your own sightings, choose Download My Data, then Request My Observations.",
      );
    if (!csv)
      throw new Error(
        "This ZIP has no personal observations file. Choose the ZIP from your eBird email.",
      );
    const chunks: ArrayBuffer[] = [];
    let actual = 0;
    await csv.getData(
      new WritableStream<Uint8Array>({
        write(chunk) {
          actual += chunk.byteLength;
          if (actual > MAX_BYTES || actual > csv!.uncompressedSize)
            throw new Error("The expanded CSV exceeds its limit.");
          chunks.push(new Uint8Array(chunk).buffer);
        },
      }),
      { checkSignature: true, checkOverlappingEntry: true },
    );
    if (actual !== csv.uncompressedSize)
      throw new Error("The ZIP is incomplete.");
    return new Blob(chunks);
  } finally {
    await reader.close();
  }
}
