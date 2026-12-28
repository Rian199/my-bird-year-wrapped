import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function openStudio(page: Page) {
  await page.goto("/sample/#recaps");
  await page.getByRole("button", { name: "Customise & export" }).click();
  const studio = page.getByRole("dialog", { name: "Customise and export" });
  await expect(
    studio.getByRole("button", { name: "Save current PNG" }),
  ).toBeEnabled();
  return studio;
}

// Inspect the displayed artwork, not the selected button or the canvas label.
async function pixels(canvas: Locator) {
  return canvas.evaluate((source: HTMLCanvasElement) => {
    const sample = document.createElement("canvas");
    sample.width = 18;
    sample.height = 32;
    sample.getContext("2d")!.drawImage(source, 0, 0, 18, 32);
    return sample.toDataURL();
  });
}

test.describe("phone preview", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 725 } });

  test("all ten styles draw and export even if optional fonts fail or hang", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const load = document.fonts.load.bind(document.fonts);
      document.fonts.load = (font, text) => {
        if (font.includes("Barlow Condensed"))
          return new Promise<FontFace[]>(() => {});
        if (/Fraunces|DM Serif Display|Special Elite|Archivo Black/.test(font))
          return Promise.reject(new Error("Font unavailable"));
        return load(font, text);
      };
    });
    const studio = await openStudio(page);
    const canvas = studio.locator(".proof canvas");
    const save = studio.getByRole("button", { name: "Save current PNG" });
    const styles = studio.locator(".swatches button");
    await expect(styles).toHaveCount(10);
    const results = new Set<string>();
    for (const style of await styles.all()) {
      await style.tap();
      await expect(style).toHaveAttribute("aria-pressed", "true");
      await expect(save).toBeEnabled();
      await expect(canvas).toBeVisible();
      results.add(await pixels(canvas));
    }
    expect(results.size).toBe(10);
    await studio.getByRole("button", { name: "Poster", exact: true }).tap();
    await expect(save).toBeEnabled();
    const download = page.waitForEvent("download");
    await save.tap();
    const file = await download;
    const png = await readFile((await file.path())!);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
  });

  test("a slow earlier style cannot overwrite the last tap", async ({
    page,
  }) => {
    let release!: () => void;
    const delay = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/art/styles/air-mail.webp", async (route) => {
      await delay;
      await route.continue();
    });
    const studio = await openStudio(page);
    const canvas = studio.locator(".proof canvas");
    const save = studio.getByRole("button", { name: "Save current PNG" });
    const initial = await pixels(canvas);
    const response = page.waitForResponse("**/art/styles/air-mail.webp");
    await studio.getByRole("button", { name: "Air Mail", exact: true }).tap();
    await expect(save).toBeDisabled();
    await expect(canvas).toBeHidden();
    await studio
      .getByRole("button", { name: "Leafy Journal", exact: true })
      .tap();
    await expect(save).toBeEnabled();
    release();
    await (await response).finished();
    // Allow the deferred image to decode and the old render to settle.
    await page.evaluate(async () => {
      const image = new Image();
      image.src = "/art/styles/air-mail.webp";
      await image.decode();
      await new Promise(requestAnimationFrame);
    });
    expect(await pixels(canvas)).toBe(initial);
  });

  test("opens large, enlarges on touch and keeps the current card and settings", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: async () => {} });
    });
    const studio = await openStudio(page);
    const canvas = studio.locator(".proof canvas");
    const tapCard = async () => {
      await expect(canvas).toBeVisible();
      const box = (await canvas.boundingBox())!;
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    };
    const enlarge = studio.getByRole("button", { name: "Enlarge preview" });
    const done = studio.getByRole("button", { name: "Done viewing preview" });
    const selected = studio.getByRole("button", { name: "Leafy Journal" });
    await expect(selected).toBeInViewport({ ratio: 1 });
    await expect(studio.getByText("Exact dates on")).toBeInViewport({
      ratio: 1,
    });
    const initial = (await canvas.boundingBox())!;
    expect(initial.height).toBeGreaterThan(220);
    await tapCard();
    await expect(done).toBeVisible();
    expect((await canvas.boundingBox())!.width).toBeGreaterThan(325);
    await studio.getByRole("button", { name: "Next export card" }).tap();
    await expect(canvas).toHaveAccessibleName(/First Flock/);
    await tapCard();
    await expect(enlarge).toBeVisible();
    await expect(selected).toHaveAttribute("aria-pressed", "true");
    await expect(canvas).toHaveAccessibleName(/First Flock/);
    await studio.getByRole("button", { name: "Format", exact: true }).tap();
    const square = studio.getByRole("button", { name: /Square/ });
    await expect(square).toBeInViewport({ ratio: 1 });
    await square.tap();
    await tapCard();
    await expect(done).toBeVisible();
    const largeSquare = (await canvas.boundingBox())!;
    expect(largeSquare.width).toBeGreaterThan(350);
    expect(largeSquare.width).toBeCloseTo(largeSquare.height);
    await page.keyboard.press("Escape");
    await expect(enlarge).toBeFocused();
    await expect(square).toHaveAttribute("aria-pressed", "true");
    await studio.getByRole("button", { name: "Styles", exact: true }).tap();
    await expect(selected).toBeInViewport({ ratio: 1 });
    await enlarge.tap();
    await done.tap();
    await expect(selected).toBeInViewport({ ratio: 1 });
  });
});

test("desktop export preview keeps side-by-side settings and no mobile controls", async ({
  page,
}) => {
  const studio = await openStudio(page);
  await expect(
    studio.getByRole("button", { name: "Enlarge preview" }),
  ).toHaveCount(0);
  await expect(
    studio.getByRole("group", { name: "Jump to settings" }),
  ).toHaveCount(0);
  const preview = (await studio.locator(".proof canvas").boundingBox())!;
  const styles = (await studio.locator(".swatches").boundingBox())!;
  expect(preview.x + preview.width).toBeLessThan(styles.x);
});
