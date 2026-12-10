import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { parseFile } from "../packages/core/import.ts";
import { summarize, yearPeriod } from "../packages/core/metrics.ts";
const header =
  "Submission ID,Common Name,Scientific Name,Count,Date,Location,Protocol,All Obs Reported,Duration (Min)";
const birds = [
  ["Black Swan", "Cygnus atratus"],
  ["Australian Magpie", "Gymnorhina tibicen"],
  ["Galah", "Eolophus roseicapilla"],
  ["Splendid Fairywren", "Malurus splendens"],
  ["Pacific Black Duck", "Anas superciliosa"],
];
for (const total of [100000, 500000]) {
  const chunks: string[] = [header + "\n"];
  for (let i = 0; i < total; i += 5000) {
    let chunk = "";
    for (let j = i; j < Math.min(i + 5000, total); j++) {
      chunk +=
        "S" +
        Math.floor(j / 5) +
        "," +
        birds[j % 5].join(",") +
        ",1,2026-03-06,Site,Stationary,1,15\n";
    }
    chunks.push(chunk);
  }
  const blob = new Blob(chunks);
  chunks.length = 0;
  const begin = performance.now(),
    result = await parseFile(blob, "benchmark.csv");
  assert.equal(result.kind, "journal");
  const s = summarize(result.data, yearPeriod(2026));
  assert.equal(s.checklists, total / 5);
  assert.equal(s.species, 5);
  assert.equal(s.durationMinutes, total * 3);
  assert.equal(s.individuals, total);
  console.log(
    JSON.stringify({
      rows: total,
      bytes: blob.size,
      checklists: s.checklists,
      seconds: +((performance.now() - begin) / 1000).toFixed(2),
      peakResidentMiB: Math.round(process.resourceUsage().maxRSS / 1024),
    }),
  );
}
