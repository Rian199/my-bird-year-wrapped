# Offline species lookup

`resolveTaxon(scientificName, commonName?)` resolves a row against eBird/Clements v2026. It runs in the browser and the import worker with no account, API key, or network access. `taxonomyVersion` identifies the edition for an import manifest.

The lookup has 18,631 entries and 11,201 species. The species key is the Avibase taxon **concept** ID. A subspecies, intergrade or form with an explicit parent species returns the parent's key and display names. The original category remains in `sourceCategory`. Names are matched against the scientific name in the export. If that field is empty, an unambiguous English common name can supply the match. A nonempty, unmatched scientific name receives `unresolved`; the user can re-export their data after a taxonomic update. [eBird/Clements v2026](https://www.birds.cornell.edu/clementschecklist/introduction/updateindex/october-2025/2026-citation-checklist-downloads/)

The status `excluded` covers domestic types, interspecific hybrids, broader identifications, species pairs and forms without a recognized species parent. An undescribed **within-species** form with an explicit parent counts for that parent. Intergrades between subspecies also count for the published parent. For example, wild Mallard contributes to a list and Mallard (Domestic type) does not. The domestic entry has a parent in the source table, so checking the category is essential. [Cornell taxonomy definitions](https://support.ebird.org/en/support/solutions/articles/48000837816-the-ebird-taxonomy) · [auk field definitions](https://cornelllabofornithology.github.io/auk/reference/ebird_taxonomy.html)

Species totals and lifers describe the imported records. Region-specific escapee designations can affect official eBird totals and cannot be inferred from a scientific name. Fresh taxonomy can also split or lump taxa. Preserve the import's taxonomy edition and use the full import history for first sightings. [Cornell exotic species policy](https://support.ebird.org/en/support/solutions/articles/48001218430-exotic-and-introduced-species-in-ebird)

## Source and license

The adapted `lookup.json` is distributed under **GPL-3.0-only**, the license of the source package published by the Cornell Lab of Ornithology. The package authors are Matthew Strimas-Mackey, Eliot Miller and Wesley Hochachka. My Bird Year Wrapped selected names, categories and species concept IDs and converted the data to JSON on 10 December 2026. Source and license accompany the lookup in this directory. [Upstream license declaration](https://github.com/CornellLabofOrnithology/auk/blob/b9677ff196bf785a7efe16411d376221feb6f743/DESCRIPTION) · [Full license](COPYING-auk) · [Pinned CSV](https://github.com/CornellLabofOrnithology/auk/blob/b9677ff196bf785a7efe16411d376221feb6f743/data-raw/ebird-taxonomy.csv)

Clements, J. F., P. C. Rasmussen, T. S. Schulenberg, M. J. Iliff, J. A. Gerbracht, D. Lepage, A. Spencer, S. M. Billerman, B. L. Sullivan, M. Smith and C. L. Wood. 2026. The eBird/Clements checklist of Birds of the World, v2026. [Cornell checklist downloads](https://www.birds.cornell.edu/clementschecklist/download/)

## Reproduce and update

Run these commands from the repository root. The generator requires Python 3 and the tests require Node 24 or the project's TypeScript test runner.

```sh
python3 packages/taxonomy/refresh.py --check
node --test packages/taxonomy/taxonomy.test.ts
```

To regenerate, omit `--check`. An existing source CSV can be passed with `--input /path/to/ebird-taxonomy.csv`. The default input is the included unmodified upstream CSV in `auk-source.csv.gz`. With `--fetch`, the generator retrieves the pinned upstream revision. All modes verify the pinned SHA-256. No network request occurs during application builds.

For an annual update, inspect Cornell's published species total, category changes and the corresponding revision of the Lab's auk package. Update `COMMIT`, `SHA256` and `VERSION` in the generator, replace the compressed source with the verified CSV, regenerate the lookup, then review the species count, changed parent mappings, fixtures and citation. A cross-edition split or lump requires rebuilding the dataset from its source names. [Annual update notes](https://www.birds.cornell.edu/clementschecklist/introduction/updateindex/october-2026/)
