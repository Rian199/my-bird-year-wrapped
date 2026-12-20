// Regenerate the tiny style previews from a production build's fictional cover.
// Render one style at a time so a phone never needs nine export canvases.
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import { styles } from "../packages/core/stories.ts";
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE || undefined,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto(
    new URL("/#demo", process.env.APP_PREVIEW_URL ?? "http://127.0.0.1:4173")
      .href,
  );
  const cover = page.locator(".player .stage canvas");
  await cover.waitFor();
  for (const style of styles) {
    await page
      .locator(".theme-picker button")
      .filter({ hasText: style })
      .first()
      .click();
    await page
      .locator(
        '.player canvas[data-card="cover"][data-render-key*="' + style + '"]',
      )
      .waitFor();
    const url = await cover.evaluate((card, style) => {
      const thumb = document.createElement("canvas");
      thumb.width = thumb.height = 256;
      const ctx = thumb.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      // Crop above the statistics so even a 44px shortcut has a complete subject.
      ctx.drawImage(
        card,
        0,
        style === "Air Mail" ? 117 : 158,
        1080,
        1080,
        0,
        0,
        256,
        256,
      );
      return thumb.toDataURL("image/webp", 0.92);
    }, style);
    if (!url.startsWith("data:image/webp;")) throw new Error("No WebP encoder");
    await writeFile(
      "public/art/styles/preview-" +
        style.toLowerCase().replaceAll(" ", "-") +
        ".webp",
      Buffer.from(url.split(",")[1], "base64"),
    );
  }
} finally {
  await browser.close();
}
