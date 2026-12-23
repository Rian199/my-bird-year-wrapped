import { expect, test } from "@playwright/test";
import { button, signIn } from "./helpers";
import pg from "pg";
import { resolve } from "node:path";

test.use({ trace: "off" });
test.setTimeout(90000);

test("email quota and unavailable account services leave guest recaps available", async ({
  page,
}) => {
  await page.route("**/auth/v1/otp**", (route) =>
    route.fulfill({
      status: 429,
      json: {
        error_code: "over_email_send_rate_limit",
        code: "over_email_send_rate_limit",
        msg: "rate limited",
      },
    }),
  );
  await page.goto("/");
  await button(page, "Sign in").click();
  await page.getByLabel("Email", { exact: true }).fill("quota@example.test");
  await button(page, "Email me a sign-in link").click();
  await expect(page.getByText(/Account emails have reached/)).toBeVisible();
  await button(page, "Close dialog").click();
  await page.route("**/rest/v1/**", (route) => route.abort());
  await page.route("**/auth/v1/**", (route) => route.abort());
  await page.reload();
  await page
    .getByLabel("Choose my sightings file")
    .setInputFiles(resolve("tests/fixtures/mixed.csv"));
  await expect(page.locator(".journal-stats")).toContainText("4 species");
  await button(page, "Recaps").click();
  await expect(page.locator(".player canvas")).toBeVisible();
});

test("a large phone upload resumes at the last accepted chunk after a disconnect", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await signIn(page);
  await expect(page.getByText("Admin dashboard")).toHaveCount(0);
  await button(page, "Close dialog").click();
  const chunk = 6 * 1024 * 1024;
  let dropped = false,
    recovered = false;
  await page.route("**/storage/v1/upload/resumable**", async (route) => {
    const r = route.request();
    if (
      r.method() === "PATCH" &&
      Number(r.headers()["upload-offset"]) === chunk
    ) {
      if (!dropped) {
        dropped = true;
        return route.abort("connectionreset");
      }
      recovered = true;
    }
    return route.continue();
  });
  const header =
    "Submission ID,Common Name,Scientific Name,Count,Date,Location,Protocol,All Obs Reported,Duration (Min),Ignored\n";
  const line =
    ",Black Swan,Cygnus atratus,1,2026-03-06,Site,Stationary,1,15," +
    "x".repeat(990) +
    "\n";
  const file = Buffer.from(
    header +
      Array.from({ length: 6200 }, (_, i) => "S" + (i + 1) + line).join(""),
  );
  await page.getByRole("radio", { name: "Save to my account" }).check();
  await page.getByLabel("Choose my sightings file").setInputFiles({
    name: "MyEBirdData.csv",
    mimeType: "text/csv",
    buffer: file,
  });
  await button(page, "Upload to my account").click();
  await expect(button(page, "Use saved journal")).toBeVisible({
    timeout: 35000,
  });
  expect(dropped && recovered).toBe(true);
  await expect(page.getByText(/6200 checklists/)).toBeVisible();
});

test("only an explicitly approved verified user sees capacity, then loses access on revocation", async ({
  page,
  baseURL,
}) => {
  const dbURL = process.env.DASHBOARD_TEST_DB;
  test.skip(!dbURL, "Requires the disposable dashboard fixture");
  expect(new URL(dbURL!).host).toBe("127.0.0.1:54322");
  expect(baseURL).toBe("http://127.0.0.1:4173");
  const pool = new pg.Pool({ connectionString: dbURL });
  const { address } = await signIn(page);
  try {
    await expect(page.getByText("Admin dashboard")).toHaveCount(0);
    await pool.query(
      "insert into bird_private.operators select id from auth.users where email=$1 and email_confirmed_at is not null",
      [address],
    );
    await button(page, "Close dialog").click();
    await button(page, "My account").click();
    await page.getByText("Admin dashboard").click();
    const panel = page.locator(".ops");
    await expect(panel).toContainText("Private imports");
    await expect(panel).toContainText("Email usage unavailable");
    await expect(panel).not.toContainText("@example.test");
    for (const width of [320, 375, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: 840 });
      await page.evaluate(() => document.fonts.ready);
      expect(
        await panel.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
      ).toBe(true);
      if (width === 375 || width === 1280)
        await panel.screenshot({
          style:
            "dialog[open], .dialog-body {max-height:none !important;overflow:visible !important; height:auto !important;} dialog[open] {position:absolute !important;top:0 !important;bottom:auto !important;}",
          path: test.info().outputPath("dashboard-" + width + ".png"),
        });
    }
    await pool.query(
      "delete from bird_private.operators where user_id=(select id from auth.users where email=$1)",
      [address],
    );
    await button(page, "Refresh").click();
    await expect(panel).toHaveCount(0);
  } finally {
    await pool.end();
  }
});
