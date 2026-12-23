import { expect, test } from "@playwright/test";
import { button, signIn } from "./helpers";
import { resolve } from "node:path";

const sizes = [
  [320, 640],
  [360, 740],
  [375, 667],
  [390, 844],
  [430, 932],
  [667, 375],
  [768, 1024],
  [820, 1180],
  [960, 720],
  [1024, 768],
  [1280, 850],
  [1440, 900],
];
test("account controls stay aligned through import, editing, photography and review", async ({
  page,
}) => {
  test.setTimeout(150000);
  page.setDefaultTimeout(7500);
  const failures: string[] = [];
  async function check(step: string, capture = false) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      if (step === "13b-share-actions")
        await page
          .locator(".social-links")
          .evaluate((el) => el.scrollIntoView({ block: "end" }));
      if (step === "14-maintenance")
        await page
          .locator(".account-panel details:last-child")
          .evaluate((el) => el.scrollIntoView({ block: "end" }));
      const problems = await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        );
        const issues = new Set<string>(),
          root = document.querySelector("dialog[open]") ?? document.body;
        const visible = (e: Element) =>
          e.checkVisibility() &&
          !!e.getClientRects().length &&
          e.getBoundingClientRect().width > 1 &&
          !e.closest("[hidden],.sr,[aria-hidden=true]");
        const name = (e: Element) =>
          e.className?.toString().slice(0, 32) ||
          e.tagName +
            " " +
            (e.textContent || e.getAttribute("name") || "").trim().slice(0, 15);
        if (root.scrollWidth > root.clientWidth + 1)
          issues.add(
            name(root) +
              " overflows by " +
              (root.scrollWidth - root.clientWidth),
          );
        const close = root
          .querySelector(".dialog-bar button")
          ?.getBoundingClientRect();
        if (close && (close.top < 0 || close.bottom > innerHeight))
          issues.add("Close control is off screen");
        const controls = [
          ...root.querySelectorAll(
            "button,summary,select,input:not([type=hidden]),textarea,a[href],.toast",
          ),
        ].filter((e) => visible(e) && !e.closest(".skip,.photo-pin"));
        for (const el of root.querySelectorAll(
          "form,.actions,.pair,.account-job,.monthly-strip,.photo-actions,.goal,.editor,.list-row,.journal-tools,nav,.mast,.tabs,.photo-row,.import-action,fieldset,section,.card-photos,.goal-actions,.dialog-body,.outing-photo,.goal-columns,.social-links,.overview-links,.scrapbook-button,.studio-header,.modes,.formats,.sequence-actions,.player,.recap-panel,.theme-picker",
        )) {
          if (
            visible(el) &&
            el.clientWidth > 0 &&
            el.scrollWidth > el.clientWidth + 2
          )
            issues.add(
              name(el) + " content +" + (el.scrollWidth - el.clientWidth),
            );
        }
        const boxes = controls.map((el) => {
          const box = el.getBoundingClientRect();
          // Exclude clipped portions above and below the dialog scrollport.
          const clip = el.closest(".dialog-body")?.getBoundingClientRect();
          return !clip
            ? box
            : {
                left: box.left,
                right: box.right,
                top: Math.max(box.top, clip.top),
                bottom: Math.min(box.bottom, clip.bottom),
              };
        });
        for (let i = 0; i < controls.length; i++) {
          const a = boxes[i],
            el = controls[i];
          if (a.left < -1 || a.right > innerWidth + 1)
            issues.add(name(el) + " outside viewport");
          for (let j = 0; j < i; j++) {
            const b = boxes[j],
              other = controls[j];
            if (
              el.contains(other) ||
              other.contains(el) ||
              el.closest("dialog") !== other.closest("dialog")
            )
              continue;
            if (
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2 &&
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2
            )
              issues.add(name(other) + " overlaps " + name(el));
          }
        }
        const pl = root.querySelector(".player");
        if (pl && pl.scrollWidth > pl.clientWidth + 1)
          for (const d of pl.querySelectorAll("*"))
            if (
              visible(d) &&
              d.getBoundingClientRect().right >
                pl.getBoundingClientRect().right + 1
            )
              issues.add(
                name(d) +
                  " extends by " +
                  (d.getBoundingClientRect().right -
                    pl.getBoundingClientRect().right),
              );
        return [...issues];
      });
      if (problems.length)
        failures.push(step + " " + width + " " + problems.join(", "));
      if (
        capture &&
        process.env.MBY_UI_CAPTURES &&
        [320, 390, 768, 1280].includes(width)
      ) {
        await page.screenshot({
          path: resolve(
            process.env.MBY_UI_CAPTURES,
            step + "-" + width + ".jpg",
          ),
          type: "jpeg",
          quality: 88,
          animations: "disabled",
          fullPage: !(await page.locator("dialog[open]").count()),
        });
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await signIn(page, check);
  await expect(page.getByText(/No uploads yet/)).toBeVisible();
  await check("01-account", true);
  await button(page, "Close dialog").click();
  await page.getByRole("radio", { name: "Save to my account" }).check();
  await check("02-private", true);
  await page.getByLabel("Choose my sightings file").setInputFiles({
    name: "MyEBirdData-" + "internationalwetlands".repeat(4) + ".zip",
    mimeType: "application/zip",
    buffer: await (
      await import("node:fs/promises")
    ).readFile("tests/fixtures/MyEBirdData.zip"),
  });
  await expect(button(page, "Upload to my account")).toBeVisible();
  await check("03-confirm", true);
  await button(page, "Upload to my account").click();
  await expect(button(page, "Use saved journal")).toBeVisible({
    timeout: 25000,
  });
  await check("04-ready", true);
  await button(page, "Use saved journal").click();
  await expect(page.locator(".journal-stats")).toContainText("4 species");
  await check("05-overview", true);
  await button(page, "Goals").click();
  await page.getByLabel("Target", { exact: true }).fill("25");
  await button(page, "Save goal").click();
  await expect(page.getByText(/4 of 25/)).toBeVisible();
  await check("06-goals", true);
  await button(page, "Edit").click();
  await page.getByText("Dates and patch", { exact: true }).click();
  await check("07-edit", true);
  await page.getByLabel("Target", { exact: true }).fill("4");
  await button(page, "Save goal").click();
  await expect(page.getByText("Reached", { exact: true })).toBeVisible();
  await button(page, "Undo goal change").click();
  await expect(page.getByText(/4 of 25/)).toBeVisible();
  await button(page, "Explore").click();
  await page.locator(".bird-link").first().click();
  await check("08-birds", true);
  await button(page, "Calendar").click();
  await page.getByRole("button", { name: /Feb 2026/ }).click();
  await button(page, "View day").first().click();
  await page
    .getByRole("textbox", { name: "Private note", exact: true })
    .fill("A pair at the lake at sunrise.");
  await page
    .locator(".outings input[type=file]")
    .setInputFiles("public/art/photographs/malurus-splendens.webp");
  await expect(page.getByAltText("Selected photo")).toBeVisible();
  await page.locator(".outings input[name=retain]").check();
  await check("09-outing", true);
  await button(page, "Save as outing").click();
  await expect(
    page.getByText("A pair at the lake at sunrise.", { exact: true }).first(),
  ).toBeVisible();
  await button(page, "View day").last().click();
  await expect(page.locator(".outings h3")).toContainText("12 Feb");
  await button(page, "Edit").click();
  await expect(page.locator(".outings h3")).toContainText("4 Feb");
  await expect(page.getByAltText("Photo saved on this device")).toBeVisible();
  await check("09b-edit-outing", true);
  await page
    .getByRole("textbox", { name: "Private note", exact: true })
    .fill("Back at the lake.");
  await button(page, "Update outing").click();
  await expect(
    page.locator(".outings .list-row").filter({ hasText: "Back at the lake." }),
  ).toContainText("4 Feb");
  await page.reload();
  await button(page, "Explore").click();
  await button(page, "Calendar").click();
  await button(page, "Edit").click();
  await expect(page.getByAltText("Photo saved on this device")).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Private note", exact: true }),
  ).toHaveValue("Back at the lake.");
  await button(page, "Places").click();
  await button(page, "Trips").click();
  await check("10-trips", true);
  await button(page, "Media").click();
  await expect(page.getByText(/Photos you add to outings/)).toBeVisible();
  await check("11-media", true);
  await button(page, "Recaps").click();
  await page
    .getByRole("button", { name: /^Personalise with your photos/ })
    .click();
  await page
    .locator(".card-photos input[type=file]")
    .first()
    .setInputFiles("public/art/photographs/cygnus-atratus.webp");
  await expect(button(page, "Restore original")).toBeVisible();
  await check("12-photo", true);
  await button(page, "Share picture").click();
  await expect(page.locator(".review canvas")).toBeVisible();
  await check("13-share", true);
  await check("13b-share-actions", true);
  await button(page, "Close sharing").click();
  await button(page, "My account").click();
  await page.getByText("Change email", { exact: true }).click();
  await page.getByText("Delete account", { exact: true }).click();
  await check("14-maintenance", true);
  await button(page, "Close dialog").click();
  await button(page, "Goals").click();
  const target = page.getByLabel("Target", { exact: true });
  await target.fill("50");
  await button(page, "Save goal").click();
  await expect(page.getByText(/already have this goal/)).toBeVisible();
  await expect(page.getByText(/4 of 25/)).toBeVisible();
  await button(page, "Edit").click();
  await target.fill("50");
  await page.route(
    "**/rpc/bird_save_settings",
    (route) =>
      route.fulfill({
        status: 409,
        json: { message: "Goal save interrupted. Try again." },
      }),
    { times: 1 },
  );
  await button(page, "Save goal").click();
  await expect(
    page.getByText("Goal save interrupted. Try again."),
  ).toBeVisible();
  await expect(target).toHaveValue("50");
  await expect(page.getByText(/4 of 25/)).toBeVisible();
  await button(page, "Save goal").click();
  await expect(page.getByText(/4 of 50/)).toBeVisible();
  await button(page, "Remove Species recorded goal").click();
  await expect(page.getByText(/Choose a target to see/)).toBeVisible();
  await button(page, "Undo goal change").click();
  await expect(page.getByText(/4 of 50/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/4 of 50/)).toBeVisible();
  expect(failures).toEqual([]);
});
