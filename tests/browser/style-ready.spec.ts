import { expect, test } from "@playwright/test";
import { styles } from "../../packages/core/stories.ts";

test("the first switch to every style works offline after a cold start", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/art/styles/outback.webp", async (route) => {
    await wait;
    await route.continue();
  });
  const progress = page.getByRole("progressbar", {
    name: "Loading recap styles",
  });
  const quick = page.getByRole("group", { name: "Quick style choices" });
  try {
    await page.goto("/#demo", { waitUntil: "domcontentloaded" });
    await expect(progress).toBeVisible();
    // Air Mail is not the default. Its last texture must still hold the gate.
    await expect
      .poll(() => progress.evaluate((bar: HTMLProgressElement) => bar.value))
      .toBeGreaterThan(0.9);
    await expect(quick).toBeHidden();
    await expect(page.locator(".style-tiles")).toBeHidden();
  } finally {
    release();
  }
  await expect(quick).toBeVisible();
  await expect(progress).toBeHidden();
  const card = page.locator(".player canvas");
  await expect(card).toHaveAttribute("data-card", "cover");
  const late: string[] = [];
  page.on("request", (request) => {
    if (["font", "image"].includes(request.resourceType()))
      late.push(request.url());
  });
  await context.setOffline(true);
  for (const style of styles) {
    await quick
      .getByRole("button", { name: "Use " + style + " style" })
      .click();
    await expect(card).toHaveAttribute("data-render-key", new RegExp(style));
    await expect(page.locator(".player").getByRole("alert")).toHaveCount(0);
  }
  expect(late).toEqual([]);
});

test("a missing style offers recovery instead of locking the journal", async ({
  page,
}) => {
  await page.route("**/art/botanical/paper.webp", (route) => route.abort());
  await page.goto("/");
  await expect(page.getByText(/Some styles couldn’t load/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await page
    .getByRole("button", { name: "Continue with available styles" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Start with eBird or Merlin" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Sample recap editor" }).click();
  await expect(page.locator(".player canvas")).toHaveAttribute(
    "data-card",
    "cover",
  );
});

test("a direct import link waits to open its dialog until a retry succeeds", async ({
  page,
}) => {
  const path = "**/art/styles/instant.webp";
  await page.route(path, (route) => route.abort());
  await page.goto("/#import");
  const retry = page.getByRole("button", { name: "Try again" });
  await expect(retry).toBeVisible();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.unroute(path);
  await retry.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(":focus")).toHaveCount(1);
  await expect(dialog.getByLabel("Choose my sightings file")).toBeVisible();
});
