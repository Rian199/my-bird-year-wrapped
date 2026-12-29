import { test, expect } from "@playwright/test";
import { build } from "esbuild";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { parseCsv } from "../../packages/core/import.ts";

test("the journal preview names only the birds without a picture", async ({
  page,
}) => {
  const fixture = await build({
    stdin: {
      loader: "tsx",
      resolveDir: process.cwd(),
      contents: `
        import {createRoot} from 'react-dom/client';
        import {useState} from 'react';
        import {PhotoAccess} from './apps/web/PersonalPhotos';
        import {StoryPlayer} from './apps/web/Recaps';
        import {useCardPhotos} from './apps/web/CardPhotos';
        const source=[
          {key:'lifers',title:'New to my records',figure:'3',detail:'',rows:['Sacred Kingfisher','Pacific Swift','Black Swan']},
          {key:'effort',title:'My time in the field',figure:'5',detail:'hours'}
        ];
        function Fixture(){
          const [index,setIndex]=useState(0);
          const pictures=useCardPhotos(source,'2026');
          return <StoryPlayer {...pictures} year={2026} style="Leafy Journal" format="Story" index={index} setIndex={setIndex}/>;
        }
        const host = document.createElement("main");
        host.className = "main";
        document.body.appendChild(host);
        createRoot(host).render(<PhotoAccess.Provider value={{signedIn:true}}><Fixture/></PhotoAccess.Provider>);
      `,
    },
    define: {
      "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
      "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "undefined",
      "process.env.NEXT_PUBLIC_CLOUD_PHOTOS": "undefined",
      "process.env.NEXT_PUBLIC_BASE_PATH": '""',
      "process.env.NEXT_PUBLIC_APP_URL": '"https://mybirdyear.com/"',
    },
    bundle: true,
    write: false,
    jsx: "automatic",
  });
  await page.goto("/");
  await page.addScriptTag({ content: fixture.outputFiles[0].text });
  const player = page.getByRole("group", { name: "Recap viewer" });
  const notice = player.locator(".missing-artwork");
  await expect(notice.getByRole("status")).toHaveText(
    "No illustration available for Pacific Swift.",
  );
  await notice.getByRole("button", { name: "Add your own photo" }).click();
  await expect(
    player.getByRole("button", { name: "Add my photo of Pacific Swift" }),
  ).toBeFocused();
  await expect(
    player.getByText("No illustration available", { exact: true }),
  ).toHaveCount(1);
  await player.getByRole("button", { name: "Done", exact: true }).click();
  await player.getByRole("button", { name: "Next card", exact: true }).click();
  await expect(player.locator("canvas.story-print")).toHaveAttribute(
    "data-card",
    "effort",
  );
  await expect(notice).toHaveCount(0);
});

// Exercise both UI states on a guest-only build without contacting an identity service.
test("personal pictures are local to the signed-in recap and clear on sign-out", async ({
  page,
}, info) => {
  const journal = parseCsv(
    readFileSync("tests/fixtures/perth/MyEBirdData.csv", "utf8"),
    "sample",
  );
  if (journal.kind !== "journal") throw Error("Expected sample journal");
  const media = parseCsv(
    readFileSync("tests/fixtures/perth/Macaulay.csv", "utf8"),
    "sample-media",
  );
  if (media.kind !== "media") throw Error("Expected sample media");
  const fixture = await build({
    stdin: {
      loader: "tsx",
      resolveDir: process.cwd(),
      contents: `
      import {createRoot} from 'react-dom/client';
      import {useState} from 'react';
      import {PhotoAccess} from './apps/web/PersonalPhotos';
      import Recaps from './apps/web/Recaps';
      import {defaults} from './packages/core/library';
      function Fixture(){
        const [signedIn,signIn]=useState(false), [prefs,savePrefs]=useState(defaults);
        return <PhotoAccess.Provider key={String(signedIn)} value={{signedIn,openAccount:()=>signIn(true)}}>
          <button onClick={()=>signIn(false)}>End test session</button>
          <Recaps isDemo={true} initialCard="" initialTrip="" data={window.photoFixture}
             prefs={prefs} savePrefs={savePrefs} media={window.photoMedia} recordings={[]} year={2026} notify={console.error}/>
        </PhotoAccess.Provider>
      }
      const host = document.createElement("main");
      host.className = "main";
      document.body.appendChild(host);
      createRoot(host).render(<Fixture/>)
    `,
    },
    define: {
      "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
      "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "undefined",
      "process.env.NEXT_PUBLIC_CLOUD_PHOTOS": "undefined",
      "process.env.NEXT_PUBLIC_BASE_PATH": '""',
      "process.env.NEXT_PUBLIC_APP_URL": '"https://mybirdyear.com/"',
    },
    bundle: true,
    write: false,
    jsx: "automatic",
  });
  await page.goto("/");
  await page.evaluate(
    (data) => {
      Object.assign(window, data);
    },
    { photoFixture: journal.data, photoMedia: media.assets },
  );
  const traffic: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") traffic.push(r.url());
  });
  await page.addScriptTag({ content: fixture.outputFiles[0].text });
  const photos = page.getByRole("button", {
    name: /^(Personalise with your photos|Try a sample photo Turn)/,
  });
  const picker = page.locator('.card-photos input[type=file][accept*="avif"]');
  await photos.click();
  await expect(picker).toHaveCount(0);
  await page
    .getByRole("button", { name: "Sign in or create an account" })
    .click();
  await photos.click();
  await expect(
    page.getByRole("button", { name: /Add my photo of/ }),
  ).toBeVisible();
  await expect(page.locator(".player canvas")).toHaveAttribute(
    "data-card",
    "cover",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  const getScreen = async (name: string) => {
    await page.locator(".studio").scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await page
      .locator(".studio")
      .evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.screenshot({
      path: info.outputPath(name + ".png"),
      animations: "disabled",
    });
  };
  await page.locator(".player .scrapbook-button").click();
  await getScreen("signed-start");
  await photos.click();
  await getScreen("signed-add");
  const chooser = page.waitForEvent("filechooser");
  await page
    .getByRole("button", { name: "Choose photo of Splendid Fairywren" })
    .click();
  await (
    await chooser
  ).setFiles("public/art/photographs/malurus-splendens.webp");
  await expect(page.locator(".photo-pin")).toHaveAccessibleName(
    /Change photo of Splendid Fairywren/,
  );
  await getScreen("signed-framed");
  await page.locator(".player .scrapbook-button").click();
  await getScreen("signed-done");
  await photos.click();
  await page.getByRole("button", { name: "Restore original" }).click();
  await expect(page.locator(".photo-pin")).toHaveAccessibleName(
    /Choose photo of Splendid Fairywren/,
  );
  await page.setViewportSize({ width: 1440, height: 1024 });
  const image = await page
    .locator(".player canvas")
    .evaluate((el: HTMLCanvasElement) => el.toDataURL().split(",")[1]);
  await picker.setInputFiles({
    name: "local.png",
    mimeType: "image/png",
    buffer: Buffer.from(image, "base64"),
  });
  await expect(
    page.getByRole("button", { name: "Restore original", exact: true }),
  ).toBeVisible();
  const toggle = page.getByRole("checkbox", { name: "Instant photo frame" });
  const preview = page.locator(".player .stage canvas");
  await expect(toggle).toBeChecked();
  await expect(preview).toHaveAccessibleName(/Personal framed photograph/);
  await toggle.uncheck();
  await expect(preview).toHaveAccessibleName(/Personal photograph/);
  for (const style of ["In the Wild", "Instant Print"]) {
    await page
      .getByRole("button", { name: new RegExp("^" + style + " ") })
      .click();
    await expect(page.locator(".player .stage canvas")).toHaveAttribute(
      "data-render-key",
      new RegExp(style),
    );
    await expect(
      page.getByRole("button", { name: /Change my photo of/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Save picture" }),
    ).toBeEnabled();
  }
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await page.getByRole("button", { name: /^Watercolour / }).click();
  await expect(toggle).toBeChecked();
  await expect(
    page.getByRole("button", { name: "Restore original", exact: true }),
  ).toBeVisible();
  const next = page.getByRole("button", { name: "Next card", exact: true });
  for (let i = 0; i < 3; i++) await next.click();
  await expect(preview).toHaveAttribute("data-card", "firsts-day");
  await expect(page.locator(".photo-pin")).toHaveCount(2);
  await expect(picker).toHaveCount(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await getScreen("signed-pair");
  await page.setViewportSize({ width: 1440, height: 1024 });
  await page
    .getByLabel("Choose your photo of Striated Pardalote")
    .setInputFiles("public/art/styles/sample-wren.webp");
  await expect(preview).toHaveAccessibleName(
    /framed photograph of Striated Pardalote/,
  );
  await page
    .getByLabel("Choose your photo of Western Gerygone")
    .setInputFiles("public/art/styles/sample-wren.webp");
  await expect(toggle).toHaveCount(2);
  await toggle.first().uncheck();
  await expect(toggle.last()).toBeChecked();
  for (let i = 0; i < 5; i++) await next.click();
  await expect(preview).toHaveAttribute("data-card", "effort");
  await expect(page.locator(".photo-pin")).toHaveCount(1);
  await picker.setInputFiles(
    "public/art/photographs/pelecanus-conspicillatus.webp",
  );
  await expect(preview).toHaveAccessibleName(
    /Personal framed photograph of Australian Pelican/,
  );
  await expect(preview).not.toHaveAccessibleName(/feather/);
  await page
    .getByRole("button", { name: "Share picture", exact: true })
    .click();
  await expect(page.locator(".review canvas")).toHaveAccessibleName(
    /Personal framed photograph of Australian Pelican/,
  );
  await page.getByRole("button", { name: "Close sharing" }).click();
  await page.getByRole("button", { name: "Restore original" }).click();
  await expect(preview).toHaveAccessibleName(/Australian Pelican feather/);
  await page.getByRole("button", { name: "End test session" }).click();
  await photos.click();
  await expect(picker).toHaveCount(0);
  await expect(page.getByText("Instant photo frame")).toHaveCount(0);
  expect(traffic).toEqual([]);
});

test("matching photo mounts fit every style and format, with mixed artwork and feather replacements", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const renderer = await build({
    stdin: {
      loader: "ts",
      resolveDir: process.cwd(),
      contents: `
        export {drawCard} from "./apps/web/render";
        export {withLocalPictures,localPicturesFor} from "./apps/web/card-pictures";
        export {publicStory} from "./packages/core/recap";
        export {styles,formats} from "./packages/core/stories";
      `,
    },
    define: {
      "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
      "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "undefined",
      "process.env.NEXT_PUBLIC_CLOUD_PHOTOS": "undefined",
      "process.env.NEXT_PUBLIC_BASE_PATH": '""',
      "process.env.NEXT_PUBLIC_APP_URL": '"https://mybirdyear.com/"',
    },
    bundle: true,
    write: false,
    format: "iife",
    globalName: "MountTest",
  });
  await page.goto("/");
  await page.addScriptTag({ content: renderer.outputFiles[0].text });
  const files = await page.evaluate(async () => {
    const api = (window as any).MountTest;
    const images = new Map<string, HTMLImageElement>();
    for (const [name, slug] of [
      ["Splendid Fairywren", "malurus-splendens"],
      ["Australian Pelican", "pelecanus-conspicillatus"],
      ["Galah", "eolophus-roseicapilla"],
      ["Sacred Kingfisher", "todiramphus-sanctus"],
    ]) {
      const image = new Image();
      image.src = "/art/photographs/" + slug + ".webp";
      await image.decode();
      images.set(name, image);
    }
    const wren = "Splendid Fairywren",
      pelican = "Australian Pelican",
      king = "Sacred Kingfisher";
    const examples = [
      [
        {
          key: "cover",
          layout: "summary",
          title: "My year in birds",
          figure: "35",
          detail: "species",
          photoSpecies: wren,
          stats: [
            { value: "47", label: "checklists" },
            { value: "47", label: "birding days" },
            { value: "12", label: "first records" },
          ],
          monthlyDays: [4, 7, 2, 2, 2, 3, 4, 7, 4, 6, 5, 1],
        },
        [wren],
        1,
      ],
      [
        {
          key: "firsts-day",
          layout: "gallery",
          title: "Two firsts in a day",
          figure: "10 species",
          detail: "2 new to my records",
          rows: ["Western Gerygone", king],
          periodLabel: "April 2026",
        },
        [king],
        2,
      ],
      [
        {
          key: "effort",
          layout: "effort",
          title: "My time in the field",
          figure: "33 h 40 min",
          detail: "checklist time",
          stats: [
            { value: "47.6 km", label: "travelled" },
            { value: "47", label: "days outdoors" },
          ],
          featherSpecies: pelican,
        },
        [pelican],
        1,
      ],
      [
        {
          key: "photography",
          layout: "portrait",
          title: "My photography year",
          figure: "7 species",
          detail: "8 photos · 4 new to my photo records",
          photoSpecies: "Galah",
        },
        ["Galah"],
        1,
      ],
      [
        {
          key: "five",
          title: "My top five birds",
          figure: "",
          detail: "By checklists",
          rows: [
            "Australian Raven · 19",
            "Australian Magpie · 16",
            "Willie-wagtail · 15",
            "Australian Pelican · 14",
            "Singing Honeyeater · 12",
          ],
        },
        [pelican],
        5,
      ],
      [
        {
          key: "keepsake",
          layout: "portrait",
          title: "Until next time",
          figure: wren,
          detail: "",
          photoSpecies: wren,
        },
        [wren],
        1,
      ],
      [
        {
          key: "trip",
          layout: "gallery",
          title: "My trip",
          figure: "10 species",
          detail: "2 first records · 3 days",
          rows: [wren, king, "Galah"],
        },
        [wren, king, "Galah"],
        3,
      ],
    ] as const;
    const canvas = document.createElement("canvas");
    const checks: string[] = [];
    const thumbs: Record<string, string> = {};
    const thumbnail = document.createElement("canvas");
    for (const style of api.styles)
      for (const [format, [width, height]] of Object.entries(api.formats) as [
        string,
        [number, number],
      ][]) {
        for (const [original, names, expected] of examples) {
          const card = { ...original, sample: true };
          const encoded = JSON.stringify(card);
          api.withLocalPictures(
            card,
            new Map(
              names.map((n) => [n, { image: images.get(n), framed: true }]),
            ),
          );
          const id = style + "-" + format + "-" + card.key;
          const layout = await api.drawCard(canvas, card, 2026, style, format);
          if (
            JSON.stringify(card) !== encoded ||
            api.localPicturesFor(api.publicStory([card], 2026, style).cards[0])
          )
            throw Error("Private image escaped");
          if (
            layout.artwork.length !== expected ||
            canvas.width !== width ||
            canvas.height !== height
          )
            checks.push(id + " dimensions/art");
          for (const [i, a] of layout.artwork.entries()) {
            if (
              a.x < 0 ||
              a.y < 0 ||
              a.x + a.width > width ||
              a.y + a.height > height ||
              a.width < 1 ||
              a.height < 1
            )
              checks.push(id + " bounds");
            for (const b of [
              ...layout.text,
              ...layout.artwork.slice(i + 1),
              ...(layout.qr ? [layout.qr] : []),
            ]) {
              if (
                Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) >
                  4 &&
                Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) >
                  4
              )
                checks.push(id + " collision");
            }
          }
          thumbnail.width = width * 0.6;
          thumbnail.height = height * 0.6;
          const ctx = thumbnail.getContext("2d")!;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(canvas, 0, 0, thumbnail.width, thumbnail.height);
          thumbs[id] = thumbnail.toDataURL("image/jpeg", 0.9).split(",")[1];
        }
      }
    return { checks, thumbs };
  });
  const { writeFileSync } = await import("node:fs");
  for (const [key, image] of Object.entries(files.thumbs))
    writeFileSync(info.outputPath(key + ".jpg"), Buffer.from(image, "base64"));
  expect(files.checks).toEqual([]);
});

test("the demo frame matches the downloaded story image and video", async ({
  page,
}, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "canShare", { value: () => false }),
  );
  await page.goto("/#demo");
  await page.getByRole("button", { name: "One picture", exact: true }).click();
  const preview = page.locator(".player .stage canvas");
  await expect(preview).toHaveAttribute("data-card", "cover");
  const getImage = () =>
    preview.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  const before = await getImage();
  await page.getByRole("button", { name: /^Try a sample photo Turn/ }).click();
  await page.getByRole("button", { name: "Try a sample photo" }).click();
  await expect(
    page.getByRole("checkbox", { name: "Instant photo frame" }),
  ).toBeChecked();
  const subject = /Sample framed photograph of Sacred Kingfisher/;
  await expect(preview).toHaveAccessibleName(subject);
  await expect.poll(async () => (await getImage()) !== before).toBe(true);
  await page.getByRole("button", { name: /Share as a Story/ }).click();
  const dialog = page.getByRole("dialog", { name: "Share your recap" });
  await expect(dialog.locator(".review canvas")).toHaveAccessibleName(subject);
  const save = async (label: string) => {
    const download = page.waitForEvent("download", { timeout: 60000 });
    await dialog.getByRole("button", { name: label, exact: true }).click();
    const file = await download;
    await file.saveAs(info.outputPath(file.suggestedFilename()));
    return readFileSync((await file.path())!).toString("base64");
  };
  const png = await save("Download picture");
  const mp4 = (await page.evaluate(() => typeof VideoEncoder === "function"))
    ? await save("Download video")
    : "";
  const errors = await preview.evaluate(
    async (el: HTMLCanvasElement, { png, mp4 }) => {
      const canvas = document.createElement("canvas");
      canvas.width = el.width;
      canvas.height = el.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const pixels = (src: CanvasImageSource) => {
        ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      };
      let original = pixels(el);
      const diff = (src: CanvasImageSource) =>
        pixels(src).reduce((sum, n, i) => sum + Math.abs(n - original[i]), 0) /
        original.length;
      const photo = new Image();
      photo.src = "data:image/png;base64," + png;
      await photo.decode();
      const result = [diff(photo)];
      if (mp4) {
        const video = document.createElement("video");
        video.muted = true;
        await new Promise<void>((resolve, reject) => {
          video.onloadeddata = () => resolve();
          video.onerror = () =>
            reject(Error("Could not decode the exported video"));
          // Use the saved file as a Blob. A multi-megabyte data URL can
          // exceed WebKit's URL limit even when the MP4 itself is valid.
          const bytes = Uint8Array.from(atob(mp4), (c) => c.charCodeAt(0));
          video.src = URL.createObjectURL(
            new Blob([bytes], { type: "video/mp4" }),
          );
        });
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        original = pixels(el);
        result.push(diff(video));
        URL.revokeObjectURL(video.src);
      }
      return result;
    },
    { png, mp4 },
  );
  expect(errors[0]).toBeLessThan(1);
  if (mp4) expect(errors[1]).toBeLessThan(8);
});

test("scrapbook controls follow the artwork and disappear after editing", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#demo");
  const preview = page.locator(".print-wrap canvas");
  const pins = page.locator(".photo-pin");
  const personalise = page.getByRole("button", {
    name: /^Try a sample photo Turn/,
  });
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);
    await page.screenshot({
      path: info.outputPath(name + ".png"),
      animations: "disabled",
    });
  };
  await expect(preview).toHaveAttribute("data-card", "cover");
  await expect(personalise).toBeInViewport({ ratio: 1 });
  await expect(pins).toHaveCount(0);
  await capture("start");
  await personalise.click();
  await expect(pins).toHaveCount(1);
  await expect(pins).toHaveAccessibleName(
    /Try sample photo of Sacred Kingfisher/,
  );
  await capture("editing");
  await pins.click();
  const frame = page.getByRole("checkbox", { name: "Instant photo frame" });
  await expect(frame).toBeChecked();
  await expect(pins).toHaveAccessibleName(
    /Edit sample photo of Sacred Kingfisher/,
  );
  await expect(
    page.getByRole("dialog", { name: "Full-screen recap" }),
  ).not.toBeVisible();
  await capture("framed");
  const audit = await new AxeBuilder({ page })
    .include(".player")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await page.locator(".player .scrapbook-button").click();
  await expect(pins).toHaveCount(0);
  await expect(preview).toHaveAccessibleName(/Sample framed photograph/);
  await capture("done");
  await personalise.click();
  await page.getByRole("button", { name: "Restore original" }).click();
  await expect(preview).not.toHaveAccessibleName(/Sample framed photograph/);
  const next = page.getByRole("button", { name: "Next card", exact: true });
  for (let i = 1; i < 17; i++) {
    await next.click();
    await expect(page.locator(".card-position")).toContainText(
      "Card " + (i + 1) + " of 17",
    );
    await expect(
      page.getByRole("button", { name: "Save picture" }),
    ).toBeEnabled();
    await capture("card-" + (i + 1));
    if (i === 12 || i === 7 || i === 5) {
      await expect(pins).toHaveCount(i === 12 ? 5 : i === 7 ? 3 : 1);
      const blocked = await pins.evaluateAll((buttons) =>
        buttons
          .filter((button) => {
            const b = button.getBoundingClientRect();
            const hit = document.elementFromPoint(
              b.left + b.width / 2,
              b.top + b.height / 2,
            );
            return !button.contains(hit) || Math.min(b.width, b.height) < 24;
          })
          .map((b) => b.getAttribute("aria-label")),
      );
      expect(blocked).toEqual([]);
    }
  }
  await page.locator(".player .scrapbook-button").click();
  for (let i = 1; i < 17; i++)
    await page.getByRole("button", { name: "Previous card" }).click();
  await expect(preview).toHaveAttribute("data-card", "cover");
  for (const [width, height] of [
    [375, 667],
    [360, 800],
    [430, 932],
    [1440, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    await expect(personalise).toBeVisible();
    await capture("start-" + width);
  }
});

test("scrapbook cameras stay attached across nine styles and three formats on a small phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/#demo");
  await page.getByRole("button", { name: /^Try a sample photo Turn/ }).click();
  const preview = page.locator(".print-wrap canvas");
  const pins = page.locator(".photo-pin");
  const next = page.getByRole("button", { name: "Next card", exact: true });
  for (let n = 1; n < 13; n++) await next.click();
  await expect(preview).toHaveAttribute("data-card", "five");
  for (const format of ["Story", "Portrait", "Square"]) {
    await page
      .getByRole("button", { name: new RegExp("^" + format + " ") })
      .click();
    for (const style of await page.locator(".style-tiles button").all()) {
      await style.click();
      const label = (await style.getAttribute("aria-label"))!.slice(4, -6);
      await expect(preview).toHaveAttribute(
        "data-render-key",
        new RegExp(label + '","' + format),
      );
      await expect(pins).toHaveCount(5);
      const boxes = await pins.evaluateAll((buttons) =>
        buttons.map((b) => b.getBoundingClientRect().toJSON()),
      );
      for (const [i, box] of boxes.entries()) {
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
        if (i)
          expect(box.top).toBeGreaterThanOrEqual(boxes[i - 1].bottom - 0.1);
      }
    }
  }
  await next.click();
  await expect(preview).toHaveAttribute("data-card", "effort");
  await expect(pins).toHaveAccessibleName(/Red-tailed Black-Cockatoo/);
  await next.click();
  await expect(pins).toHaveCount(0);
  await page.getByRole("button", { name: "Next card with a picture" }).click();
  await expect(preview).toHaveAttribute("data-card", "photography");
  await expect(pins).toHaveCount(1);
});
