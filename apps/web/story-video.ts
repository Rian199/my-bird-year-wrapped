import { revealFrame } from "./wild-gallery";
import { secondsFor } from "../../packages/core/recap";
import {
  Output,
  Mp4OutputFormat,
  BufferTarget,
  CanvasSource,
  canEncodeVideo,
} from "mediabunny";
import type { Card } from "../../packages/core/stories";
import type { ExportStyle } from "./render";
import { drawCard } from "./render";

export async function makeMovie(
  cards: Card[],
  year: number,
  style: ExportStyle,
  signal: AbortSignal,
  progress: (s: string) => void,
  slower = false,
) {
  const bitrate = 4_000_000;
  if (!(await canEncodeVideo("avc", { width: 720, height: 1280, bitrate })))
    throw Error(
      "This browser cannot create MP4 video. Download pictures or try another browser.",
    );
  signal.throwIfAborted();
  const print = document.createElement("canvas"),
    frame = document.createElement("canvas");
  frame.width = 720;
  frame.height = 1280;
  const graphics = frame.getContext("2d")!;
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target: new BufferTarget(),
  });
  const source = new CanvasSource(frame, { codec: "avc", bitrate });
  const fps = 24;
  let offset = 0;
  output.addVideoTrack(source, { frameRate: fps });
  await output.start();
  try {
    for (const [i, card] of cards.entries()) {
      signal.throwIfAborted();
      progress(`Preparing video · ${i + 1} of ${cards.length}`);
      await drawCard(print, card, year, style, "Story");
      graphics.drawImage(print, 0, 0, frame.width, frame.height);
      const seconds = secondsFor(card) * (slower ? 1.5 : 1);
      for (let j = 0; j < fps * seconds; j++) {
        signal.throwIfAborted();
        if (style === "Cinematic" && j <= 12)
          revealFrame(graphics, print, j / 12);
        await source.add(offset + j / fps, 1 / fps, { keyFrame: j === 0 });
      }
      offset += seconds;
    }
    await output.finalize();
    return new File([output.target.buffer!], `my-bird-year-${year}-story.mp4`, {
      type: "video/mp4",
    });
  } finally {
    if (output.state !== "finalized") await output.cancel();
  }
}
