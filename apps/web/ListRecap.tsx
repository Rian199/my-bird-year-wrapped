"use client";
import { useEffect, useMemo, useState } from "react";
import { useCardPhotos, ScrapbookButton } from "./CardPhotos";
import { StoryPlayer, ThemePicker, FormatPicker } from "./Recaps";
import { useEncounterAtlas } from "./use-encounter-atlas";
import { EncounterDetails } from "./RarityReference";
import { listEncounterRates } from "../../packages/core/rarity";
import { sightingsCards } from "../../packages/core/sightings-list";
import type { SightingsList } from "../../packages/core/types";
import { listSpecies } from "../../packages/core/sightings-list";
import { type Style, type Format } from "../../packages/core/stories";

export default function ListRecap({
  list,
  close,
  initialStyle,
  initialFormat,
}: {
  list: SightingsList;
  close: () => void;
  initialStyle: Style;
  initialFormat: Format;
}) {
  useEffect(() => {
    const h = document.querySelector("h1");
    h?.focus();
    window.scrollTo(0, 0);
  }, []);
  const years = useMemo(
    () =>
      [
        ...new Set(
          list.sightings.flatMap((r) =>
            r.date ? [Number(r.date.slice(0, 4))] : [],
          ),
        ),
      ].sort((a, b) => b - a),
    [list],
  );
  const [year, setYear] = useState(years[0]),
    [style, setStyle] = useState(initialStyle),
    [format, setFormat] = useState(initialFormat);
  const [regions, setRegions] = useState(false),
    [index, setIndex] = useState(0);
  const { atlas, failed } = useEncounterAtlas(true);
  const comparison = useMemo(
    () =>
      atlas || failed
        ? listEncounterRates(
            list.sightings.filter((r) => r.date?.startsWith(year + "-")),
            atlas,
          )
        : null,
    [atlas, failed, list, year],
  );
  const [chosen, choose] = useState<string[]>([]);
  const birds = useMemo(
    () =>
      [
        ...new Map(
          list.sightings
            .filter((r) => r.date?.startsWith(year + "-"))
            .map((r) => [r.scientificName, r.name]),
        ),
      ].sort((a, b) => a[1].localeCompare(b[1])),
    [list, year],
  );
  const source = useMemo(
    () => sightingsCards(list.sightings, year, regions, comparison, chosen),
    [list, year, regions, comparison, chosen],
  );
  const { cards, changePicture, scrapbook } = useCardPhotos(
    source,
    "list:" + year,
  );
  return (
    <main className="main">
      <button className="under" onClick={close}>
        Back to journal
      </button>
      <h1 tabIndex={-1}>Your sightings list</h1>
      <details>
        <summary>View import details</summary>
        <p>
          {listSpecies(list.sightings).size} countable species · {list.excluded}{" "}
          entries excluded
        </p>
        <p>
          These cards cover the dates on your list. For checklist totals and
          time in the field, use Download My Data.
        </p>
      </details>
      <div className="recap-layout list-recap">
        <div>
          <label>
            List year{" "}
            <select
              value={year}
              onChange={(e) => {
                setYear(Number(e.target.value));
                choose([]);
                setIndex(0);
              }}
            >
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
          {birds.length > 1 && (
            <details>
              <summary>Choose gallery birds · {chosen.length} of 3</summary>
              <p>Leave blank for suggested birds.</p>
              <div className="target-list">
                {birds.map(([sci, name]) => (
                  <label className="check" key={sci}>
                    <input
                      type="checkbox"
                      checked={chosen.includes(sci)}
                      disabled={chosen.length === 3 && !chosen.includes(sci)}
                      onChange={(e) => {
                        choose(
                          e.target.checked
                            ? [...chosen, sci]
                            : chosen.filter((n) => n !== sci),
                        );
                        setIndex(1);
                      }}
                    />
                    {name}
                  </label>
                ))}
              </div>
            </details>
          )}
          <details className="list-comparison">
            <summary>My standout finds</summary>
            {comparison ? (
              <EncounterDetails comparison={comparison} />
            ) : (
              <p role="status">Loading survey data…</p>
            )}
            {failed && (
              <p>World survey data could not load. Reload to retry.</p>
            )}
            {comparison?.card && (
              <button
                onClick={() =>
                  setIndex(cards.findIndex((c) => c.key === "regional-rarity"))
                }
              >
                View standout card
              </button>
            )}
          </details>
          <ThemePicker value={style} change={setStyle} />
          <ScrapbookButton book={scrapbook} card={cards[index]} />
          <FormatPicker value={format} change={setFormat} />
          <label className="check">
            <input
              type="checkbox"
              checked={regions}
              onChange={(e) => {
                setRegions(e.target.checked);
                setIndex(0);
              }}
            />{" "}
            Include region names
          </label>
        </div>
        <StoryPlayer
          scrapbook={scrapbook}
          changePicture={changePicture}
          deckPending={!atlas && !failed}
          cards={cards}
          year={year}
          style={style}
          format={format}
          index={index}
          setIndex={setIndex}
          changeStyle={setStyle}
        />
      </div>
    </main>
  );
}
