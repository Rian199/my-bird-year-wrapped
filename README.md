# My Bird Year Wrapped

Turn your personal eBird history into a birding recap you can flick through and share. Open the demo to explore a fictional Perth journal. Choose Poster, Field Journal or Calendar, pick a year, month or trip, then export individual cards or a ZIP of your selected deck in story, portrait or square format. Explore includes private species notes, favourites, media coverage, cumulative year comparisons, local patches, and trip summaries. Goals can cover a year, a selected date range, or a patch. The annual standings card accepts a dated entry from an eBird regional leaderboard.

## Run locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/Rian199/my-bird-year-wrapped.git
cd my-bird-year-wrapped
npm ci
npm run build
npm start
```

Open [the local app](http://localhost:4173). For live editing run `npm run dev`. Both modes work with the bundled demo. Every release includes a source archive under **Download source**. [Try the live app](https://my-bird-year-wrapped.riangouws.chatgpt.site).

## Import and privacy

Open **Import records**, choose the original eBird ZIP or CSV, review its coverage and activate the journal. Uploading a new observation export replaces that history. Supplemental Macaulay CSVs and Merlin WAV metadata merge separately. Guests can choose device storage, restore their previous import for seven days and clear their journal. The browser handles guests’ files locally.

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

To use an installed Chromium-family browser, set `BROWSER_EXECUTABLE` to its executable path. The database suite starts an isolated PostgreSQL 17 cluster. It checks the release migration, account isolation, import processing, source cleanup, stale previews, restoration and share revocation. It supplies a local storage adapter and test identities. The account browser suite signs in two synthetic users through a local Mailpit inbox, uploads and restores a private journal through Supabase Storage and the worker, saves a goal, and publishes and revokes a recap. CI runs it against a disposable Supabase stack. For a running local account build, set `ACCOUNT_TEST_URL` to its web address and `MAILPIT_URL` to the inbox address, then run `npm run test:browser`.

## Licensing and data sources

The application and its synthetic journal are available under AGPL-3.0-or-later. The offline Cornell-derived taxonomy is GPL-3.0-only. The photograph and fonts carry their own licenses. See the [license](LICENSE), [taxonomy provenance](packages/taxonomy/README.md) and [art credits](docs/art.md). My Bird Year Wrapped is an independent project.

[Import formats](docs/imports.md) · [Self-host and deploy](docs/deployment.md) · [Contribute](CONTRIBUTING.md)
