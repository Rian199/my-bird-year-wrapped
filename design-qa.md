# Recap and sharing design QA

Final result: passed for the recap design repair. No open P0/P1/P2 visual findings remain in the checked states.

The 11 December 2026 repair supersedes the earlier photography review. The target is the approved Wrapped direction, existing solid colours and three style choices, corrected according to the user's magpie screenshot and card-by-card feedback. This is a layout and artwork repair; it deliberately changes the broken source composition.

## Evidence and comparison

The source deck was captured from production commit `d6ad06c` in isolated Brave at 1440 × 1200 CSS pixels, deviceScaleFactor 1. All fourteen public demo canvases were exported at their native 1080 × 1920 resolution. The repaired app was captured with the same dataset, period, viewport and density. Each source/implementation pair appears together at an equal displayed width in these comparisons:

- [Cover, checklist, most-reported bird and top five](docs/qa/recap-repair-2026-12-11/comparison-0.png)
- [Least-reported birds, biggest day, streak and lifers](docs/qa/recap-repair-2026-12-11/comparison-4.png)
- [Minutes, days, busiest months and places](docs/qa/recap-repair-2026-12-11/comparison-8.png)
- [Media collection and closing card](docs/qa/recap-repair-2026-12-11/comparison-12.png)

All fourteen cards were also rendered and visually inspected in Poster, Field Journal and Calendar, each in Story 1080 × 1920, Portrait 1080 × 1350 and Square 1080 × 1080: 126 compositions. [Poster story sheet](docs/qa/recap-repair-2026-12-11/Poster-Story-review.png), [Poster square sheet](docs/qa/recap-repair-2026-12-11/Poster-Square-review.png), [Field Journal portrait sheet](docs/qa/recap-repair-2026-12-11/Field-Journal-Portrait-review.png), [Calendar square sheet](docs/qa/recap-repair-2026-12-11/Calendar-Square-review.png). Native focused exports were used to check numeral strokes, toes, feather edges and labels where contact sheets were too small.

The final [desktop viewer](docs/qa/recap-repair-2026-12-11/ui-1440-cover.png), [mobile checklist](docs/qa/recap-repair-2026-12-11/ui-390-checklists.png) and [mobile sharing dialog](docs/qa/recap-repair-2026-12-11/ui-mobile-share.png) were captured after the preview repair at 1440 × 1200 and 390 × 844 CSS viewports, deviceScaleFactor 1. Full-page captures include the content below the viewport. The mobile preview has no horizontal overflow. The changed previews were checked again through the overview/navigation and mobile-accessibility browser tests.

The complete rendered specimens were inspected against both dark and light card backgrounds. Another privately imported journal was checked locally, including its different top-five and lifer species; its screenshots and source records are excluded from this repository.

## Findings and repair iterations

| Priority | Source defect                                                                      | Applied repair and post-fix evidence                                                                                                                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P1       | Magpie and closing wren obscure the year; checklist and days birds hide digits.    | Measured headline and artwork regions replace the shared centred-image placement. All digits remain readable; foreground feathers preserve the number strokes. Cover/checklist and minutes/days comparisons show the correction.                             |
| P1       | Rectangular magpie/cormorant crops, pelican waterline and missing honeyeater feet. | Complete generated birds with transparent margins replace incomplete subjects. The renderer fits the silhouette rather than cropping its body. Reference links, prompts and hashes are recorded in the illustration catalogue.                               |
| P2       | Lifers use an image beside only one species.                                       | One aligned gallery column with a complete image for each displayed species. The public lifer trio and private imported trio were both inspected. A genuinely unavailable gallery uses consistently numbered rows throughout.                                |
| P2       | Centred feathers displace statistics.                                              | Figures stay near the heading, units and notes group below them, and real feathers flank or sit behind the figures. A second pass put numeral strokes in the foreground.                                                                                     |
| P2       | Month and species labels drift; tied months wrap awkwardly.                        | Month names use deliberate separate lines, chart labels share a grid, and decorative species captions are removed from metric cards. A third pass corrected month wrapping in compact formats.                                                               |
| P2       | Imported media detail is missing its final row.                                    | All five annotation rows now render, including the tied most-recorded result.                                                                                                                                                                                |
| P2       | Style thumbnails still show the incomplete old photographs.                        | The previews use the same complete generated Galah and fairywren as the repaired gallery; the Poster digits and bird occupy separate areas.                                                                                                                  |
| P2       | Printed GitHub-looking URL invites confusion with a source repository.             | Cards show an app invitation and QR. QR codes and Copy app link open the actual web application. The primary GitHub repository link was removed from the interface; AGPL source remains downloadable. The owned domain remains a separate launch dependency. |

The final artwork pass also supplied a complete standing Galah and a Black-shouldered Kite, so those imported-journal cases do not retain hidden feet or lose their image column. Artwork selection now recognises both illustrations and photographs from the selected records.

The final brand-asset pass found the same P2 obscured-text defect in the old four-second closing film and a clipped raven in the link preview. Both were replaced using the complete illustrations. The [matched before/after brand comparison](docs/qa/recap-repair-2026-12-11/brand-comparison.png) shows the readable THANK YOU and the full raven. QR codes decoded successfully from the new H.264 film frame and preview PNG. These assets can be regenerated with the checked-in brand-art script.

## Required fidelity surfaces

- **Fonts and typography:** Barlow Condensed 800 for Poster/Calendar, Instrument Serif italic 400 for Field Journal, and DM Sans 700 for small annotations. Font loading is awaited before export. The figure fits its available width, species names wrap consistently, and units retain a clear subordinate hierarchy.
- **Spacing and layout rhythm:** A shared 74-pixel canvas margin and measured text boxes anchor cover, metric and gallery compositions. Footers reserve QR space. Labels group with their metric. All nine format/style combinations were checked for collisions and frame overflow.
- **Colours and tokens:** The existing ink `#091D25`, teal `#35C8BB`, white `#FFFFFF`, sea `#EAF5F3`, lime `#B4D67B` and coral `#E58B73` are preserved. No background blur or substitute palette was introduced.
- **Image quality and asset fidelity:** Eighteen generated illustrations have complete silhouettes, transparent margins, documented scientific identities and species references. Real feathers retain their photographic provenance. Generated birds are labelled as illustrations in credits and canvas descriptions. The source photographic gallery remains separately documented; generated artwork takes precedence for covered species. No anatomical elements are constructed from CSS or SVG.
- **Copy and content:** Main statistics and supporting dates/counts remain present. Lifer names and gallery values align. The QR invitation is concise; image credits distinguish generated art from photographs. The public demo is explicitly identified as invented in the app's Data & credits.

## Functional validation and limits

The core/database suite passes 25 tests. The production build and TypeScript check pass. The browser suite passes 18 tests in each of Chromium, Firefox and WebKit, including mobile accessibility, touch/keyboard navigation, CSV/ZIP imports, standalone recording/list imports, ordered PNG downloads, share-file handoff and app-link copy/fallback.

The new composition regression renders 162 cases per browser: fourteen public demo cards and four stress cases across nine design/format combinations. It independently captures the actual headline glyphs and checks that at least 98% of solid strokes remain visible, rather than mistaking whitespace inside a numeral for hidden text. It also checks required artwork, text collisions, export bounds and each QR destination after 50% scaling. The additional cases include a six-digit figure, four tied-month labels, a partially unavailable gallery and recording minutes.

The first live check loaded all fourteen cards and thirteen illustrated assets, verified the four release-asset hashes, and decoded the downloaded checklist PNG. It also caught React hydration error 418 when the browser and static build were on different calendar dates. A regression reproduced that failure in Honolulu against the local build. The fix passes the build date as a stable initial prop, then uses the visitor’s local date after hydration. New checks exercise both the overview and direct recap links in Kiritimati and Honolulu.

A real UI export produced a 720 × 1280 H.264 story video, 42 seconds for fourteen cards. QR codes were decoded from a frame of every card. Physical-device social composers and cameras remain field checks. Generated species artwork has received reference-based visual review, not independent specialist certification.

The follow-up live check passed with all fourteen cards, thirteen illustrated assets, matching release-asset hashes, the correct downloaded PNG/QR and no browser errors. The initial artwork commit's full Verify workflow also passed. A later runner selected Ubuntu 26.04 and failed to install the browser system packages before tests began; the Verify job now pins the available Ubuntu 24.04 image, preserving the complete test suite. [GitHub runner reference](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)

The current app runs on its published web host. `mybirdyear.com` is not configured; it must not be printed or encoded as though it were live. Domain registration, account authentication and hosted launch dependencies are outside this visual-repair pass.
