# Launch status

This is a historical snapshot from December 2026. Use the [release checklist](launch-checks.md) for current verification before inviting birders.

| Workstream | Verified state | Remaining work |
| --- | --- | --- |
| Guest web app | GitHub Pages hosts the guest app. Imports, local journals, nine recap styles and social exports work. | Real iPhone/Android field checks in [Field beta](beta.md). |
| Recap composition | Repair published; all fifteen demo cards checked in nine style/format combinations. Figures, complete birds, aligned galleries and app QR codes verified. | Continue checking added species; retain existing colours. |
| Country packs | Twenty packs each contain eight CC0 source photographs and eight complete transparent illustrations. All 74 selected species have received source/reference and actual-card review; the app catalogue contains 89 illustrations. | Continue checking community submissions and future species; these reviews are not independent ornithological certification. |
| Supabase | Dedicated MyBirdYearWrapped project, Sydney, active. Private buckets, row security, current publishing function and owner-only link summaries verified. The hosted botanical styles migration already includes distance. Do not replay an older version of the publishing function. Owner isolation and account flows pass against an isolated test stack. | The sending subdomain and production callback are configured. Verify actual delivery and processing after deployment. Google is optional and stays hidden until verified. |
| Worker hosting | Worker implementation, Dockerfile, Railway config and recovery guidance are in the repository. | A user service on the owner’s PC processes private imports over HTTPS. Monitor its heartbeat and queue. |
| Custom domain | Cloudflare serves DNS for [mybirdyear.com](https://mybirdyear.com/). GitHub Pages enforces HTTPS. Both `www` and the previous Pages address redirect to the main domain. | Keep the root callback in sync with the site URL. |
| Production accounts | The account build uses two public Actions variables. Clearing both and rebuilding restores guest-only mode. | Verify email sign-in, two-account isolation, private import, restore, sharing/revocation, data download/deletion, backups and monitoring on the hosted stack. |
| Artwork and community | CC0 source-photo provenance and generated-art prompts/references/hashes are recorded. The photo contribution page is published. | Continue community submissions and species review. Generated art remains labelled as illustration. |
| Operation Eagle Flight | Preserved separately, with verified source and recovery material. Its Supabase project remains paused. | No further action unless resuming that project. |

See [Free launch operations](free-launch.md) for limits and recovery. Keep the separate paused project isolated.

See [Deployment](deployment.md), [Country bird packs](country-packs.md) and the root design QA report for implementation and validation details.
