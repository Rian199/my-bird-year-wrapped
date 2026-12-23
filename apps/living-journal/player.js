import {
  king,
  wren,
  swan,
  cock,
  robin,
  april,
  august,
  firsts,
} from "./data.js";
export const cards = [
  {
    id: "cover",
    title: "My 2026 recap",
    name: king,
    metric: 218,
    unit: "species",
  },
  {
    id: "calendar",
    title: "My time in the field",
    metric: 111,
    unit: "birding days",
  },
  {
    id: "firsts",
    title: "Three firsts in a day",
    names: firsts(april).map((b) => b.name),
    date: april,
    place: "Granite Rise, Saltwater Inlet & Wandoo Loop",
  },
  {
    id: "milestone",
    title: "A new milestone",
    name: robin,
    metric: 200,
    unit: "on my life list",
    date: august,
    place: "Saltwater Inlet",
  },
  { id: "photos", title: "Through my lens", names: [king, wren, swan] },
  { id: "favourite", title: "My bird of the year", name: cock },
];
