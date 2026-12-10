import { fingerprint } from "./files.ts";
import { localDate } from "./csv.ts";
import type { RecordingMetadata } from "./types.ts";

export async function readRecording(
  buffer: ArrayBuffer,
): Promise<RecordingMetadata> {
  const view = new DataView(buffer);
  const ascii = (offset: number, length: number) =>
    new TextDecoder("ascii").decode(new Uint8Array(buffer, offset, length));
  if (
    buffer.byteLength < 44 ||
    ascii(0, 4) !== "RIFF" ||
    ascii(8, 4) !== "WAVE"
  )
    throw new Error("Select a standard RIFF/WAVE sound recording.");
  const end = view.getUint32(4, true) + 8;
  if (end > view.byteLength || end < 12)
    throw new Error("The WAV header is incomplete.");
  let sampleRate = 0,
    channels = 0,
    frameSize = 0,
    dataBytes = 0,
    year: number | null = null;
  for (let offset = 12; offset + 8 <= end;) {
    const type = ascii(offset, 4),
      size = view.getUint32(offset + 4, true),
      start = offset + 8;
    if (size > end - start)
      throw new Error("The WAV contains a truncated chunk.");
    if (type === "fmt ") {
      if (size < 16) throw new Error("The WAV format header is incomplete.");
      let format = view.getUint16(start, true);
      if (format === 65534 && size >= 40)
        format = view.getUint16(start + 24, true);
      channels = view.getUint16(start + 2, true);
      sampleRate = view.getUint32(start + 4, true);
      frameSize = view.getUint16(start + 12, true);
      const bits = view.getUint16(start + 14, true);
      if (
        ![1, 3].includes(format) ||
        !channels ||
        !sampleRate ||
        !frameSize ||
        !bits ||
        frameSize !== channels * Math.ceil(bits / 8)
      ) {
        throw new Error("Use an uncompressed PCM or floating-point WAV.");
      }
    } else if (type === "data") dataBytes += size;
    else if (type === "bext" && size >= 330) {
      const value = ascii(start + 320, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        try {
          const date = localDate(value);
          if (date) year = Number(date.slice(0, 4));
        } catch {
          /* Let the owner assign a year when metadata is invalid. */
        }
      }
    }
    offset = start + size + (size % 2);
  }
  if (!sampleRate || !dataBytes || dataBytes % frameSize !== 0)
    throw new Error("The WAV has no complete sample frames.");
  return {
    id: await fingerprint(buffer),
    seconds: dataBytes / (frameSize * sampleRate),
    channels,
    sampleRate,
    year,
    yearSource: year ? "metadata" : null,
  };
}
