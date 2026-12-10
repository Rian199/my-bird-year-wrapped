# Country bird packs

Each of the 20 country ZIPs contains eight photographs of native species, including regular seasonal visitors where relevant. The set covers 74 distinct species across 160 country entries. Photographs retain their natural backgrounds. Each archive also contains eight complete transparent AI illustrations with separate provenance. All 74 selected species are covered; the download page shows eight photographs and eight illustrations for every country.

## Country selection

The priority list uses the user counts in the research workbook accompanying Kozak et al. (2026), covering the entire period through February 2025. It measures contributors who recorded birds in a country. Visiting contributors can appear in several countries. It is a dated participation snapshot.

[Study](https://doi.org/10.1002/ece3.73461) · [Research workbook](https://github.com/Olene/CitSci-in-World/blob/main/CitSci_TOP5_Fig.4_Fig.5.xlsx)

The source worksheet is `CS data_eBird`. Sort column C, `Number od users on eBird`, in descending order after removing the `SUM` aggregate row. The manifest records the original workbook SHA-256.

| Rank | Country | Contributors |
| --- | --- | --- |
| 1 | United States | 733,700 |
| 2 | Canada | 118,700 |
| 3 | India | 54,035 |
| 4 | United Kingdom | 39,393 |
| 5 | Mexico | 36,426 |
| 6 | Costa Rica | 34,610 |
| 7 | Australia | 30,071 |
| 8 | Spain | 27,845 |
| 9 | Colombia | 27,507 |
| 10 | France | 18,888 |
| 11 | Ecuador | 17,218 |
| 12 | Germany | 17,177 |
| 13 | Brazil | 16,821 |
| 14 | Chile | 15,903 |
| 15 | Argentina | 15,148 |
| 16 | Italy | 14,129 |
| 17 | Peru | 13,883 |
| 18 | Panama | 13,814 |
| 19 | New Zealand | 12,890 |
| 20 | Portugal | 11,938 |

## Bird and photograph selection

Country membership is curated for native range. Common introduced populations, such as Eurasian Blackbird in New Zealand and Rose-ringed Parakeet in the United Kingdom, are excluded from those packs. A country pack covers eight selected species.

Each selected photograph is checked visually for a visible bird; a research-grade observation can contain ancillary nest photographs, which do not qualify as bird portraits. The source is a research-grade iNaturalist observation with a CC0 photo licence. The verification retrieves the selected photograph and its observation together, checks the licence and source identification, and hashes the original download. The packaged WebP preserves the image aspect ratio, removes metadata and uses up to 2048 pixels on the long edge. Every source has a long edge of at least 1600 pixels.

The photo manifest records the original photograph, observation, scientific name, photographer, source dimensions, hashes, range page and available native-country checklist records. Native-country checklist tags are supporting evidence with incomplete geographic coverage. Country membership also uses manual range curation. The app continues to choose recap artwork from imported species.

AI illustrations are complete birds with transparent margins, reviewed against the documented species references. The illustration catalogue records the exact prompts, scientific identity, reference URLs, review date, alpha bounds and file hash. These are illustrations, not photographs of a birder's observation. All selected species now have an illustration, so none of the current country packs needs a legacy photographic cutout. The original source photograph remains in the pack. Review is reference-based visual checking, not independent specialist certification.

## Build and distribution

`npm run build` runs `scripts/packs.mjs` before creating the source archive and website. The script creates `public/packs/{country-code}.zip` from the checked-in photographs and manifests. No external download occurs during builds. The generated ZIPs stay out of Git. The public source archive includes the shared photographs and script needed to reproduce the packs.

Each archive has `README.txt`, `manifest.json`, eight WebP photographs in `photographs/` and eight PNG illustrations in `illustrations/`. The manifest distinguishes photographs, illustrations and the supported legacy cutout kind; no legacy cutouts are needed in the current twenty packs. Illustration file hashes are verified during the pack build. The website lists the twenty downloads under **Bird art packs**.

[Photo manifest](../packages/core/country-photos.json) · [Country manifest](../packages/core/country-packs.json) · [CC0 dedication](https://creativecommons.org/publicdomain/zero/1.0/)
