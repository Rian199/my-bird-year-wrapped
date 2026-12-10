import { parseFile } from "../../packages/core/import.ts";
self.onmessage = async (event: MessageEvent<{ file: File }>) => {
  try {
    self.postMessage({
      result: await parseFile(event.data.file, event.data.file.name),
    });
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : "Could not read this file.",
    });
  }
};
