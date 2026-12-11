import { useState } from "react";
import { readBarChart, type RarityReference } from "../../packages/core/rarity";
export default function RegionalReference({
  regions,
  matched,
  value,
  onChange,
}: {
  regions: string[];
  matched: boolean;
  value?: RarityReference;
  onChange: (r: RarityReference | undefined) => void;
}) {
  const [region, setRegion] = useState(value?.region ?? regions[0] ?? "");
  const [years, setYears] = useState(value?.years ?? "");
  const [message, setMessage] = useState("");
  return (
    <details className="regional-reference">
      <summary>Regional rarity comparison</summary>
      <div className="detail-body">
        {value && (
          <div>
            <strong>
              {value.region} · {value.samples.toLocaleString()} reference
              checklists
            </strong>{" "}
            <button
              className="plain"
              onClick={() => {
                onChange(undefined);
                setMessage("");
              }}
            >
              Remove chart
            </button>
          </div>
        )}
        <p>
          Rank up to five of your birds by regional reporting rate. On eBird,
          open the region’s all-year Bar Charts and select{" "}
          <b>Download Histogram Data</b>. Match that chart to the same state or
          province below.
        </p>
        <label>
          Chart region{" "}
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label>
          Chart years{" "}
          <input
            value={years}
            onChange={(e) => setYears(e.target.value)}
            maxLength={12}
            placeholder="e.g. 2016–2025"
          />
        </label>
        <a href="https://ebird.org/barchart" target="_blank" rel="noreferrer">
          Get an eBird bar chart
        </a>
        <label>
          Import regional chart{" "}
          <input
            aria-label="Import regional chart"
            type="file"
            accept=".txt,.tsv"
            disabled={!region}
            onChange={async (e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (!file) return;
              try {
                if (file.size > 8_000_000)
                  throw Error("Choose a bar chart smaller than 8 MB.");
                const range = years.trim();
                if (range && !/^\d{4}(?:\s*[–-]\s*\d{4})?$/.test(range))
                  throw Error("Enter a year or a year range.");
                onChange(readBarChart(await file.text(), region, range));
                setMessage("Regional comparison ready.");
              } catch (err) {
                setMessage((err as Error).message);
              }
            }}
          />
        </label>
        {value && !value.allRates && (
          <p>Re-import this chart to rank all matching species.</p>
        )}
        {value && !matched && (
          <p>No reported species match this region and period.</p>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </details>
  );
}
