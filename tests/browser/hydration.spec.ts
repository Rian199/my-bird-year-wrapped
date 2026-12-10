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
        if (route === "/")
          await page
            .getByRole("button", { name: "Open my recap", exact: true })
            .click();
        await expect(
          page.getByRole("button", { name: "Save this card", exact: true }),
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
