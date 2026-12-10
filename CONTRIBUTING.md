# Contributing

Report a bug or suggest a feature in [GitHub Issues](https://github.com/Rian199/my-bird-year-wrapped/issues). To contribute code, fork [the repository](https://github.com/Rian199/my-bird-year-wrapped) and open a pull request against `main`.

Install Node 24, run `npm ci`, then start the app with `npm run dev`. Each feature should work from the normal user entry point on desktop and mobile. Run `npm test`, `npm run typecheck`, a production build and the affected browser tests before submitting changes.

The shared parser and metrics live in `packages/core`. Both import workers use the same parser. Keep expected values independent of production calculations. The demo and fixtures are synthetic and reproducible with `python3 tests/fixtures/generate.py`. Exclude personal exports, real locations associated with an individual, credentials and audio from bug reports. Describe a reproducible problem using the synthetic journal.

Changes to metrics should describe the denominator, unknown values, tie handling and time window. Changes to shared cards must cover privacy and revocation tests. Follow the [taxonomy refresh instructions](packages/taxonomy/README.md) for annual updates. Contributions to application code use AGPL-3.0-or-later.

For a phone or import compatibility report, use the [field beta guide](docs/beta.md).
