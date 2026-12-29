import type { Card, Format } from "../../packages/core/stories";
import type { ExportStyle } from "./render";
import { drawCard, savePng } from "./render";

export function imageName(card: Card, year: number, index: number) {
  const slug = card.key.startsWith("rank") ? "standing" : card.key;
  return `my-bird-year-${year}-${String(index + 1).padStart(2, "0")}-${slug}.png`;
}

export function canShareFiles(files: File[]) {
  try {
    return (
      files.length > 0 &&
      typeof navigator.share === "function" &&
      navigator.canShare?.({ files }) === true
    );
  } catch {
    return false;
  }
}

export async function makeShareFiles(
  cards: Card[],
  year: number,
  style: ExportStyle,
  format: Format,
  signal: AbortSignal,
  progress: (text: string) => void | Promise<void>,
  video: boolean,
  slower = false,
  offset = 0,
) {
  if (video) {
    const { makeMovie } = await import("./story-video");
    return [await makeMovie(cards, year, style, signal, progress, slower)];
  }
  const canvas = document.createElement("canvas");
  const files: File[] = [];
  try {
    for (const [i, card] of cards.entries()) {
      signal.throwIfAborted();
      await progress(`Preparing picture ${i + 1} of ${cards.length}…`);
      signal.throwIfAborted();
      await drawCard(canvas, card, year, style, format);
      signal.throwIfAborted();
      files.push(await savePng(canvas, imageName(card, year, i + offset)));
    }
    signal.throwIfAborted();
    return files;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export async function zipFiles(
  files: File[],
  filename: string,
  signal?: AbortSignal,
) {
  const { ZipWriter, BlobWriter, BlobReader } = await import("@zip.js/zip.js");
  const zip = new ZipWriter(new BlobWriter("application/zip"), {
    useWebWorkers: false,
    level: 0,
  });
  for (const file of files) {
    signal?.throwIfAborted();
    await zip.add(
      file.name.replace(/^my-bird-year-\d{4}-/, ""),
      new BlobReader(file),
      { signal },
    );
  }
  signal?.throwIfAborted();
  return new File([await zip.close()], filename, { type: "application/zip" });
}
