# Product Design review

**Final result: passed**

The selected Poster overview and revised recap viewer were compared with Brave renders of the production export at 1440 × 1024 CSS pixels, device scale 1. Both source mockups measured 1487 × 1058. The comparison sheets scale each complete frame proportionally to a common width. The poster view uses the synthetic 2026 journal. The viewer is on the Australian Raven card, in Poster and Story format. The source illustration has nine progress segments and the example journal produces eleven eligible cards. The printed output uses the exact 9:16 ratio.

| Screen | Source mock basename | Render or comparison |
| --- | --- | --- |
| Overview | exec-f0112921-ac0b-4d82-861a-e4b05267c9be.png | [Overview comparison](docs/qa/overview-comparison.jpg) |
| Recaps | exec-d7daede3-180c-46c8-8747-a58573939ff8.png | [Recap comparison](docs/qa/recap-comparison.jpg) |
| Phone | Responsive adaptation of the viewer | [390 × 844 render](docs/qa/mobile.png) |

## Findings and corrections

- In the first overview comparison the poster numerals occupied too little space, the statistics were undersized and the recap action lacked its intended prominence. The production styles now scale the two rows of year digits against the poster, give the species totals a wider typeface, and enlarge the action. The post-fix overview shows the stacked year behind the bird and the main action aligned to the totals column.
- The first story render briefly presented the previous card while the next illustration decoded. The export button now depends on the selected render completing. The browser suite waits for the card identity on the actual raster and reads the headers of the downloaded PNGs. The post-fix recap comparison shows the raven over its correct count alongside the style and format controls.
- The story image and controls were undersized on desktop. The desktop image now fills up to 82% of the viewport height, with a larger numeral, species name and theme selectors. On mobile the selector comes before the story and the export controls follow the viewer. The app maintains a 390-pixel-wide document at that viewport. Arrow keys, buttons and horizontal touch gestures navigate the story.

The overview includes the journal source, import control and year selector. Its figures reflect the demo data. Poster, Field Journal and Calendar were exercised in the production app. Automated mobile accessibility checks covered the viewport in reduced-motion mode. The checks cover the tested states and do not establish whole-site WCAG conformance.
