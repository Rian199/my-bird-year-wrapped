import { expect, test } from "@playwright/test";

// These zones are 24 hours apart: one necessarily has a different local date
// from a static build. A visitor must not discard the server-rendered journal.
for (const timezoneId of ["Pacific/Kiritimati", "Pacific/Honolulu"]) {
  test(`overview and direct recap hydrate across dates in ${timezoneId}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      baseURL: test.info().project.use.baseURL,
      timezoneId,
    });
    try {
      for (const route of ["/", "/#recaps"]) {
        const page = await context.newPage(),
          errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(route);
        await expect(
          page.getByRole("heading", { name: "Start with eBird or Merlin" }),
        ).toBeVisible();
        await page.getByRole("link", { name: "Sample recap editor" }).click();
        await expect(
          page.getByRole("button", { name: "Save picture", exact: true }),
        ).toBeEnabled();
        await expect(page.locator("canvas")).toHaveAttribute(
          "data-card",
          "cover",
        );
        expect(errors).toEqual([]);
        await page.close();
      }
    } finally {
      await context.close();
    }
  });
}
