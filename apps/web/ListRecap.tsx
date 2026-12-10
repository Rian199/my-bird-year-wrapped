"use client";
import { useMemo, useState } from "react";
import { StoryPlayer, ThemePicker } from "./Recaps";
import { sightingsCards } from "../../packages/core/sightings-list";
import type { SightingsList } from "../../packages/core/types";
import { formats, type Style, type Format } from "../../packages/core/stories";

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
  const cards = useMemo(
    () => sightingsCards(list.sightings, year, regions),
    [list, year, regions],
  );
  return (
    <main className="main">
      <button className="under" onClick={close}>
        Back to journal
      </button>
      <h1>Your sightings list</h1>
      <div className="recap-layout">
        <div>
          <label>
            List year{" "}
            <select
              value={year}
              onChange={(e) => {
                setYear(Number(e.target.value));
                setIndex(0);
              }}
            >
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </label>
          <ThemePicker value={style} change={setStyle} />
          <label>
            Image format{" "}
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as Format)}
            >
              {Object.keys(formats).map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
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
          cards={cards}
          year={year}
          style={style}
          format={format}
          index={index}
          setIndex={setIndex}
        />
      </div>
    </main>
  );
}
