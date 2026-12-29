import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { ZipReader, Uint8ArrayReader, TextWriter } from "@zip.js/zip.js";
import { resolve } from "node:path";

import { activate, button, readLink, signIn } from "./helpers";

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
      page.getByRole("heading", { name: "Start with eBird or Merlin" }),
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

test("guests can find the restore action on an account-enabled site without signing in", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const picker = page.getByLabel("Choose my sightings file");
  const stats = page.locator(".journal-stats");
  await picker.setInputFiles(resolve("tests/fixtures/MyEBirdData.zip"));
  await expect(stats).toContainText("3 birding days");
  await button(page, "Import records").first().click();
  await picker.setInputFiles(resolve("tests/fixtures/replacement.csv"));
  await expect(page.locator(".import-action")).toContainText(
    "open Sign in and choose Restore previous journal",
  );
  await button(page, "Replace records").click();
  await expect(stats).toContainText("2 birding days");
  await button(page, "Sign in").click();
  await button(page, "Restore previous journal").click();
  await button(page, "Close dialog").click();
  await expect(stats).toContainText("3 birding days");
  await expect(button(page, "Sign in")).toBeVisible();
  for (const route of ["/help/", "/privacy/"]) {
    await page.goto(route);
    await expect(page.locator("main")).toContainText(
      "open Sign in at the top right. You don’t need to sign in.",
    );
  }
});

for (const keep of [true, false]) {
  test(
    "guest journal survives email in another tab and sign-out · " +
      (keep ? "device" : "temporary"),
    async ({ page, context }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto("/");
      await page
        .getByLabel("Choose my sightings file")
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
      if (!keep) {
        await button(page, "Close dialog").click();
        // This account is empty, but the first tab still holds the only copy.
        for (const name of [
          /^Open sample journal/,
          /^Play sample recap/,
          /^Bird art packs/,
          /^Contribute a photo/,
        ]) {
          await expect(
            page.getByRole("link", { name }).first(),
          ).toHaveAttribute("target", "_blank");
        }
        await page
          .getByRole("link", { name: "Sample recap editor", exact: true })
          .click();
        await expect(page.locator(".player canvas")).toBeVisible();
        await button(page, "My account").click();
      }
      await button(page, "Return to guest journal").click();
      await expect(page).toHaveURL(/#recaps$/);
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
      else
        await expect(page.getByLabel("Choose my sightings file")).toBeVisible();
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
    .getByLabel("Choose my sightings file")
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
  await expect(page.locator(".account-email")).toHaveText(address);
  const newLink = await readLink(page, updated);
  const oldLink = await readLink(page, address);
  await page.goto(oldLink);
  await button(page, "My account").click({ timeout: 5000 });
  await expect(page.locator(".account-email")).toHaveText(address);
  await page.goto(newLink);
  await expect(page.locator(".journal-stats")).toContainText("2 birding days");
  await button(page, "My account").click({ timeout: 5000 });
  await expect(page.locator(".account-email")).toHaveText(updated);
});

test("opening the email in the original tab offers the saved guest recap", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Choose my sightings file")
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
