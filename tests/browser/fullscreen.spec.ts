import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function swipe(page: Page, dx: number, dy = 0) {
  const { width, height } = page.viewportSize()!;
  const x = width / 2 - dx / 2,
    y = height / 2 - dy / 2;
  if (page.context().browser()?.browserType().name === "chromium") {
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (const t of [0.3, 0.65, 1])
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + dx * t, y: y + dy * t }],
      });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await session.detach();
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 3 });
    await page.mouse.up();
  }
}
test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
test("full-screen recap follows touch, keyboard and button navigation and returns to the same card", async ({
  page,
}, info) => {
  await page.goto("/#demo");
  const open = page.getByRole("button", { name: "View recap full screen" });
  const viewer = page.getByRole("dialog", { name: "Full-screen recap" });
  const pos = viewer.locator(".zoom-position");
  const card = viewer.locator("canvas");
  const nav = (name: string) =>
    viewer.getByRole("button", { name, exact: true });
  await expect(page.locator(".stage canvas")).toHaveAttribute(
    "data-card",
    "cover",
  );
  await page.screenshot({ path: info.outputPath("preview.png") });
  await open.tap();
  await expect(pos).toHaveText(/^Card 1 of 17\b/);
  await expect(nav("Previous card")).toBeDisabled();
  await expect(card).toHaveAttribute("data-card", "cover");
  await page.screenshot({ path: info.outputPath("cover.png") });
  await swipe(page, 130);
  await swipe(page, -25, 125);
  await expect(pos).toHaveText(/^Card 1 of 17\b/);
  await swipe(page, -180);
  await expect(pos).toHaveText(/^Card 2 of 17\b/);
  await expect(card).toHaveAttribute("data-card", "milestone");
  await page.screenshot({ path: info.outputPath("second.png") });
  await swipe(page, 170);
  await expect(pos).toHaveText(/^Card 1 of 17\b/);
  await page.keyboard.press("ArrowRight");
  for (let i = 2; i < 7; i++) await nav("Next card").tap();
  await swipe(page, -165);
  await expect(pos).toHaveText(/^Card 8 of 17\b/);
  await expect(card).toHaveAttribute("data-card", "firsts-day");
  await page.screenshot({ path: info.outputPath("firsts.png") });
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(open).toBeFocused();
  await expect(page.locator(".card-position")).toHaveText(/^Card 8 of 17\b/);
  await page.keyboard.press("Enter");
  await expect(pos).toHaveText(/^Card 8 of 17\b/);
  await page.keyboard.press("ArrowLeft");
  await expect(pos).toHaveText(/^Card 7 of 17\b/);
  for (let i = 7; i < 17; i++) await nav("Next card").click();
  await expect(nav("Next card")).toBeDisabled();
  await swipe(page, -125);
  await expect(pos).toHaveText(/^Card 17 of 17\b/);
  await expect(card).toHaveAttribute("data-card", "favourite");
  await nav("Close").tap();
  await expect(page.locator(".card-position")).toHaveText(/^Card 17 of 17\b/);
  await page.getByRole("button", { name: "One picture", exact: true }).click();
  await open.tap();
  await expect(pos).toHaveText(/^Card 1 of 1\b/);
  await expect(nav("Next card")).toHaveCount(0);
  await expect(viewer.getByText("Swipe to browse")).toHaveCount(0);
  await nav("Close").click();
});
test("full-screen artwork and controls fit all shapes on small phones, landscape and desktop", async ({
  page,
}, info) => {
  await page.goto("/#demo");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const viewer = page.locator(".zoom-card");
  for (const [format, ratio] of [
    ["Story", 9 / 16],
    ["Portrait", 4 / 5],
    ["Square", 1],
  ] as const) {
    await page
      .getByRole("button", { name: new RegExp("^" + format + " ") })
      .click();
    await page.getByRole("button", { name: "View recap full screen" }).click();
    const card = viewer.locator("canvas");
    await expect(card).toHaveAttribute("data-card", "cover");
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [844, 390],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(viewer).toBeVisible();
      expect(await viewer.boundingBox()).toMatchObject({
        x: 0,
        y: 0,
        width,
        height,
      });
      const box = (await card.boundingBox())!;
      expect(box.width / box.height).toBeCloseTo(ratio, 2);
      await expect(card).toBeInViewport({ ratio: 0.999 });
      for (const b of await viewer.getByRole("button").all())
        await expect(b).toBeInViewport({ ratio: 0.999 });
      await page.screenshot({
        path: info.outputPath(format + "-" + width + ".png"),
      });
    }
    if (format === "Story") {
      const result = await new AxeBuilder({ page })
        .include(".zoom-card")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(result.violations.map((v) => v.id)).toEqual([]);
    }
    await viewer.getByRole("button", { name: "Close", exact: true }).click();
  }
});

test("a delayed close event cannot clear a reopened full-screen card", async ({
  page,
}) => {
  await page.goto("/#demo");
  const dialog = page.locator(".zoom-card");
  await page.getByRole("button", { name: "View recap full screen" }).click();
  await expect(dialog.locator("canvas")).toHaveAttribute("data-card", "cover");
  // Trigger the second open before the browser dispatches the first close event.
  await dialog.evaluate(
    (el: HTMLDialogElement) =>
      new Promise<void>((resolve) => {
        el.addEventListener(
          "close",
          () => requestAnimationFrame(() => resolve()),
          { once: true },
        );
        el.close();
        document.querySelector<HTMLButtonElement>(".enlarge-print")!.click();
      }),
  );
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Next card" }).click();
  await expect(dialog.locator("canvas")).toHaveAttribute(
    "data-card",
    "milestone",
    { timeout: 3000 },
  );
});
