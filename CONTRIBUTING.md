# Contributing

Report a bug or suggest a feature in [GitHub Issues](https://github.com/Rian199/my-bird-year-wrapped/issues). To contribute code, fork [the repository](https://github.com/Rian199/my-bird-year-wrapped) and open a pull request against `main`.

Install Node 24, run `npm ci`, then start the app with `npm run dev`. Each feature should work from the normal user entry point on desktop and mobile. Run `npm test`, `npm run typecheck`, a production build and the affected browser tests before submitting changes.

The shared parser and metrics live in `packages/core`. Both import workers use the same parser. Keep expected values independent of production calculations. The demo and fixtures are synthetic and reproducible with `python3 tests/fixtures/generate.py`. Exclude personal exports, real locations associated with an individual, credentials and audio from bug reports. Describe a reproducible problem using the synthetic journal.

Changes to metrics should describe the denominator, unknown values, tie handling and time window. Changes to shared cards must cover privacy and revocation tests. Follow the [taxonomy refresh instructions](packages/taxonomy/README.md) for annual updates. Contributions to application code use AGPL-3.0-or-later.

For a phone or import compatibility report, use the [field beta guide](docs/beta.md).

## Community photographs

Submit images through the [photo contribution form](https://github.com/Rian199/my-bird-year-wrapped/issues/new?template=photo.yml). Accept only an original CC0 dedication from the rights holder or a source record explicitly establishing public-domain status. Verify that statement for the exact image and check its species identification. Check a feather’s documented association with the exact species. Record the credit and original link, remove image metadata, and isolate the bird or feather on a transparent background and check the silhouette in each card size. Preserve field marks, colours, and proportions. Keep the photographer or collection credit visible through the source link. Keep an uncertain identification out of the species catalogue.
