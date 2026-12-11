# My Bird Year design rubric

Use this standard for every recap card, supporting web page and exported share asset. Judge each card individually, then review the deck together. Preserve the selected design's character and the existing palette. Intentional overlap is welcome when every number and word remains unambiguous.

Field Journal is the default style for a new journal. Respect each saved choice across all five styles, including Poster, Calendar, Leafy Journal and Watercolour.

## Scoring and acceptance

| Score | Meaning |
| --- | --- |
| 5 | Excellent: meets every acceptance criterion and adds distinctive, purposeful polish without compromising clarity. |
| 4 | Ready: clear, accurate and coherent; only minor optional refinement remains. |
| 3 | Needs revision: understandable, but a visible weakness affects the design. |
| 2 | Major repair: a substantial composition, accuracy or usability problem. |
| 1 | Broken: misleading, unreadable, incomplete or unusable. |

**Pass: at least 85/100, every applicable criterion at least 4, and every mandatory gate passed.** A high average cannot compensate for a failed card. The deck's release status follows its weakest card, not its average score.

Weighted score = `100 × sum(weight × score) / (5 × sum(applicable weights))`.

Mark a criterion N/A only when it genuinely does not apply, and record why. For example, pointer controls do not exist inside an exported PNG. Missing required artwork or an untested export is not N/A. Pending evidence keeps the review pending.

## Criteria matrix

| Criterion | Weight | Acceptance at 4/5 | Reject or revise examples |
| --- | ---: | --- | --- |
| Bird and feather accuracy | 16% | Identity, markings, bill, eyes, proportions, anatomy and pose match documented references. Regional, age and sex differences are handled accurately. Feathers match a documented species in the selected history. | Wrong species, invented markings, unsupported pose, malformed feet or an unrelated decorative feather. Unresolved biological uncertainty requires review. |
| Information hierarchy and legibility | 16% | The main statistic is immediately identifiable at phone size. Every digit, unit, name and essential date is readable. Artwork may overlap type only when the complete message remains clear. | Guessing a hidden digit; a bird covering the middle of the year; a unit detached from its number; tiny supporting labels. |
| Composition and spatial balance | 12% | Heading, statistic, artwork and footer form a deliberate reading order. Scale, alignment and negative space feel balanced. Bird direction and silhouette support the composition. | An image simply centred over the content; awkward tangencies; a feather creating an empty band and pushing all text down. |
| Artwork finish and integration | 10% | Recap birds have complete silhouettes and clean transparent edges. Bill, tail and visible feet stay intact. Detail and tonal contrast work with the solid background; colour remains faithful to the reference. | Square photo edges, waterline cutoffs, missing feet, halos, washed-out feathers, stretched bodies or floating fragments. |
| Typography | 8% | The chosen style uses a coherent type hierarchy, intentional wrapping, readable names, consistent weight and comfortable spacing. Numerals retain their shape. | Accidental font fallback, cramped names, isolated words, squeezed figures or labels drifting away from their rows. |
| Consistency across cards | 8% | Repeated roles share alignment, spacing, captions, image treatment and footer placement within each theme. Gallery rows have equivalent visual treatment. | Only one lifer has an image; inconsistent thumbnail scale; mismatched species captions; arbitrary changes to margins. |
| Colour and contrast | 6% | Existing brand colours retain clear foreground/background separation. Meaning is not communicated by colour alone. Text contrast passes the thresholds below. | Pale birds disappearing into a fill; faint text; unexplained colour changes; a colour-only selected state. |
| Responsive and social presentation | 8% | Mobile preview and actual Story, Portrait and Square exports preserve hierarchy, complete subjects, readable labels and usable app links. Essential content survives the intended social placement. | A square export clipping a tail; unreadable type after scaling; composer overlays hiding the statistic or QR; horizontal page overflow. |
| Storytelling and concise copy | 6% | Each card delivers one clear takeaway. Units, period and comparison scope are understandable. The sequence varies its composition while remaining a coherent personal story. | Repeated explanations, decorative filler, unexplained rankings or rarity claims, repetitive cards with no new insight. |
| Brand and return path | 4% | A recognisable, restrained My Bird Year signature accompanies the recap. A legible app invitation and tested QR/link lead to the working website without competing with the main statistic. | Repository links presented as the app; a QR with the wrong destination; an unconfigured domain; branding dominating the result. |
| Interaction and accessibility | 6% | App controls are discoverable, labelled and usable by touch and keyboard. Focus is visible, motion preferences are respected, and essential canvas content has an accessible text equivalent. | Hover-only actions, tiny crowded controls, lost keyboard focus, inaccessible statistics or a share action with no understandable outcome. |

Weights total 100%. These are project quality targets; the visual score does not replace data validation or functional testing.

For text, use at least 4.5:1 contrast, or 3:1 for qualifying large text, including text rendered into images. Assess size at the intended viewing scale. [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

Prefer at least 44 × 44 CSS pixels for primary touch controls. This is our usability target. WCAG 2.2 AA's minimum target criterion uses 24 × 24 CSS pixels with defined spacing and other exceptions. [W3C target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

## Mandatory gates

A page cannot pass while any of these remains unresolved:

1. A main digit, unit, species name, essential label or primary action is unreadable or ambiguous.
2. A recap subject has an accidental rectangular crop, missing visible anatomy, masking defect or unsupported biological feature.
3. A gallery inconsistently gives equivalent rows different image treatment. If art is unavailable, use the established consistent fallback across that gallery.
4. An intended format clips essential content, obscures controls or makes the app return path unusable.
5. The shared QR/link fails, opens a repository, or points to an unavailable destination.
6. A displayed statistic, ranking, rarity label or bird identity misrepresents the underlying evidence. Missing provenance or image rights evidence also blocks release.
7. A core app action cannot be completed by its intended input method, or essential information lacks an accessible equivalent.

Original photographs in reference galleries retain their natural framing. Their crop is judged for usefulness as a reference; it does not permit an incomplete photographic cutout to be used as a whole-bird recap illustration.

## Checks by page type

| Page or card | Specific acceptance check |
| --- | --- |
| Cover | Year and personal summary remain readable; the bird creates depth while preserving the year. |
| Checklist, species, days and time totals | Figure leads, unit stays attached, and artwork frames the statistic. Six-digit figures still fit. |
| Top bird and ranked lists | Rank, species and value scan in a consistent order. Images, names and counts align. |
| Lifers and rarity | Every displayed row receives equivalent treatment. Bird identities match their labels; rarity scope and any uncertainty remain understandable. |
| Feather cards | The feather participates in the composition without displacing the main information into a separate lower section. |
| Months and places | Chart marks, labels and values align. Ties and long names wrap deliberately; decorative captions do not drift into unrelated columns. |
| Closing card | Closing message and app invitation remain readable. The bird supports the ending and does not obscure either. |
| Viewer and sharing | Navigation, progress, theme choice and save/share actions are clear on touch and keyboard. Exported files match the selected format and content. |
| Import, contribution and credits pages | One clear primary action, concise status and error text, readable provenance on demand, and consistent design tokens. |

## Review procedure and evidence

1. Record page/card ID, build, dataset, period, style, format, viewport, reviewer and date. Keep personal data out of public evidence.
2. Inspect native exports and phone-size views, plus the live interface on narrow mobile and desktop. Review each of the five themes separately for a coherent layout.
3. Put the approved reference or previous capture beside the new implementation at the same viewport, scale and state. Inspect image edges, small labels, numeral strokes and anatomy in focused views.
4. Exercise long names, large counts, ties, sparse data and unavailable artwork. Review every generated card across Story 1080 × 1920, Portrait 1080 × 1350 and Square 1080 × 1080. Check interface zoom and wrapping separately from raster export scaling.
5. Open the actual saved images/video and verify links/QRs. Physical-phone and social-composer checks require physical-device evidence; desktop emulation alone does not complete them. Recheck those placements after material changes to composition, footer or export behaviour.
6. Record one score and a short evidence note per criterion, plus mandatory-gate results. Give every issue a specific fix. Recapture changed states before passing them, then review the full sequence for consistency and rhythm.

Automated collision, glyph-visibility, bounds, accessibility and QR checks support this review. Passing them does not establish anatomical accuracy, balanced composition or visual quality by itself. Reference-based review must not be presented as independent ornithological certification.

Review record:

| Page / style / format | Criterion scores | Weighted total | Gate result | Evidence and required fix | Decision |
| --- | --- | ---: | --- | --- | --- |
| To be reviewed | Pending | — | Pending | Capture and review required | Pending |

Decisions are **Pass**, **Revise** or **Pending evidence**. Do not assign a passing score from code inspection or an uncaptured state.
