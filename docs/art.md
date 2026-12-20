# Artwork

## Recap illustrations

The recap combines AI-generated bird illustrations with public-domain feather photographs. The [illustration catalogue](../packages/core/illustrations.json) records each generated asset's scientific name, prompts, reference links, review date and SHA-256. Optional review notes preserve age, form or source-annotation corrections without rewriting the actual generation prompts. Generated birds are labelled as illustrations in the canvas description and artwork credits. They are not photographs of an observation, nor identification evidence.

The December 2026 design repair replaces cropped or incomplete subjects with whole birds, including feet, tail and bill. The review compared the species' head, bill, iris, plumage and anatomy with the linked references. Complete silhouettes sit within transparent margins; the renderer fits each silhouette without cutting it to a rectangular image slot. Feathers sit beside the figure and its units, clear of the numeral strokes. Each gallery uses one aligned image column, or a consistent text list when artwork is unavailable.

The project dedicates its generated illustrations under CC0 to the extent it holds rights in them. Reference photographs remain governed by their recorded licences; field-guide reference pages are linked for factual species information, not redistributed as project photographs. The illustration review does not replace a specialist ornithological review. Community photographs are invited through the app's contribution page.

## Recap photography and feathers

The photographic gallery contains images from research-grade iNaturalist observations. Each catalogue entry records the matched scientific name, original photo, observation, licence, source dimensions and SHA-256. Its transparent WebP cutouts isolate pixels from the original photograph. Generated assets take priority for species covered by the illustration catalogue. A photographic cutout marked `recapReady: false` is excluded from recap selection and downloads while its replacement is reviewed. Its source record remains available for provenance. [Bird photo catalogue](../packages/core/photos.json) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)

Feather photographs have a separate catalogue. The iNaturalist records are identified to species and annotated as feather evidence. A feather card requires a match to a species in the selected records. The photograph depicts a reference feather from that species. [Feather catalogue](../packages/core/feathers.json)

The closing film uses the generated Galah; the link preview uses the generated Australian Raven. Their type remains legible and each bird includes its full body and feet. Both include a QR code opening the app. To regenerate these assets, serve the production preview and run `APP_PREVIEW_URL=http://127.0.0.1:4173 node scripts/brand-art.mjs` with Playwright Chromium and FFmpeg available. The calendar thumbnail uses synthetic data. The locally hosted fonts are DM Sans, Barlow Condensed, Instrument Serif and Fraunces under their respective SIL Open Font Licences.

Leafy Journal and Watercolour use original AI-generated eucalyptus sprays, a fern frond and a cold-pressed paper wash. The reference sheets informed the colour and paint technique. The four WebP files in `public/art/botanical` are decorative layers. Both styles draw birds and feathers from the same species-linked catalogue as Field Journal.

Only CC0 photographs and documented public-domain photographs are accepted for the bird and feather galleries. Project-created edits to those photographs, the calendar thumbnail and the two poster compositions are also dedicated under CC0 to the extent the project holds rights in them. The code, bundled fonts and taxonomy retain their separately stated licences. [CC0 dedication](https://creativecommons.org/publicdomain/zero/1.0/)

The bird cutouts receive individual tonal corrections. The strongest correction is on the Australian Raven, where shaded feathers in the source had a raised blue cast. Gentler luminance curves protect white plumage and leave natural colours visible. These edits preserve the alpha mask and the positions of the eyes, beak, feet and feather boundaries.

## Country bird packs

Twenty country packs contain eight native species each, selected from 74 CC0 source photographs. Each includes its eight photographs and eight complete transparent AI illustrations; all 74 selected species are covered. The manifest records each asset kind separately. The original photographs and illustrations can use different reference observations; generated artwork has its own linked species references. The page shows both asset counts, with photo and illustration provenance kept separate. [Country selection and photo records](country-packs.md)

## Nine-style picker

The picker uses 256-pixel crops of the actual fictional recap cover. Rebuild them after a layout change by serving the production build, running `APP_PREVIEW_URL=http://127.0.0.1:4173 node scripts/style-previews.mjs`, then rebuilding the app. No uploads or journal information are used for these previews.

Air Mail and Instant Print use generated paper and landscape textures. In the Wild uses a generated woodland backdrop. The generated fairywren scene is limited to the fictional sample cover and its previews. Real journals use catalogue artwork, a text layout or the birder’s chosen local picture. Public links never include the local image. See the bundled licences in `public/licenses` for Archivo Black, Caveat, DM Serif Display and Special Elite.

## Supplementary species artwork

When neither a selected personal picture nor existing recap artwork is available, the journal uses [Bird Album / huashu-bird-sticker by Huashu](https://github.com/alchaincyf/huashu-bird-sticker) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). These AI illustrations are resized and re-encoded. They are not identification evidence. The source data uses [AviList v2026](https://doi.org/10.2173/avilist.v2026). See [credits](../public/art/credits.txt) for the version and licences.

The first build uses Node 24, tar and network access to fetch the pinned archive once (about 700 MB). The script confirms a unique Avibase ID, exact scientific name, unambiguous app label, source quality flag and permitted licence before creating the same-origin WebPs. No journal data goes to Bird Album. Browsers load individual pictures as needed. To build offline with an extracted release, first run `node scripts/bird-album.mjs /path/to/release`. The checked-in registry must agree with the extracted files. When updating the revision or taxonomy, review any differences after running that command with `--index`, then rebuild the images.
