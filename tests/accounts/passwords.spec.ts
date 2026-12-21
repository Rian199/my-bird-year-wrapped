import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { button, signIn, readLink, activate } from "./helpers";

// One-use synthetic passwords and callback URLs should stay out of traces.
test.use({ trace: "off" });
test.setTimeout(90000);
test.beforeEach(({ page }) => {
  page.setDefaultTimeout(9000);
});

async function checkDialog(page: Page, step: string) {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [667, 375],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();
    const fits = await modal.evaluate(async (dialog) => {
      await document.fonts.ready;
      const body = dialog.querySelector(".dialog-body")!;
      const bounds = body.getBoundingClientRect();
      const controls = [
        ...body.querySelectorAll("button,input:not([type=hidden]),summary"),
      ]
        .map((e) => e.getBoundingClientRect())
        .filter((b) => b.width);
      return (
        body.scrollWidth <= body.clientWidth + 1 &&
        controls.every(
          (a, i) =>
            a.left >= bounds.left - 1 &&
            a.right <= bounds.right + 1 &&
            controls
              .slice(0, i)
              .every(
                (b) =>
                  a.bottom <= b.top + 1 ||
                  a.top >= b.bottom - 1 ||
                  a.right <= b.left + 1 ||
                  a.left >= b.right - 1,
              ),
        )
      );
    });
    expect(fits, step + " " + width).toBe(true);
    if (process.env.MBY_UI_CAPTURES)
      await page.screenshot({
        path: resolve(process.env.MBY_UI_CAPTURES, step + "-" + width + ".jpg"),
        type: "jpeg",
        quality: 90,
      });
  }
  await page.setViewportSize({ width: 390, height: 844 });
}
async function expectCleanAddress(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => !/(access_token|refresh_token)=/.test(location.href)),
    )
    .toBe(true);
}
async function login(page: Page, email: string, password: string) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await button(page, "Sign in with password").click();
}
async function signOut(page: Page) {
  if (!(await button(page, "Sign out").isVisible()))
    await button(page, "My account").click();
  await button(page, "Sign out").click();
  await expect(button(page, "Sign in with password")).toBeVisible();
}
async function setPassword(page: Page, email: string, password: string) {
  const link = await readLink(page, email, true);
  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: "Choose a new password" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText(email);
  await expectCleanAddress(page);
  await checkDialog(page, "password-reset");
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password", { exact: true }).fill(password);
  await button(page, "Save password").click();
  await expect(page.getByText(/Your password has been saved/)).toBeVisible();
  await button(page, "Continue to my account").click();
  await expect(page.locator(".account-email")).toHaveText(email);
}
test("register, confirm, sign in without a link, recover and sign in again", async ({
  page,
}) => {
  const address = "test-" + randomUUID() + "@example.test",
    password = randomUUID(),
    replacement = randomUUID();
  await page.goto("/");
  await button(page, "Sign in").click();
  await checkDialog(page, "password-signin");
  await button(page, "Create account").click();
  await checkDialog(page, "password-signup");
  await page.getByLabel("Email", { exact: true }).fill(address);
  await page.getByLabel("New password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password", { exact: true }).fill(replacement);
  await button(page, "Create free account").click();
  await expect(page.getByText(/passwords don’t match/)).toBeVisible();
  await page.getByLabel("Confirm password", { exact: true }).fill(password);
  await button(page, "Create free account").click();
  await expect(page.getByText(/for a confirmation link/)).toBeVisible();
  await expect(button(page, "My account")).toBeHidden();
  const link = await readLink(page, address);
  await button(page, "Back to sign in").click();
  await login(page, address, password);
  await expect(button(page, "Resend confirmation email")).toBeVisible();
  await page.goto(link);
  await expect(button(page, "My account")).toBeVisible();
  await expectCleanAddress(page);
  await activate(page, "MyEBirdData.zip");
  await signOut(page);
  await login(page, address, password);
  await expect(page.locator(".journal-stats")).toContainText("4 species");
  await page.reload();
  await expect(page.locator(".journal-stats")).toContainText("4 species");
  await signOut(page);
  await button(page, "Forgot password?").click();
  await page.getByLabel("Email", { exact: true }).fill(address);
  await button(page, "Send reset link").click();
  await expect(page.getByText(/If there’s an account/)).toBeVisible();
  await setPassword(page, address, replacement);
  await signOut(page);
  await login(page, address, password);
  await expect(page.getByText(/Check your email and password/)).toBeVisible();
  await login(page, address, replacement);
  await expect(page.locator(".journal-stats")).toContainText("4 species");
});
test("a link user can add a password and open the same journal in a fresh browser profile", async ({
  page,
  browser,
  baseURL,
}) => {
  const { address } = await signIn(page),
    password = randomUUID();
  await button(page, "Close dialog").click();
  await activate(page, "replacement.csv");
  await button(page, "My account").click();
  await page.getByText("Set or change password", { exact: true }).click();
  await button(page, "Email me a password reset link").click();
  await expect(page.getByText(/Open the newest link to choose/)).toBeVisible();
  await setPassword(page, address, password);
  await signOut(page);
  const fresh = await browser.newContext({ baseURL });
  try {
    const other = await fresh.newPage();
    await other.goto("/");
    await button(other, "Sign in").click();
    await login(other, address, password);
    await expect(other.locator(".journal-stats")).toContainText(
      "2 birding days",
    );
    await expect(other.getByText("Saved to your account")).toBeVisible();
  } finally {
    await fresh.close();
  }
});
