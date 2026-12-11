# Launch status

Checkpoint: 11 December 2026. This records the complete launch scope; a passing visual repair or static deployment does not complete the hosted launch.

| Workstream | Verified state | Remaining work |
| --- | --- | --- |
| Guest web app | Published at [the current website](https://rian199.github.io/my-bird-year-wrapped/). Imports, local journals, three recap styles and social exports work. | Real iPhone/Android field checks in [Field beta](beta.md). |
| Recap composition | Repair published; all fifteen demo cards checked in nine style/format combinations. Figures, complete birds, aligned galleries and app QR codes verified. | Continue checking added species; retain existing colours. |
| Country packs | Twenty packs each contain eight CC0 source photographs and eight complete transparent illustrations. All 74 selected species have received source/reference and actual-card review; the app catalogue contains 89 illustrations. | Continue checking community submissions and future species; these reviews are not independent ornithological certification. |
| Supabase | Dedicated MyBirdYearWrapped project, Sydney, active. The first three migrations are present. Apply the distance-card migration before enabling hosted publishing. Owner isolation and account flows pass against an isolated test stack. | Production Auth URLs, email delivery, Google OAuth and the private processing worker must be configured and tested before exposing sign-ups. |
| Worker hosting | Worker implementation, Dockerfile, Railway config and recovery guidance are in the repository. | Railway account sign-in, reviewed hosting cost, production database connection and server-only secret, then deployment and queue/retention verification. |
| Custom domain | The registry confirms `mybirdyear.com` and Cloudflare nameservers. QR codes still point to the working website. | Connect the domain, verify DNS/TLS, update Auth callbacks and rebuild/verify all app links and social assets. Do not print the custom domain before it works. |
| Production accounts | Deliberately unavailable in the public build until the required services are ready. Public Actions variables remain empty. | Complete both sign-in methods, two-account isolation, private import, restore, sharing/revocation, data download/deletion, backups and monitoring on the hosted stack. |
| Artwork and community | CC0 source-photo provenance and generated-art prompts/references/hashes are recorded. The photo contribution page is published. | Continue community submissions and species review. Generated art remains labelled as illustration. |
| Operation Eagle Flight | Preserved separately, with verified source and recovery material. Its Supabase project remains paused. | No further action unless resuming that project. |

The remaining account work requires the owner's Supabase/Railway sign-in and provider configuration. Connecting the new domain requires access to the owner's Cloudflare dashboard. Do not reuse credentials or resources from the paused project, enable incomplete sign-ups, or start an unapproved recurring subscription.

See [Deployment](deployment.md), [Country bird packs](country-packs.md) and the root design QA report for implementation and validation details.
