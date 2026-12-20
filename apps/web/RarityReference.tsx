import { PersonalPhotos } from "./PersonalPhotos";
import { useState } from "react";
import {
  frequencyLabel,
  readBarChart,
  type AutomaticRarity,
  type RarityReference,
} from "../../packages/core/rarity";
export function EncounterDetails({
  comparison,
}: {
  comparison: AutomaticRarity;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p>
        {comparison.coverage}. Lower percentages mean fewer surveys recorded the
        species. {comparison.description}{" "}
        <a href={comparison.url} target="_blank" rel="noreferrer">
          Study data
        </a>
      </p>
      <details onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary>
          All birds in this comparison (
          {comparison.finds.length + comparison.unmatched.length})
        </summary>
        {open && (
          <div className="all-encounters">
            <ul>
              {comparison.finds.map((bird) => (
                <li key={bird.name}>
                  <span>{bird.name}</span>
                  <b>{frequencyLabel(bird.rate)}</b>
                </li>
              ))}
            </ul>
            {!!comparison.unmatched.length && (
              <>
                <strong>Without a matching rate</strong>
                <p>{comparison.unmatched.join(", ")}</p>
              </>
            )}
          </div>
        )}
      </details>
    </>
  );
}

export default function RegionalReference({
  regions,
  automatic,
  atlasStatus,
  rows,
  missing,
  pictures,
  setPicture,
  preview,
  included,
  demo,
  value,
  onChange,
}: {
  regions: string[];
  automatic?: AutomaticRarity;
  atlasStatus?: string;
  rows?: string[];
  missing: string[];
  pictures: ReadonlyMap<string, HTMLImageElement>;
  setPicture: (name: string, img?: HTMLImageElement) => void;
  preview?: () => void;
  included: boolean;
  demo: boolean;
  value?: RarityReference;
  onChange: (r: RarityReference | undefined) => void;
}) {
  const [region, setRegion] = useState(value?.region ?? regions[0] ?? "");
  const [years, setYears] = useState(value?.years ?? "");
  const [message, setMessage] = useState("");
  const [pictureError, setPictureError] = useState("");
  const needed = missing.filter((name) => !pictures.has(name)).length;
  return (
    <details className="regional-reference">
      <summary>My standout finds</summary>
      <div className="detail-body">
        <p>
          We look for birds you recorded that appeared least often in the
          comparison surveys. A rate of 2% means about 2 in 100 surveys recorded
          that bird. It may be common elsewhere.
        </p>
        {rows && (
          <div className="finds">
            <strong>
              {demo
                ? "Demo reporting rates"
                : automatic
                  ? automatic.label
                  : "Regional reporting rates"}
            </strong>
            {rows.map((row) => {
              const [name, rate] = row.split(" · ");
              return (
                <div key={name}>
                  <span>{name}</span>
                  <b>{rate}</b>
                </div>
              );
            })}
          </div>
        )}
        {atlasStatus && <p role="status">{atlasStatus}</p>}
        {automatic && !automatic.card && (
          <p>
            {automatic.finds.length
              ? "A standout card needs comparable rates for at least three birds and half the eligible species. You can still see the matches below."
              : "No species from this period have a matching survey rate."}
          </p>
        )}
        {preview && (
          <button className="secondary" onClick={preview}>
            {included ? "View standout card" : "Add standout card"}
          </button>
        )}
        {automatic && <EncounterDetails comparison={automatic} />}
        {missing.length > 0 && (
          <>
            <p role="status">
              {needed
                ? "Your card works with names and percentages alone. No photos needed."
                : "All the birds now have pictures."}
            </p>
            <details>
              <summary>Add bird pictures (optional)</summary>
              <PersonalPhotos>
                <p>
                  To show the birds together, add a cutout for every missing
                  bird. A cutout shows just the bird on a transparent
                  background.
                </p>
                <p>
                  Choose PNG or WebP files up to 8 MB, at least 480 pixels on
                  the longest side and up to 24 megapixels. Pictures stay in
                  this tab. They appear in your shared images and videos, never
                  on public links.
                </p>
                <strong role="status">
                  {needed} of {missing.length} still needed
                </strong>
                {missing.map((name) => (
                  <label key={name}>
                    {name}
                    {pictures.has(name) ? (
                      <>
                        <canvas
                          width={100}
                          height={88}
                          aria-label={name}
                          role="img"
                          ref={(canvas) => {
                            if (!canvas) return;
                            const img = pictures.get(name)!;
                            const scale = Math.min(
                              100 / img.naturalWidth,
                              88 / img.naturalHeight,
                            );
                            const ctx = canvas.getContext("2d");
                            ctx?.clearRect(0, 0, 100, 88);
                            ctx?.drawImage(
                              img,
                              0,
                              0,
                              img.naturalWidth * scale,
                              img.naturalHeight * scale,
                            );
                          }}
                        />
                        <button
                          type="button"
                          className="plain"
                          onClick={() => setPicture(name)}
                        >
                          Remove picture of {name}
                        </button>
                      </>
                    ) : (
                      <input
                        type="file"
                        accept="image/png,image/webp"
                        aria-label={"Picture of " + name}
                        onChange={async (e) => {
                          const file = e.currentTarget.files?.[0];
                          e.currentTarget.value = "";
                          if (!file) return;
                          setPictureError("");
                          try {
                            setPicture(name, await readCutout(file));
                          } catch (err) {
                            setPictureError((err as Error).message);
                          }
                        }}
                      />
                    )}
                  </label>
                ))}
                {pictureError && <p role="alert">{pictureError}</p>}
              </PersonalPhotos>
            </details>
          </>
        )}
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
        <details>
          <summary>Use your own regional chart</summary>
          <p>
            Skip this unless you want to replace the comparison with local eBird
            figures. On eBird, open the region’s all-year Bar Charts and select{" "}
            <b>Download Histogram Data</b>. Match that chart to the same state
            or province below.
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
            <p>Re-import this chart to compare all matching species.</p>
          )}
          {value?.allRates && (automatic || !rows) && (
            <p>No reported species match this region and period.</p>
          )}
        </details>
        {message && <p role="status">{message}</p>}
      </div>
    </details>
  );
}

async function readCutout(file: File) {
  if (!["image/png", "image/webp"].includes(file.type) || file.size > 8_000_000)
    throw Error("Use a PNG or WebP smaller than 8 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw Error("This picture could not be opened.");
    }
    if (
      Math.max(image.naturalHeight, image.naturalWidth) < 480 ||
      image.naturalHeight * image.naturalWidth > 24_000_000
    )
      throw Error(
        "Choose a picture at least 480 pixels long and under 24 megapixels.",
      );
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0, 96, 96);
    const pixels = ctx.getImageData(0, 0, 96, 96).data;
    let solid = 0,
      clear = 0;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 220) solid++;
      if (pixels[i] < 20) clear++;
    }
    if (clear < 900 || solid < 350)
      throw Error("Choose a bird cutout with a transparent background.");
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
