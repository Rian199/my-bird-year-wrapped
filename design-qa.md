# My Bird Year design review

## 11 December 2026 · visual scores reached, social placement pending

[Compare Before, Revised and Balanced](https://mybirdyear.com/design-review/) for each card and screen, its weighted score, the criterion matrix and a CSV download. Select a preview for a larger view. The preserved baseline is `5776ef7`, tagged `design-before-rubric-20261211`. The compact Revised interface is `a292ea4`, preserved in the report at tag `design-revised-20261211`. Balanced is `ca77681`. It is the current layout, with Field Journal still the default style. The public comparison contains only synthetic 2026 demo data.

Codex visually reviewed 15 cards in three styles and three aspect ratios, plus 17 interface states at 320, 390, 768 and 1440 CSS pixels. Each item has one conservative set of grades covering its variants. The lowest card score was 87.2/100 for busiest months. The lowest screen score was 86/100 for photo contribution and the card editor. Every applicable visual criterion reached at least 4/5. The physical-phone and social-composer check in the [rubric](docs/design-rubric.md) remains open. These are reviewer judgements, separate from automated results.

### Iterations

1. Reviewed the original deck and preserved the rendered exports. The cover and closing year touched the birds, the time feather intruded on a digit, list counts were repeated in small type and dates wrapped awkwardly. Separated the silhouettes from key text, shortened copy, aligned counts and labelled feather species.
2. Recaptured phone and desktop controls. Reworked theme selection, focus, touch areas, status, credits and narrow tab wrapping. Added accessible month values and checked keyboard and touch actions.
3. The Poster overview still overlapped the totals at tablet widths. Constrained the art to its own grid column and added viewport regression coverage.
4. Reserved Story margins, retested the gallery and removed a stranded tie label. Added a five-row personal or regional frequency card and a travel card that only uses the walking label for confirmed routes. Rechecked totals, sparse journals and cutoffs.

5. Retained both previous captures. In Balanced, the top margin moves from 278 to 222 pixels and the lower margin from 396 to 280 in the 1920-pixel Story. That adds 172 pixels of vertical room. The inset on each side changes from 112 to 92 pixels. Rows have more space, captions follow the actual bottom edge of each standalone subject, and the gallery keeps its ranked columns.
6. Removed the personal-frequency substitute. Three pictured birds now rank by the lowest positive regional reporting rates in an imported eBird chart. The demo chart is fictional and labelled. If artwork is missing, the factual result remains in the comparison panel until a suitable cutout is supplied. Tested a local picture, a failed image decode and an exported PNG without network uploads.
7. Reduced standalone captions by about 10% and set them in medium-weight DM Sans Italic, centred beneath the artwork. Sizes are 35 px in Story, 32 px in Portrait and 29 px in Square at 1080 px wide. Ranked names stay unchanged. On phones the comparison opens with all three versions and offers any pair for closer inspection.

### Evidence by criterion

| Criterion | Minimum | Observed evidence |
| --- | ---: | --- |
| Bird and feather accuracy | 4 | Matched scientific and display names, reference links, silhouettes and feather provenance. The illustrated birds have a documented reference review. No independent ornithological certification is implied. |
| Hierarchy | 4 | Counts and units are visible at phone scale. Stress cases cover six-digit figures, fractional kilometres and long labels. |
| Composition | 4 | Birds, feathers and text occupy measured regions. The year, navigation and legend remain visible. |
| Artwork finish | 4 | Whole subjects have transparent edges and clear feet, bills and tails in the recap. Reference photography retains its framing. |
| Typography | 4 | Aligned numeric columns, abbreviated month names, readable dates and explicit tied outcomes replace crowded small copy. |
| Consistency | 4 | Artwork is present for all gallery rows or omitted across that gallery. The footer uses the same return action. |
| Contrast | 4 | Solid fills retained. Selection uses checks, outlines or an underline. Reviewed foreground colours against rubric thresholds and ran automated accessibility scans. |
| Responsive fit | 4 | Successful PNG, video and browser checks. Balanced keeps at least 11% above, 14% below and 8% at the sides. Revised retains its larger 14%, 20% and 10% margins. Actual composer controls vary. |
| Story and copy | 4 | Counts state scope, ties and timing. Confirmed walks are separate from general travel. Regional frequencies require a matching chart. |
| Brand and link | 4 | All 135 Balanced and 126 baseline saved PNGs decoded to the public app at 540 px width. The same website decoded from all 15 sampled video scenes. |
| Accessibility | 4 | Controls work with keyboard and touch, the canvas has text equivalents, and the 390 px review found no axe violations in the eleven main states. Saved images have no interactive controls. |

**Mandatory checks.** In the reviewed evidence the figures are legible, silhouettes complete, galleries consistent, exports in bounds, return links working, displayed data scoped and primary controls operable. In-app placement on a physical device is pending. The compact layout model used [Meta's placement guidance](https://en-gb.facebook.com/business/ads-guide/update/carousel/facebook-story/outcome-leads). [Other overlays vary](https://ads.tiktok.com/resources/help/article/tiktok-auction-in-feed-ads?redirected=2). No social post was made.

**iPhone Simulator.** Checked [Balanced](public/design-review/iphone-balanced.png) and [Revised](public/design-review/iphone-revised.png) in an iPhone 17 Pro simulator running iOS 26.2 on a hosted Mac. All 15 Field Journal cards in each version rendered at 1080 × 1920. The QR codes in all 15 screenshots and 15 saved images per version decoded to the app.

**Reproduction.** The 27 data and database tests passed, including publishing with the new migration in isolated PostgreSQL. All 23 browser tests passed separately in Brave, Firefox and WebKit. Composition tests include the 15-card demo and 12 stress cases, in nine combinations each. On five additional browser device profiles, eight Field Journal Story downloads per profile decoded at their respective display widths. A full journal and a sightings list were reviewed privately on this machine. Neither is in the public material. The comparison presents reduced WebP previews of actual output. Its 600 previews, 231 image files and CSV download were checked separately.

## Historical review before the rubric

The following notes describe the earlier repair and its own acceptance scope.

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

The archived design comparisons preserve the original QR codes. Check new exports against the current deployment URL.


## Country artwork and download follow-up

Final result: passed for this country-pack update. The following entries retain the intermediate coverage checkpoints; the final batch below completes all 74 selected country-pack species.

The source is production commit `377d2e8`, captured before these changes. The implementation is the local production export. Both use the same 1440 × 1200 desktop and 390 × 844 mobile CSS viewports, deviceScaleFactor 1, with fonts ready before capture. Full-page screenshots retain their native pixel density. Focused Australia card captures isolate the changed count, action and disclosure; contribution captures show the entire route. The matched source/implementation comparisons were opened and inspected together:

- [Australia desktop](docs/qa/country-art-2026-12-11/australia-1440-comparison.png) and [mobile](docs/qa/country-art-2026-12-11/australia-390-comparison.png).
- [Contribution desktop](docs/qa/country-art-2026-12-11/contribute-1440-comparison.png) and [mobile](docs/qa/country-art-2026-12-11/contribute-390-comparison.png).

No actionable P0/P1/P2 differences were found. The count and complete cardinal illustration are intended content changes. The illustration reference is labelled as AI artwork. Country source photographs retain their original gallery presentation.

The five fidelity surfaces were checked: DM Sans weights and heading hierarchy remain consistent; the country-card grid, padding and mobile stacking remain aligned; existing ink, teal and pale backgrounds are preserved; the replacement cardinal has a complete transparent silhouette and natural contrast; concise labels distinguish eight photographs from the available illustrations. Details reveal provenance without expanding the primary UI.

Sixteen additional whole-bird illustrations were reviewed against documented species references and composited on both ink and white. Their exact prompts, references, scientific identities, alpha bounds and hashes are recorded in the catalogue. A further 144 actual recap compositions exercise those sixteen birds across three styles and three formats, alternating covers with a six-digit checklist stress case. Frame bounds, text collisions, headline glyph visibility and half-size QR decoding all passed. All sixteen Poster Story compositions were visually inspected: [first four](docs/qa/country-art-2026-12-11/poster-0.png), [second four](docs/qa/country-art-2026-12-11/poster-1.png), [third four](docs/qa/country-art-2026-12-11/poster-2.png), [final four](docs/qa/country-art-2026-12-11/poster-3.png). This is reference-based visual review, not independent ornithological certification.

The browser suite passes 19 tests each in Chromium, Firefox and WebKit. TypeScript and the production build pass. The new browser test clicks the Australia download and checks eight source photos, eight transparent illustrations, no superseded cutouts, ZIP CRC, illustration hashes, provenance and decoded alpha margins. It passed again after the final asset batch. All twenty built ZIPs were also opened and verified: 160 source photographs and 60 illustration entries, with matching bytes, CRCs, hashes and country membership. The collection at this checkpoint covers 23 of the 74 selected native species, with 34 illustrations in the complete app catalogue. Australia has all eight; other country packs show their actual available count. Remaining country illustrations and hosted-account/custom-domain work remain separate launch requirements.


The first country-art release (`1731466`) was then verified on the live host: all twenty country counts matched the release catalogue; the Australia download contained eight photos and eight illustrations; the contribution hero loaded its labelled AI illustration; all 34 published illustration hashes matched the release; the mobile pack page had no horizontal overflow and the browser reported no errors.


### Second country-art batch

Final result: passed for nine further accepted specimens. The public guest app layout is unchanged. American Goldfinch, Black-capped Chickadee, Downy Woodpecker, Mourning Dove, Oregon-form Dark-eyed Junco, Canada Goose, European Goldfinch, female Great Spotted Woodpecker and male Common Kingfisher were compared with their source references on ink and paper. Their full feet, tail, bill, alpha margins and species features were reviewed. Primary references resolve form/sex differences where a species has multiple appearances.

All 81 additional actual recap compositions passed frame, text-collision, headline-glyph and half-size QR checks. The three same-density Poster Story sheets were opened for visual review: [first four](docs/qa/country-art-2026-12-11/batch-2/poster-0.png), [second four](docs/qa/country-art-2026-12-11/batch-2/poster-1.png) and [Common Kingfisher](docs/qa/country-art-2026-12-11/batch-2/poster-2.png). The previously checked typography, spacing, palette and concise card copy remain intact. No new P0/P1/P2 issue was found in these specimens. The core/database suite passes 25 tests and the production build passes.

At this checkpoint the catalogue has 43 illustrations, covering 32 of the 74 country-pack species. Australia, United States, Canada and United Kingdom each have all eight. France and Germany each still need Eurasian Green Woodpecker. The review also identified several remaining legacy photographic fallbacks with water reflections or partly hidden anatomy; those replacements are in progress, rather than being counted as complete from the earlier fourteen-card demo review.

The full Verify workflow for `1731466` passed, including all three browser engines and isolated Supabase account import, restore, preference and share/revocation checks. This validates the implementation on a test stack; production accounts remain disabled pending hosted service setup.


### Legacy fallback and New Zealand follow-up

Final result: passed for this release. Eleven further complete illustrations were visually reviewed against their documented references and on ink/white: New Zealand Fantail, Maned Duck, Sacred Kingfisher, Pacific Black Duck, House Sparrow, Silver Gull, New Zealand Bellbird, Eurasian Green Woodpecker, New Zealand Pigeon, Australasian Swamphen and White-faced Heron. The actual NZ reference was inspected separately where the original country photograph depicted an Australian regional form.

A grebe reconstruction was rejected because its land pose was not sufficiently documented. The original cutout also contains an attached swimming reflection. It is now marked `recapReady: false`, so recap selection and pack distribution exclude it. Source provenance remains intact. The app retains the species and all statistics; a gallery containing unavailable art uses the existing consistently numbered layout. Twenty-two of the twenty-three legacy bird cutout species now resolve to complete illustrations; the grebe is the sole withheld species. Rejected illustrations remain outside public assets and the illustration catalogue.

The 108 additional recap cases (eleven new specimens plus a withheld-grebe gallery across nine style/format combinations) passed frame, text-collision, headline-glyph visibility and half-size QR checks. Their Poster Story compositions were opened and inspected: [fantail, duck and kingfisher](docs/qa/country-art-2026-12-11/batch-3/first-three.png), [duck, sparrow and consistent unavailable-art gallery](docs/qa/country-art-2026-12-11/batch-3/last-two-and-withheld.png), [gull, bellbird and woodpecker](docs/qa/country-art-2026-12-11/batch-3/last-three.png), and [New Zealand pigeon, swamphen and heron](docs/qa/country-art-2026-12-11/batch-3/new-zealand.png). Typography, solid colours, spacing and concise content retain the reviewed design. Complete feet and feather/tail edges remain inside their silhouette frames. No actionable P0/P1/P2 issue remains in these checked states.

The catalogue at this checkpoint has 54 illustrations, covering 39 of the 74 country-pack species. Australia, US, Canada, UK, France, Germany and New Zealand each have eight. The core/database suite passes 25 tests and the production build passes. The full Chromium browser suite passes 19 tests with the new selection gate. A synthetic grebe-only import was also exercised through the real UI to confirm that its statistics remain available and the rejected cutout is never requested.

Release `63a2b1a` passed its full Verify workflow and its live check covered four complete pack downloads (Australia, US, Canada, UK), all twenty truthful counts, 43 matching illustration hashes, the AI-labelled contribution hero and no browser errors. The seven complete packs above belong to this later local release and require their own live verification after deployment. Production accounts and the owned domain remain separate incomplete launch requirements.


Release `37d53f5` was subsequently verified live: all seven complete-country ZIPs downloaded with eight photographs and eight illustrations; all twenty counts matched the release; all 54 illustration file hashes matched; the contribution hero remained correctly labelled; and mobile had no horizontal overflow or browser errors. A fresh synthetic grebe-only import retained one species and two checklists across thirteen recap cards, requested no rejected cutout and produced no browser errors.


The full Verify workflow for `37d53f5` also passed, including Chromium, Firefox, WebKit and the isolated account-flow checks.


### Europe and India completion batch

Final result: passed for nine further reviewed bird illustrations: Common Hoopoe, Iberian Magpie, Sardinian Warbler, Red-vented Bulbul, Rose-ringed Parakeet, White-throated Kingfisher, Oriental Magpie-Robin, Black Drongo and Asian Koel. Each specimen was compared to its documented CC0 source and primary species descriptions on ink and paper. Full tails, bill/crest tips and feet remain intact. Sex/form differences follow the actual reference. The drongo's pale underpart feather tips required an additional age review: its image matches immature-type plumage, so a separate catalogue review note corrects the source's Adult annotation without changing the actual historical prompts. No confirmed age, moult or sex is claimed for that specimen.

All 81 additional actual recap compositions passed headline-glyph visibility, export bounds, text collision and half-size QR checks across three styles and three formats. The [European trio](docs/qa/country-art-2026-12-11/batch-4/poster-0.png), [bulbul, parakeet and kingfisher](docs/qa/country-art-2026-12-11/batch-4/poster-1.png) and [magpie-robin, drongo and koel](docs/qa/country-art-2026-12-11/batch-4/poster-2.png) Story sheets were visually opened and reviewed. The approved typography, spacing, solid palette and concise content remain intact. No new actionable P0/P1/P2 finding remains in these checked specimens.

The core/database suite passes 25 tests; TypeScript and the production build pass. The catalogue now contains 63 complete illustrations, covering 48 of the 74 selected country-pack species. Eleven country packs have all eight illustrations: US, Canada, India, UK, Australia, Spain, France, Germany, Italy, New Zealand and Portugal. The remaining 26 selected species are in the Latin American packs and are still being reviewed. This is a coverage checkpoint, not completion of the wider launch.


Release `4691db6` passed full CI and its live verification: all eleven complete packs downloaded with matching photo bytes and illustration hashes/CRCs; all twenty counts were accurate; all 63 illustration hashes matched, and the mobile route had no overflow or browser errors.


### First Latin American batch and source-photo correction

Final result: passed for this batch. Great-tailed Grackle, Rufous-collared Sparrow, Blue-gray Tanager, Crested Caracara, Southern Lapwing, Rufous-tailed Hummingbird, Turkey Vulture, Keel-billed Toucan and Rufous Hornero received source/ink/paper review. Regional forms and age uncertainty remain documented. The hummingbird keeps a source-supported resting posture with naturally tiny curled feet rather than invented walking legs.

All 81 further recap compositions passed frame, text-collision, headline-glyph and half-size QR checks. The same Poster Story templates were visually opened: [first trio](docs/qa/country-art-2026-12-11/batch-5/poster-0.png), [second trio](docs/qa/country-art-2026-12-11/batch-5/poster-1.png), [third trio](docs/qa/country-art-2026-12-11/batch-5/poster-2.png). Typography, layout rhythm, solid colours, full silhouettes and concise content retain the reviewed design. No new actionable P0/P1/P2 card issue was found. Core/database tests pass 25 cases and the production build passes.

A separate visual subject audit opened all 74 country photographs across nine contact sheets (1500-pixel browser width, three columns, each image contained in a roughly 484 × 340 CSS-pixel region). It caught a P1 source-content error: photo331524592 represented the hornero's empty nest, not a visible bird. Research-grade observation identification alone had not established the image subject. That image was excluded as a generation reference and replaced in the public photo catalogue with Frank Thomas Sautter's verified CC0 photo470347263, observation261770208. The original2048 ×1365 photograph was viewed at full size, its original hash and current API licence/identification were verified, and a format-only WebP encoding preserves its complete original framing and background. The generated hornero used this actual-bird reference. Invalid nest references are excluded from its illustration links.

The Argentina gallery was captured before on release `4691db6` and after on the local production build, with View birds open at matching1440 ×1200 and390 ×844 CSS viewports, deviceScaleFactor1. These [desktop](docs/qa/country-art-2026-12-11/batch-5/hornero-1440-comparison.png) and [mobile](docs/qa/country-art-2026-12-11/batch-5/hornero-390-comparison.png) combined comparisons were opened and reviewed. The nest is replaced by the bird, the eight-photo grid and labels remain aligned, and the changed illustration count is intentional. Further source-photo improvements for two distant references remain in progress; those originals are not used as recap cutouts.

The catalogue at this checkpoint contains72 illustrations, covering57 of74 selected country-pack species. Eleven complete-country sets remain complete; seventeen selected Latin American species still need accepted illustrations. The full hosted launch remains incomplete pending provider setup and remaining validation.


Release `d0b1707` passed full CI and live verification. All twenty country ZIPs were downloaded and checked for the exact country species, eight photographs, the advertised illustration count, each photo's expected bytes/licence/source link, each PNG hash and archive CRCs. All72 published illustration hashes matched and the mobile page had no overflow or browser errors. Argentina's archive includes the corrected actual-bird hornero photograph and updated source metadata.


### Final country-art batch

Final result: passed. Seventeen further complete illustrations received source/ink/paper review: Scarlet Macaw, Chilean Mockingbird, Clay-colored Thrush, Broad-billed Hummingbird, Austral Thrush, Social Flycatcher, Hoffmann's Woodpecker, Rufous-bellied Thrush, Inca Dove, Saffron Finch, Red-crested Cardinal, Chimango Caracara, Bananaquit, Rufous-backed Robin, Long-tailed Meadowlark, Fire-eyed Diucon and Austral Blackbird. Exact prompts, CC0 input records, primary species references, alpha bounds and final hashes are retained in the catalogue. The macaw required two targeted foot corrections; the selected third version was checked in a focused two-times view for two forward and two rear toes on each foot. The hummingbird keeps natural tiny resting feet. The [final three specimens](docs/qa/country-art-2026-12-11/batch-6/final-three-source-ink-paper.png) show their actual reference photos and separate ink/paper compositions.

All 153 additional actual recap compositions passed headline-glyph visibility, frame bounds, text collision and half-size app QR checks across three styles and three formats. All seventeen Poster Story compositions were opened and visually inspected: [1–3](docs/qa/country-art-2026-12-11/batch-6/poster-0.png), [4–6](docs/qa/country-art-2026-12-11/batch-6/poster-1.png), [7–9](docs/qa/country-art-2026-12-11/batch-6/poster-2.png), [10–12](docs/qa/country-art-2026-12-11/batch-6/poster-3.png), [13–15](docs/qa/country-art-2026-12-11/batch-6/poster-4.png), [16–17](docs/qa/country-art-2026-12-11/batch-6/poster-5.png). Native full-asset and focused views resolve the tiny toes and feather edges beyond the contact sheets.

Two distant gallery photographs were replaced with sharper, currently verified CC0 references: Scarlet Macaw photo212123541 by Jodhan Fine, and Chilean Mockingbird photo357624111 by steve b. Both originals were viewed at full resolution and hashes recorded. Their format-only WebP encodings retain complete original framing and backgrounds. They are reference photographs, not recap cutouts. The macaw portrait naturally has its tail outside the original frame; its separate generated illustration has a complete tail and feet. No claim of wild status or genetic sex is inferred from the photograph.

The old release `d0b1707` and new local production build were captured with the same countries, View birds open, 1440 × 1200 and 390 × 844 CSS viewports, deviceScaleFactor 1. Combined comparisons were opened for [Costa Rica desktop](docs/qa/country-art-2026-12-11/batch-6/costa-rica-1440-comparison.png), [Costa Rica mobile](docs/qa/country-art-2026-12-11/batch-6/costa-rica-390-comparison.png), [Chile desktop](docs/qa/country-art-2026-12-11/batch-6/chile-1440-comparison.png) and [Chile mobile](docs/qa/country-art-2026-12-11/batch-6/chile-390-comparison.png). Source and implementation images are displayed at equal widths in each pair; no device chrome or density mismatch is compared. One comparison capture retained an incorrect scroll offset; it was recaptured in a fresh browser page before acceptance. The app itself and its original element capture had no clipping.

The five fidelity surfaces pass: typography and wrapping retain their existing hierarchy; card/grid spacing and label alignment remain consistent; the approved solid palette is unchanged; complete birds have transparent margins and contrast on both ink and paper; concise labels and accurate counts distinguish photographs from AI illustrations. Clearer photographs and complete illustration counts are intentional content changes. No actionable P0/P1/P2 finding remains in these checked states. The core/database suite passes 25 tests, TypeScript and the production build pass, and the local Chromium suite passes all 19 tests, including download provenance and the existing 162-case composition regression.

The catalogue now contains 89 illustrations, covering all 74 selected country-pack species plus 15 other recap species. Each of the twenty packs contains eight photographs and eight complete illustrations. The rejected grebe remains withheld, and its statistics are retained. This completes the selected artwork scope; production Auth, worker hosting, custom domain and physical-phone field checks remain incomplete launch requirements.

## 19 December 2026 · Nine recap styles and quick switching

**Final result: passed** for the local build and simulated viewports.

The comparison board `MyBirdYear-style-review.jpg` pairs the approved Phone previews/choice-{6,8,11,13}.png artwork (top) with the same four Story covers from the renderer (bottom), aligned at equal height. The offline MyBirdYear-new-styles.html in that directory contains all twelve full-resolution exports. The fictional Perth data and Splendid Fairywren are fixed across the set. The output preserves the heading, bird, total, supporting statistics and working QR with space for Story overlays. The app uses licensed fonts and reusable textures, so letterforms, postage perforations and decorative shadows differ slightly from the design images (P3). The generated fairywren scene is reserved for the sample. Personal photos keep the complete foreground image and can use a darkened background crop.

The first pass lost contrast on the Air Mail landscape and In the Wild backdrop, crowded a square bird caption with a rule and needed darker terracotta lettering on Instant Print. Adjusted the overlays, type and rule spacing, and kept the High Contrast title on two lines when needed. The 384 measured cases cover four new styles, three formats and 32 recap variants. Text bounds, contrast and QR checks passed. The production build, typecheck, 36 core/database checks and 51 browser checks passed, plus five focused WebKit checks. The account-state UI test used a local fixture.

The desktop capture MyBirdYear-nine-desktop.png shows the 1440 × 900 preview, sharing actions and 3 × 3 grid. MyBirdYear-nine-mobile.jpg shows the compact row, all nine options and the selected photo style. The app uses actual cover crops, equal tiles, a check mark, and labelled controls. Fixed a partially hidden active shortcut, the accessible name of the grid opener and awkward label wrapping at 320 px. Rechecked default recap, direct switching, gallery selection and sharing at 375 × 667 and 402 × 681 in WebKit and 360 × 780 and 448 × 921 in Chromium. Both primary sharing actions remained in view. No open P0–P2 findings in these states. Physical handsets, real social destinations, hosted authentication and applying the additional hosted style migration remain outside this local verification.

## 19 December 2026 · All styles in view and closing portrait

**Final result: passed** on the local build. This revision supersedes the scrolling picker above. All nine quick choices now sit beside the card in a 3 × 3 grid. The optional Larger previews view adds names and full-size choices. The navigation row spans both columns. The four simulated phone viewports retained the two primary sharing buttons and all nine thumbnails. The 320 px check retained 44 px touch targets. The preview and ending are in `MyBirdYear-picker-and-ending.jpg` and the nine exported Story endings in `MyBirdYear-endings.jpg`.

A full bird portrait closes the sample on card 13 of 13 or Highlight 6 of 6. The sample features a first record seen again on its last outing. A selected favourite and caption replace the automatic portrait. Single-picture mode still exports just the opening card. The first run exposed the closing keepsake being mistaken for a single-species opener in Highlights. Choosing the opening and highlights before appending the portrait restored the trip and privacy tests. The footer is unchanged. Build, type checking, 37 core/database tests, 52 browser tests and six targeted WebKit tests passed. Four closing variants across nine styles and three formats passed 108 automated checks for placement, type size, contrast and QR decoding. These checks use local fixtures and simulated viewports.

## 20 December 2026 · Website footer and final invitation

**Final result: passed** for the local build and simulated viewing controls. The previous requirement for a QR on every image is superseded. The common frame draws the date above the content, uses a single 40 px centred website address on regular cards and reserves the QR and invitation for the optional closing portrait, chosen favourite or legacy farewell. The sample has 13 cards or six Highlights. The editor keeps the invitation last while allowing it to be omitted.

Compared Story bottom clearances of 280, 300 and 344 px at full width and with a simulated reply bar in `MyBirdYear-story-margins.png`. The 300 px option separates the website from the gradient with less empty space in full-screen viewing than 344 px. Portrait and Square use 88 and 78 px. The body now uses the space released by the former QR block. No space was taken from either side for icon overlays. Checked all nine Story covers and endings, the Field Journal ZIP, and the updated mobile screens. The generated comparison `MyBirdYear-footer-update.jpg` shows actual exported cards 1, 3 and 6 from the sample Highlights ZIP with month-level privacy.

All 945 captured cases (35 variants × nine styles × three formats) passed bounds, collision, type size, contrast and address checks. All 108 closing cases decoded to the public app homepage. The other 837 used the address alone. The legacy tests also check half-size decodes, disregarding empty decoder payloads on textured paper while independently checking presence of the rendered QR region. The build, typecheck, 37 core/database tests, 52 browser tests and four simulated phone sizes passed. The overlay check models a bottom reply bar and does not certify physical-device or social app placement.
