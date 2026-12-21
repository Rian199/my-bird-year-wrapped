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
  await button(page, "Sign in").click();
  await page.getByLabel("Email", { exact: true }).fill(address);
  await button(page, "Email me a sign-in link").click();
  await expect(page.getByText(/We sent a sign-in link to/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Resend in/ })).toBeDisabled();
  const link = await readLink(page, address);
  await page.goto(link);
  await button(page, "My account").click();
  await expect(
    page.getByRole("dialog").getByText(address, { exact: true }),
  ).toBeVisible();
  return { address, link };
}

async function readLink(page: Page, address: string) {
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
  return link;
}

async function activate(page: Page, fixture: string) {
  if (!(await page.getByLabel("Choose import file").isVisible()))
    await button(page, "Import records").first().click();
  await page.getByRole("radio", { name: "Save to my account" }).check();
  await expect(
    page.getByText(/Your eBird file will be uploaded/),
  ).toBeVisible();
  await expect(page.getByText(/Your file stays on this device/)).toHaveCount(0);
  await page
    .getByLabel("Choose import file")
    .setInputFiles(resolve("tests/fixtures", fixture));
  await button(page, "Upload to my account").click();
  await button(page, "Use saved journal").click({ timeout: 25000 });
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("two email accounts, private import, restore and public recap revocation", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(120000);
  const owner = await browser.newContext({ baseURL });
  const other = await browser.newContext({ baseURL });
  const reader = await browser.newContext({ baseURL });
  try {
    const page = await owner.newPage();
    page.setDefaultTimeout(12000);
    await test.step("Open email link", () => signIn(page));
    await button(page, "Close dialog").click();
    await test.step("Activate saved journal", () =>
      activate(page, "MyEBirdData.zip"));
    await expect(page.locator(".journal-stats")).toContainText(
      "3 birding days",
    );
    await page.reload();
    await expect(page.locator(".journal-stats")).toContainText("4 species");
    await test.step("Replace journal", () => activate(page, "replacement.csv"));
    await expect(page.locator(".journal-stats")).toContainText(
      "2 birding days",
    );
    await button(page, "My account").click();
    await expect(page.getByText(/Restore by/)).toBeVisible();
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
    const [list, links] = await Promise.all([
      second.waitForResponse(
        (r) => r.url().includes("/rest/v1/bird_imports?") && r.status() === 200,
      ),
      second.waitForResponse(
        (r) =>
          r.url().endsWith("/rpc/bird_share_summary") && r.status() === 200,
      ),
      signIn(second),
    ]);
    expect(await list.json()).toEqual([]);
    expect(await links.json()).toEqual([]);
    await expect(second.getByText(/No uploads yet/)).toBeVisible();
    await expect(second.getByText("No public links.")).toBeVisible();
    await button(page, "Close dialog").click();
    await button(page, "My account").click();
    await expect(
      page.getByRole("link", { name: /2026 recap · [0-9]+ cards? ·/ }),
    ).toBeVisible();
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
    await page.getByRole("button", { name: /^Leafy Journal / }).click();
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-render-key",
      /Leafy Journal/,
    );
    await button(page, "More options").click();
    await button(page, "Public link").click();
    await button(page, "Publish selected cards").click();
    const lastShare = await page.getByLabel("Shareable link").inputValue();
    await button(page, "Close dialog").click();
    await button(page, "My account").click();
    await page.getByText("Delete account", { exact: true }).click();
    await button(page, "Confirm permanent deletion").click();

    await expect(
      page.getByRole("heading", {
        name: "Sign in or create an account",
        exact: true,
      }),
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
      second.getByRole("heading", {
        name: "Sign in or create an account",
        exact: true,
      }),
    ).toBeVisible();
  } finally {
    await Promise.allSettled([owner.close(), other.close(), reader.close()]);
  }
});

test("a used link and a cancelled sign-in offer a fresh link without exposing callback details", async ({
  page,
}) => {
  const { link } = await signIn(page);
  await button(page, "Sign out").click();
  await expect(button(page, "Email me a sign-in link")).toBeVisible();
  await page.goto(link);
  await expect(
    page.getByText("This link has expired or has already been used."),
  ).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toBeFocused();
  await expect(button(page, "Send a new link")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => location.href))
    .not.toContain("error_description");
  await page.goto(
    "/?error=access_denied&error_description=private-provider-text",
  );
  await expect(page.getByText(/Sign-in was cancelled/)).toBeVisible();
  await expect(page.getByText(/private-provider-text/)).toHaveCount(0);
  await expect(button(page, "Continue with Google")).toHaveCount(0);
});

for (const keep of [true, false]) {
  test(
    "guest journal survives email in another tab and sign-out · " +
      (keep ? "device" : "temporary"),
    async ({ page, context }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto("/");
      await page
        .getByLabel("Choose import file")
        .setInputFiles(resolve("tests/fixtures/replacement.csv"));
      await expect(page.locator(".journal-stats")).toContainText(
        "2 birding days",
      );
      await button(page, "View my recap").click();
      await button(page, "Sign in").click();
      await button(
        page,
        keep ? "Keep this journal on this device" : "Keep it in this tab only",
      ).click();
      const email = "guest-" + randomUUID() + "@example.test";
      await page.getByLabel("Email", { exact: true }).fill(email);
      await button(page, "Email me a sign-in link").click();
      await expect(page.getByText(email, { exact: true })).toBeVisible();
      await expect(
        page.getByRole("button", { name: /^Resend in/ }),
      ).toBeDisabled();
      const other = await context.newPage();
      await other.goto(await readLink(page, email));
      await expect(other.getByText(/Signed in as/)).toBeVisible();
      await expect(page.getByText(/No uploads yet/)).toBeVisible();
      await button(page, "Return to guest journal").click();
      await expect(page.locator(".player canvas")).toBeVisible();
      await expect(
        page.getByRole("button", { name: /^Personalise with your photos/ }),
      ).toBeVisible();
      await button(page, "My account").click();
      await button(page, "Sign out").click();
      await expect(
        button(page, "Email me a sign-in link").or(
          button(page, "Keep it in this tab only"),
        ),
      ).toBeVisible();
      await button(page, "Close dialog").click();
      await button(page, "Overview").click();
      await expect(page.locator(".journal-stats")).toContainText(
        "2 birding days",
      );
      await expect(button(other, "Sign in")).toBeVisible();
      await page.reload();
      if (keep)
        await expect(page.locator(".journal-stats")).toContainText(
          "2 birding days",
        );
      else await expect(page.getByLabel("Choose import file")).toBeVisible();
    },
  );
}
test("email correction, throttling and local-only preferences", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Sign in").click();
  await page
    .getByLabel("Email", { exact: true })
    .fill("typo-" + randomUUID() + "@example.test");
  await button(page, "Email me a sign-in link").click();
  await button(page, "Use another email address").click();
  await expect(page.getByLabel("Email", { exact: true })).toBeFocused();
  await page.route("**/auth/v1/otp**", (route) =>
    route.fulfill({ status: 429, json: { message: "rate limited" } }),
  );
  await button(page, "Email me a sign-in link").click();
  await expect(page.getByText(/Too many requests/)).toBeVisible();
  await page.unroute("**/auth/v1/otp**");
  await signIn(page);
  await button(page, "Sign out other devices").click();
  await expect(page.getByText(/Other sessions will end/)).toBeVisible();
  await button(page, "Close dialog").click();
  const writes: string[] = [];
  page.on("request", (req) => {
    if (
      req.url().includes("bird_save_settings") ||
      (req.url().includes("bird_import") && req.method() === "POST")
    )
      writes.push(req.method());
  });
  await page
    .getByLabel("Choose import file")
    .setInputFiles(resolve("tests/fixtures/replacement.csv"));
  await button(page, "Goals").click();
  await page.getByLabel("Target").fill("20");
  await button(page, "Save goal").click();
  await expect(page.getByText(/of 20\b/)).toBeVisible();
  expect(writes).toEqual([]);
});

test("changing email requires confirmation and retains the journal", async ({
  page,
}) => {
  const { address } = await signIn(page);
  await button(page, "Close dialog").click();
  await activate(page, "replacement.csv");
  await button(page, "My account").click({ timeout: 5000 });
  await page.getByText("Change email", { exact: true }).click();
  const updated = "updated-" + randomUUID() + "@example.test";
  await page.getByLabel("New email").fill(updated);
  await button(page, "Send confirmation links").click();
  await expect(page.getByText(/Check both inboxes/)).toBeVisible();
  await expect(page.getByText(address, { exact: true })).toBeVisible();
  const newLink = await readLink(page, updated);
  const oldLink = await readLink(page, address);
  await page.goto(oldLink);
  await button(page, "My account").click({ timeout: 5000 });
  await expect(page.getByText(address, { exact: true })).toBeVisible();
  await page.goto(newLink);
  await expect(page.locator(".journal-stats")).toContainText("2 birding days");
  await button(page, "My account").click({ timeout: 5000 });
  await expect(page.getByText(updated, { exact: true })).toBeVisible();
});

test("opening the email in the original tab offers the saved guest recap", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Choose import file")
    .setInputFiles(resolve("tests/fixtures/replacement.csv"));
  await button(page, "View my recap").click();
  await button(page, "Sign in").click();
  await button(page, "Keep this journal on this device").click();
  const email = "resume-" + randomUUID() + "@example.test";
  await page.getByLabel("Email", { exact: true }).fill(email);
  await button(page, "Email me a sign-in link").click();
  await page.goto(await readLink(page, email));
  await button(page, "Return to guest journal").click({ timeout: 6000 });
  await expect(page.locator(".player canvas")).toBeVisible();
  await expect(page.getByText("Saved on this device")).toBeVisible();
});
