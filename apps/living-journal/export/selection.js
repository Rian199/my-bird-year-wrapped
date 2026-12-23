import { cards as player } from "../player.js";
import { identity, printCard } from "../../../packages/core/recap.ts";
import { photoSubjects } from "../../web/card-pictures.ts";
export const defaultStyle = "Leafy Journal";
// Keep the stored style ID stable for existing selections and renderer lookups.
export const styleName = (id) => (id === "Cinematic" ? "Wild Gallery" : id);
export const label = (card) =>
  card.title === "Double Century"
    ? card.title + (card.id.includes("life") ? " · Life list" : " · Year list")
    : card.title;
export function selectCards({ all, highlights }, mode, custom, one) {
  const lookup = (id) => all.find((c) => identity(c) === id);
  const ids =
    mode === "Custom"
      ? custom
      : mode === "Highlights"
        ? highlights
        : mode === "One picture"
          ? [one]
          : all.map(identity);
  return ids.map(lookup).filter(Boolean);
}
export function review(cards, omit, exact, places) {
  return cards
    .filter(
      (c) =>
        (!c.sensitive || places) &&
        !photoSubjects(c).some((n) => omit.includes(n)),
    )
    .map((c) => printCard(c, exact, places));
}

// Keep the player's subjects in the same privacy pass as the other cards.
export function styleDeck(deck, period, style) {
  if (style !== "Cinematic" || period !== "2026") return deck;
  const matches = {
    cover: "cover",
    "firsts-day": "firsts",
    "milestone-life-200": "milestone",
    photography: "photos",
    closing: "favourite",
  };
  return {
    ...deck,
    all: deck.all.map((c) => {
      const screen = player.find((s) => s.id === matches[identity(c)]);
      if (!screen) return c;
      const card = { ...c, title: screen.title };
      if (screen.id === "milestone") card.detail = screen.unit;
      if (screen.place) card.placeLabel = screen.place;
      if (screen.names) {
        card.layout = "gallery";
        card.rows = screen.names;
        delete card.photoSpecies;
      }
      return card;
    }),
  };
}
