# Release checks, 10 December 2026

| Area | Observed result |
| --- | --- |
| Import accuracy | The core and database suites passed using synthetic ledgers with independently calculated totals. Long UTF-8 CSV fields, embedded CRLF and edited, reordered, added and removed checklists have regression coverage. |
| Personal eBird export | Imported a consented, unedited eBird ZIP in guest mode. Reconciled species, checklist frequency, active days and recorded minutes against independent CSV counts. Verified a story deck with place names disabled. The regression test uses invented records. |
| Sightings List CSV | Checked the original list privately against an independent CSV reader. The recap matched eBird countability, distinct species, listed dates and regional totals. The five-card Story ZIP and H.264 video passed local export checks. |
| Merlin WAV | Three contributor-identified Merlin recordings in 16- and 24-bit PCM matched independent audio durations. The standalone journal offered the two recording years. |
| Country photo packs | Verified the 20 ranked country selections, 74 source photographs and 160 archive entries. All archive CRCs, image dimensions and asset hashes matched. The download page passed the browser suite in Chromium, Firefox and WebKit, including its narrow layout and automated accessibility checks. |
| Guest browsers | Tested desktop Brave, Firefox 159 and Playwright WebKit 27.2 on Linux. The browser suite exercises local ZIP import, persistence, replacement, restore, three card sizes, deck export and private journal features. |
| Accessibility | Automated axe checks returned zero violations in the tested narrow-screen Overview, Goals, Explore tabs, Recaps, import and account views. Keyboard navigation, touch navigation and reduced motion have targeted tests. |
| Private account flow | Two synthetic users signed in through genuine Supabase Auth email links delivered to Mailpit. The browser suite exercised Storage, PostgREST and the worker, account isolation, private export, restore, public viewing, revocation and account deletion. |
| Password accounts | Local Chromium, Firefox and WebKit tests covered email confirmation, password sign-in, reset and rejection of the previous password. An existing email-link user set a password and opened the original saved journal in a clean browser profile. Mailpit captured all test emails. Live delivery and physical phones still need verification. |
| Hosted account database | Applied all three tracked migrations to the dedicated Free project in Sydney. A rolled-back test verified owner reads, settings revisions, cross-account denial and share revocation against hosted PostgreSQL. All four application tables have RLS enabled and both Storage buckets are private. Security, performance and health checks completed with informational findings only. The public site remains in guest mode pending worker and production sign-in configuration. |
| Server load | A synthetic 500,000-row file with 100,000 checklists reached validated preview in 1.60 seconds after queueing on the test machine. Fourteen concurrent samples of the web and status endpoints succeeded. |
| Mobile simulation | A 100,000-row file took 2.30 seconds to reach preview and 0.46 seconds to activate in a Pixel 7 viewport on desktop Brave with 4× main-target CPU throttling. |
| Recovery | Restored a PostgreSQL dump and an independent backup of the file-backed Supabase Storage volume into a separate database and Storage service. The owner downloaded a byte-identical snapshot. A revoked link stayed revoked. |

Hosted Google OAuth, production mail delivery, real iPhone Safari and Android Chrome, phone hardware timings, Merlin-only and mixed-account exports, and participant beta feedback require field verification. [Field beta guide](../beta.md)

The recap viewer was exercised in Chromium, Firefox and WebKit for file-sharing handoff, transient user activation, current card selection, multi-image order and the download fallback. Native platform target selection and final posting require a compatible device with the social app installed. A locally generated H.264 story was inspected separately. Photographs are matched against the selected journal species and feather records are checked separately from bird portraits.

Export checks decoded the public HTTPS homepage from all 13 original story PNGs, 13 half-size JPEGs after compression, and 13 sampled H.264 frames. Browser regression tests also decode Story, Portrait and Square downloads and exercise the clipboard fallback and new-visitor import action.
