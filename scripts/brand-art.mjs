// Optional asset refresh: run with the production preview at APP_PREVIEW_URL.
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import {birdArtwork} from './packages/core/photos.ts';
    import {drawAppQR, qrSize} from './apps/web/recap-qr.ts';
    export async function renderBrand(canvas, kind) {
      const video = kind === 'video', art = birdArtwork(video ? 'Galah' : 'Australian Raven');
      const img = new Image(); img.src = art.url; await img.decode();
      await Promise.all([document.fonts.load('800 100px "Barlow Condensed"'), document.fonts.load('700 40px "DM Sans"')]);
      canvas.width = video ? 720 : 1200; canvas.height = video ? 1280 : 630;
      const g = canvas.getContext('2d');g.fillStyle='#091D25';g.fillRect(0,0,canvas.width,canvas.height);
      function text(value,x,y,size,width,color='#FFFFFF',sans=false) {
        const family = sans ? '700 SIZEpx "DM Sans"' : '800 SIZEpx "Barlow Condensed"';
        do {g.font=family.replace('SIZE',size);if(g.measureText(value).width<=width)break;size-=2}while(size>20);
        g.textBaseline='alphabetic';g.fillStyle=color;g.fillText(value,x,y+g.measureText(value).actualBoundingBoxAscent);
      }
      const b=art.bounds, box=video ? {x:320,y:520,w:352,h:430} : {x:800,y:68,w:330,h:480};
      const scale=Math.min(box.w/b.width,box.h/b.height),w=b.width*scale,h=b.height*scale;
      g.drawImage(img,b.x,b.y,b.width,b.height,box.x+(box.w-w)/2,box.y+(box.h-h)/2,w,h);
      if(video){
        text('See you in the field',48,90,60,624);
        text('THANK',48,260,190,624,'#35C8BB');
        text('YOU',48,450,190,260,'#35C8BB');
        text('Thanks for counting birds.',48,992,43,624);
        const size=qrSize(150);drawAppQR(g,48,1110,size);
        text('My Bird Year Wrapped',190,1115,24,470,'#FFFFFF',true);
        text('Make your own recap',190,1154,38,470);
        text('Scan to open the app',190,1206,22,470,'#FFFFFF',true);
      }else{
        text('My Bird Year',64,92,130,670);
        text('Wrapped',64,238,156,670,'#35C8BB');
        const size=qrSize(178);drawAppQR(g,64,440,size);
        text('Make your own recap',260,482,54,500);
        text('From your eBird records',260,546,28,500,'#FFFFFF',true);
      }
      return canvas.toDataURL('image/png').split(',')[1];
    }`,
  },
  bundle: true,
  write: false,
  platform: "browser",
  format: "iife",
  globalName: "BrandArt",
  define: {
    "process.env.NEXT_PUBLIC_APP_URL": JSON.stringify(
      process.env.NEXT_PUBLIC_APP_URL ??
        "https://rian199.github.io/my-bird-year-wrapped/",
    ),
    "process.env.NEXT_PUBLIC_BASE_PATH": JSON.stringify(""),
  },
});
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE || undefined,
});
const temporary = await mkdtemp(join(tmpdir(), "bird-brand-art-"));
try {
  const page = await browser.newPage();
  await page.goto(process.env.APP_PREVIEW_URL ?? "http://127.0.0.1:4173");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  for (const kind of ["video", "preview"]) {
    const png = await page.evaluate(
      (kind) =>
        window.BrandArt.renderBrand(document.createElement("canvas"), kind),
      kind,
    );
    await writeFile(
      kind === "video"
        ? join(temporary, "closing.png")
        : "public/art/share-preview.png",
      Buffer.from(png, "base64"),
    );
  }
  execFileSync("ffmpeg", [
    "-y",
    "-v",
    "error",
    "-loop",
    "1",
    "-i",
    join(temporary, "closing.png"),
    "-t",
    "4",
    "-r",
    "24",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "public/art/thank-you.mp4",
  ]);
  const hashes = {};
  for (const path of [
    "public/art/thank-you.mp4",
    "public/art/share-preview.png",
  ])
    hashes[path] = createHash("sha256")
      .update(await readFile(path))
      .digest("hex");
  console.log(JSON.stringify(hashes, null, 2));
} finally {
  await browser.close();
  await rm(temporary, { recursive: true, force: true });
}
