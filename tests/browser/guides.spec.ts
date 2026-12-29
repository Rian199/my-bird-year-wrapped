import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("journal help opens separately and keeps an unsaved import in place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page
    .getByLabel("Choose my sightings file")
    .setInputFiles("tests/fixtures/MyEBirdData.zip");
  await expect(page.locator(".overview-result")).toBeVisible();
  const footer = page.locator("footer.journal-links");
  const opened = page.waitForEvent("popup");
  await footer.getByRole("link", { name: /^Help/ }).click();
  const help = await opened;
  await expect(help.getByRole("heading", { level: 1 })).toHaveText("Help");
  expect(await help.evaluate(() => window.opener === null)).toBe(true);
  await help.getByRole("link", { name: "See what others can see" }).click();
  await expect(help.locator("#sharing")).toBeInViewport();
  await help.close();
  await expect(page.locator(".overview-result")).toBeVisible();
  await page.getByRole("button", { name: "Your journal", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("link", { name: /^Privacy and data/ }),
  ).toHaveAttribute("target", "_blank");
  await expect(dialog.getByRole("link", { name: /^Get help/ })).toHaveAttribute(
    "href",
    /\/help\/$/,
  );
});

test("help and privacy work on small phones with no account or JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
    viewport: { width: 320, height: 568 },
  });
  try {
    const page = await context.newPage();
    await page.goto("/help/");
    await page.getByText("Why won’t my file open?").click();
    await expect(
      page.getByText(/Use the original eBird download/),
    ).toBeVisible();
    await expect(page.locator('a[href*="template=bug.yml"]')).toBeVisible();
    await expect(page.getByText("I can’t sign in")).toHaveCount(0);
    await page.getByRole("link", { name: "Privacy and data" }).click();
    await expect(page.getByText("Exact dates start on.")).toBeVisible();
    await expect(page.locator("#account")).toHaveCount(0);
    await expect(page.locator("main")).toContainText("Clear device data");
    await expect(page.locator("main")).toContainText("GitHub Pages");
  } finally {
    await context.close();
  }
});

test("guide navigation, artwork and accessibility on phones", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const route of ["/help/", "/privacy/"]) {
    const response = await page.goto(route);
    expect(response?.ok()).toBe(true);
    await expect(page.locator("main h1")).toHaveCount(1);
    await page
      .locator("main img")
      .evaluate((image: HTMLImageElement) => image.decode());
    expect(
      await page.evaluate(async () => {
        await document.fonts.ready;
        return (
          [
            ...document.querySelectorAll<HTMLAnchorElement>(
              "main a[href^='#']",
            ),
          ].every((link) => document.getElementById(link.hash.slice(1))) &&
          document.documentElement.scrollWidth <= window.innerWidth
        );
      }),
    ).toBe(true);
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(scan.violations.map((v) => v.id)).toEqual([]);
  }
});
