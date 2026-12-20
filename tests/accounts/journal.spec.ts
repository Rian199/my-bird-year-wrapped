import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { ZipReader, Uint8ArrayReader, TextWriter } from "@zip.js/zip.js";
import { resolve } from "node:path";

const inbox = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function signIn(page: Page) {
  const address = "bird-" + randomUUID() + "@example.test";
  await page.goto("/");
  await button(page, "Account and data").click();
  await page.getByLabel("Email", { exact: true }).fill(address);
  await button(page, "Email me a sign-in link").click();
  await expect(
    page.getByText("Check your email for a sign-in link."),
  ).toBeVisible();
  let messageID = "";
  await expect
    .poll(async () => {
      const response = await page.request.get(inbox + "/api/v1/search", {
        params: { query: "to:" + address },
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
  await page.goto(link);
  await button(page, "Account and data").click();
  await expect(
    page.getByRole("dialog").getByText(address, { exact: true }),
  ).toBeVisible();
}

async function activate(page: Page, fixture: string) {
  if (!(await page.getByLabel("Choose import file").isVisible()))
    await button(page, "Import records").first().click();
  await page
    .getByRole("checkbox", { name: /Upload this file to my private account/ })
    .check();
  await page
    .getByLabel("Choose import file")
    .setInputFiles(resolve("tests/fixtures", fixture));
  await button(page, "Upload for validation").click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await button(page, "Account and data").click();
  await button(page, "Use saved journal").click({ timeout: 25000 });
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("two email accounts, private import, restore and public recap revocation", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(100000);
  const owner = await browser.newContext({ baseURL });
  const other = await browser.newContext({ baseURL });
  const reader = await browser.newContext({ baseURL });
  try {
    const page = await owner.newPage();
    await signIn(page);
    await button(page, "Close dialog").click();
    await activate(page, "MyEBirdData.zip");
    await expect(page.locator(".journal-stats")).toContainText(
      "3 birding days",
    );
    await page.reload();
    await expect(page.locator(".journal-stats")).toContainText("4 species");
    await activate(page, "replacement.csv");
    await expect(page.locator(".journal-stats")).toContainText(
      "2 birding days",
    );
    await button(page, "Account and data").click();
    await button(page, "Restore previous journal").click();
    await expect(page.locator(".journal-stats")).toContainText(
      "3 birding days",
    );
    await button(page, "Goals").click();
    await page.getByLabel("Target").fill("10");
    await button(page, "Save goal").click();
    await expect(page.getByText(/4 of 10/)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/4 of 10/)).toBeVisible();
    await button(page, "Recaps").click();
    await page
      .getByRole("button", { name: /^Personalise with your photos/ })
      .click();
    const blob = await page
      .locator(".player canvas")
      .evaluate((c: HTMLCanvasElement) => c.toDataURL().split(",")[1]);
    await page
      .locator('.card-photos input[type=file][accept*="avif"]')
      .setInputFiles({
        name: "private-test.png",
        mimeType: "image/png",
        buffer: Buffer.from(blob, "base64"),
      });
    await expect(button(page, "Restore original")).toBeVisible();
    await page.getByRole("button", { name: /^Watercolour / }).click();
    await expect(button(page, "Restore original")).toBeVisible();
    await button(page, "Restore original").click();

    await expect(page.locator("canvas")).toHaveAttribute(
      "data-render-key",
      /Watercolour/,
    );
    await button(page, "More options").click();
    await button(page, "Public link").click();
    await button(page, "Publish selected cards").click();
    const url = await page.getByLabel("Shareable link").inputValue();
    const publicPage = await reader.newPage();
    const sharedPayload = publicPage.waitForResponse((r) =>
      r.url().endsWith("/rpc/bird_read_share"),
    );
    await publicPage.goto(url);
    const publicStory = await (await sharedPayload).json();
    expect(publicStory.style).toBe("Watercolour");
    expect(
      publicStory.cards.map((card: { key: string }) => card.key),
    ).not.toContain("patches");
    expect(JSON.stringify(publicStory)).not.toMatch(
      /FIELD_PRIVATE|Banksia Loop|S990000001/,
    );
    await expect(
      publicPage.getByRole("heading", { name: "2026 bird recap" }),
    ).toBeVisible();
    await expect(publicPage.locator("canvas")).toHaveAttribute(
      "data-render-key",
      /Watercolour/,
    );

    const second = await other.newPage();
    await signIn(second);
    const [list, links] = await Promise.all([
      second.waitForResponse(
        (r) => r.url().includes("/rest/v1/bird_imports?") && r.status() === 200,
      ),
      second.waitForResponse(
        (r) => r.url().endsWith("/rpc/bird_list_shares") && r.status() === 200,
      ),
    ]);
    expect(await list.json()).toEqual([]);
    expect(await links.json()).toEqual([]);
    await expect(second.getByText(/No uploads yet/)).toBeVisible();
    await expect(second.getByText("No public links.")).toBeVisible();
    await button(page, "Close dialog").click();
    await button(page, "Account and data").click();
    const download = page.waitForEvent("download");
    await button(page, "Download account data").click();
    const exportFile = await (await download).path();
    const archive = new ZipReader(
      new Uint8ArrayReader(await readFile(exportFile!)),
    );
    const entries = await archive.getEntries();
    const manifest = entries.find((e) => e.filename === "account.json");
    if (!manifest || manifest.directory)
      throw Error("Account manifest missing");
    const bundle = JSON.parse(await manifest.getData(new TextWriter()));
    expect(bundle.settings.preferences.goals[0].target).toBe(10);
    expect(bundle.shares).toHaveLength(1);
    expect(
      entries.some(
        (e) =>
          e.filename.startsWith("datasets/") && e.filename.endsWith(".json.gz"),
      ),
    ).toBe(true);
    await archive.close();
    await button(page, "Revoke link").click();
    await expect(page.getByText("No public links.")).toBeVisible();
    await publicPage.reload();
    await expect(
      publicPage.getByText(/revoked or is unavailable/),
    ).toBeVisible();
    await button(page, "Close dialog").click();
    await button(page, "Leafy Journal").click();
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-render-key",
      /Leafy Journal/,
    );
    await button(page, "More options").click();
    await button(page, "Public link").click();
    await button(page, "Publish selected cards").click();
    const lastShare = await page.getByLabel("Shareable link").inputValue();
    await button(page, "Close dialog").click();
    await button(page, "Account and data").click();
    await page.getByText("Delete account", { exact: true }).click();
    await button(page, "Confirm permanent deletion").click();

    await expect(
      page.getByRole("heading", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await button(page, "Close dialog").click();
    await expect(
      page.getByRole("heading", { name: "Import your eBird data" }),
    ).toBeVisible();
    await publicPage.goto(lastShare);
    await expect(
      publicPage.getByText(/revoked or is unavailable/),
    ).toBeVisible();
    await button(second, "Sign out").click();
    await expect(
      second.getByRole("heading", { name: "Sign in", exact: true }),
    ).toBeVisible();
  } finally {
    await Promise.all([owner.close(), other.close(), reader.close()]);
  }
});
