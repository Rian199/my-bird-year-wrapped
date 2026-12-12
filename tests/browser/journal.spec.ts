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
  label = "Use this journal",
) {
  if (!(await page.getByLabel("Choose import file").isVisible()))
    await page
      .getByRole("button", { name: "Import records", exact: true })
      .first()
      .click();
  await page
    .getByLabel("Choose import file")
    .setInputFiles(resolve(fixtures, name));
  await expect(
    page.getByRole("heading", { name: "Import preview" }),
  ).toBeVisible();
  if (keep)
    await page
      .getByRole("checkbox", { name: "Keep my journal on this device" })
      .check();
  await page.getByRole("button", { name: label, exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
}
test("a first-time visitor can follow the export guide and import the emailed ZIP", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  const guide = page.getByText("How to export your eBird data", {
    exact: true,
  });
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
    page.getByRole("button", { name: "Phone", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("link", { name: /Enlarge eBird request/ }),
  ).toHaveAttribute("href", /request-button.webp$/);
  await page.getByRole("button", { name: "Computer", exact: true }).click();
  await expect(
    page.getByRole("link", { name: /Enlarge eBird request/ }),
  ).toHaveAttribute("href", /request-observations.webp$/);
  await page.getByText("Can’t find the email or file?").click();
  await expect(page.getByText(/under iCloud Drive/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await importFile(page, "MyEBirdData.zip");
  await expect(page.locator(".journal-stats")).toContainText("3 birding days");
});
test("Field Journal default, story navigation, theme and social PNG dimensions", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const portraits = new Set<string>();
  page.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (response.ok() && /\/art\/(cutouts|illustrated)\//.test(path))
      portraits.add(path);
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Import your eBird data" }),
  ).toBeVisible();
  await expect(page.locator(".journal-stats, .story-print")).toHaveCount(0);
  await page.getByRole("link", { name: "Try the demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Sample recap" }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveAccessibleName(/Sample recap/);
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /Sample bird year\s*2026/ }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await mkdir("test-results/screens", { recursive: true });
  await page.screenshot({ path: "test-results/screens/overview.png" });
  await page.getByRole("button", { name: "Open sample recap" }).click();
  await expect(
    page.getByRole("button", { name: "Field Journal", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Next card" }).click();
  await page.getByRole("button", { name: "Next card" }).click();
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /Australian Raven.*19 of your 47/,
  );
  await expect(
    page.getByRole("button", { name: "Save this card" }),
  ).toBeEnabled();
  await expect(page.locator("canvas")).toHaveAttribute("data-card", "top");
  expect(
    [...portraits].some((path) =>
      path.endsWith("/illustrated/corvus-coronoides.png"),
    ),
  ).toBe(true);
  await page.getByText("Artwork credits", { exact: true }).click();
  await expect(
    page.getByRole("link", {
      name: "Australian Raven · AI artwork reference",
      exact: true,
    }),
  ).toHaveAttribute("href", /^https:\/\/www\.inaturalist\.org\/photos\/\d+$/);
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
    await page.getByRole("button", { name: "Save this card" }).click();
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
    expect(destination).toBe(appURL);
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
    await page.getByRole("button", { name: theme, exact: true }).click();
    await expect(
      page.getByRole("button", { name: theme, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByLabel("Recap viewer").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("canvas")).toHaveAccessibleName(/top five/i);
  expect(errors).toEqual([]);
});
test("guest ZIP preview, cancellation, device persistence, supplemental file, undo and clear", async ({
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
    .getByLabel("Choose import file")
    .setInputFiles(resolve(fixtures, "partial-life-list.csv"));
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Download My Data",
  );
  await page.getByRole("button", { name: "Close dialog" }).click();
  await importFile(page, "replacement.csv");
  await expect(page.locator(".journal-stats")).toContainText("2 birding days");
  await page.getByRole("button", { name: "Account and data" }).click();
  await page.getByRole("button", { name: "Restore previous journal" }).click();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.locator(".journal-stats")).toContainText("3 birding days");
  await importFile(page, "media.csv", false, "Add to my journal");
  await page.getByRole("button", { name: "Account and data" }).click();
  await page.getByText("Clear device data", { exact: true }).click();
  await page.getByRole("button", { name: "Confirm clear journal" }).click();
  await expect(
    page.getByRole("heading", { name: "Import your eBird data" }),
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
  await page.getByRole("button", { name: "Watercolour", exact: true }).click();
  await expect(page.locator("canvas")).toHaveAccessibleName(/Sample recap/);
  await page.getByRole("link", { name: "Back to my journal" }).click();
  await expect(page.locator(".journal-stats")).toContainText("4 species");
  await expect(page.locator(".journal-hero")).toHaveAttribute(
    "data-style",
    "Field Journal",
  );
  await page.getByRole("button", { name: "Open my recap" }).click();
  await expect(page.locator("canvas")).not.toHaveAccessibleName(/Sample recap/);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Your 2026 recap" }),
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
  await page.getByRole("button", { name: "Trips", exact: true }).click();
  await page.getByLabel("Trip name").fill("Summer walk");
  await page.getByLabel("From", { exact: true }).fill("2026-01-03");
  await page.getByLabel("Through").fill("2026-01-03");
  await page.getByRole("button", { name: "Save trip" }).click();
  await expect(page.getByText("Summer walk", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Goals", exact: true }).click();
  await page.getByLabel("Target").fill("10");
  await page.getByRole("button", { name: "Save goal" }).click();
  await expect(page.getByText(/4 of 10/)).toBeVisible();
  await page.getByRole("button", { name: "Recaps", exact: true }).click();
  await page.getByText("Choose period and cards").click();
  await page
    .getByRole("combobox", { name: "Period", exact: true })
    .selectOption("trip");
  await expect(page.locator("canvas")).toHaveAccessibleName(/birding trip/i);
});
test("narrow layout, story navigation, reading order and accessibility", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: "Try the demo" }).click();
  await expect(
    page.getByRole("button", { name: "Save this card" }),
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
  await expect(page.locator("canvas")).toHaveAccessibleName(/submitted/);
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
  await page.getByRole("button", { name: "Watercolour", exact: true }).click();
  await page.getByText("Choose period and cards").click();
  await page
    .getByRole("combobox", { name: "Period", exact: true })
    .selectOption("month");
  await page
    .getByRole("combobox", { name: "Month", exact: true })
    .selectOption("02");
  await page.getByRole("button", { name: "Move You submitted up" }).click();
  await page
    .getByRole("checkbox", { name: "See you in the field", exact: true })
    .uncheck();
  const event = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download selected cards as ZIP" })
    .click();
  const archive = new ZipReader(
    new Uint8ArrayReader(await readFile((await (await event).path())!)),
  );
  const entries = await archive.getEntries();
  await archive.close();
  expect(entries[0].filename).toBe("01-checklists.png");
  expect(entries.some((e) => /patch|rank|thanks/.test(e.filename))).toBe(false);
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
  await buttonByName("Patches").click();
  await page.getByLabel("Patch name").fill("My garden");
  await page
    .getByLabel("Patch locations")
    .selectOption({ label: "Banksia Loop" });
  await buttonByName("Save patch").click();
  await page.getByText("My garden", { exact: true }).click();
  await expect(
    page.getByText(/checklists · .* species · .* birding days/),
  ).toBeVisible();
  await buttonByName("Birds").click();
  await page.getByText("Australian Magpie", { exact: true }).click();
  await expect(page.getByText(/FIELD_PRIVATE/).first()).toBeVisible();
  await buttonByName("Favourite species").click();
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
  await page.getByText("Compare species by year").click();
  await expect(
    page.getByRole("img", { name: /Cumulative species through/ }),
  ).toBeVisible();
  await buttonByName("Recaps").click();
  await page.getByText("How this was calculated").click();
  await page.getByText(/Supporting records ·/).click();
  await expect(page.getByText(/S990000001/).first()).toBeVisible();
  await buttonByName("Import records").first().click();
  await page
    .getByLabel("Choose import file")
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
        document.body.dataset.caption = data.text ?? "";
        document.body.dataset.shareFiles = JSON.stringify(
          data.files?.map((f) => [f.name, f.type, f.size]),
        );
        document.body.dataset.shareActive = String(
          navigator.userActivation?.isActive ?? true,
        );
      },
    });
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("button", { name: "Share card", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-share-files",
    /01-cover.png/,
  );
  await expect(page.locator("body")).toHaveAttribute(
    "data-share-active",
    "true",
  );
  await page.getByRole("button", { name: "Next card" }).click();
  await page.getByRole("button", { name: "Share card", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-share-files",
    /02-checklists.png/,
  );
  await page.getByRole("button", { name: "Share recap", exact: true }).click();
  await page.getByRole("button", { name: "Images", exact: true }).click();
  await page.getByRole("button", { name: "Choose an app" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-caption", "");
  const files = JSON.parse(
    (await page.locator("body").getAttribute("data-share-files"))!,
  ) as Array<[string, string, number]>;
  expect(files[0][0]).toContain("01-cover.png");
  expect(files.length).toBeGreaterThan(6);
  expect(
    files.every(
      ([name, type, size]) =>
        !name.includes("patches") && type === "image/png" && size > 1000,
    ),
  ).toBe(true);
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
  await page.goto("/");
  await page.getByRole("link", { name: "Try the demo" }).click();
  await page.getByRole("button", { name: "Share card", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Share your recap" }),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save image", exact: true }).click();
  expect((await download).suggestedFilename()).toContain("01-cover.png");
  await page.getByRole("button", { name: "Close sharing" }).click();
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
  await page.getByRole("link", { name: "Try the demo" }).click();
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
  await page.getByText("Choose period and cards").click();
  await expect(
    page.getByRole("checkbox", { name: "Regional reporting rate" }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Remove chart" }).click();
  await expect(
    page.getByRole("checkbox", { name: "Regional reporting rate" }),
  ).toHaveCount(0);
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
  await expect(
    page.getByRole("link", { name: appURL, exact: true }),
  ).toHaveAttribute("href", appURL);
  await page.goto("/#recaps");
  await expect(
    page.getByRole("heading", { name: "Import your eBird data" }),
  ).toBeVisible();
  await expect(page.getByLabel("Choose import file")).toBeVisible();
});

test("a standalone recording owns its year and recap until the journal is cleared", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Choose import file")
    .setInputFiles(resolve(fixtures, "sample.wav"));
  await page.getByLabel("Recording year").fill("2019");
  await page.getByRole("button", { name: "Add to my journal" }).click();
  await expect(page.getByText("My journal", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Journal year").locator("option")).toHaveText([
    "2019",
  ]);
  await expect(page.getByText("1 recording", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Open my recap" }).click();
  await expect(page.locator("canvas")).toHaveAccessibleName(/1 recording/);
  await page.getByRole("button", { name: "Next card" }).click();
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /Your Merlin recordings/,
  );
  await page.getByRole("button", { name: "Account and data" }).click();
  await page.getByText("Clear device data", { exact: true }).click();
  await page.getByRole("button", { name: "Confirm clear journal" }).click();
  await expect(
    page.getByRole("heading", { name: "Import your eBird data" }),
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
    .getByLabel("Choose import file")
    .setInputFiles(resolve(fixtures, "sightings-list.csv"));
  await expect(
    page.getByText(/3 countable species · 2 uncountable rows/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open list recap" }).click();
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /2 species on your list/,
  );
  await page
    .getByRole("button", { name: "Leafy Journal", exact: true })
    .click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-render-key",
    /Leafy Journal/,
  );
  await page.getByLabel("List year").selectOption("2021");
  await page.getByRole("button", { name: "Watercolour", exact: true }).click();
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-render-key",
    /Watercolour/,
  );
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /1 species on your list/,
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

test("compact recap controls fit the journal and expose calendar values", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/#demo");
  const byName = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(byName("Save this card")).toBeEnabled();
  for (const style of [
    "Field Journal",
    "Leafy Journal",
    "Watercolour",
    "Poster",
    "Calendar",
  ]) {
    await byName(style).click();
    await expect(byName(style)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 320);
    for (const name of ["Previous card", "Next card", style]) {
      const bounds = (await byName(name).boundingBox())!;
      expect(Math.min(bounds.width, bounds.height)).toBeGreaterThanOrEqual(44);
    }
  }
  await expect(page.locator("canvas")).toHaveAccessibleName(
    /Birding days by month.*Feb 7.*Aug 7/,
  );
  await byName("Share card").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(byName("Share card")).toBeFocused();
});

test("Poster stays in its own column when the totals determine the row height", async ({
  page,
}) => {
  await page.goto("/#demo");
  await page.getByRole("button", { name: "Poster", exact: true }).click();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(page.locator(".cover-year")).toHaveText("2026");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [
    320, 390, 640, 760, 761, 768, 820, 960, 1001, 1024, 1280, 1440,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const poster = (await page.locator(".cover").boundingBox())!;
    const stats = (await page.locator(".overview-numbers").boundingBox())!;
    expect(poster.x + poster.width, "right edge at " + width).toBeLessThan(
      stats.x,
    );
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
  }
});

test("walking totals require confirmation and update the accessible card", async ({
  page,
}) => {
  await page.goto("/#demo");
  await page.getByText("Walking distance", { exact: true }).click();
  await page.getByRole("button", { name: "Preview distance" }).click();
  const card = page.locator("canvas");
  await expect(card).toHaveAccessibleName(/47\.6.*km travelled/);
  const every = page.getByRole("checkbox", { name: "I walked every route" });
  await every.check();
  await expect(card).toHaveAccessibleName(/47\.6.*km walked/);
  await every.uncheck();
  await page.getByText("Choose individual routes", { exact: true }).click();
  await page.locator(".route-list input").first().check();
  await expect(card).toHaveAccessibleName(/2\.6.*1 checklist.*km walked/);
  await page.getByText("Choose period and cards", { exact: true }).click();
  await page
    .getByRole("combobox", { name: "Period", exact: true })
    .selectOption("month");
  await page.getByText("Walking distance", { exact: true }).click();
  await page.getByRole("button", { name: "Preview distance" }).click();
  await expect(card).toHaveAccessibleName(/km travelled/);
});

test("regional charts override the automatic ranking and missing art never hides a ranked bird", async ({
  page,
}) => {
  await page.goto("/#demo");
  const next = page.getByRole("button", { name: "Next card", exact: true });
  for (let n = 0; n < 4; n++) await next.click();
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveAttribute("data-card", "regional-rarity");
  await expect(canvas).toHaveAccessibleName(
    /Sooty Oystercatcher.*0.25%.*Sacred Kingfisher.*0.5%.*Splendid Fairywren.*0.8%.*Demo data/,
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
  await page.getByRole("button", { name: "Preview rare birds" }).click();
  await expect(canvas).toHaveAccessibleName(
    /Australian Shelduck.*0.1%.*Galah.*2%.*Australian Raven.*4%.*12,000/,
  );
  await expect(canvas).not.toHaveAccessibleName(/Demo data|Magpie|Gerygone/);
  await expect(page.locator(".finds > div")).toHaveCount(3);
  await page.getByText("Artwork credits", { exact: true }).click();
  await expect(page.locator(".photo-sources a")).toHaveCount(3);
  await upload("Australian Ringneck");
  await expect(page.getByLabel("Picture of Australian Ringneck")).toBeVisible();
  await page.getByRole("button", { name: "Preview rare birds" }).click();
  await expect(canvas).toHaveAccessibleName(/Australian Ringneck/);
  await expect(page.locator(".finds > div").first()).toHaveText(
    /Australian Ringneck/,
  );
  await page.getByRole("button", { name: "Remove chart" }).click();
  await importFile(page, "MyEBirdData.zip");
  await expect(page.locator(".regional-reference > summary")).toHaveText(
    "Hardest to find",
  );
  await page.locator(".regional-reference > summary").click();
  await expect(page.locator(".finds > div")).toHaveCount(3);
  await page.getByText(/All birds in this comparison/).click();
  await expect(page.locator(".all-encounters li").first()).toBeVisible();
  await page.getByText("Choose period and cards").click();
  await expect(
    page.getByRole("checkbox", { name: /hardest to find/i }),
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
  await page.getByRole("button", { name: "Share recap", exact: true }).click();
  await page.getByRole("button", { name: /Share photos 1–2 of/ }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-batch",
    /01-cover.*02-checklists/,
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
  await page.getByRole("button", { name: "Share card", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Share your recap" });
  await expect(dialog.getByText(/couldn’t hand off this file/)).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Choose an app" }),
  ).toHaveCount(0);
  await expect(
    dialog.getByRole("button", { name: "Save image", exact: true }),
  ).toBeEnabled();
});
