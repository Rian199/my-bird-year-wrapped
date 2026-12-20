import { readFile } from "node:fs/promises";
import { parseFile } from "../packages/core/import.ts";
import StyleStartup from "../apps/web/StyleStartup";
import Journal from "../apps/web/Journal";
export default async function Home() {
  const demo = await parseFile(
    new Blob([new Uint8Array(await readFile("public/demo/MyEBirdData.csv"))]),
    "MyEBirdData.csv",
  );
  const media = await parseFile(
    new Blob([new Uint8Array(await readFile("public/demo/Macaulay.csv"))]),
    "Macaulay.csv",
  );
  if (demo.kind !== "journal" || media.kind !== "media")
    throw new Error("Demo fixtures are invalid.");
  return (
    <StyleStartup>
      <Journal
        demo={demo.data}
        demoMedia={media.assets}
        initialToday={new Date().toISOString().slice(0, 10)}
      />
    </StyleStartup>
  );
}
