import {
  packDemo,
  samplePreferences,
  sampleYear,
} from "../packages/core/demo.ts";
import { summarize, yearPeriod } from "../packages/core/metrics.ts";
import { deck } from "../packages/core/recap.ts";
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
  const prefs = samplePreferences(demo.data);
  const stats = summarize(demo.data, yearPeriod(sampleYear), media.assets);
  const cover = deck(
    demo.data,
    stats,
    media.assets,
    prefs,
    prefs.choices?.[sampleYear] ?? {},
    "year",
    undefined,
    undefined,
    true,
  ).all[0];
  return (
    <StyleStartup>
      <Journal
        demo={packDemo(demo.data)}
        sampleCover={cover}
        demoMedia={media.assets}
        initialToday={new Date().toISOString().slice(0, 10)}
      />
    </StyleStartup>
  );
}
