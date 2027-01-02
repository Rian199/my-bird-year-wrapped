import { expect, test, type Locator, type Page } from "@playwright/test";
import { button } from "./helpers";

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});

// An iOS keyboard can shrink and pan the visual viewport without resizing
// the layout viewport. A Playwright window resize alone misses this case.
async function keyboard(page: Page, height: number, top = 0, event = "resize") {
  await page.evaluate(
    ({ height, top, event }) => {
      const viewport = window.visualViewport!;
      Object.defineProperties(viewport, {
        height: { configurable: true, value: height },
        offsetTop: { configurable: true, value: top },
      });
      viewport.dispatchEvent(new Event(event));
    },
    { height, top, event },
  );
}

async function visibleField(field: Locator) {
  await expect(field).toBeFocused();
  await expect
    .poll(() =>
      field.evaluate((input) => {
        const viewport = window.visualViewport!;
        const body = input.closest(".dialog-body")!.getBoundingClientRect();
        const label = input.closest("label")!.getBoundingClientRect();
        const dialog = input.closest("dialog")!.getBoundingClientRect();
        return (
          dialog.top >= viewport.offsetTop - 1 &&
          dialog.bottom <= viewport.offsetTop + viewport.height + 1 &&
          label.top >= body.top - 1 &&
          label.bottom <= body.bottom + 1 &&
          input.getBoundingClientRect().height >= 40
        );
      }),
    )
    .toBe(true);
}

test("sign-in fields stay visible above a moving phone keyboard", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Sign in").tap();
  const email = page.getByLabel("Email", { exact: true });
  const password = page.getByLabel("Password", { exact: true });
  await email.tap();
  await email.fill("birder@example.test");
  await keyboard(page, 316);
  await visibleField(email);
  await password.fill("example only");
  await visibleField(password);
  await keyboard(page, 316, 132, "scroll");
  await visibleField(password);
  await keyboard(page, 250, 132);
  await visibleField(password);
  await page.setViewportSize({ width: 667, height: 375 });
  await keyboard(page, 162);
  await visibleField(password);
  await page.setViewportSize({ width: 390, height: 844 });
  await keyboard(page, 275, 115);
  await email.focus();
  await visibleField(email);
  await expect(email).toHaveValue("birder@example.test");
  await expect(password).toHaveValue("example only");
  await expect(password).toHaveAttribute("autocomplete", "current-password");
  await expect(email).toHaveAttribute("autocomplete", "username");
  await keyboard(page, 844);
  await visibleField(email);
  await button(page, "Create account").tap();
  const confirm = page.getByLabel("Confirm password", { exact: true });
  await confirm.focus();
  await keyboard(page, 292);
  await visibleField(confirm);
  await button(page, "Close dialog").tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
