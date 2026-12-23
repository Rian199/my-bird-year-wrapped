# Importing your bird records

## Get your sightings from eBird or Merlin

Both apps use the same Cornell Lab account. If you only use Merlin, sign in to eBird with that account to download the birds you saved to your Life List.

1. Open [https://ebird.org/downloadMyData](https://ebird.org/downloadMyData) in a browser. Sign in with the Cornell Lab account you use for eBird or Merlin. You can also find **Download My Data** in **My eBird**, under **Manage** on a phone.
2. Under **My eBird Observations**, choose **Request My Observations**. If you see a sample dataset or a research application, return to the address above.
3. Check your email on the same device. Search for “eBird” and check Junk or Spam. Follow the download link in the email and save the file. You can leave the ZIP closed.
4. Return to My Bird Year and select **Choose my sightings file**. Look in Downloads for `MyEBirdData.zip`. If your device opened the ZIP, choose `MyEBirdData.csv` inside the folder. On iPhone or iPad, look in Files → Browse → iCloud Drive → Downloads. On Android use Files or My Files. On Windows use File Explorer and on Mac use Finder.
5. Your journal opens automatically. Choose **View my recap** to read the recap or **View import details** for totals across all years, duplicates and exclusions. To reopen a guest journal later, choose **Keep on this device** on your own device. Otherwise the journal lasts for this session.

Changes to or removals of existing checklists require a replacement choice. A private account upload requires explicit permission. A supported Sightings List opens separately without replacing the journal.

The **Download** button on a filtered Sightings List exports a subset. A species list can prove which names it contains. Checklist frequency, effort and the first time you recorded each species need your observation history. [Request your personal export](https://ebird.org/downloadMyData) · [Cornell’s guide to My eBird](https://support.ebird.org/en/support/solutions/articles/48000794682-my-ebird)

Merlin puts the birds you explicitly save into your Cornell account. A Sound ID Session may suggest several birds. Saving the recording and saving a bird to your Life List are separate actions. [Saving Merlin observations](https://support.ebird.org/en/support/solutions/articles/48001144489-saving-birds-identified-with-merlin) · [Merlin Sound ID](https://support.ebird.org/en/support/solutions/articles/48001185783-sound-id)

## What the observation file contains

Current eBird personal exports can omit empty breeding codes, observation details, checklist comments and media references at the end of a row. Import the ZIP as downloaded.

The public reference file has these 23 headers. The order below follows the file. Optional fields can be empty. [Reference observation CSV](https://raw.githubusercontent.com/dtgibson/snowraven/main/website/demo/snowraven-demo-ebird-backup.csv)

| Fields | Meaning for a recap |
| --- | --- |
| Submission ID, Common Name, Scientific Name, Taxonomic Order, Count | Each species entry belongs to a checklist. A numeric count records individuals. An `X` records presence with an unknown number. |
| State/Province, County, Location ID, Location, Latitude, Longitude | A location ID distinguishes patches with similar names. Names and coordinates may identify a home or a sensitive site. |
| Date, Time | The observation’s local calendar date and optional clock time. The reference includes values such as `11:15 AM`. |
| Protocol, Duration (Min), All Obs Reported, Distance Traveled (km), Area Covered (ha), Number of Observers | These describe the whole checklist. Add effort once per submission. “All Obs Reported” is the observer’s completeness declaration. |
| Breeding Code, Observation Details, Checklist Comments, ML Catalog Numbers | Notes can include personal information. The reference separates multiple numeric media IDs in the same field with spaces. |

**Species and lifers.** A first-recorded date refers to your imported history. Cornell’s official life list can differ because eBird uses taxonomic and regional exotic-status rules. The reference file has no regional escapee or review-status field. Cornell also uses 1 January 1900 to represent undated or multi-date records. Such a record belongs to life history but cannot establish which year a bird was added. [Exotic species rules](https://support.ebird.org/en/support/solutions/articles/48001218430) · [List-building checklists](https://support.ebird.org/en/support/solutions/articles/48000804866) · [Unknown dates](https://support.ebird.org/en/support/solutions/articles/48000795278)

**Encounter rate.** Use the number of eligible complete checklists reporting the species divided by all eligible complete checklists in the same period. A species reported only on an incomplete list can still count towards that period’s species total. [Complete checklists](https://support.ebird.org/en/support/solutions/articles/48000967748-birding-as-your-primary-purpose-and-complete-checklists)

## Add Macaulay Library media

Open your media gallery in eBird or **My Media** in Macaulay Library Search. Choose the spreadsheet export. If you filter the gallery, your file covers that selection. Multiple exports can overlap. Use the ML catalog number to identify the same asset across files. [Cornell’s media search guide](https://support.ebird.org/en/support/solutions/articles/48001064534)

The reference spreadsheet has 46 fields. The useful identifiers are **ML Catalog Number**, **eBird Checklist ID**, **Scientific Name** and **eBird Species Code**. **Format** distinguishes photo, audio and video. **Date**, **Year**, **Month** and **Day** describe the observation. **Taxon Category** and **Parent Species** may be empty. The survey also includes fields such as **Background Species**, **Caption**, **Recordist**, **Latitude**, **Longitude**, **Age/Sex**, equipment and ratings. An audio asset documents an upload. The reference spreadsheet has no recording-duration or Sound ID detection column. [Reference media CSV](https://raw.githubusercontent.com/dtgibson/snowraven/main/website/demo/snowraven-demo-ml-export.csv) · [Cornell’s media FAQ](https://support.ebird.org/en/support/solutions/articles/48000960529)

## Add Merlin recordings

In Merlin, open **Sound ID Sessions**, select a saved recording and use **Share** to save its WAV file. WAV audio provides a measurable duration. If its recording date is unavailable, assign the year from your own records. Computer modification dates can change when a file is copied. Recording totals cover the files you import. A species-level “most heard” ranking would require verified detection records. [Cornell’s Sound ID guide](https://support.ebird.org/en/support/solutions/articles/48001185783-sound-id) · [How Merlin stores and shares WAVs](https://support.ebird.org/en/support/solutions/articles/48000825713)

## QA data

The demo and regression records are synthetic. They can be redistributed with the project. Rebuild them with `python3 tests/fixtures/generate.py`. The generator uses only the Python standard library and runs without a network connection.

- `public/demo/MyEBirdData.csv` and `public/demo/Macaulay.csv` contain a fictional 2025–26 journal from south-west Western Australia. The species are real. The observations, media entries, places and IDs are invented. The 2026 recap has 218 species, 149 checklists, 111 birding days and 42 first records.
- The smaller three-year Perth journal remains in `tests/fixtures/perth/` for parser and rendering regression tests.
- `tests/fixtures/mixed.csv` includes a UTF-8 BOM, CRLF, a duplicate observation, a quoted comma, embedded quotes and newline, two outings on one day, presence-only counts, missing effort, multiple media IDs and an older entry at the end. `MyEBirdData.zip` wraps the same CSV.
- `replacement.csv` removes an outing and corrects a count. `media.csv` and `media-overlap.csv` test deduplication across supplemental imports. `partial-life-list.csv` should elicit instructions for obtaining the full export.
- `sample.wav` contains 12,000 frames of unsigned 8-bit mono silence at 8,000 Hz. Its duration is 1.5 seconds. Its header has no recording date.
- `expected.json` contains independently counted results, including per-year expectations for the Perth fixture. The small journal’s 2026 effort is 45 + 30 + 20 = 95 minutes. Its fourth outing has unknown duration. Two records of the Splendid Fairywren represent one complete and one incomplete checklist.
- Cornell’s support pages establish product behavior. The reference CSVs establish the observed schemas. Fresh, consented Merlin-only and mixed-account exports remain a separate compatibility check. Never commit personal exports or recordings as test fixtures.

## Data rights

The public demo uses a fictional journal. Personal imports come from files the birder supplies. The app does not query Cornell’s API or redistribute an eBird bulk dataset. The open-source license covers the app code. Cornell publishes separate rules for its data and requires written permission for commercial use of eBird data. The published terms do not explicitly settle every use of a birder’s own export by an independent service. Confirm the intended use with Cornell before commercial operation. [eBird data terms](https://www.birds.cornell.edu/home/ebird-data-access-terms-of-use/) · [eBird API terms](https://www.birds.cornell.edu/home/ebird-api-terms-of-use/)

## Distance and walking

The distance card adds positive kilometre values once per submission in the chosen period and places. The [eBird travelling protocol](https://support.ebird.org/en/support/solutions/articles/48000950859) allows several modes of travel. The card starts at **km travelled**. Under **Distance travelled or walked?**, choose all travel, confirm you walked every route, or tick just the walks. **Add distance card** includes that total in your recap. **View distance card** returns to it. Clearing the selection restores total travel. The selection is temporary and scoped to this recap. Shared cards contain the total and route count only.

## My standout finds

The recap automatically ranks up to three imported species by how often independent surveys recorded them. A lower percentage means fewer of those surveys recorded the species. Changing the period or trip changes the eligible species and locations. Ties sort alphabetically and extra ties at the cutoff are noted. The comparison panel lists every eligible species, its rate where available, and the number matched.

For checklists with coordinates, the app pools surveyed 5° squares in which both the observer and the historical reference recorded each species. Each square contributes its checklist effort once per species. The global dataset is based on complete eBird checklists from 2010 to May 2019. Where local comparison is unavailable, Australian-only imports use the Australian range study if it covers any eligible species. Other imports use the worldwide surveyed squares occupied by each species. Each ranking uses one basis throughout. Missing and zero rates remain unranked. Coverage, season, habitat, survey effort and changes since the study period all affect interpretation. All matching takes place on the device. [Source credits and adaptations](../public/licenses/encounter-data.txt)

An optional full-year state or province eBird Bar Chart overrides the automatic comparison when it matches observations in the selected period. The app weights all 48 weekly reporting frequencies by sample size and requires at least 1,000 reference checklists. The sample uses the Australian range study because the fictional sites have no coordinates. A missing picture still leaves the species in its ranked position. Personal transparent cutouts are used only in local exports. [eBird’s bar chart guide](https://support.ebird.org/en/support/solutions/articles/48001255130-ebird-bar-charts-and-graphs)

The export guide includes a user-supplied crop of the genuine eBird Download My Data screen (Cornell Lab of Ornithology) and phone and desktop views of a synthetic My Bird Year import. The public crops contain no account details.
