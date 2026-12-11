// Each score is a design judgement across the captured variants of one item.
// A zero marks a criterion that does not apply. Totals use the remaining weights.
const criteria = [
  [
    "Bird accuracy",
    16,
    "Species labels, reference markings, bill, feet and tail. Feather records match a bird in the selected journal.",
  ],
  [
    "Hierarchy",
    16,
    "Read each figure, unit, label and date at phone size. Check the entire number for obstruction.",
  ],
  [
    "Composition",
    12,
    "Compare the reading order and gaps between the title, artwork, main figure and footer.",
  ],
  [
    "Artwork finish",
    10,
    "Inspect transparent margins, feather edges, feet and tails against the actual background.",
  ],
  [
    "Typography",
    8,
    "Check numeral shapes, line breaks, long species names and the alignment of list values.",
  ],
  [
    "Consistency",
    8,
    "Compare equivalent rows, captions, styles, recurring controls and footer placement.",
  ],
  [
    "Contrast",
    6,
    "Check small text against a 4.5 to 1 target and large text against 3 to 1. Selection also needs a shape or label.",
  ],
  [
    "Responsive fit",
    8,
    "Inspect native exports, simulated phone layouts, reserved Story margins and narrow screens. Social app placement remains pending.",
  ],
  [
    "Story and copy",
    6,
    "Confirm what was counted, over which period and how ties and regional comparisons are described.",
  ],
  [
    "Brand and link",
    4,
    "Check the app signature, repeatable navigation and the destination of the exported QR code.",
  ],
  [
    "Accessibility",
    6,
    "Check keyboard and touch access, focus, control labels and text equivalents for canvas content.",
  ],
];
const cards = [
  [
    "Cover",
    "The year reads in one sweep. The magpie sits below or beside it, with the two totals grouped together.",
    "43343443340",
    "45544554450",
  ],
  [
    "Checklists",
    "The count and unit stay together. The milestone now has a short, readable date.",
    "44343433340",
    "45545554550",
  ],
  [
    "Most reported",
    "The species and checklist frequency read as one result. The raven has its own space.",
    "44343443340",
    "45444554550",
  ],
  [
    "Top five",
    "One column for names and another for counts replaces five repeated checklist labels.",
    "43343343340",
    "45545554550",
  ],
  [
    "Rarest birds",
    "Five counts show personal frequency and ties. With incomplete artwork coverage, every row uses the same text treatment.",
    "44343443340",
    "05504554450",
  ],
  [
    "Biggest day",
    "The day total leads. The date and tie count sit together, clear of the pelican’s bill.",
    "44343343340",
    "45444554550",
  ],
  [
    "Longest streak",
    "A shorter unit sits beside the pelican feather. The caption identifies its source species.",
    "44343443340",
    "45544554450",
  ],
  [
    "Life list",
    "The total and three examples are distinct. Each species has a full illustration and an aligned label.",
    "44443443340",
    "45545554550",
  ],
  [
    "Time in the field",
    "The feather clears the last digit. The unit and timed checklist count fit together below the total.",
    "43343443340",
    "45544554550",
  ],
  [
    "Distance",
    "A new card shows recorded kilometres. Mark routes as walked to show only the distance on foot.",
    null,
    "45444554550",
  ],
  [
    "Birding days",
    "The number and unit lead into the honeyeater. The caption stays aligned with the lower margin.",
    "44343443340",
    "45544554450",
  ],
  [
    "Busiest months",
    "Three-letter month labels distinguish June and July. Both peak months are named and highlighted.",
    "43343343340",
    "45444554450",
  ],
  [
    "Places",
    "The location count has an explicit unit. The first-visit note stays clear of the Galah.",
    "43343343340",
    "45544554450",
  ],
  [
    "Media",
    "Three aligned counts replace the dense list. The recording tie is visible below the totals.",
    "03303343340",
    "05504554550",
  ],
  [
    "Closing card",
    "The year and thanks read separately from the cormorant. One invitation sits beside the QR.",
    "43343443340",
    "45544554450",
  ],
];
const pages = [
  [
    "Journal overview",
    "The year, bird and totals fit at narrow widths. The recap action keeps its place below the heading.",
    "44343443443",
    "45544554444",
  ],
  [
    "Import records",
    "The file control fits the narrow dialog. Keyboard focus and dismissal stay inside the import flow.",
    "04404443443",
    "05404554544",
  ],
  [
    "Field Journal viewer",
    "The selected style is clear at phone width. Artwork, progress and navigation have separate space.",
    "43343443343",
    "45544554454",
  ],
  [
    "Checklist preview",
    "The checklist count stays visible at phone size, with clearer navigation and a shorter milestone date.",
    "43343443343",
    "45544554554",
  ],
  [
    "Sharing",
    "The image action and return link are grouped above concise instructions for the destination app.",
    "04303443443",
    "05404554554",
  ],
  [
    "Explore birds",
    "Search, favourites and checklist counts fit the narrow layout. Tabs wrap into visible rows.",
    "04404443443",
    "05404554444",
  ],
  [
    "Goals",
    "The measure and target fit the form at narrow widths. The primary action has a larger touch area.",
    "04404443443",
    "05404554544",
  ],
  [
    "Data and credits",
    "Source notes stay readable within the dialog, with a labelled close control and keyboard dismissal.",
    "04404443443",
    "04405554544",
  ],
  [
    "Journal settings",
    "The session status and account actions fit the dialog without horizontal scrolling.",
    "04404443443",
    "05404554544",
  ],
  [
    "Contribute a photo",
    "The cardinal, reference link and contribution action remain visible across the four widths.",
    "44443443443",
    "45444554444",
  ],
  [
    "Bird packs",
    "Country names and download actions fit a single column on small screens. Bird details remain optional.",
    "04404443443",
    "05404554544",
  ],
  [
    "Poster viewer",
    "The bold year and bird separate cleanly. The selected style remains visible above the print.",
    "43343443343",
    "45544554454",
  ],
  [
    "Poster overview",
    "The year stays intact, and the preview stays in its own column beside the totals on tablet.",
    "42243342343",
    "45544554444",
  ],
  [
    "Calendar viewer",
    "Month labels and peaks sit on the same grid. Monthly values are also in the canvas text equivalent.",
    "43343443343",
    "45444554454",
  ],
  [
    "Calendar overview",
    "The calendar and year summary reflow at phone width without crowding the recap action.",
    "04403443443",
    "05404554444",
  ],
  [
    "Choose cards",
    "The checkboxes and reorder arrows have distinct targets. Walking distance and rarity are available below the order.",
    "44343443343",
    "45444554444",
  ],
  [
    "Explore calendar",
    "The tab row wraps above the activity grid. The selected tab retains an underline.",
    "04404443443",
    "05404554444",
  ],
];
const el = (id) => document.getElementById(id);
const make = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
const total = (grades) => {
  if (!grades) return null;
  let points = 0,
    weight = 0;
  criteria.forEach(([, w], i) => {
    const score = Number(grades[i]);
    if (score) {
      points += w * score;
      weight += w;
    }
  });
  return Math.round((200 * points) / weight) / 10;
};
const sections = [cards, pages];
let mode = 0;
const ui = ["style", "format", "width", "item", "zones"];
function refresh() {
  const i = el("item").selectedIndex,
    row = sections[mode][i],
    style = el("style").selectedIndex,
    format = el("format").selectedIndex,
    width = parseInt(el("width").value);
  const guides = !mode && !format && el("zones").checked;
  el("guide").hidden = !!mode || !!format;
  el("safe").hidden = !guides;
  el("width").hidden = !mode;
  el("style").hidden = el("format").hidden = !!mode;
  el("compare").classList.toggle("wide", !!mode && width >= 768);
  el("heading").textContent = row[0];
  el("note").textContent = row[1];
  for (const [k, stage] of ["before", "final"].entries()) {
    const frame = el(stage),
      grades = row[2 + k];
    frame.replaceChildren();
    frame.removeAttribute("style");
    frame.disabled = !grades;
    frame.classList.toggle("guides", guides && !!grades);
    const label =
      (k ? "Revised" : "Before") +
      " · " +
      row[0] +
      " · " +
      (mode ? width + " px" : el("style").value + " " + el("format").value);
    frame.setAttribute(
      "aria-label",
      grades ? "Enlarge " + label : "No previous card",
    );
    el("total" + k).textContent = grades ? total(grades) + " / 100" : "New";
    if (mode) {
      const img = new Image();
      img.src = stage + "-page-" + i + "-" + width + ".webp";
      img.alt = label;
      frame.append(img);
      frame.scrollTop = 0;
    } else {
      frame.style.aspectRatio = ["9 / 16", "4 / 5", "1 / 1"][format];
      if (grades) {
        const offset = k || i < 9 ? i : i - 1,
          rows = k ? 8 : 7;
        frame.style.backgroundImage =
          "url(" + stage + "-" + style + "-" + format + ".webp)";
        frame.style.backgroundSize = "200% " + rows * 100 + "%";
        frame.style.backgroundPosition =
          (offset % 2) * 100 +
          "% " +
          (Math.floor(offset / 2) / (rows - 1)) * 100 +
          "%";
        frame.style.backgroundRepeat = "no-repeat";
      } else frame.textContent = "New distance card";
    }
    frame.onclick = () => {
      const large = el("large");
      large.style.cssText = frame.style.cssText;
      large.replaceChildren(
        ...Array.from(frame.children, (c) => c.cloneNode(true)),
      );
      large.classList.toggle("guides", guides);
      large.style.maxWidth = mode
        ? Math.min(width, 1000) + "px"
        : "min(648px, " + [44, 63, 78][format] + "dvh)";
      large.setAttribute("role", "img");
      large.setAttribute("aria-label", label);
      el("zoom").setAttribute("aria-label", label);
      el("zoom").showModal();
      el("zoom").scrollTop = 0;
    };
  }
  el("scores").replaceChildren();
  criteria.forEach(([name], j) => {
    const tr = make("tr", ""),
      th = make("th", name);
    th.scope = "row";
    tr.append(th);
    for (const grades of row.slice(2)) {
      const n = Number(grades?.[j]) || 0,
        cell = make("td", n || "—");
      if (n && n < 4) cell.className = "low";
      tr.append(cell);
    }
    el("scores").append(tr);
  });
  const hash = [
    mode ? "pages" : "cards",
    i + 1,
    mode ? width : style,
    mode ? 0 : format,
  ].join("/");
  if (location.hash !== "#" + hash) history.replaceState(null, "", "#" + hash);
}
function selectMode(next, index = 0) {
  mode = next;
  ["cards", "pages"].forEach((id, k) =>
    el(id).setAttribute("aria-pressed", String(k === mode)),
  );
  el("item").replaceChildren(
    ...sections[mode].map(
      ([name], i) => new Option(String(i + 1).padStart(2, "0") + " · " + name),
    ),
  );
  el("item").selectedIndex = sections[mode][index] ? index : 0;
  refresh();
}
el("cards").onclick = () => selectMode(0);
el("pages").onclick = () => selectMode(1);
el("large").onclick = () => el("zoom").close();
for (const id of ui) el(id).onchange = refresh;
function step(n) {
  const select = el("item");
  select.selectedIndex =
    (select.selectedIndex + n + select.length) % select.length;
  refresh();
}
el("prev").onclick = () => step(-1);
el("next").onclick = () => step(1);
document.addEventListener("keydown", (e) => {
  if (
    e.target.matches("select,input") ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey ||
    el("zoom").open
  )
    return;
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    step(e.key === "ArrowLeft" ? -1 : 1);
  }
});
for (const [name, weight, note] of criteria) {
  const block = make("div", "");
  block.append(make("strong", name + " · " + weight + "%"), make("p", note));
  el("method").append(block);
}
el("download").onclick = () => {
  const lines = [
    [
      "Review",
      "Item",
      "Version",
      ...criteria.map(([name]) => name),
      "Weighted score",
      "Review note",
    ],
  ];
  sections.forEach((items, k) =>
    items.forEach(([title, note, old, current]) =>
      [old, current].forEach((s, i) => {
        if (s)
          lines.push([
            k ? "Page" : "Card",
            title,
            i ? "Revised" : "Before",
            ...Array.from(s, (c) => (c === "0" ? "N/A" : c)),
            total(s),
            note,
          ]);
      }),
    ),
  );
  const csv = lines
    .map((fields) =>
      fields.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "my-bird-year-design-review.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
const [view, no, variant, ratio] = location.hash.slice(1).split("/");
if (view === "pages")
  el("width").selectedIndex = Math.max(
    0,
    [320, 390, 768, 1440].indexOf(Number(variant)),
  );
else if (view === "cards") {
  el("style").selectedIndex = [0, 1, 2].includes(+variant) ? +variant : 0;
  el("format").selectedIndex = [0, 1, 2].includes(+ratio) ? +ratio : 0;
}
selectMode(view === "pages" ? 1 : 0, Number(no) - 1);
