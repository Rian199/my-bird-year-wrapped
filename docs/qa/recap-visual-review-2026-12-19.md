# Recap visual review, 19 December 2026

Codex reviewed 32 states in each of five styles and three sizes. The 480 captured PNGs met the [visual scoring threshold](../design-rubric.md). The release decision is **pending evidence**. Physical iPhone Safari and Android Chrome, camera scans and actual social composer placements still need verification. This review covers the sample compositions and synthetic cases below. It does not certify every possible journal, photograph or translation.

Build 9d43bb2 + local changes · ebb5fbd8d69d. The suffix fingerprints the render, journal card, botanical, QR, recap and redesign test sources in that order. The fixture uses the fictional 2026 Perth journal, the 2023 Sightings List and constructed layout tests. No personal observations are included.

## Final scores

Each cell shows the minimum–maximum and the mean in parentheses. All applicable marks were 4 or 5. The minimum across the set was 85.11 and the mean was 92.16. Scores are weighted over applicable criteria. Static PNGs have no controls. Subject accuracy is inapplicable to compositions without a depicted bird or feather. Botanical framing is assessed as artwork. Missing catalogue art is assessed for fallback, hierarchy and accuracy of the label.

| Style | Portrait | Square | Story |
| --- | --- | --- | --- |
| Field Journal | 85.11–97.65 (92.91) | 85.11–95.88 (91.42) | 85.11–97.65 (92.07) |
| Poster | 85.11–97.65 (92.44) | 85.11–97.65 (91.20) | 85.11–97.65 (91.97) |
| Calendar | 86.38–97.65 (93.76) | 86.38–97.65 (92.93) | 86.38–97.65 (92.78) |
| Leafy Journal | 85.11–95.38 (92.40) | 85.11–94.89 (90.95) | 85.11–95.38 (91.64) |
| Watercolour | 85.11–96.41 (92.50) | 85.11–96.41 (91.18) | 85.11–96.41 (92.30) |

## Changes after the first scoring pass

| Example | Style | Format | Initial | Final |
| --- | --- | --- | ---: | ---: |
| My standout finds | Poster | Square | 82.55 | 90.21 |
| My standout finds | Watercolour | Square | 82.55 | 86.81 |
| My top five birds | Poster | Square | 82.55 | 88.51 |
| My top five birds | Watercolour | Square | 82.55 | 86.81 |
| Long name · no artwork | Field Journal | Portrait | 84.71 | 91.76 |
| Long name · no artwork | Calendar | Square | 82.94 | 91.18 |
| Long name · no artwork | Leafy Journal | Portrait | 84.10 | 90.26 |
| Large totals · six-digit count | Calendar | Square | 83.83 | 88.94 |

Square Poster rankings now set smaller names beside larger values. Watercolour uses a common right edge and short divider strokes. Long names have their own space on Journal and Calendar covers without art. Very large totals fit as one group. The first set of fixes also improved contrast in the Poster grid, separated day shapes, enlarged supporting type and restored equivalent treatment for bird lists with partial illustration coverage.

## Evidence and repeatability

Run the built app's browser suite with the environment variable `MBY_REVIEW` set to a new absolute directory and filter to `redesign.spec.ts`. The test records each native PNG and its drawing measurements, reloads the PNG and decodes the QR. It checks 1080 px width and heights of 1350, 1080 or 1920 px. Story reserves 87 px either side, 210 px above and 265 px below. Intersection tolerance is 3 px. The colour check samples every fourth background pixel inside each text box before painting. The minimum text contrast in the reviewed exports was 5.18 to one and minimum nominal type was 35 px. A separate half-width JPEG conversion at quality 75 retained all 480 QR destinations.

Visual review included deck sheets, individual comparisons and focused subject inspection. Fifteen illustrations were checked against catalogue hashes and reference records, plus the documented Australian Pelican feather. This is a reference-based assessment. Independent ornithological certification and tests of arbitrary personal photos are outside this review. The marked demo reporting rates have only nine matches and are a composition fixture.

Viewer regression coverage includes 390 × 844 and 1440 × 1024 layouts, reduced motion, keyboard and touch navigation, accessible canvas names, axe checks and downloads. The local review folder contains the matched images, full criterion notes, mandatory gate results and individual score ledger.

## Score register

The criterion order follows the rubric. A dash indicates a non-applicable criterion. The decision for each row remains pending device evidence.

| State | Style | Size | Marks in rubric order | Weighted score |
| --- | --- | --- | --- | ---: |
| 01 · My year in birds | Field Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 01 · My year in birds | Field Journal | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 01 · My year in birds | Field Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 01 · My year in birds | Poster | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 01 · My year in birds | Poster | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 01 · My year in birds | Poster | Story | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 01 · My year in birds | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 01 · My year in birds | Calendar | Square | 4 4 5 5 5 5 5 4 5 5 – | 91.49 |
| 01 · My year in birds | Calendar | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 01 · My year in birds | Leafy Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 01 · My year in birds | Leafy Journal | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 01 · My year in birds | Leafy Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 01 · My year in birds | Watercolour | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 01 · My year in birds | Watercolour | Square | 4 4 5 5 5 5 5 4 5 5 – | 91.49 |
| 01 · My year in birds | Watercolour | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 02 · First Flock · life list | Field Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 02 · First Flock · life list | Field Journal | Square | 4 4 5 4 5 5 4 4 5 5 – | 88.09 |
| 02 · First Flock · life list | Field Journal | Story | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 02 · First Flock · life list | Poster | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 02 · First Flock · life list | Poster | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 02 · First Flock · life list | Poster | Story | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 02 · First Flock · life list | Calendar | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 02 · First Flock · life list | Calendar | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 02 · First Flock · life list | Calendar | Story | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 02 · First Flock · life list | Leafy Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 02 · First Flock · life list | Leafy Journal | Square | 4 4 5 4 5 5 4 4 5 5 – | 88.09 |
| 02 · First Flock · life list | Leafy Journal | Story | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 02 · First Flock · life list | Watercolour | Portrait | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 02 · First Flock · life list | Watercolour | Square | 4 4 5 4 5 5 4 4 5 5 – | 88.09 |
| 02 · First Flock · life list | Watercolour | Story | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 03 · First Flock · year list | Field Journal | Portrait | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 03 · First Flock · year list | Field Journal | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 03 · First Flock · year list | Field Journal | Story | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 03 · First Flock · year list | Poster | Portrait | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 03 · First Flock · year list | Poster | Square | 4 4 5 4 4 5 5 4 4 5 – | 86.38 |
| 03 · First Flock · year list | Poster | Story | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 03 · First Flock · year list | Calendar | Portrait | 4 5 5 4 5 5 5 4 4 5 – | 91.49 |
| 03 · First Flock · year list | Calendar | Square | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 03 · First Flock · year list | Calendar | Story | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 03 · First Flock · year list | Leafy Journal | Portrait | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 03 · First Flock · year list | Leafy Journal | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 03 · First Flock · year list | Leafy Journal | Story | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 03 · First Flock · year list | Watercolour | Portrait | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 03 · First Flock · year list | Watercolour | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 03 · First Flock · year list | Watercolour | Story | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 04 · Two firsts in a day | Field Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Field Journal | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Field Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Poster | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Poster | Square | 4 5 5 5 4 5 5 4 5 5 – | 93.19 |
| 04 · Two firsts in a day | Poster | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Calendar | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Calendar | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Leafy Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Leafy Journal | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Leafy Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Watercolour | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Watercolour | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 04 · Two firsts in a day | Watercolour | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 05 · My standout finds | Field Journal | Portrait | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 05 · My standout finds | Field Journal | Square | 4 4 5 4 5 5 4 4 4 5 – | 86.81 |
| 05 · My standout finds | Field Journal | Story | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 05 · My standout finds | Poster | Portrait | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 05 · My standout finds | Poster | Square | 4 5 5 4 5 5 4 4 4 5 – | 90.21 |
| 05 · My standout finds | Poster | Story | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 05 · My standout finds | Calendar | Portrait | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 05 · My standout finds | Calendar | Square | 4 4 5 4 5 5 5 4 4 5 – | 88.09 |
| 05 · My standout finds | Calendar | Story | 4 4 5 4 4 5 5 4 4 5 – | 86.38 |
| 05 · My standout finds | Leafy Journal | Portrait | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 05 · My standout finds | Leafy Journal | Square | 4 4 5 4 5 5 4 4 4 5 – | 86.81 |
| 05 · My standout finds | Leafy Journal | Story | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 05 · My standout finds | Watercolour | Portrait | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 05 · My standout finds | Watercolour | Square | 4 4 5 4 5 5 4 4 4 5 – | 86.81 |
| 05 · My standout finds | Watercolour | Story | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 06 · New to my records | Field Journal | Portrait | 4 5 5 4 5 5 4 4 5 5 – | 91.49 |
| 06 · New to my records | Field Journal | Square | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 06 · New to my records | Field Journal | Story | 4 5 5 4 5 5 4 4 5 5 – | 91.49 |
| 06 · New to my records | Poster | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 06 · New to my records | Poster | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 06 · New to my records | Poster | Story | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 06 · New to my records | Calendar | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 06 · New to my records | Calendar | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 06 · New to my records | Calendar | Story | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 06 · New to my records | Leafy Journal | Portrait | 4 5 5 4 5 5 4 4 5 5 – | 91.49 |
| 06 · New to my records | Leafy Journal | Square | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 06 · New to my records | Leafy Journal | Story | 4 5 5 4 5 5 4 4 5 5 – | 91.49 |
| 06 · New to my records | Watercolour | Portrait | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 06 · New to my records | Watercolour | Square | 4 4 5 4 5 5 4 4 5 5 – | 88.09 |
| 06 · New to my records | Watercolour | Story | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 07 · My trip | Field Journal | Portrait | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 07 · My trip | Field Journal | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 07 · My trip | Field Journal | Story | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 07 · My trip | Poster | Portrait | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 07 · My trip | Poster | Square | 4 4 5 4 4 5 5 4 4 5 – | 86.38 |
| 07 · My trip | Poster | Story | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 07 · My trip | Calendar | Portrait | 4 5 5 4 5 5 5 4 4 5 – | 91.49 |
| 07 · My trip | Calendar | Square | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 07 · My trip | Calendar | Story | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 07 · My trip | Leafy Journal | Portrait | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 07 · My trip | Leafy Journal | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 07 · My trip | Leafy Journal | Story | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 07 · My trip | Watercolour | Portrait | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 07 · My trip | Watercolour | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 07 · My trip | Watercolour | Story | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 08 · Personal best so far | Field Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 08 · Personal best so far | Field Journal | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 08 · Personal best so far | Field Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 08 · Personal best so far | Poster | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 08 · Personal best so far | Poster | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 08 · Personal best so far | Poster | Story | 4 5 4 4 5 5 5 4 5 5 – | 90.21 |
| 08 · Personal best so far | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 08 · Personal best so far | Calendar | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 08 · Personal best so far | Calendar | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 08 · Personal best so far | Leafy Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 08 · Personal best so far | Leafy Journal | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 08 · Personal best so far | Leafy Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 08 · Personal best so far | Watercolour | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 08 · Personal best so far | Watercolour | Square | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 08 · Personal best so far | Watercolour | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 09 · My top five birds | Field Journal | Portrait | 4 4 5 4 5 5 4 4 4 5 – | 86.81 |
| 09 · My top five birds | Field Journal | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 09 · My top five birds | Field Journal | Story | 4 4 5 4 5 5 4 4 4 5 – | 86.81 |
| 09 · My top five birds | Poster | Portrait | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 09 · My top five birds | Poster | Square | 4 5 5 4 4 5 4 4 4 5 – | 88.51 |
| 09 · My top five birds | Poster | Story | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 09 · My top five birds | Calendar | Portrait | 4 5 5 4 4 5 5 4 4 5 – | 89.79 |
| 09 · My top five birds | Calendar | Square | 4 4 5 4 4 5 5 4 4 5 – | 86.38 |
| 09 · My top five birds | Calendar | Story | 4 4 5 4 5 5 5 4 4 5 – | 88.09 |
| 09 · My top five birds | Leafy Journal | Portrait | 4 4 5 4 5 5 4 4 4 5 – | 86.81 |
| 09 · My top five birds | Leafy Journal | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 09 · My top five birds | Leafy Journal | Story | 4 4 5 4 5 5 4 4 4 5 – | 86.81 |
| 09 · My top five birds | Watercolour | Portrait | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 09 · My top five birds | Watercolour | Square | 4 4 5 4 5 5 4 4 4 5 – | 86.81 |
| 09 · My top five birds | Watercolour | Story | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 10 · My time in the field | Field Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 10 · My time in the field | Field Journal | Square | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 10 · My time in the field | Field Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 10 · My time in the field | Poster | Portrait | 4 5 5 4 5 5 4 4 5 5 – | 91.49 |
| 10 · My time in the field | Poster | Square | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 10 · My time in the field | Poster | Story | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 10 · My time in the field | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 10 · My time in the field | Calendar | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 10 · My time in the field | Calendar | Story | 4 5 5 5 4 5 5 4 5 5 – | 93.19 |
| 10 · My time in the field | Leafy Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 10 · My time in the field | Leafy Journal | Square | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 10 · My time in the field | Leafy Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 10 · My time in the field | Watercolour | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 10 · My time in the field | Watercolour | Square | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 10 · My time in the field | Watercolour | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 11 · Calendar · daily grid | Field Journal | Portrait | – 4 5 – 4 5 5 4 5 5 – | 90.59 |
| 11 · Calendar · daily grid | Field Journal | Square | – 4 5 – 5 5 5 4 5 5 – | 92.94 |
| 11 · Calendar · daily grid | Field Journal | Story | – 4 5 – 4 5 5 4 5 5 – | 90.59 |
| 11 · Calendar · daily grid | Poster | Portrait | – 4 5 – 4 5 5 4 5 5 – | 90.59 |
| 11 · Calendar · daily grid | Poster | Square | – 4 4 – 4 5 5 4 5 5 – | 87.06 |
| 11 · Calendar · daily grid | Poster | Story | – 4 5 – 4 5 5 4 5 5 – | 90.59 |
| 11 · Calendar · daily grid | Calendar | Portrait | – 5 5 – 4 5 5 4 5 5 – | 95.29 |
| 11 · Calendar · daily grid | Calendar | Square | – 4 5 – 5 5 5 4 5 5 – | 92.94 |
| 11 · Calendar · daily grid | Calendar | Story | – 4 5 – 4 5 5 4 5 5 – | 90.59 |
| 11 · Calendar · daily grid | Leafy Journal | Portrait | – 4 5 4 4 5 5 4 5 5 – | 89.23 |
| 11 · Calendar · daily grid | Leafy Journal | Square | – 4 5 4 5 5 5 4 5 5 – | 91.28 |
| 11 · Calendar · daily grid | Leafy Journal | Story | – 4 5 4 4 5 5 4 5 5 – | 89.23 |
| 11 · Calendar · daily grid | Watercolour | Portrait | – 4 5 4 4 5 5 4 5 5 – | 89.23 |
| 11 · Calendar · daily grid | Watercolour | Square | – 4 4 4 4 5 5 4 5 5 – | 86.15 |
| 11 · Calendar · daily grid | Watercolour | Story | – 4 5 4 4 5 5 4 5 5 – | 89.23 |
| 12 · Regional standing · two ranks | Field Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 12 · Regional standing · two ranks | Field Journal | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 12 · Regional standing · two ranks | Field Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 12 · Regional standing · two ranks | Poster | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 12 · Regional standing · two ranks | Poster | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 12 · Regional standing · two ranks | Poster | Story | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 12 · Regional standing · two ranks | Calendar | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 12 · Regional standing · two ranks | Calendar | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 12 · Regional standing · two ranks | Calendar | Story | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 12 · Regional standing · two ranks | Leafy Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 12 · Regional standing · two ranks | Leafy Journal | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 12 · Regional standing · two ranks | Leafy Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 12 · Regional standing · two ranks | Watercolour | Portrait | 4 5 5 5 4 5 5 4 5 5 – | 93.19 |
| 12 · Regional standing · two ranks | Watercolour | Square | 4 4 5 4 5 5 5 4 5 5 – | 89.36 |
| 12 · Regional standing · two ranks | Watercolour | Story | 4 5 5 5 4 5 5 4 5 5 – | 93.19 |
| 13 · My photography year | Field Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 13 · My photography year | Field Journal | Square | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 13 · My photography year | Field Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 13 · My photography year | Poster | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 13 · My photography year | Poster | Square | 4 5 5 5 4 5 5 4 5 5 – | 93.19 |
| 13 · My photography year | Poster | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 13 · My photography year | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 13 · My photography year | Calendar | Square | 4 5 5 5 4 5 5 4 5 5 – | 93.19 |
| 13 · My photography year | Calendar | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 13 · My photography year | Leafy Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 13 · My photography year | Leafy Journal | Square | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 13 · My photography year | Leafy Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 13 · My photography year | Watercolour | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 13 · My photography year | Watercolour | Square | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 13 · My photography year | Watercolour | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 14 · My media collection | Field Journal | Portrait | – 5 5 – 5 5 4 4 5 5 – | 95.88 |
| 14 · My media collection | Field Journal | Square | – 5 5 – 5 5 4 4 5 5 – | 95.88 |
| 14 · My media collection | Field Journal | Story | – 5 4 – 5 5 4 4 5 5 – | 92.35 |
| 14 · My media collection | Poster | Portrait | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 14 · My media collection | Poster | Square | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 14 · My media collection | Poster | Story | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 14 · My media collection | Calendar | Portrait | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 14 · My media collection | Calendar | Square | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 14 · My media collection | Calendar | Story | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 14 · My media collection | Leafy Journal | Portrait | – 5 5 4 5 5 4 4 5 5 – | 93.85 |
| 14 · My media collection | Leafy Journal | Square | – 5 5 4 5 5 4 4 5 5 – | 93.85 |
| 14 · My media collection | Leafy Journal | Story | – 5 4 4 5 5 4 4 5 5 – | 90.77 |
| 14 · My media collection | Watercolour | Portrait | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 14 · My media collection | Watercolour | Square | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 14 · My media collection | Watercolour | Story | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 15 · My bird of the year | Field Journal | Portrait | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Field Journal | Square | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Field Journal | Story | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Poster | Portrait | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Poster | Square | 4 5 5 5 4 5 5 4 4 5 – | 91.91 |
| 15 · My bird of the year | Poster | Story | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Calendar | Portrait | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Calendar | Square | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Calendar | Story | 4 5 4 5 5 5 5 4 4 5 – | 91.06 |
| 15 · My bird of the year | Leafy Journal | Portrait | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Leafy Journal | Square | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Leafy Journal | Story | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Watercolour | Portrait | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Watercolour | Square | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 15 · My bird of the year | Watercolour | Story | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 16 · Calendar · month totals | Field Journal | Portrait | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 16 · Calendar · month totals | Field Journal | Square | – 5 5 – 4 5 5 4 5 5 – | 95.29 |
| 16 · Calendar · month totals | Field Journal | Story | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 16 · Calendar · month totals | Poster | Portrait | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 16 · Calendar · month totals | Poster | Square | – 5 5 – 4 5 5 4 5 5 – | 95.29 |
| 16 · Calendar · month totals | Poster | Story | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 16 · Calendar · month totals | Calendar | Portrait | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 16 · Calendar · month totals | Calendar | Square | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 16 · Calendar · month totals | Calendar | Story | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 16 · Calendar · month totals | Leafy Journal | Portrait | – 5 5 4 5 5 5 4 5 5 – | 95.38 |
| 16 · Calendar · month totals | Leafy Journal | Square | – 5 5 4 4 5 5 4 5 5 – | 93.33 |
| 16 · Calendar · month totals | Leafy Journal | Story | – 5 5 4 5 5 5 4 5 5 – | 95.38 |
| 16 · Calendar · month totals | Watercolour | Portrait | – 5 5 4 4 5 5 4 5 5 – | 93.33 |
| 16 · Calendar · month totals | Watercolour | Square | – 4 5 4 5 5 5 4 5 5 – | 91.28 |
| 16 · Calendar · month totals | Watercolour | Story | – 5 5 4 4 5 5 4 5 5 – | 93.33 |
| 17 · Double Century · known bird | Field Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Field Journal | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Field Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Poster | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Poster | Square | 4 5 5 5 4 5 5 4 5 5 – | 93.19 |
| 17 · Double Century · known bird | Poster | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Calendar | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Calendar | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Leafy Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Leafy Journal | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Leafy Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Watercolour | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Watercolour | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 17 · Double Century · known bird | Watercolour | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 18 · The 1,200 Club · date unknown | Field Journal | Portrait | – 5 5 – 5 5 4 4 5 5 – | 95.88 |
| 18 · The 1,200 Club · date unknown | Field Journal | Square | – 5 5 – 5 5 4 4 5 5 – | 95.88 |
| 18 · The 1,200 Club · date unknown | Field Journal | Story | – 5 4 – 5 5 4 4 5 5 – | 92.35 |
| 18 · The 1,200 Club · date unknown | Poster | Portrait | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 18 · The 1,200 Club · date unknown | Poster | Square | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 18 · The 1,200 Club · date unknown | Poster | Story | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 18 · The 1,200 Club · date unknown | Calendar | Portrait | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 18 · The 1,200 Club · date unknown | Calendar | Square | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 18 · The 1,200 Club · date unknown | Calendar | Story | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 18 · The 1,200 Club · date unknown | Leafy Journal | Portrait | – 5 5 4 5 5 4 4 5 5 – | 93.85 |
| 18 · The 1,200 Club · date unknown | Leafy Journal | Square | – 5 5 4 5 5 4 4 5 5 – | 93.85 |
| 18 · The 1,200 Club · date unknown | Leafy Journal | Story | – 5 4 4 5 5 4 4 5 5 – | 90.77 |
| 18 · The 1,200 Club · date unknown | Watercolour | Portrait | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 18 · The 1,200 Club · date unknown | Watercolour | Square | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 18 · The 1,200 Club · date unknown | Watercolour | Story | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 19 · Long name · no artwork | Field Journal | Portrait | – 5 5 – 5 4 4 4 4 5 – | 91.76 |
| 19 · Long name · no artwork | Field Journal | Square | – 5 5 – 4 4 4 4 4 5 – | 89.41 |
| 19 · Long name · no artwork | Field Journal | Story | – 5 5 – 4 4 4 4 4 5 – | 89.41 |
| 19 · Long name · no artwork | Poster | Portrait | – 4 5 – 4 4 5 4 4 5 – | 86.47 |
| 19 · Long name · no artwork | Poster | Square | – 4 5 – 4 4 5 4 4 5 – | 86.47 |
| 19 · Long name · no artwork | Poster | Story | – 5 5 – 4 4 5 4 4 5 – | 91.18 |
| 19 · Long name · no artwork | Calendar | Portrait | – 5 5 – 4 4 5 4 4 5 – | 91.18 |
| 19 · Long name · no artwork | Calendar | Square | – 5 5 – 4 4 5 4 4 5 – | 91.18 |
| 19 · Long name · no artwork | Calendar | Story | – 5 5 – 4 4 5 4 4 5 – | 91.18 |
| 19 · Long name · no artwork | Leafy Journal | Portrait | – 5 5 4 5 4 4 4 4 5 – | 90.26 |
| 19 · Long name · no artwork | Leafy Journal | Square | – 5 5 4 4 4 4 4 4 5 – | 88.21 |
| 19 · Long name · no artwork | Leafy Journal | Story | – 5 5 4 4 4 4 4 4 5 – | 88.21 |
| 19 · Long name · no artwork | Watercolour | Portrait | – 4 5 4 4 5 4 4 4 5 – | 86.15 |
| 19 · Long name · no artwork | Watercolour | Square | – 4 5 4 5 5 4 4 4 5 – | 88.21 |
| 19 · Long name · no artwork | Watercolour | Story | – 4 5 4 4 5 4 4 4 5 – | 86.15 |
| 20 · My patch | Field Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 20 · My patch | Field Journal | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 20 · My patch | Field Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 20 · My patch | Poster | Portrait | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 20 · My patch | Poster | Square | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 20 · My patch | Poster | Story | 4 5 4 4 5 5 4 4 5 5 – | 88.94 |
| 20 · My patch | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 20 · My patch | Calendar | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 20 · My patch | Calendar | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 20 · My patch | Leafy Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 20 · My patch | Leafy Journal | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 20 · My patch | Leafy Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 20 · My patch | Watercolour | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 20 · My patch | Watercolour | Square | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 20 · My patch | Watercolour | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 21 · A day to remember | Field Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 21 · A day to remember | Field Journal | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 21 · A day to remember | Field Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 21 · A day to remember | Poster | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 21 · A day to remember | Poster | Square | 4 5 5 5 4 5 5 4 5 5 – | 93.19 |
| 21 · A day to remember | Poster | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 21 · A day to remember | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 21 · A day to remember | Calendar | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 21 · A day to remember | Calendar | Story | 4 5 4 5 5 5 5 4 5 5 – | 92.34 |
| 21 · A day to remember | Leafy Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 21 · A day to remember | Leafy Journal | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 21 · A day to remember | Leafy Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 21 · A day to remember | Watercolour | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 21 · A day to remember | Watercolour | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 21 · A day to remember | Watercolour | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 22 · My biggest birding day | Field Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 22 · My biggest birding day | Field Journal | Square | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 22 · My biggest birding day | Field Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 22 · My biggest birding day | Poster | Portrait | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 22 · My biggest birding day | Poster | Square | 4 4 5 4 5 5 4 4 5 5 – | 88.09 |
| 22 · My biggest birding day | Poster | Story | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 22 · My biggest birding day | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 22 · My biggest birding day | Calendar | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 22 · My biggest birding day | Calendar | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 22 · My biggest birding day | Leafy Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 22 · My biggest birding day | Leafy Journal | Square | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 22 · My biggest birding day | Leafy Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 22 · My biggest birding day | Watercolour | Portrait | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 22 · My biggest birding day | Watercolour | Square | 4 4 5 4 5 5 4 4 5 5 – | 88.09 |
| 22 · My biggest birding day | Watercolour | Story | 4 5 5 5 4 5 4 4 5 5 – | 91.91 |
| 23 · Merlin recordings · six digits | Field Journal | Portrait | – 5 5 – 5 5 4 4 4 5 – | 94.12 |
| 23 · Merlin recordings · six digits | Field Journal | Square | – 5 5 – 4 5 4 4 4 5 – | 91.76 |
| 23 · Merlin recordings · six digits | Field Journal | Story | – 5 4 – 5 5 4 4 4 5 – | 90.59 |
| 23 · Merlin recordings · six digits | Poster | Portrait | – 5 5 – 5 5 5 4 4 5 – | 95.88 |
| 23 · Merlin recordings · six digits | Poster | Square | – 5 5 – 5 5 5 4 4 5 – | 95.88 |
| 23 · Merlin recordings · six digits | Poster | Story | – 5 5 – 4 5 5 4 4 5 – | 93.53 |
| 23 · Merlin recordings · six digits | Calendar | Portrait | – 5 5 – 5 5 5 4 4 5 – | 95.88 |
| 23 · Merlin recordings · six digits | Calendar | Square | – 5 5 – 5 5 5 4 4 5 – | 95.88 |
| 23 · Merlin recordings · six digits | Calendar | Story | – 5 5 – 4 5 5 4 4 5 – | 93.53 |
| 23 · Merlin recordings · six digits | Leafy Journal | Portrait | – 5 5 4 5 5 4 4 4 5 – | 92.31 |
| 23 · Merlin recordings · six digits | Leafy Journal | Square | – 5 5 4 4 5 4 4 4 5 – | 90.26 |
| 23 · Merlin recordings · six digits | Leafy Journal | Story | – 5 4 4 5 5 4 4 4 5 – | 89.23 |
| 23 · Merlin recordings · six digits | Watercolour | Portrait | – 5 5 5 5 5 4 4 4 5 – | 94.87 |
| 23 · Merlin recordings · six digits | Watercolour | Square | – 5 5 5 4 5 4 4 4 5 – | 92.82 |
| 23 · Merlin recordings · six digits | Watercolour | Story | – 5 4 5 5 5 4 4 4 5 – | 91.79 |
| 24 · One species · keepsake | Field Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Field Journal | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Field Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Poster | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 24 · One species · keepsake | Poster | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 24 · One species · keepsake | Poster | Story | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 24 · One species · keepsake | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Calendar | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Calendar | Story | 4 5 4 5 5 5 5 4 5 5 – | 92.34 |
| 24 · One species · keepsake | Leafy Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Leafy Journal | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Leafy Journal | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Watercolour | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Watercolour | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 24 · One species · keepsake | Watercolour | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 25 · Sightings List · cover | Field Journal | Portrait | 4 5 5 4 5 4 4 4 4 5 – | 88.51 |
| 25 · Sightings List · cover | Field Journal | Square | 4 5 5 4 5 4 4 4 4 5 – | 88.51 |
| 25 · Sightings List · cover | Field Journal | Story | 4 5 4 4 5 4 4 4 4 5 – | 85.96 |
| 25 · Sightings List · cover | Poster | Portrait | 4 5 5 4 5 4 4 4 4 5 – | 88.51 |
| 25 · Sightings List · cover | Poster | Square | 4 5 5 4 4 4 4 4 4 5 – | 86.81 |
| 25 · Sightings List · cover | Poster | Story | 4 5 4 4 5 4 4 4 4 5 – | 85.96 |
| 25 · Sightings List · cover | Calendar | Portrait | 4 5 5 4 5 4 5 4 4 5 – | 89.79 |
| 25 · Sightings List · cover | Calendar | Square | 4 5 5 4 5 4 5 4 4 5 – | 89.79 |
| 25 · Sightings List · cover | Calendar | Story | 4 5 4 4 5 4 5 4 4 5 – | 87.23 |
| 25 · Sightings List · cover | Leafy Journal | Portrait | 4 5 5 4 5 4 4 4 4 5 – | 88.51 |
| 25 · Sightings List · cover | Leafy Journal | Square | 4 5 5 4 5 4 4 4 4 5 – | 88.51 |
| 25 · Sightings List · cover | Leafy Journal | Story | 4 5 4 4 5 4 4 4 4 5 – | 85.96 |
| 25 · Sightings List · cover | Watercolour | Portrait | 4 5 5 4 5 5 4 4 4 5 – | 90.21 |
| 25 · Sightings List · cover | Watercolour | Square | 4 5 5 4 5 5 4 4 4 5 – | 90.21 |
| 25 · Sightings List · cover | Watercolour | Story | 4 5 5 4 5 5 4 4 4 5 – | 90.21 |
| 26 · Sightings List · gallery | Field Journal | Portrait | 4 5 5 5 5 5 4 4 4 5 – | 92.34 |
| 26 · Sightings List · gallery | Field Journal | Square | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 26 · Sightings List · gallery | Field Journal | Story | 4 5 5 5 5 5 4 4 4 5 – | 92.34 |
| 26 · Sightings List · gallery | Poster | Portrait | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 26 · Sightings List · gallery | Poster | Square | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 26 · Sightings List · gallery | Poster | Story | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 26 · Sightings List · gallery | Calendar | Portrait | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 26 · Sightings List · gallery | Calendar | Square | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 26 · Sightings List · gallery | Calendar | Story | 4 5 5 5 5 5 5 4 4 5 – | 93.62 |
| 26 · Sightings List · gallery | Leafy Journal | Portrait | 4 5 5 5 5 5 4 4 4 5 – | 92.34 |
| 26 · Sightings List · gallery | Leafy Journal | Square | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 26 · Sightings List · gallery | Leafy Journal | Story | 4 5 5 5 5 5 4 4 4 5 – | 92.34 |
| 26 · Sightings List · gallery | Watercolour | Portrait | 4 5 5 5 5 5 4 4 4 5 – | 92.34 |
| 26 · Sightings List · gallery | Watercolour | Square | 4 5 5 5 4 5 4 4 4 5 – | 90.64 |
| 26 · Sightings List · gallery | Watercolour | Story | 4 5 5 5 5 5 4 4 4 5 – | 92.34 |
| 27 · Sightings List · busiest date | Field Journal | Portrait | – 5 5 – 5 4 4 4 5 5 – | 93.53 |
| 27 · Sightings List · busiest date | Field Journal | Square | – 5 5 – 4 4 4 4 5 5 – | 91.18 |
| 27 · Sightings List · busiest date | Field Journal | Story | – 5 5 – 5 4 4 4 5 5 – | 93.53 |
| 27 · Sightings List · busiest date | Poster | Portrait | – 5 5 – 5 4 5 4 5 5 – | 95.29 |
| 27 · Sightings List · busiest date | Poster | Square | – 5 5 – 4 4 5 4 5 5 – | 92.94 |
| 27 · Sightings List · busiest date | Poster | Story | – 5 5 – 5 4 5 4 5 5 – | 95.29 |
| 27 · Sightings List · busiest date | Calendar | Portrait | – 5 5 – 4 4 5 4 5 5 – | 92.94 |
| 27 · Sightings List · busiest date | Calendar | Square | – 5 5 – 4 4 5 4 5 5 – | 92.94 |
| 27 · Sightings List · busiest date | Calendar | Story | – 5 5 – 5 4 5 4 5 5 – | 95.29 |
| 27 · Sightings List · busiest date | Leafy Journal | Portrait | – 5 5 4 5 4 4 4 5 5 – | 91.79 |
| 27 · Sightings List · busiest date | Leafy Journal | Square | – 5 5 4 4 4 4 4 5 5 – | 89.74 |
| 27 · Sightings List · busiest date | Leafy Journal | Story | – 5 5 4 5 4 4 4 5 5 – | 91.79 |
| 27 · Sightings List · busiest date | Watercolour | Portrait | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 27 · Sightings List · busiest date | Watercolour | Square | – 5 5 5 4 5 4 4 5 5 – | 94.36 |
| 27 · Sightings List · busiest date | Watercolour | Story | – 5 4 5 5 5 4 4 5 5 – | 93.33 |
| 28 · Sightings List · regions | Field Journal | Portrait | – 5 5 – 5 4 4 4 4 5 – | 91.76 |
| 28 · Sightings List · regions | Field Journal | Square | – 5 5 – 4 4 4 4 4 5 – | 89.41 |
| 28 · Sightings List · regions | Field Journal | Story | – 5 4 – 5 4 4 4 4 5 – | 88.24 |
| 28 · Sightings List · regions | Poster | Portrait | – 5 5 – 5 4 5 4 4 5 – | 93.53 |
| 28 · Sightings List · regions | Poster | Square | – 5 5 – 4 4 5 4 4 5 – | 91.18 |
| 28 · Sightings List · regions | Poster | Story | – 5 4 – 5 4 5 4 4 5 – | 90.00 |
| 28 · Sightings List · regions | Calendar | Portrait | – 5 5 – 5 4 5 4 4 5 – | 93.53 |
| 28 · Sightings List · regions | Calendar | Square | – 5 5 – 4 4 5 4 4 5 – | 91.18 |
| 28 · Sightings List · regions | Calendar | Story | – 5 4 – 5 4 5 4 4 5 – | 90.00 |
| 28 · Sightings List · regions | Leafy Journal | Portrait | – 5 5 4 5 4 4 4 4 5 – | 90.26 |
| 28 · Sightings List · regions | Leafy Journal | Square | – 5 5 4 4 4 4 4 4 5 – | 88.21 |
| 28 · Sightings List · regions | Leafy Journal | Story | – 5 4 4 5 4 4 4 4 5 – | 87.18 |
| 28 · Sightings List · regions | Watercolour | Portrait | – 5 5 5 5 5 4 4 4 5 – | 94.87 |
| 28 · Sightings List · regions | Watercolour | Square | – 5 5 5 5 5 4 4 4 5 – | 94.87 |
| 28 · Sightings List · regions | Watercolour | Story | – 5 5 5 5 5 4 4 4 5 – | 94.87 |
| 29 · Regional standing · month only | Field Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 29 · Regional standing · month only | Field Journal | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 29 · Regional standing · month only | Field Journal | Story | 4 5 4 5 5 5 5 4 5 5 – | 92.34 |
| 29 · Regional standing · month only | Poster | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 29 · Regional standing · month only | Poster | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 29 · Regional standing · month only | Poster | Story | 4 5 4 4 5 5 5 4 5 5 – | 90.21 |
| 29 · Regional standing · month only | Calendar | Portrait | 4 5 5 4 5 5 5 4 5 5 – | 92.77 |
| 29 · Regional standing · month only | Calendar | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 29 · Regional standing · month only | Calendar | Story | 4 5 4 4 5 5 5 4 5 5 – | 90.21 |
| 29 · Regional standing · month only | Leafy Journal | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 29 · Regional standing · month only | Leafy Journal | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 29 · Regional standing · month only | Leafy Journal | Story | 4 5 4 5 5 5 5 4 5 5 – | 92.34 |
| 29 · Regional standing · month only | Watercolour | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 29 · Regional standing · month only | Watercolour | Square | 4 5 5 4 4 5 5 4 5 5 – | 91.06 |
| 29 · Regional standing · month only | Watercolour | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 30 · Field time · distance only | Field Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 30 · Field time · distance only | Field Journal | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 30 · Field time · distance only | Field Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 30 · Field time · distance only | Poster | Portrait | 4 5 5 4 5 5 4 4 5 5 – | 91.49 |
| 30 · Field time · distance only | Poster | Square | 4 5 5 4 4 5 4 4 5 5 – | 89.79 |
| 30 · Field time · distance only | Poster | Story | 4 5 5 4 5 5 4 4 5 5 – | 91.49 |
| 30 · Field time · distance only | Calendar | Portrait | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 30 · Field time · distance only | Calendar | Square | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 30 · Field time · distance only | Calendar | Story | 4 5 5 5 5 5 5 4 5 5 – | 94.89 |
| 30 · Field time · distance only | Leafy Journal | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 30 · Field time · distance only | Leafy Journal | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 30 · Field time · distance only | Leafy Journal | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 30 · Field time · distance only | Watercolour | Portrait | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 30 · Field time · distance only | Watercolour | Square | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 30 · Field time · distance only | Watercolour | Story | 4 5 5 5 5 5 4 4 5 5 – | 93.62 |
| 31 · Field time · hours only | Field Journal | Portrait | – 5 5 – 5 5 4 4 5 5 – | 95.88 |
| 31 · Field time · hours only | Field Journal | Square | – 5 5 – 5 5 4 4 5 5 – | 95.88 |
| 31 · Field time · hours only | Field Journal | Story | – 5 4 – 5 5 4 4 5 5 – | 92.35 |
| 31 · Field time · hours only | Poster | Portrait | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 31 · Field time · hours only | Poster | Square | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 31 · Field time · hours only | Poster | Story | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 31 · Field time · hours only | Calendar | Portrait | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 31 · Field time · hours only | Calendar | Square | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 31 · Field time · hours only | Calendar | Story | – 5 5 – 5 5 5 4 5 5 – | 97.65 |
| 31 · Field time · hours only | Leafy Journal | Portrait | – 5 5 4 5 5 4 4 5 5 – | 93.85 |
| 31 · Field time · hours only | Leafy Journal | Square | – 5 5 4 5 5 4 4 5 5 – | 93.85 |
| 31 · Field time · hours only | Leafy Journal | Story | – 5 4 4 5 5 4 4 5 5 – | 90.77 |
| 31 · Field time · hours only | Watercolour | Portrait | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 31 · Field time · hours only | Watercolour | Square | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 31 · Field time · hours only | Watercolour | Story | – 5 5 5 5 5 4 4 5 5 – | 96.41 |
| 32 · Large totals · six-digit count | Field Journal | Portrait | 4 5 5 4 4 5 4 4 4 5 – | 88.51 |
| 32 · Large totals · six-digit count | Field Journal | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 32 · Large totals · six-digit count | Field Journal | Story | 4 5 5 4 4 5 4 4 4 5 – | 88.51 |
| 32 · Large totals · six-digit count | Poster | Portrait | 4 5 5 4 4 5 4 4 4 5 – | 88.51 |
| 32 · Large totals · six-digit count | Poster | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 32 · Large totals · six-digit count | Poster | Story | 4 5 5 4 4 5 4 4 4 5 – | 88.51 |
| 32 · Large totals · six-digit count | Calendar | Portrait | 4 4 5 4 4 5 5 4 4 5 – | 86.38 |
| 32 · Large totals · six-digit count | Calendar | Square | 4 5 4 4 5 5 5 4 4 5 – | 88.94 |
| 32 · Large totals · six-digit count | Calendar | Story | 4 4 5 4 4 5 5 4 4 5 – | 86.38 |
| 32 · Large totals · six-digit count | Leafy Journal | Portrait | 4 5 5 4 4 5 4 4 4 5 – | 88.51 |
| 32 · Large totals · six-digit count | Leafy Journal | Square | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 32 · Large totals · six-digit count | Leafy Journal | Story | 4 5 5 4 4 5 4 4 4 5 – | 88.51 |
| 32 · Large totals · six-digit count | Watercolour | Portrait | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
| 32 · Large totals · six-digit count | Watercolour | Square | 4 4 5 4 5 5 4 4 4 5 – | 86.81 |
| 32 · Large totals · six-digit count | Watercolour | Story | 4 4 5 4 4 5 4 4 4 5 – | 85.11 |
