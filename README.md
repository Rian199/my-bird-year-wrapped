# My Bird Year Wrapped

Turn your personal eBird history into a birding recap you can flick through and share. Import eBird checklists and saved Merlin Life List sightings with the eBird download. Below the import steps, **Open sample journal** and **Play sample recap** show fictional sightings from south-west Western Australia. The footer links to the **Sample recap editor**. Recaps open in Leafy Journal with all cards ready to share. Guests can use all nine styles, including In the Wild and Instant Print, and share or save their recap without signing in. Adding personal photos requires an account. Export a year, month or trip as individual pictures or an ordered ZIP in Story, Portrait or Square format. Explore includes private species notes, favourites, media coverage, cumulative year comparisons, local patches, and trip summaries. Goals can cover a year, a selected date range, or a patch. The annual standings card accepts a dated entry from an eBird regional leaderboard.

New journals start with **All cards** in the Leafy Journal style and full-screen **Story** format. Choose **Highlights** for a shorter selection or **One picture** for a summary. Previously saved formats are preserved. See the [journal and recap release notes](docs/recap-redesign.md).

## Run locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/Rian199/my-bird-year-wrapped.git
cd my-bird-year-wrapped
npm ci
npm run build
npm start
```

Open [the local app](http://localhost:4173). For live editing run `npm run dev`. Both modes work with the bundled demo. Every release includes a source archive under **Download source**. [Try the live app](https://mybirdyear.com/).

## Living Journal

The homepage links to the interactive [south-west WA sample](https://mybirdyear.com/sample/). Its explorer and story player use the fictional 2026 export. The build generates the sample from the same catalogue and reporting code as the personal journal. Leafy Journal is the default for new preferences. Wild Gallery is available in the sample export picker. Private journals, sign-in and previously shared links remain on their original routes.

In the sample export preview, choose **Replace illustrations with your own photos** above Privacy to replace a bird picture, adjust its frame or restore the original. Edits apply to that bird on that card for the selected period. They stay in the current tab until reload and are included in exported pictures, ZIPs and videos. The same option in signed-in journals is labelled **Personalise with your photos**.

## Import and privacy

Open **Import records**, choose the original eBird ZIP or CSV, review its coverage and activate the journal. Uploading a new observation export replaces that history. Supplemental Macaulay CSVs and Merlin WAV metadata merge separately. Guests can choose device storage, restore their previous import for seven days and clear their journal. The browser handles guests’ files locally. An eBird Sightings List CSV opens a separate recap of the countable species and dates in that list. Checklist frequency and field time require the full observation export.

Outside the sample journal, personal photos for recap cards, standout galleries and saved outings require a signed-in account. Select **Personalise with your photos** below the style picker. In Scrapbook, tap a camera on the card or choose **Add photo** beside the bird’s name. **Restore original** brings the artwork back. Choose **Done** to hide the controls and keep your edits. Each replacement has an optional instant photo frame that matches the selected style. Recap edits appear in image and video exports. Public links omit personal photos. Edits stay on the device for the session by default. With [cloud photos](docs/cloud-photos.md) enabled, choose **Save my next photo privately** before picking a file, or save up to ten photos in **Account → My photos**. Link a saved photo from the matching species in Scrapbook. Restoring the original keeps the library copy. Contributing a copy for public use always requires a separate submission and permission. Guests can try a sample photo on the demo cover, import their own eBird data and share illustrated recaps.

Signed-in users can explicitly upload an observation export for private server validation, review the result and activate it in **Account**. Account preferences and supplemental metadata sync to that account. Checklist and species notes stay in the private journal. Raw WAV audio stays in the browser. Download a private account archive or request permanent deletion from **Account**. Deletion revokes published links immediately. The worker removes retained files and the login. Published recaps contain the selected card fields. Place names and regional standings require an additional opt-in. Revoke a public link in **Account**. Downloaded images and previously saved copies remain with their recipients.

## Tests

```sh
npm test
npm run typecheck
npm run benchmark
npx playwright install chromium
npm run build
npm run test:browser
```

To use an installed Chromium-family browser, set `BROWSER_EXECUTABLE` to its executable path. The database suite starts an isolated PostgreSQL 17 cluster. It checks the release migration, account isolation, import processing, source cleanup, stale previews, restoration and share revocation. It supplies a local storage adapter and test identities. The account browser suite tests email and password registration, confirmation, recovery and adding a password to an existing journal. It signs in synthetic users through a local Mailpit inbox, uploads and restores a private journal through Supabase Storage and the worker, saves a goal, and publishes and revokes a recap. CI runs it against a disposable Supabase stack. For a running local account build, set `ACCOUNT_TEST_URL` to its web address and `MAILPIT_URL` to the inbox address, then run `npm run test:browser`.

## Licensing and data sources

The application and its synthetic journal are available under AGPL-3.0-or-later. The offline Cornell-derived taxonomy is GPL-3.0-only. Recap artwork combines AI-generated illustrations and public-domain photographic cutouts. The catalogues distinguish each kind and record its species references or original photograph. Project-created artwork is dedicated under CC0 to the extent the project holds rights. The bundled fonts use the SIL Open Font License. See the [license](LICENSE), [taxonomy provenance](packages/taxonomy/README.md) and [art credits](docs/art.md). My Bird Year Wrapped is an independent project.

[Country bird packs](docs/country-packs.md) · [Import formats](docs/imports.md) · [Self-host and deploy](docs/deployment.md) · [Launch status](docs/launch-status.md) · [Contribute](CONTRIBUTING.md)

## Share your recap

Regular cards show only the website address in the footer. The optional closing portrait includes an invitation and QR code that opens the public homepage. Choosing a favourite changes the bird and caption on that card. **Copy app link** copies the public homepage for a caption or a Story link sticker.

**Share as a Story** prepares every selected card as a separate full-screen picture (9:16). **Share as a Post** prepares portrait pictures (4:5), or squares if you chose Square. Both keep your card order. Check privacy once for the whole set, then choose an app. Exact dates are on by default for each new export or sharing review, including public links. Turn off **Show exact dates** under **Privacy options** to hide the day. Place names and regional standings start hidden. Your device and the receiving app decide whether they can take multiple pictures and which composer opens. Check the order before posting. If the app takes only one picture, save the numbered pictures individually or unzip the set and select them together. [Web Share API](https://www.w3.org/TR/web-share/)

**Share picture** and **Save picture** use just the card on screen in the selected format. **Download video** beside the picture downloads saves the same reviewed cards as one vertical MP4 on supported browsers. **More options** retains video sharing and ordered images in the selected format.
