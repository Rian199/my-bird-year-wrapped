import { expect, test, type Page } from "@playwright/test";
import { ZipReader, Uint8ArrayReader } from "@zip.js/zip.js";
import AxeBuilder from "@axe-core/playwright";
import { readFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { appURL } from "../../packages/core/app-address.ts";
const fixtures = resolve("tests/fixtures");
async function importFile(
  page: Page,
  name: string,
  keep = false,
  replace = false,
) {
  await expect(page.locator(".style-startup")).toBeHidden();
  if (!(await page.getByLabel("Choose my sightings file").isVisible()))
    await page
      .getByRole("button", { name: "Import records", exact: true })
      .first()
      .click();
  await page
    .getByLabel("Choose my sightings file")
    .setInputFiles(resolve(fixtures, name));
  if (replace)
    await page
      .getByRole("button", { name: "Replace records", exact: true })
      .click();
  if (name === "media.csv")
    await expect(page.getByText("Media added.", { exact: true })).toBeVisible();
  else await expect(page.locator(".overview-result")).toBeVisible();
  if (keep) {
    await page
      .getByRole("button", { name: "Keep on this device", exact: true })
      .click();
    await expect(page.getByText("Journal saved on this device.")).toBeVisible();
  }
  await expect(page.getByRole("dialog")).not.toBeVisible();
}
test("phone visitors see their own import first and both examples stay labelled", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const guide = page.getByText("Get my eBird or Merlin file", { exact: true });
  await expect(guide).toBeInViewport();
  await expect(
    page.getByText(/saved to your Merlin Life List/).filter({ visible: true }),
  ).toBeVisible();
  const picker = page.getByLabel("Choose my sightings file");
  const examples = page.getByRole("complementary", {
    name: "What will my journal look like?",
  });
  await expect(examples).toContainText("fictional sightings");
  const pickBox = await picker.boundingBox();
  expect((await examples.boundingBox())!.y).toBeGreaterThanOrEqual(
    pickBox!.y + pickBox!.height,
  );
  for (const [name, hash] of [
    ["Open sample journal", "overview"],
    ["Play sample recap", "recaps"],
  ]) {
    await examples.getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp("/sample/#" + hash + "$"));
    await expect(
      page.getByRole("button", { name: /Sample journal/ }),
    ).toBeInViewport();
    await page.goBack();
  }
});

test("mobile sample exports offer personal photos immediately and restore sample photos", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sample/#recaps");
  await page.getByRole("button", { name: "Customise & export" }).click();
  const studio = page.getByRole("dialog", { name: "Customise and export" });
  const add = studio.getByRole("button", {
    name: "Replace illustrations with your own photos",
  });
  await expect(add).toBeInViewport({ ratio: 1 });
  await expect(
    studio.locator(".samplePhotos + .photoPrompt + .privacy"),
  ).toHaveCount(1);
  await add.click();
  const preview = studio.locator(".proof canvas");
  const personal = /Personal framed photograph of Sacred Kingfisher/;
  await studio
    .getByLabel("Add photo of Sacred Kingfisher")
    .setInputFiles(resolve("public/art/photographs/todiramphus-sanctus.webp"));
  await expect(preview).toHaveAccessibleName(personal);
  await studio.getByRole("button", { name: "Done" }).click();
  const edit = studio.getByRole("button", { name: "Add or edit your photos" });
  await expect(edit).toBeFocused();
  await studio.getByLabel("Use sample photos where available").check();
  await expect(preview).toHaveAccessibleName(personal);
  await edit.click();
  await studio
    .getByRole("button", { name: "Remove photo of Sacred Kingfisher" })
    .click();
  await expect(preview).toHaveAccessibleName(
    /Sample framed photograph of Sacred Kingfisher/,
  );
  await studio.getByRole("button", { name: "Done" }).click();
  await expect(add).toBeFocused();
});

test("an unavailable illustration offers a local photo on the preview only", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/art/illustrated/todiramphus-sanctus.png", (route) =>
    route.abort(),
  );
  await page.goto("/sample/#recaps");
  await page.getByRole("button", { name: "Customise & export" }).click();
  const studio = page.getByRole("dialog", { name: "Customise and export" });
  const warning = studio.getByRole("button", {
    name: /No illustration available for Sacred Kingfisher.*Add your own photo/,
  });
  await expect(warning).toBeInViewport({ ratio: 1 });
  await expect(studio.locator(".proof canvas")).not.toHaveAccessibleName(
    /No illustration/,
  );
  await warning.click();
  await expect(
    studio.getByText("No illustration available", { exact: true }),
  ).toBeVisible();
  await studio
    .getByLabel("Add photo of Sacred Kingfisher")
    .setInputFiles(resolve("public/art/photographs/todiramphus-sanctus.webp"));
  await expect(studio.locator(".proof canvas")).toHaveAccessibleName(
    /Personal framed photograph of Sacred Kingfisher/,
  );
  const done = studio.getByRole("button", { name: "Done" });
  await done.click();
  await expect(
    studio.getByRole("button", { name: "Add or edit your photos" }),
  ).toBeVisible();
  await expect(warning).toHaveCount(0);
  await studio.getByRole("button", { name: "Add or edit your photos" }).click();
  await studio
    .getByRole("button", { name: "Remove photo of Sacred Kingfisher" })
    .click();
  await done.click();
  await expect(warning).toBeVisible();
  await studio.getByRole("button", { name: "Next export card" }).click();
  await expect(studio.locator(".proof canvas")).toHaveAccessibleName(
    /First Flock/,
  );
  await expect(warning).toHaveCount(0);
});

test("phone visitors can return to their favourites after removing the last bird on a page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "mbyp-favourites",
      JSON.stringify([
        "Black Swan",
        "Splendid Fairywren",
        "Sacred Kingfisher",
        "Western Rosella",
      ]),
    );
  });
  await page.goto("/sample/#explore");
  await page.getByLabel("Filter species").selectOption("Favourites");
  await page.getByLabel("Next plates").click();
  const last = page.getByRole("button", { name: /Western Rosella/ });
  await last.click();
  await page.keyboard.press("Escape");
  await expect(last).toBeFocused();
  await last.click();
  await page.getByRole("button", { name: "Favourited" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".plate")).toHaveCount(3);
  await expect(page.locator(".plate").first()).toBeFocused();
  await expect(page.getByLabel("Next plates")).toBeDisabled();
});

test("phone visitors see privacy and image downloads when sample video is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "VideoEncoder", { value: undefined }),
  );
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/sample/#recaps");
  await page.getByRole("button", { name: "Customise & export" }).click();
  const studio = page.getByRole("dialog", { name: "Customise and export" });
  await expect(studio.getByText("Exact dates on")).toBeInViewport({ ratio: 1 });
  const privacyRow = await studio.locator(".privacy summary").boundingBox();
  const footer = await studio.locator(".studioFoot").boundingBox();
  expect(privacyRow!.y + privacyRow!.height).toBeLessThanOrEqual(
    footer!.y + 0.5,
  );
  await expect(
    studio.getByText(/Video export is unavailable/),
  ).toBeInViewport();
  await expect(
    studio.getByRole("button", { name: "Download video" }),
  ).toHaveCount(0);
  await expect(
    studio.getByRole("button", { name: "Save current picture" }),
  ).toBeEnabled();
  await studio.getByText("Privacy", { exact: true }).click();
  await studio.getByLabel("Show exact dates").uncheck();
  await expect(studio.getByText("Exact dates off")).toBeInViewport({
    ratio: 1,
  });
  await studio.getByText("Privacy", { exact: true }).click();
  await expect(
    studio.getByRole("button", { name: /Replace illustrations/ }),
  ).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Customise & export" }),
  ).toBeFocused();
});

test("mobile export keeps keyboard focus through style selection, cancellation and download", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: async () => {} });
  });
  await page.goto("/sample/#recaps");
  const opener = page.getByRole("button", { name: "Customise & export" });
  await opener.press("Enter");
  const studio = page.getByRole("dialog", { name: "Customise and export" });
  const wild = studio.getByRole("button", { name: "Wild Gallery" });
  const privacy = studio.locator(".privacy summary");
  const square = studio.getByRole("button", { name: /Square/ });
  const png = studio.getByRole("button", { name: "Save current picture" });
  const zip = studio.getByRole("button", {
    name: /^Download all \d+ pictures$/,
  });
  await expect(png).toBeEnabled();
  await studio.locator(".swatches button").nth(8).focus();
  await page.keyboard.press("Tab");
  await expect(wild).toBeFocused();
  await expect(wild).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(wild).toHaveAttribute("aria-pressed", "true");
  await expect(wild).toHaveCSS("outline-width", "3px");
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(square).toBeFocused();
  await expect(square).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(square).toHaveAttribute("aria-pressed", "true");
  await privacy.click();
  await studio.getByLabel("Show place names").check();
  await expect(privacy).toContainText("Places on");
  await privacy.click();
  await studio.getByRole("button", { name: "Leafy Journal" }).click();
  await expect(privacy).not.toContainText("Places on");
  await expect(zip).toBeEnabled();
  const downloads: string[] = [];
  page.on("download", (file) => downloads.push(file.suggestedFilename()));
  await zip.press("Enter");
  await expect(studio.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(studio.getByText("Export cancelled.")).toBeVisible();
  await expect(zip).toBeFocused();
  const saved = page.waitForEvent("download");
  await png.press("Enter");
  const file = await saved;
  const bytes = await readFile((await file.path())!);
  expect(downloads).toEqual([file.suggestedFilename()]);
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([
    1080, 1080,
  ]);
  await expect(png).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(studio).not.toBeVisible();
  await expect(opener).toBeFocused();
});

test("sample exports show exact dates by default and respect an opt-out across months", async ({
  page,
}) => {
  await page.goto("/sample/#recaps");
  await page.getByRole("button", { name: "Customise & export" }).click();
  const studio = page.getByRole("dialog", { name: "Customise and export" });
  const exact = studio.getByLabel("Show exact dates");
  const period = studio.getByLabel("Recap period");
  await studio.getByText("Privacy", { exact: true }).click();
  await expect(exact).toBeChecked();
  await studio.getByRole("button", { name: "Next export card" }).click();
  const preview = studio.getByRole("img", { name: /First Flock/ });
  await expect(preview).toHaveAccessibleName(/7 Jan 2026/);
  await exact.uncheck();
  await expect(preview).toHaveAccessibleName(/Jan 2026/);
  await expect(preview).not.toHaveAccessibleName(/7 Jan 2026/);
  await period.selectOption("2026-04");
  await expect(exact).not.toBeChecked();
});

test("an empty observation export stays on the import screen and a retry works", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".style-startup")).toBeHidden();
  const header = (await readFile(resolve(fixtures, "mixed.csv"), "utf8")).split(
    "\n",
  )[0];
  await page.getByLabel("Choose my sightings file").setInputFiles({
    name: "MyEBirdData.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(header),
  });
  const panel = page.locator(".import-action");
  await expect(panel.getByRole("alert")).toContainText("no records");
  await expect(panel).toBeFocused();
  await importFile(page, "mixed.csv");
  await expect(page.locator(".journal-stats")).toContainText("3 birding days");
});

test("a slow guide screenshot leaves the download help in place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/guide/request-button.webp", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/");
  await expect(page.locator(".style-startup")).toBeHidden();
  await page.getByText("Get my eBird or Merlin file", { exact: true }).click();
  const shot = page.locator('img[src$="/guide/request-button.webp"]');
  const help = page.getByText("Where is my download?", { exact: true });
  let reserved: number;
  try {
    await shot.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    reserved = (await shot.boundingBox())!.height;
    await help.click();
    await expect(page.getByText(/under iCloud Drive/)).toBeVisible();
  } finally {
    release();
  }
  await shot.scrollIntoViewIfNeeded();
  await shot.evaluate((img: HTMLImageElement) => img.decode());
  expect(reserved).toBeGreaterThan(50);
  expect(Math.abs((await shot.boundingBox())!.height - reserved)).toBeLessThan(
    1,
  );
  await expect(page.getByText(/under iCloud Drive/)).toBeVisible();
});

test("a first-time visitor can follow the export guide and import the emailed ZIP", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  const guide = page.getByText("Get my eBird or Merlin file", {
    exact: true,
  });
  await expect(page.locator(".style-startup")).toBeHidden();
  await expect(guide).toBeInViewport();
  await guide.focus();
  await page.keyboard.press("Enter");
  const download = page.getByRole("link", {
    name: "Open eBird’s download page",
  });
  await expect(download).toBeVisible();
  await expect(download).toHaveAttribute(
    "href",
    "https://ebird.org/downloadMyData",
  );
  await expect(download).toHaveAttribute("target", "_blank");
  await expect(
    page.getByRole("button", { name: "Phone or tablet", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("link", { name: /Enlarge eBird request/ }),
  ).toHaveAttribute("href", /request-button.webp$/);
  await expect(
    page.getByText("https://ebird.org/downloadMyData", { exact: true }),
  ).toBeVisible();
  await page.getByText("Where is my download?").click();
  await expect(page.getByText(/under iCloud Drive/)).toBeVisible();
  await page.getByRole("button", { name: "Computer", exact: true }).click();
  await expect(
    page.getByRole("link", { name: /Enlarge eBird request/ }),
  ).toHaveAttribute("href", /request-observations.webp$/);
  await expect(page.getByText(/Open File Explorer/)).toBeVisible();
  await page.getByText("Still waiting for the email?").click();
  await expect(page.getByText(/Junk or Spam/)).toBeVisible();
  await page.getByText("Show me the buttons").click();
  await expect(
    page.getByRole("link", { name: /Enlarge journal recap/ }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.getByRole("button", { name: "I already have my file" }).click();
  await expect(page.getByLabel("Choose my sightings file")).toBeFocused();
  await importFile(page, "MyEBirdData.zip");
  await expect(page.locator(".journal-stats")).toContainText("3 birding days");
  await expect(page.locator("main h1")).toBeFocused();
  await expect(
    page.getByRole("button", { name: "View my recap" }),
  ).toBeInViewport();
  await expect(page.locator(".storage-state")).toContainText(
    "This session only",
  );
  const info = page.getByRole("button", { name: "View import details" });
  await info.click();
  const details = page.getByRole("dialog", { name: "Import details" });
  await expect(details).toContainText("MyEBirdData.zip");
  await expect(details).toContainText("2026, 2025");
  await expect(details).toContainText("Duplicate rows");
  await expect(details).toContainText("Undated checklists");
  await page.keyboard.press("Escape");
  await expect(details).not.toBeVisible();
  await page.getByRole("button", { name: "View my recap" }).click();
  await expect(
    page.getByRole("button", { name: "All cards", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".player")).toHaveAttribute("data-format", "Story");
  await expect(page.locator(".format-picker .format-heading")).toHaveText([
    "Story 9:16",
    "Portrait 4:5",
    "Square 1:1",
  ]);
  await expect(
    page.getByRole("button", { name: "Save picture" }),
  ).toBeEnabled();
});
test("Leafy Journal default, story navigation, theme and social PNG dimensions", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const portraits = new Set<string>();
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (response.ok() && /\/(art\/(cutouts|illustrated)|album)\//.test(path))
      portraits.add(path);
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Start with eBird or Merlin" }),
  ).toBeVisible();
  await expect(page.locator(".journal-stats, .player")).toHaveCount(0);
  await expect(page.getByText(/No sign-up needed/)).toBeVisible();
  const sample = page.getByRole("link", {
    name: "Sample recap editor",
    exact: true,
  });
  await expect(sample).toHaveText(/Sample recap editor/);
  await sample.click();
  await expect(
    page.getByRole("heading", { name: "Sample recap" }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveAccessibleName(/Sample recap/);
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /Sample 2026 recap/ }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await mkdir("test-results/screens", { recursive: true });
  await page.screenshot({ path: "test-results/screens/overview.png" });
  await page.getByRole("button", { name: "Open sample recap" }).click();
  await expect(page.getByText("Share all 17 cards")).toBeVisible();
  await page.getByRole("button", { name: "Highlights", exact: true }).click();
  await expect(page.getByText("Share all 7 cards")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Leafy Journal / }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Next card" }).click();
  await page.getByRole("button", { name: "Next card" }).click();
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /3 firsts in a day.*41 species.*3 new to my records/,
  );
  await expect(
    page.getByRole("button", { name: "Save picture" }),
  ).toBeEnabled();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-card",
    "firsts-day",
  );
  expect(
    [...portraits].some((path) => path.endsWith("/album/D514DE80.webp")),
  ).toBe(true);
  await page.getByText("Artwork credits", { exact: true }).click();
  await expect(
    page.getByRole("link", {
      name: "Western Rosella · Bird Album by Huashu · AI illustration · CC BY 4.0",
      exact: true,
    }),
  ).toHaveAttribute("href", "https://birdalbum.com/birds/western-rosella/");
  await page.getByText("Artwork credits", { exact: true }).click();
  await page.screenshot({ path: "test-results/screens/story.png" });
  await page.addScriptTag({
    path: createRequire(import.meta.url).resolve("jsqr"),
  });
  for (const [name, height] of [
    ["Story", 1920],
    ["Portrait", 1350],
    ["Square", 1080],
  ] as const) {
    await page
      .getByRole("button", { name: new RegExp("^" + name + " ") })
      .click();
    await expect(page.locator("canvas")).toHaveAttribute(
      "height",
      String(height),
    );
    const event = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save picture" }).click();
    await page
      .getByRole("button", { name: "Download picture", exact: true })
      .click();
    await page.getByRole("button", { name: "Close sharing" }).click();
    const png = await readFile((await (await event).path())!);
    const destination = await page.evaluate(async (encoded) => {
      const image = new Image();
      image.src = "data:image/png;base64," + encoded;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width / 2;
      canvas.height = image.height / 2;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const reader = (
        window as unknown as { jsQR: typeof import("jsqr").default }
      ).jsQR;
      return reader(pixels.data, pixels.width, pixels.height)?.data;
    }, png.toString("base64"));
    expect(destination).toBeUndefined();
    expect(png.readUint32BE(16)).toEqual(1080);
    expect(png.readUint32BE(20)).toEqual(height);
  }
  for (const theme of [
    "Field Journal",
    "Leafy Journal",
    "Watercolour",
    "Calendar",
    "Poster",
  ]) {
    await page
      .getByRole("button", { name: new RegExp("^" + theme + " ") })
      .click();
    await expect(
      page.getByRole("button", { name: new RegExp("^" + theme + " ") }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByLabel("Recap viewer").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("canvas")).toHaveAccessibleName(/standout finds/i);
  expect(errors).toEqual([]);
});
test("direct guest ZIP, cancellation, device persistence, supplemental file, undo and clear", async ({
  page,
}) => {
  await page.goto("/");
  const sent: string[] = [];
  page.on("request", (r) => sent.push(r.url() + " " + (r.postData() ?? "")));
  await importFile(page, "MyEBirdData.zip", true);
  expect(sent.join("\n")).not.toMatch(
    /FIELD_PRIVATE|Banksia Loop|S990000001|MyEBirdData.zip/,
  );
  await expect(page.getByText("My journal", { exact: true })).toBeVisible();
  await expect(page.locator(".journal-stats")).toContainText("4 species");
  await page.reload();
  await expect(page.locator(".journal-stats")).toContainText("4 species");
  await page
    .getByRole("button", { name: "Import records", exact: true })
    .first()
    .click();
  await page
    .getByLabel("Choose my sightings file")
    .setInputFiles(resolve(fixtures, "partial-life-list.csv"));
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Download My Data",
  );
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Import records" }).first().click();
  await page
    .getByLabel("Choose my sightings file")
    .setInputFiles(resolve(fixtures, "replacement.csv"));
  await expect(page.locator(".import-action")).toContainText(
    "open Your journal and choose Restore previous journal",
  );
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.locator(".journal-stats")).toContainText("3 birding days");
  await importFile(page, "replacement.csv", false, true);
  await expect(page.locator(".journal-stats")).toContainText("2 birding days");
  await page.getByRole("button", { name: "Your journal" }).click();
  await page.getByRole("button", { name: "Restore previous journal" }).click();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.locator(".journal-stats")).toContainText("3 birding days");
  await importFile(page, "media.csv");
  await page.getByRole("button", { name: "Your journal" }).click();
  await page.getByText("Clear device data", { exact: true }).click();
  await page.getByRole("button", { name: "Confirm clear journal" }).click();
  await expect(
    page.getByRole("heading", { name: "Start with eBird or Merlin" }),
  ).toBeVisible();
});
test("a sample recap keeps its data and style separate from a saved journal", async ({
  page,
}) => {
  await page.goto("/");
  await importFile(page, "MyEBirdData.zip", true);
  await expect(page.locator(".journal-stats")).toContainText("4 species");
  await page.goto("/#demo");
  await expect(
    page.getByRole("heading", { name: "Sample recap" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Watercolour / }).click();
  await expect(page.locator("canvas")).toHaveAccessibleName(/Sample recap/);
  await page.getByRole("link", { name: "Back to my journal" }).click();
  await expect(page.locator(".journal-stats")).toContainText("4 species");
  await expect(page.locator(".overview-result")).toHaveAttribute(
    "data-style",
    "Leafy Journal",
  );
  await page.getByRole("button", { name: "View my recap" }).click();
  await expect(page.locator("canvas")).not.toHaveAccessibleName(/Sample recap/);
  await page.getByRole("button", { name: /^Portrait 4:5/ }).click();
  await expect(page.locator(".player")).toHaveAttribute(
    "data-format",
    "Portrait",
  );
  await page.reload();
  await expect(page.locator(".player")).toHaveAttribute(
    "data-format",
    "Portrait",
  );
  await expect(
    page.getByRole("heading", { name: "Your recap · 2026" }),
  ).toBeVisible();
});
test("explore, calendar, trip recap and goals use the imported history", async ({
  page,
}) => {
  await page.goto("/");
  await importFile(page, "mixed.csv");
  await page.getByRole("button", { name: "Explore", exact: true }).click();
  await page.getByRole("searchbox").fill("Black Swan");
  await page.getByText("Black Swan", { exact: true }).click();
  await expect(page.getByText(/67% encounter rate/)).toBeVisible();
  await page.getByRole("button", { name: "Places", exact: true }).click();
  await page.getByRole("button", { name: "Trips", exact: true }).click();
  await page.getByLabel("Trip name").fill("Summer walk");
  await page.getByLabel("From", { exact: true }).fill("2026-01-03");
  await page.getByLabel("Through").fill("2026-01-03");
  await page.getByRole("button", { name: "Save trip" }).click();
  await expect(page.getByText("Summer walk", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Goals", exact: true }).click();
  await page.getByLabel("Target").fill("10");
  await page.getByRole("button", { name: "Save goal" }).click();
  await page.getByRole("button", { name: "Continue for now" }).click();
  await expect(page.getByText(/4 of 10/)).toBeVisible();
  await page.getByRole("button", { name: "Recaps", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Period", exact: true })
    .selectOption("trip");
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /My birding trip.*3\. species.*2 first records/i,
  );
  await page.getByRole("button", { name: "Highlights", exact: true }).click();
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /3 species.*2 new to my records/i,
  );
});
test("narrow layout, story navigation, reading order and accessibility", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: "Sample recap editor" }).click();
  await expect(
    page.getByRole("button", { name: "Save picture" }),
  ).toBeEnabled();
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  const viewer = page.locator(".print-wrap"),
    rect = (await viewer.boundingBox())!;
  const x = rect.x + rect.width * 0.8,
    y = rect.y + rect.height * 0.5;
  if (browserName === "chromium") {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x - 110, y }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else if (await page.evaluate(() => "Touch" in window)) {
    await viewer.dispatchEvent("touchstart", {
      touches: [{ clientX: x, clientY: y }],
    });
    await viewer.dispatchEvent("touchend", {
      changedTouches: [{ clientX: x - 110, clientY: y }],
    });
  } else {
    await page.getByLabel("Recap viewer").focus();
    await page.keyboard.press("ArrowRight");
  }
  await expect(page.locator("canvas")).toHaveAccessibleName(/First Flock/);
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-card",
    "milestone",
  );
  await page.screenshot({ path: "test-results/screens/mobile.png" });
  const result = await new AxeBuilder({ page })
    .withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
      "wcag22a",
      "wcag22aa",
    ])
    .analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
});

test("exporting a selected deck preserves social aspect ratio, order, month and private defaults", async ({
  page,
}) => {
  await page.goto("/#demo");
  await page.getByRole("button", { name: /^Watercolour / }).click();
  await page
    .getByRole("combobox", { name: "Period", exact: true })
    .selectOption("month");
  await page
    .getByRole("combobox", { name: "Month", exact: true })
    .selectOption("01");
  await expect(
    page.getByRole("button", { name: "All cards", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Edit cards" }).click();
  await page.getByRole("button", { name: "Move First Flock up" }).click();
  await page.getByRole("checkbox", { name: /My time in the field/ }).uncheck();
  await page.getByRole("button", { name: "Done editing" }).click();
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Prepare pictures" }).click();
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download all pictures" }).click();
  const archive = new ZipReader(
    new Uint8ArrayReader(await readFile((await (await event).path())!)),
  );
  const entries = await archive.getEntries();
  await archive.close();
  expect(entries[0].filename).toBe("01-milestone.png");
  expect(entries.some((e) => /patch|rank|thanks|effort/.test(e.filename))).toBe(
    false,
  );
  expect(entries.length).toBeGreaterThan(4);
});

test("patch goals, private species history, reimport differences and source records", async ({
  page,
}) => {
  await page.goto("/");
  await importFile(page, "mixed.csv", true);
  await buttonByName("Explore").click();
  await buttonByName("Calendar").click();
  await page.getByText("Recorded effort and counts").click();
  await expect(page.getByText("95 min", { exact: true })).toBeVisible();
  await buttonByName("Places").click();
  await buttonByName("Group into a patch").click();
  await page.getByLabel("Patch name").fill("My garden");
  await page.getByRole("checkbox", { name: "Banksia Loop" }).check();
  await buttonByName("Save patch").click();
  await page.getByText("My garden", { exact: true }).click();
  await expect(
    page.getByText(/checklists · .* species · .* birding days/),
  ).toBeVisible();
  await buttonByName("Birds").click();
  await page.getByText("Australian Magpie", { exact: true }).click();
  await expect(page.getByText(/FIELD_PRIVATE/).first()).toBeVisible();
  await buttonByName("Favourite species").click();
  await page.getByText("Add a private note").click();
  await page.getByLabel("Private species note").fill("Favourite garden bird");
  await buttonByName("Save note").click();
  await buttonByName("Goals").click();
  await page.getByLabel("Target").fill("9");
  await page.getByText("Dates and patch", { exact: true }).click();
  await page
    .getByRole("combobox", { name: "Patch", exact: true })
    .selectOption({ label: "My garden" });
  await buttonByName("Save goal").click();
  await expect(page.getByText(/of 9 · My garden/)).toBeVisible();
  await buttonByName("Overview").click();
  await expect(page.getByText(/Coverage is incomplete/)).toBeVisible();
  await expect(page.getByText("Compare species by year")).toHaveCount(0);
  await buttonByName("Recaps").click();
  await page.getByText("How this was calculated").click();
  await page.getByText(/Supporting records ·/).click();
  await expect(page.getByText(/S990000001/).first()).toBeVisible();
  await buttonByName("Import records").first().click();
  await page
    .getByLabel("Choose my sightings file")
    .setInputFiles(resolve(fixtures, "replacement.csv"));
  await expect(
    page.getByText(/Checklists · \d+ added · \d+ changed · \d+ removed/),
  ).toBeVisible();
  function buttonByName(name: string) {
    return page.getByRole("button", { name, exact: true });
  }
});

test("share hands the current image or ordered image deck to the device on a user gesture", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: (data: ShareData) => Boolean(data.files?.length),
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        document.body.dataset.shareFields = Object.keys(data).join(",");
        document.body.dataset.shareFiles = JSON.stringify(
          data.files?.map((f) => [f.name, f.type, f.size]),
        );
        document.body.dataset.shareActive = String(
          navigator.userActivation?.isActive ?? true,
        );
        document.body.dataset.dimensions = JSON.stringify(
          await Promise.all(
            (data.files ?? []).map(async (f) => {
              const header = new DataView(await f.slice(16, 24).arrayBuffer());
              return [header.getUint32(0), header.getUint32(4)];
            }),
          ),
        );
      },
    });
  });
  async function shareFilesOnly() {
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByText(/add a caption|edit caption|use suggested caption/i),
    ).toHaveCount(0);
    await dialog.getByRole("button", { name: "Choose an app" }).click();
    await expect(dialog.locator(".download-guide")).toHaveCount(0);
    await expect(page.locator("body")).toHaveAttribute(
      "data-share-fields",
      "files",
    );
  }
  await page.goto("/");
  await page.getByRole("link", { name: "Sample recap editor" }).click();
  await page
    .getByRole("button", { name: "Share picture", exact: true })
    .click();
  await shareFilesOnly();
  await page.getByRole("button", { name: "Close sharing" }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-share-files",
    /01-cover.png/,
  );
  await expect(page.locator("body")).toHaveAttribute(
    "data-share-active",
    "true",
  );
  await page.getByRole("button", { name: "Next card" }).click();
  await page
    .getByRole("button", { name: "Share picture", exact: true })
    .click();
  await shareFilesOnly();
  await page.getByRole("button", { name: "Close sharing" }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-share-files",
    /02-milestone.png/,
  );
  await page.getByRole("button", { name: /Share as a Post/ }).click();
  const strip = page.getByRole("group", { name: "Pictures in sharing order" });
  await expect(strip.getByRole("button")).toHaveCount(17);
  await strip.getByRole("button", { name: /Picture 2 of 17/ }).click();
  await expect(page.locator(".review canvas")).toHaveAttribute(
    "data-card",
    "milestone",
  );
  await shareFilesOnly();
  const files = JSON.parse(
    (await page.locator("body").getAttribute("data-share-files"))!,
  ) as Array<[string, string, number]>;
  expect(files[0][0]).toContain("01-cover.png");
  expect(files.length).toBe(17);
  expect(files.at(-1)?.[0]).toContain("17-favourite.png");
  expect(
    files.every(
      ([name, type, size]) =>
        !name.includes("patches") && type === "image/png" && size > 1000,
    ),
  ).toBe(true);
  await expect(page.locator("body")).toHaveAttribute(
    "data-dimensions",
    JSON.stringify(Array(17).fill([1080, 1350])),
  );
  await page.getByRole("button", { name: "Close sharing" }).click();
  await page.getByRole("button", { name: /Share as a Story/ }).click();
  await shareFilesOnly();
  await expect(page.locator("body")).toHaveAttribute(
    "data-dimensions",
    JSON.stringify(Array(17).fill([1080, 1920])),
  );
  const storyFiles = JSON.parse(
    (await page.locator("body").getAttribute("data-share-files"))!,
  ) as [string, string, number][];
  expect(storyFiles.map((f) => f[0])).toEqual(files.map((f) => f[0]));
  await expect(page.locator("body")).toHaveAttribute(
    "data-share-active",
    "true",
  );
  await page.getByRole("button", { name: "Close sharing" }).click();
  await page.getByRole("button", { name: /^Square 1:1/ }).click();
  await page.getByRole("button", { name: /Share as a Post/ }).click();
  await shareFilesOnly();
  await expect(page.locator("body")).toHaveAttribute(
    "data-dimensions",
    JSON.stringify(Array(17).fill([1080, 1080])),
  );
});

test("a privacy change cancels a ZIP already being packed", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByLabel("Choose my sightings file")).toBeVisible();
  await importFile(page, "mixed.csv");
  await page.getByRole("button", { name: "View my recap" }).click();
  await page.getByRole("button", { name: /Share as a Story/ }).click();
  const dialog = page.getByRole("dialog", { name: "Share your recap" });
  const zip = dialog.getByRole("button", {
    name: "Download all pictures",
  });
  await expect(zip).toBeEnabled();
  await dialog.getByText("Privacy options").click();
  // Pause the first PNG read so this exercises cancellation after packing
  // starts, independent of file size and host speed.
  await page.evaluate(() => {
    const stream = File.prototype.stream;
    File.prototype.stream = function () {
      const source = stream.call(this);
      if (this.type !== "image/png") return source;
      File.prototype.stream = stream;
      return source.pipeThrough(
        new TransformStream({
          async start() {
            document.body.dataset.packing = "true";
            await new Promise<void>((resolve) =>
              window.addEventListener("resume-zip", () => resolve(), {
                once: true,
              }),
            );
          },
        }),
      );
    };
  });
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await zip.click();
  await expect(page.locator("body")).toHaveAttribute("data-packing", "true");
  await expect(zip).toBeDisabled();
  await dialog.getByLabel("Show exact dates").uncheck();
  await page.evaluate(() => window.dispatchEvent(new Event("resume-zip")));
  await expect(zip).toBeEnabled();
  const saved = page.waitForEvent("download");
  await zip.click();
  await (await saved).path();
  await expect(zip).toBeEnabled();
  expect(downloads).toEqual(["my-bird-year-2026-images.zip"]);
});

test("a tap on Privacy options still opens it when the Story finishes encoding", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#demo");
  await page.getByRole("button", { name: "Highlights", exact: true }).click();
  // Let the download guide appear between pointer down and pointer up.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", { value: () => false });
    const resume = new Promise<void>((resolve) =>
      window.addEventListener("resume-png", () => resolve(), { once: true }),
    );
    const encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      if (type !== "image/png")
        return encode.call(this, callback, type, quality);
      HTMLCanvasElement.prototype.toBlob = encode;
      encode.call(
        this,
        (blob) => void resume.then(() => callback(blob)),
        type,
        quality,
      );
    };
  });
  await page.getByRole("button", { name: /Share as a Story/ }).click();
  const dialog = page.getByRole("dialog", { name: "Share your recap" });
  await dialog.getByText("Privacy options").hover();
  await page.mouse.down();
  await page.evaluate(() => window.dispatchEvent(new Event("resume-png")));
  await expect(dialog.locator(".download-guide")).toBeVisible({
    timeout: 15000,
  });
  await page.mouse.up();
  await expect(dialog.getByText("Omit sensitive birds")).toBeVisible();
});

test("a browser without native sharing can save the current card for Stories", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: () => false,
    }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("link", { name: "Sample recap editor" }).click();
  await page
    .getByRole("button", { name: "Share picture", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Share your recap" }),
  ).toBeVisible();
  const guide = page.locator(".download-guide");
  await expect(guide).toContainText(
    "Your browser can’t share this picture directly.",
  );
  await expect(guide).toContainText("upload the saved picture");
  await expect(guide).not.toContainText("ZIP");
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download picture", exact: true })
    .click();
  expect((await download).suggestedFilename()).toContain("01-cover.png");
  await page.getByRole("button", { name: "Close sharing" }).click();
  await page.getByRole("button", { name: /Share as a Story/ }).click();
  const individual = page.locator(".individual-files button");
  await expect(individual).toHaveCount(17);
  await expect(guide).toBeInViewport({ ratio: 1 });
  await expect(guide).toContainText(
    "Your browser can’t share these cards directly.",
  );
  await expect(guide).toContainText(
    "Open the file in Downloads to see all 17 pictures",
  );
  await expect(guide).toContainText("save individual pictures below");
  await expect(guide).toContainText(
    "start a story and upload the pictures in number order",
  );
  await expect(
    page.getByRole("button", { name: "Download all pictures" }),
  ).toHaveAccessibleDescription(
    /Your browser can’t share these cards directly/,
  );
  const second = page.waitForEvent("download");
  await individual.nth(1).click();
  const file = await second;
  expect(file.suggestedFilename()).toContain("02-milestone.png");
  const bytes = await readFile((await file.path())!);
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([
    1080, 1920,
  ]);
  await page.getByRole("button", { name: "Close sharing" }).click();
  await page.getByRole("button", { name: /Share as a Post/ }).click();
  await expect(guide).toContainText(
    "start a post and upload the pictures in number order",
  );
  await page.getByRole("button", { name: "Close sharing" }).click();
  await page.getByRole("button", { name: "Save picture", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Download picture", exact: true }),
  ).toBeEnabled();
  await expect(guide).toHaveCount(0);
});

test("region comparison and community photo intake are reachable from the journal", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: "Contribute a photo", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Your photos belong here." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Submit a photo on GitHub" }),
  ).toHaveAttribute("href", /issues\/new\?template=photo\.yml$/);
  await page
    .getByRole("link", { name: "My Bird Year Wrapped", exact: true })
    .click();
  await page.getByRole("link", { name: "Sample recap editor" }).click();
  await page.locator(".regional-reference > summary").click();
  const line = (name: string, n: number) =>
    [name, ...Array(48).fill(n)].join("\t");
  await page.getByText("Use your own regional chart", { exact: true }).click();
  await page.getByLabel("Chart years").fill("2016–2025");
  await page.getByLabel("Import regional chart").setInputFiles({
    name: "BarChart.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      line("Sample Size:", 1000) +
        "\n" +
        line("Australian Raven (Corvus coronoides)", 0.002),
    ),
  });
  await expect(page.getByText("Regional comparison ready.")).toBeVisible();
  await expect(page.locator(".finds > div")).toHaveCount(1);
  await page.getByRole("button", { name: "Remove chart" }).click();
  await expect(page.locator(".finds > div")).toHaveCount(3);
});

test("a viewer can copy the public app address and a new visitor can start their own recap", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text;
        },
      },
    }),
  );
  await page.goto("/#demo");
  await page
    .getByRole("button", { name: "Copy app link", exact: true })
    .click();
  await expect(
    page.getByText("App link copied.", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-copied", appURL);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    }),
  );
  await page
    .getByRole("button", { name: "Copy app link", exact: true })
    .click();
  const address = page.getByRole("link", { name: appURL, exact: true });
  await expect(address).toHaveAttribute("href", appURL);
  await expect(address).toHaveText(appURL);
  await expect(address).toHaveAttribute("target", "_blank");
  await expect(address).toHaveAccessibleDescription("Opens in a new tab");
  await page.goto("/#recaps");
  await expect(
    page.getByRole("heading", { name: "Start with eBird or Merlin" }),
  ).toBeVisible();
  await expect(page.getByLabel("Choose my sightings file")).toBeVisible();
});

test("a standalone recording owns its year and recap until the journal is cleared", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Choose my sightings file")
    .setInputFiles(resolve(fixtures, "sample.wav"));
  await page.getByLabel("Recording year").fill("2019");
  await page.getByRole("button", { name: "Add to my journal" }).click();
  await expect(page.getByText("My journal", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Journal year").locator("option")).toHaveText([
    "2019",
  ]);
  await expect(page.getByText("1 recording", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Open my recap" }).click();
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /My Merlin recordings.*1 recording/,
  );
  await expect(page.getByRole("button", { name: "Next card" })).toBeDisabled();
  await page.getByRole("button", { name: "Your journal" }).click();
  await page.getByText("Clear device data", { exact: true }).click();
  await page.getByRole("button", { name: "Confirm clear journal" }).click();
  await expect(
    page.getByRole("heading", { name: "Start with eBird or Merlin" }),
  ).toBeVisible();
});

test("sightings-list recap opens separately from an existing observation journal", async ({
  page,
}) => {
  await page.goto("/");
  await importFile(page, "MyEBirdData.zip");
  await page
    .getByRole("button", { name: "Import records", exact: true })
    .first()
    .click();
  await page
    .getByLabel("Choose my sightings file")
    .setInputFiles(resolve(fixtures, "sightings-list.csv"));
  await expect(
    page.getByRole("heading", { name: "Your sightings list" }),
  ).toBeVisible();
  await page.getByText("View import details").click();
  await expect(
    page.getByText(/3 countable species · 2 entries excluded/),
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /2 species on my list/,
  );
  await page.getByRole("button", { name: /^Leafy Journal / }).click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-render-key",
    /Leafy Journal/,
  );
  await page.getByText(/Choose gallery birds/).click();
  await page.getByRole("checkbox", { name: "Black Swan" }).check();
  await expect(page.locator("canvas")).toHaveAccessibleName(/Black Swan/);
  await expect(page.locator("canvas")).not.toHaveAccessibleName(
    /Sacred Kingfisher/,
  );
  await page.getByLabel("List year").selectOption("2021");
  await page.getByRole("button", { name: /^Watercolour / }).click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-render-key",
    /Watercolour/,
  );
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /1 species on my list/,
  );
  await page.getByRole("button", { name: "Back to journal" }).click();
  await expect(page.locator(".journal-stats")).toContainText("4 species");
});

test("country bird packs list twenty countries and download eight labelled bird photographs", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Bird art packs", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Bird art packs", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".country-packs article")).toHaveCount(20);
  const country = page
    .locator(".country-packs article")
    .filter({ has: page.getByRole("heading", { name: "India", exact: true }) });
  await country.getByText("View birds", { exact: true }).click();
  await expect(country.getByRole("img")).toHaveCount(8);
  await expect(
    country.getByRole("img", { name: "Common Myna", exact: true }),
  ).toBeVisible();
  const transfer = page.waitForEvent("download");
  await country
    .getByRole("link", { name: "Download pack", exact: true })
    .click();
  const archive = await transfer;
  const bytes = new Uint8Array(await readFile((await archive.path())!));
  const zip = new ZipReader(new Uint8ArrayReader(bytes));
  try {
    const entries = await zip.getEntries();
    expect(
      entries.filter((entry) => entry.filename.startsWith("photographs/")),
    ).toHaveLength(8);
    expect(entries.some((entry) => entry.filename === "manifest.json")).toBe(
      true,
    );
    expect(entries.some((entry) => entry.filename === "README.txt")).toBe(true);
  } finally {
    await zip.close();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);
});

test("selecting Watercolour clears the old cover before showing the new artwork", async ({
  page,
}) => {
  await page.setViewportSize({ width: 402, height: 778 });
  await page.goto("/#demo");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const save = button("Save picture");
  const preview = page.locator(".player canvas.story-print");
  await expect(save).toBeEnabled();
  await button("Use Field Journal style").click();
  await expect(preview).toHaveAttribute("data-render-key", /Field Journal/);
  // Observe the instant the choice takes effect, even on a fast cache hit.
  const water = button("Use Watercolour style");
  const changedAtSelection = await water.evaluate((choice: HTMLElement) => {
    const canvas = () =>
      document.querySelector<HTMLCanvasElement>(".player canvas.story-print")!;
    const before = canvas().toDataURL();
    return new Promise<boolean>((resolve) => {
      const change = new MutationObserver(() => {
        if (choice.getAttribute("aria-pressed") !== "true") return;
        change.disconnect();
        resolve(canvas().toDataURL() !== before);
      });
      change.observe(choice, {
        attributes: true,
        attributeFilter: ["aria-pressed"],
      });
      choice.click();
    });
  });
  expect(changedAtSelection).toBe(true);
  await expect(preview).toHaveAttribute("data-render-key", /Watercolour/);
  await expect(save).toBeEnabled();
});

test("compact recap controls fit the journal and expose calendar values", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/#demo");
  const byName = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(byName("Save picture")).toBeEnabled();
  const openStyles = page.getByRole("button", { name: /Larger previews/i });
  await expect(openStyles).toBeVisible();
  await expect(page.getByText("Picture shape", { exact: true })).toBeVisible();
  await expect(page.locator(".theme-picker small")).toHaveCount(9);
  await expect(page.locator(".format-picker small")).toHaveCount(3);
  await expect(byName("Use Field Journal style")).toBeVisible();
  await expect(byName("Portrait 4:5 For social posts")).toBeVisible();
  for (const style of [
    "Field Journal",
    "Leafy Journal",
    "Watercolour",
    "Poster",
    "Calendar",
  ]) {
    await openStyles.click();
    const dialog = page.getByRole("dialog", { name: "Choose your style" });
    await dialog.getByRole("button", { name: style, exact: true }).click();
    const choice = byName("Use " + style + " style");
    await expect(choice).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 320);
    for (const name of ["Previous card", "Next card", style]) {
      const bounds = (await (
        name === style ? choice : byName(name)
      ).boundingBox())!;
      // Firefox reports fractional pixels such as 43.999969 for a 44px control.
      expect(
        Math.round(Math.min(bounds.width, bounds.height) * 100) / 100,
      ).toBeGreaterThanOrEqual(44);
    }
  }
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /Birding days by month.*Feb 6.*Aug 10.*Sep 15/,
  );
  await byName("Share picture").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(byName("Share picture")).toBeFocused();
});

test("Poster stays in its own column when the totals determine the row height", async ({
  page,
}) => {
  await page.goto("/#demo");
  await page.getByRole("button", { name: /^Poster / }).click();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(page.locator(".overview-result")).toHaveAttribute(
    "data-style",
    "Poster",
  );
  await page.evaluate(() => document.fonts.ready);
  for (const width of [
    320, 390, 640, 760, 761, 768, 820, 960, 1001, 1024, 1280, 1440,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const poster = (await page.locator(".cover-link").boundingBox())!;
    const stats = (await page.locator(".overview-result>div").boundingBox())!;
    expect(
      stats.x + stats.width <= poster.x || stats.y + stats.height <= poster.y,
    ).toBe(true);
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
  }
});

test("walking totals require confirmation and update the accessible card", async ({
  page,
}) => {
  await page.goto("/#demo");
  await page
    .getByText("Distance travelled or walked?", { exact: true })
    .click();
  await page
    .getByRole("button", { name: /(?:Add|View) distance card/ })
    .click();
  const card = page.locator("canvas");
  await expect(card).toHaveAccessibleName(/303\.6.*km travelled/);
  const every = page.getByRole("radio", { name: "I walked every route" });
  await every.check();
  await expect(card).toHaveAccessibleName(/303\.6.*km walked/);
  await page
    .getByRole("radio", { name: "Count only the routes I walked" })
    .check();
  await expect(page.getByText(/No walks selected yet/)).toBeVisible();
  await page.locator(".route-list input").first().check();
  await expect(card).toHaveAccessibleName(/1\.8.*km walked/);
  await page
    .getByRole("combobox", { name: "Period", exact: true })
    .selectOption("month");
  await page
    .getByText("Distance travelled or walked?", { exact: true })
    .click();
  await page
    .getByRole("button", { name: /(?:Add|View) distance card/ })
    .click();
  await expect(card).toHaveAccessibleName(/km travelled/);
});

test("regional charts use the local Bird Album fallback for a ranked bird", async ({
  page,
}) => {
  await page.goto("/#demo");
  const next = page.getByRole("button", { name: "Next card", exact: true });
  for (let n = 0; n < 9; n++) await next.click();
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-card", "regional-rarity");
  await expect(canvas).toHaveAccessibleName(
    /Pectoral Sandpiper.*0.14%.*Long-toed Stint.*0.18%.*Sanderling.*0.29%.*177\/218 matched/,
  );
  await page.locator(".regional-reference > summary").click();
  const line = (name: string, n: number) =>
    [name, ...Array(48).fill(n)].join("\t");
  const upload = async (rare: string) =>
    page.getByLabel("Import regional chart").setInputFiles({
      name: "BarChart.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(
        [
          line("Sample Size:", 250),
          line("Australian Magpie", 0.07),
          line("Australian Raven", 0.04),
          line("Galah", 0.02),
          line(rare, 0.001),
          line("Western Gerygone", 0),
        ].join("\n"),
      ),
    });
  await page.getByText("Use your own regional chart", { exact: true }).click();
  await upload("Australian Shelduck");
  await page.getByRole("button", { name: "View standout card" }).click();
  await expect(canvas).toHaveAccessibleName(
    /Australian Shelduck.*0.1%.*Galah.*2%.*Australian Raven.*4%.*12,000/,
  );
  await expect(canvas).not.toHaveAccessibleName(/Demo data|Magpie|Gerygone/);
  await expect(page.locator(".finds > div")).toHaveCount(3);
  await page.getByText("Artwork credits", { exact: true }).click();
  await expect(page.locator(".photo-sources a")).toHaveCount(3);
  const album = page.waitForResponse((r) =>
    new URL(r.url()).pathname.endsWith("/album/3EDF8B55.webp"),
  );
  await upload("Rainbow Bee-eater");
  await page.getByRole("button", { name: "View standout card" }).click();
  const image = await album;
  expect(image.ok()).toBeTruthy();
  expect(new URL(image.url()).origin).toBe(new URL(page.url()).origin);
  await expect(page.getByText("Add bird pictures (optional)")).toHaveCount(0);
  await expect(
    page
      .locator(".photo-sources a")
      .filter({ hasText: /Rainbow Bee-eater.*Bird Album/ }),
  ).toHaveAttribute("href", "https://birdalbum.com/birds/rainbow-bee-eater/");
  await expect(canvas).toHaveAccessibleName(/Rainbow Bee-eater/);
  await expect(page.locator(".finds > div").first()).toHaveText(
    /Rainbow Bee-eater/,
  );
  await page.getByRole("button", { name: "Remove chart" }).click();
  await importFile(page, "MyEBirdData.zip");
  await page.getByRole("button", { name: "View my recap" }).click();
  await expect(page.locator(".regional-reference > summary")).toHaveText(
    "My standout finds",
  );
  await page.locator(".regional-reference > summary").click();
  await expect(page.locator(".finds > div")).toHaveCount(3);
  await page.getByText(/All birds in this comparison/).click();
  await expect(page.locator(".all-encounters li").first()).toBeVisible();
  await page.getByRole("button", { name: "Edit cards" }).click();
  await expect(
    page.getByRole("checkbox", { name: /standout finds/i }),
  ).toBeChecked();
});

test("a device with a two-photo share limit gets ordered batches from one recap", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", {
      value: (data: ShareData) =>
        Boolean(data.files?.length && data.files.length <= 2),
    });
    Object.defineProperty(navigator, "share", {
      value: async (data: ShareData) => {
        document.body.dataset.batch = data.files?.map((f) => f.name).join("|");
      },
    });
  });
  await page.goto("/#demo");
  await page.getByRole("button", { name: /Share as a Story/ }).click();
  await page.getByRole("button", { name: /Share photos 1–2 of/ }).click();
  await expect(page.locator(".download-guide")).toHaveCount(0);
  await expect(page.locator("body")).toHaveAttribute(
    "data-batch",
    /01-cover.*02-milestone/,
  );
  await page.getByRole("button", { name: /Share photos 3–4 of/ }).click();
  await expect(page.locator("body")).toHaveAttribute("data-batch", /03-.*04-/);
});

test("a device that rejects a PNG handoff switches to usable export actions", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", {
      value: async () => {
        throw new DOMException("Share unavailable", "NotAllowedError");
      },
    });
  });
  await page.goto("/#demo");
  await page
    .getByRole("button", { name: "Share picture", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Share your recap" });
  await dialog.getByRole("button", { name: "Choose an app" }).click();
  await expect(dialog.getByText(/couldn’t open direct sharing/)).toBeVisible();
  await expect(dialog.locator(".download-guide")).toContainText(
    "upload the saved picture",
  );
  await expect(
    dialog.getByRole("button", { name: "Choose an app" }),
  ).toHaveCount(0);
  await expect(
    dialog.getByRole("button", { name: "Download picture", exact: true }),
  ).toBeEnabled();
});

test("one-bird November opens a keepsake and January can recover", async ({
  page,
}) => {
  await page.goto("/");
  await importFile(page, "mixed.csv");
  await page.getByLabel("Journal year").selectOption("2025");
  await page.getByRole("button", { name: "Recaps", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Period", exact: true })
    .selectOption("month");
  const month = page.getByRole("combobox", { name: "Month", exact: true });
  await expect(month).toHaveValue("11");
  await expect(page.locator(".player canvas")).toHaveAttribute(
    "data-card",
    "keepsake",
  );
  await expect(page.locator(".player canvas")).toHaveAccessibleName(
    /Australian Magpie/,
  );
  await month.selectOption("01");
  await expect(
    page.getByRole("heading", { name: "No records for January 2025" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show Nov" }).click();
  await expect(month).toHaveValue("11");
});
test("guest reviews start with exact dates on and reset species omissions", async ({
  page,
}) => {
  // Each change regenerates a full set of Watercolour Story images.
  // Allow the same time as other multi-export tests on hosted WebKit.
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#demo");
  const byName = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(byName("Share picture")).toBeInViewport();
  await byName("Highlights").click();
  const calls: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST" || req.method() === "PUT")
      calls.push(req.url());
  });
  await page.getByRole("button", { name: /^Try a sample photo Turn/ }).click();
  const offersAccounts = await page
    .getByRole("button", { name: "Sign in", exact: true })
    .isVisible();
  const invitation = page.locator(".card-photos .photo-invitation");
  await expect(invitation).toHaveCount(offersAccounts ? 1 : 0);
  if (offersAccounts) await expect(invitation).toContainText("free account");
  await expect(
    page.locator('.card-photos input[type=file][accept*="avif"]'),
  ).toHaveCount(0);
  await expect(page.getByText("Large text", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: /Larger previews/i }).click();
  await byName("Watercolour").click();
  await page.getByRole("button", { name: /Share as a Story/ }).click();
  const review = page.getByRole("dialog", { name: "Share your recap" });
  await review.getByText("Privacy options").click();
  await review.getByText("Omit sensitive birds").click();
  await review.getByLabel("Sacred Kingfisher", { exact: true }).check();
  await review.getByLabel("Splendid Fairywren", { exact: true }).check();
  await expect(
    review.getByText("5 of 7 selected pictures included"),
  ).toBeVisible();
  const preview = review.locator("canvas");
  const exactDates = review.getByLabel("Show exact dates");
  await expect(exactDates).toBeChecked();
  await expect(review.getByLabel("Include place names")).not.toBeChecked();
  await expect(preview).toHaveAccessibleName(/6 Aug 2026/);
  await exactDates.uncheck();
  await expect(preview).toHaveAccessibleName(/Aug 2026/);
  await expect(preview).not.toHaveAccessibleName(/6 Aug/);
  await expect(review.locator(".export-strip button")).toHaveCount(5, {
    timeout: 15000,
  });
  await byName("Close sharing").click();
  await page.getByRole("button", { name: /Share as a Story/ }).click();
  await review.getByText("Privacy options").click();
  await expect(exactDates).toBeChecked();
  await expect(
    review.getByText("7 of 7 selected pictures included"),
  ).toBeVisible();
  expect(calls).toEqual([]);
});

test("full-year demo can compare matching periods", async ({ page }) => {
  await page.goto("/#demo/overview");
  await page.getByText("Compare species by year").click();
  await expect(
    page.getByRole("img", { name: /Cumulative species through/ }),
  ).toBeVisible();
});

// WebKit's Blob player can report MEDIA_ERR_SRC_NOT_SUPPORTED for valid
// downloads. Read the actual MP4 track and decode its first keyframe in the
// browser without transferring the whole movie through the test protocol.
async function movieMetadata(page: Page, path: string) {
  const { Input, MP4, FilePathSource, EncodedPacketSink } =
    await import("mediabunny");
  const movie = new Input({ formats: [MP4], source: new FilePathSource(path) });
  try {
    const track = await movie.getPrimaryVideoTrack();
    if (!track || (await track.getCodec()) !== "avc")
      throw Error("Missing H.264 track");
    const packets = new EncodedPacketSink(track);
    const first = await packets.getFirstPacket();
    const last = await packets.getPacket(Infinity);
    const config = await track.getDecoderConfig();
    if (
      !config?.description ||
      !first ||
      first.type !== "key" ||
      !last?.data.length
    )
      throw Error("Incomplete MP4 video");
    const duration = await track.computeDuration();
    expect(last.timestamp + last.duration).toBeCloseTo(duration, 3);
    const size = await page.evaluate(
      async ({ codec, description, data }) => {
        const bytes = (s: string) =>
          Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
        let dimensions: number[] | undefined;
        let failure: DOMException | undefined;
        const decoder = new VideoDecoder({
          output: (frame) => {
            dimensions = [frame.displayWidth, frame.displayHeight];
            frame.close();
          },
          error: (error) => {
            failure = error;
          },
        });
        try {
          decoder.configure({ codec, description: bytes(description) });
          decoder.decode(
            new EncodedVideoChunk({
              type: "key",
              timestamp: 0,
              data: bytes(data),
            }),
          );
          await decoder.flush();
          if (!dimensions) throw failure ?? Error("No decoded MP4 frame");
          return dimensions;
        } finally {
          if (decoder.state !== "closed") decoder.close();
        }
      },
      {
        codec: config.codec,
        description: Buffer.from(
          new Uint8Array(config.description as ArrayBuffer),
        ).toString("base64"),
        data: Buffer.from(first.data).toString("base64"),
      },
    );
    expect(size).toEqual([
      await track.getDisplayWidth(),
      await track.getDisplayHeight(),
    ]);
    return [...size, Math.round(duration)];
  } finally {
    movie.dispose();
  }
}

test("Story and Post offer the reviewed MP4 beside the picture downloads", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "canShare", { value: () => false }),
  );
  await page.goto("/#demo");
  const dialog = page.getByRole("dialog", { name: "Share your recap" });
  const video = dialog.getByRole("button", { name: "Download video" });
  const zip = dialog.getByRole("button", {
    name: "Download all pictures",
  });
  const supported = await page.evaluate(
    () => typeof VideoEncoder === "function",
  );
  for (const destination of ["Story", "Post"]) {
    await page
      .getByRole("button", { name: new RegExp("Share as a " + destination) })
      .click();
    await expect(zip).toBeEnabled();
    await expect(
      dialog.getByText("Save individual pictures", { exact: true }),
    ).toBeVisible();
    if (!supported) {
      await expect(
        dialog.getByText(/Video download is unavailable/),
      ).toBeVisible();
    } else {
      await expect(video).toBeInViewport({ ratio: 1 });
      await expect(video).toHaveAccessibleDescription(
        /Vertical video · \d+ sec/,
      );
      const info = dialog.locator("#video-info");
      const seconds = async () =>
        Number((await info.innerText()).match(/(\d+) sec/)![1]);
      const fullDuration = await seconds();
      await dialog.getByText("Privacy options").click();
      await dialog.getByText("Omit sensitive birds").click();
      await dialog.getByLabel("Splendid Fairywren", { exact: true }).check();
      await expect(video).toBeEnabled();
      const privateDuration = await seconds();
      expect(privateDuration).toBeLessThan(fullDuration);
      await dialog.getByLabel("Slower playback").check();
      expect(await seconds()).toBe(privateDuration * 1.5);
      await expect(zip).toBeEnabled();
      if (destination === "Story") {
        const fileEvent = page.waitForEvent("download", { timeout: 60000 });
        await video.click();
        const file = await fileEvent;
        expect(file.suggestedFilename()).toMatch(/story\.mp4$/);
        const path = test.info().outputPath("reviewed-story.mp4");
        await file.saveAs(path);
        const metadata = await movieMetadata(page, path);
        expect(metadata).toEqual([720, 1280, privateDuration * 1.5]);
        await expect(dialog.getByText(/Video download started/)).toBeVisible();
        await expect(zip).toBeEnabled();
      }
    }
    await dialog.getByRole("button", { name: "Close sharing" }).click();
  }
});

test("picture downloads remain available without a video encoder", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "VideoEncoder", { value: undefined }),
  );
  await page.goto("/#demo");
  await page.getByRole("button", { name: /Share as a Story/ }).click();
  await expect(page.getByText(/Video download is unavailable/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Download all pictures" }),
  ).toBeEnabled();
  await expect(page.locator(".individual-files button")).toHaveCount(17);
});

test("an encoder without H.264 support offers pictures after video preparation", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "VideoEncoder", {
      value: class {
        static async isConfigSupported() {
          return { supported: false };
        }
      },
    }),
  );
  await page.goto("/#demo");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("One picture").click();
  await button("More options").click();
  await button("Story video").click();
  await button("Prepare video").click();
  await expect(page.getByText(/can’t make a video/)).toBeVisible();
  await button("Pictures").click();
  await button("Prepare pictures").click();
  await expect(button("Download picture")).toBeEnabled();
});

test("single summary exports a timed, playable slow Story on supported devices", async ({
  page,
}) => {
  test.setTimeout(65000);
  await page.goto("/#demo");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("One picture").click();
  await button("More options").click();
  if (!(await page.evaluate(() => typeof VideoEncoder === "function"))) {
    await expect(button("Story video")).toHaveCount(0);
    return;
  }
  await button("Story video").click();
  await page
    .getByRole("checkbox", { name: /Slower playback · 6 seconds/ })
    .check();
  await expect(page.getByText(/Slower playback · 9 seconds/)).toBeVisible();
  await button("Prepare video").click();
  const fallback = page.getByText(/can’t make a video/);
  await expect(
    button("Save video").and(page.locator(":enabled")).or(fallback),
  ).toBeVisible({ timeout: 50000 });
  if (await fallback.isVisible()) return;
  const event = page.waitForEvent("download");
  await button("Save video").click();
  const file = await event;
  expect(file.suggestedFilename()).toMatch(/\.mp4$/);
  const path = test.info().outputPath("slow-story.mp4");
  await file.saveAs(path);
  const metadata = await movieMetadata(page, path);
  expect(metadata).toEqual([720, 1280, 9]);
  await test
    .info()
    .attach("slow-story.mp4", { path, contentType: "video/mp4" });
});

test("each style has equal space on phones, tablets and desktops", async ({
  page,
}) => {
  await page.goto("/#demo");
  const choices = page.locator(".theme-picker .themes button");
  await expect(choices.first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 870 });
    if (width <= 960) {
      const quick = page.locator(".style-tiles button");
      await expect(quick).toHaveCount(9);
      for (const tile of await quick.all()) {
        await expect(tile).toBeInViewport({ ratio: 1 });
        const rect = (await tile.boundingBox())!;
        // Match the shortcut test below. Firefox can report 44px as 43.9999847.
        expect(
          Math.round(Math.min(rect.width, rect.height) * 100) / 100,
        ).toBeGreaterThanOrEqual(44);
      }
      await page.getByRole("button", { name: /Larger previews/i }).click();
    }
    const visibleChoices =
      width <= 960 ? page.locator(".style-cards button") : choices;
    await expect(visibleChoices).toHaveCount(9);
    await expect(visibleChoices.last()).toBeVisible();
    const sizes = await visibleChoices.evaluateAll((nodes) =>
      nodes.map((node) => [node.clientWidth, node.clientHeight]),
    );
    if (width <= 960) await page.keyboard.press("Escape");
    for (const axis of [0, 1]) {
      const values = sizes.map((pair) => pair[axis]);
      expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1);
    }
  }
});
test("guests can still save an outing without a personal picture", async ({
  page,
}) => {
  await page.goto("/#demo/explore");
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await page.locator(".cal-open").first().click();
  await page.getByRole("button", { name: "View day" }).first().click();
  await expect(page.locator("form .photo-invitation")).toHaveCount(0);
  await expect(page.locator("input[name=photo]")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Save as outing", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Make a card" }).first(),
  ).toBeVisible();
});

test("phone style shortcuts switch the whole recap without losing the current card", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/#demo");
  const quick = page.getByRole("group", { name: "Quick style choices" });
  await expect(page.locator(".card-position")).toHaveText(/^Card 1 of 17\b/);
  await expect(quick).toBeInViewport({ ratio: 1 });
  await expect(quick.locator(".style-tiles button")).toHaveCount(9);
  await expect(
    page.getByRole("button", { name: /Share as a Story/ }),
  ).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Next card" }).click();
  const card = page.locator(".player canvas");
  await expect(card).toHaveAttribute("data-card", "milestone");
  for (const style of [
    "Leafy Journal",
    "Calendar",
    "Watercolour",
    "Poster",
    "Field Journal",
    "Air Mail",
    "High Contrast",
    "In the Wild",
    "Instant Print",
  ]) {
    const shortcut = quick.getByRole("button", {
      name: "Use " + style + " style",
    });

    await expect(shortcut).toBeInViewport({ ratio: 1 });
    const bounds = (await shortcut.boundingBox())!;
    // Firefox reports fractional pixels such as 43.999969 for a 44px control.
    expect(
      Math.round(Math.min(bounds.width, bounds.height) * 100) / 100,
    ).toBeGreaterThanOrEqual(44);
    await shortcut.click();
    await expect(shortcut).toHaveAttribute("aria-pressed", "true");
    await expect(card).toHaveAttribute("data-render-key", new RegExp(style));
    await expect(
      page.locator(".theme-picker button[aria-pressed=true]"),
    ).toContainText(style);
    await expect(page.locator(".card-position")).toHaveText(/^Card 2 of 17\b/);
    await expect(card).toHaveAttribute("data-card", "milestone");
  }
  const open = quick.getByRole("button", { name: /Larger previews/i });
  const grid = page.getByRole("dialog", { name: "Choose your style" });
  for (const name of [
    "Air Mail",
    "High Contrast",
    "In the Wild",
    "Instant Print",
  ]) {
    await open.click();
    await expect(grid.locator(".style-cards [aria-pressed=false]")).toHaveCount(
      8,
    );
    await expect(grid.locator(".style-cards [aria-pressed=true]")).toHaveCount(
      1,
    );
    await grid.getByRole("button", { name, exact: true }).click();
    await expect(grid).not.toBeVisible();
    await expect(open).toBeFocused();
    await expect(card).toHaveAttribute("data-card", "milestone");
    await expect(card).toHaveAttribute("data-render-key", new RegExp(name));
    await expect(
      quick.locator(".style-tiles [aria-pressed=true]"),
    ).toBeInViewport({ ratio: 1 });
    await expect(
      page.getByRole("button", { name: /Share as a Post/ }),
    ).toBeInViewport({ ratio: 1 });
  }
  await open.click();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 1024 });
  await expect(quick).toBeHidden();
  await expect(page.locator(".theme-picker")).toBeVisible();
});

test("guests can choose both photo styles and export their own recap without sign-in", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/");
  await importFile(page, "MyEBirdData.zip");
  await page.getByRole("button", { name: "View my recap" }).click();
  const grid = page.getByRole("dialog", { name: "Choose your style" });
  await page.getByRole("button", { name: /Larger previews/i }).click();
  await grid.getByRole("button", { name: "Air Mail" }).click();
  const card = page.locator(".player .stage canvas");
  await expect(card).toHaveAttribute("data-render-key", /Air Mail/);
  await page.getByRole("button", { name: /Larger previews/i }).click();
  await grid
    .getByRole("button", { name: "Instant Print", exact: true })
    .click();
  await expect(grid).toBeHidden();
  await expect(card).toHaveAttribute("data-render-key", /Instant Print/);
  await page.getByRole("button", { name: "Use In the Wild style" }).click();
  await expect(card).toHaveAttribute("data-render-key", /In the Wild/);
  await page.setViewportSize({ width: 1440, height: 1024 });
  const picker = page.locator(".theme-picker");
  await expect(picker).not.toContainText(/account required/i);
  await expect(picker.locator('[aria-pressed="true"]')).toContainText(
    "In the Wild",
  );
  await picker.getByRole("button", { name: /Instant Print/ }).click();
  await expect(card).toHaveAttribute("data-render-key", /Instant Print/);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save picture", exact: true }).click();
  await page
    .getByRole("button", { name: "Download picture", exact: true })
    .click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
});

test("the final portrait becomes my favourite and keeps its position", async ({
  page,
}) => {
  await page.goto("/#demo");
  await page.getByRole("button", { name: "Highlights", exact: true }).click();
  const card = page.locator(".player canvas");
  await expect(card).toHaveAttribute("data-card", "cover");
  await page.addScriptTag({
    path: createRequire(import.meta.url).resolve("jsqr"),
  });
  const scan = () =>
    card.evaluate((el: HTMLCanvasElement) => {
      const small = document.createElement("canvas");
      small.width = el.width / 2;
      small.height = el.height / 2;
      const ctx = small.getContext("2d")!;
      ctx.drawImage(el, 0, 0, small.width, small.height);
      const { data, width, height } = ctx.getImageData(
        0,
        0,
        small.width,
        small.height,
      );
      return window.jsQR(data, width, height)?.data;
    });
  // jsQR can return an empty string for the leaf pattern. Only the final card carries a payload.
  expect(await scan()).toBeFalsy();
  const next = page.getByRole("button", { name: "Next card" });
  for (let i = 1; i < 7; i++) await next.click();
  await expect(next).toBeDisabled();
  await expect(card).toHaveAccessibleName(
    /My bird of the year.*Red-tailed Black-Cockatoo/,
  );
  await expect(card).toHaveAttribute("data-card", "favourite");
  await expect(card).toHaveAccessibleName(/Make your own bird recap.*QR code/);
  expect(await scan()).toBe(appURL);
  await page.getByText("Personalise your recap", { exact: true }).click();
  const favourite = page.getByRole("combobox", { name: "My bird of the year" });
  await favourite.selectOption({ label: "Galah" });
  await expect(card).toHaveAccessibleName(/My bird of the year.*Galah/);
  await expect(card).toHaveAttribute("data-card", "favourite");
  expect(await scan()).toBe(appURL);
  const caption = page.getByLabel("Personal caption");
  await caption.fill("The pink flash in the gum tree.");
  await caption.blur();
  await expect(card).toHaveAccessibleName(/The pink flash in the gum tree/);
  await expect(next).toBeDisabled();
  await favourite.selectOption({ label: "Skip" });
  await expect(card).toHaveAccessibleName(/Until next time.*Australian Magpie/);
  await expect(next).toBeDisabled();
  await expect(page.locator(".card-position")).toHaveText(/^Card 7 of 7\b/);
  await page.getByRole("button", { name: "One picture", exact: true }).click();
  await expect(page.locator(".card-position")).toHaveText(/^Card 1 of 1\b/);
  await expect(card).toHaveAttribute("data-card", "cover");
  await expect(next).toBeDisabled();
});

test("the WA sample opens the published annual and September recaps", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Sample recap editor" }).click();
  const preview = page.locator(".player canvas");
  await expect(preview).toHaveAccessibleName(
    /218.*species.*149 checklists.*111 birding days.*42 first records.*Sacred Kingfisher/,
  );
  await page
    .getByRole("combobox", { name: "Period", exact: true })
    .selectOption("month");
  await page
    .getByRole("combobox", { name: "Month", exact: true })
    .selectOption("09");
  await expect(preview).toHaveAccessibleName(
    /My month in birds.*121.*species.*20 checklists.*15 birding days.*6 first records.*Little Penguin/,
  );
  await page
    .getByRole("combobox", { name: "Period", exact: true })
    .selectOption("year");
  await expect(preview).toHaveAccessibleName(/218.*Sacred Kingfisher/);
});
