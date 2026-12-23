import journal from "./journal.json" with { type: "json" };
export const { birds, days, checklists, minutes } = journal;
export const wren = "Splendid Fairywren",
  king = "Sacred Kingfisher",
  cock = "Red-tailed Black-Cockatoo",
  swan = "Black Swan",
  robin = "Scarlet Robin",
  rosella = "Western Rosella";
export const april = "2026-04-08",
  august = "2026-08-06";
export const get = (name) => birds.find((b) => b.name === name);
export const dateAt = (i) =>
  new Date(Date.UTC(2026, 0, 1 + Number(i))).toISOString().slice(0, 10);
export const indexOfDate = (date) =>
  (Date.parse(date) - Date.UTC(2026, 0, 1)) / 86400000;
export const pretty = (date, long = false) =>
  new Date(date).toLocaleDateString("en-AU", {
    timeZone: "UTC",
    day: "numeric",
    month: long ? "long" : "short",
  });
export const months = Array.from({ length: 12 }, (_, i) => ({
  name: new Date(2026, i, 1).toLocaleString("en-AU", { month: "short" }),
  end: new Date(Date.UTC(2026, i + 1, 0)).toISOString().slice(0, 10),
  dates: days.filter((d) => Number(d.slice(5, 7)) === i + 1),
}));
export const dayBirds = (d) =>
  birds.filter((b) => b.encounters.some((e) => e[0] === d));
export const firsts = (d) => birds.filter((b) => b.first === d);
export const places = (d) => [
  ...new Set(
    birds.flatMap((b) =>
      b.encounters.filter((e) => e[0] === d).map((e) => e[1]),
    ),
  ),
];
export const collection = (d, q = "", filter = "", saved = []) => {
  const priority = [swan, wren, cock, king];
  const rank = (b) =>
    priority.includes(b.name) ? priority.indexOf(b.name) : 10;
  return birds
    .filter(
      (b) =>
        b.date <= d &&
        (b.name + " " + b.scientificName)
          .toLowerCase()
          .includes(q.trim().toLowerCase()) &&
        (filter === "Favourites"
          ? saved.includes(b.name)
          : filter === "First records"
            ? b.first === b.date
            : filter === "With photos"
              ? !!b.pic
              : filter === "Added today"
                ? b.date === d
                : true),
    )
    .sort(
      (a, b) =>
        (d < "2026-12-31"
          ? b.date.localeCompare(a.date) ||
            Number(b.first === d) - Number(a.first === d)
          : rank(a) - rank(b)) || a.name.localeCompare(b.name),
    );
};
