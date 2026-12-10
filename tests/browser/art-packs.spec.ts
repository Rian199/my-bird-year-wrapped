import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  ZipReader,
  Uint8ArrayReader,
  Uint8ArrayWriter,
  TextWriter,
} from "@zip.js/zip.js";
import countries from "../../packages/core/country-packs.json" with { type: "json" };

test("Australia's download supplies eight complete transparent illustrations with truthful provenance", async ({
  page,
}) => {
  await page.goto("/art-packs/");
  const country = page.locator(".country-packs article").filter({
    has: page.getByRole("heading", { name: "Australia", exact: true }),
  });
  await expect(
    country.getByText("8 photos · 8 illustrations", { exact: true }),
  ).toBeVisible();
  const transfer = page.waitForEvent("download");
  await country
    .getByRole("link", { name: "Download pack", exact: true })
    .click();
  const archive = await transfer;
  const zip = new ZipReader(
      new Uint8ArrayReader(
        new Uint8Array(await readFile((await archive.path())!)),
      ),
    ),
    entries = await zip.getEntries();
  try {
    const manifestFile = entries.find(
        (entry) => entry.filename === "manifest.json",
      ),
      readme = entries.find((entry) => entry.filename === "README.txt");
    if (!manifestFile || manifestFile.directory || !readme || readme.directory)
      throw Error("Missing pack metadata");
    const manifest = JSON.parse(
      await manifestFile.getData(new TextWriter(), { checkSignature: true }),
    );
    expect(
      await readme.getData(new TextWriter(), { checkSignature: true }),
    ).toContain("AI illustrations");
    expect(manifest.country).toBe("Australia");
    expect(
      manifest.illustrations
        .map((art: { scientific: string }) => art.scientific)
        .sort(),
    ).toEqual(
      [
        ...countries.countries.find((country) => country.code === "AU")!
          .species,
      ].sort(),
    );
    expect(
      entries.filter((entry) => entry.filename.startsWith("photographs/")),
    ).toHaveLength(8);
    expect(
      entries.filter((entry) => entry.filename.startsWith("illustrations/")),
    ).toHaveLength(8);
    expect(
      entries.filter((entry) => entry.filename.startsWith("cutouts/")),
    ).toHaveLength(0);
    for (const art of manifest.illustrations) {
      expect(art.license).toBe("CC0-1.0");
      expect(art.references.length).toBeGreaterThan(0);
      expect(art.prompts.length).toBeGreaterThan(0);
      const file = entries.find(
        (entry) => entry.filename === "illustrations/" + art.file,
      );
      if (!file || file.directory)
        throw Error("Missing illustration: " + art.name);
      const bytes = Buffer.from(
        await file.getData(new Uint8ArrayWriter(), { checkSignature: true }),
      );
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(art.sha256);
      const diagnosis = await page.evaluate(async (encoded) => {
        const image = new Image();
        image.src = "data:image/png;base64," + encoded;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const g = canvas.getContext("2d")!;
        g.drawImage(image, 0, 0);
        const pixels = g.getImageData(0, 0, canvas.width, canvas.height).data;
        let left = canvas.width,
          top = canvas.height,
          right = 0,
          bottom = 0,
          transparent = 0;
        for (let y = 0; y < canvas.height; y++)
          for (let x = 0; x < canvas.width; x++) {
            const alpha = pixels[(y * canvas.width + x) * 4 + 3];
            if (alpha === 0) transparent++;
            if (alpha > 32) {
              left = Math.min(left, x);
              top = Math.min(top, y);
              right = Math.max(right, x);
              bottom = Math.max(bottom, y);
            }
          }
        return {
          shortEdge: Math.min(canvas.width, canvas.height),
          transparent: transparent / canvas.width / canvas.height,
          margin: Math.min(
            left / canvas.width,
            top / canvas.height,
            (canvas.width - 1 - right) / canvas.width,
            (canvas.height - 1 - bottom) / canvas.height,
          ),
        };
      }, bytes.toString("base64"));
      expect(diagnosis.shortEdge, art.name).toBeGreaterThanOrEqual(1000);
      expect(diagnosis.transparent, art.name).toBeGreaterThan(0.3);
      expect(diagnosis.margin, art.name).toBeGreaterThan(0.02);
    }
  } finally {
    await zip.close();
  }
});
