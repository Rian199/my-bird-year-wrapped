import { expect, type Page } from "@playwright/test";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
const inbox = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

export async function signIn(
  page: Page,
  inspect?: (step: string, capture: boolean) => Promise<void>,
) {
  const address = "bird-" + randomUUID() + "@example.test";
  await page.goto("/");
  await button(page, "Sign in").click();
  await page.getByLabel("Email", { exact: true }).fill(address);
  await inspect?.("00-signin", true);
  await button(page, "Email me a sign-in link").click();
  await expect(page.getByText(/We sent a sign-in link to/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Resend in/ })).toBeDisabled();
  await inspect?.("00-sent", true);
  const link = await readLink(page, address);
  await page.goto(link);
  await button(page, "My account").click();
  await expect(page.locator(".account-email")).toHaveText(address);
  return { address, link };
}

export async function readLink(page: Page, address: string, reset = false) {
  let messageID = "";
  await expect
    .poll(async () => {
      const response = await page.request.get(inbox + "/api/v1/search", {
        params: { query: "to:" + address + (reset ? " subject:Reset" : "") },
      });
      const messages = (await response.json()).messages;
      messageID = messages?.[0]?.ID ?? "";
      return Boolean(messageID);
    })
    .toBe(true);
  const response = await page.request.get(
    inbox + "/api/v1/message/" + messageID,
  );
  const { HTML } = await response.json();
  const link = await page.evaluate(
    (html) =>
      new DOMParser()
        .parseFromString(html, "text/html")
        .querySelector("a[href]")
        ?.getAttribute("href"),
    HTML,
  );
  if (!link) throw Error("The test email has no sign-in link");
  return link;
}

export async function activate(page: Page, fixture: string) {
  const picker = page.getByLabel("Choose my sightings file");
  await expect(picker.or(button(page, "Import records")).first()).toBeVisible();
  if (!(await picker.isVisible()))
    await button(page, "Import records").first().click();
  await page.getByRole("radio", { name: "Save to my account" }).check();
  await expect(
    page.getByText(/We’ll upload your sightings file .*without your photos/),
  ).toBeVisible();
  await expect(page.getByText(/Your file stays on this device/)).toHaveCount(0);
  await page
    .getByLabel("Choose my sightings file")
    .setInputFiles(resolve("tests/fixtures", fixture));
  await button(page, "Upload to my account").click();
  await button(page, "Use saved journal").click({ timeout: 25000 });
  await expect(page.getByRole("dialog")).toBeHidden();
}
