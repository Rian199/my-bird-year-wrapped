# Launch status

Checkpoint: 11 December 2026. This records the complete launch scope; a passing visual repair or static deployment does not complete the hosted launch.

| Workstream | Verified state | Remaining work |
| --- | --- | --- |
| Guest web app | Published at [the current website](https://rian199.github.io/my-bird-year-wrapped/). Imports, local journals, three recap styles and social exports work. | Real iPhone/Android field checks in [Field beta](beta.md). |
| Recap composition | Repair published; all fourteen demo cards checked in nine style/format combinations. Figures, complete birds, aligned galleries and app QR codes verified. | Continue checking added species; retain existing colours. |
| Country packs | Twenty packs with eight CC0 source photographs each. Transparent illustrations are included where available and counts are shown honestly. The reviewed catalogue currently covers 48 of 74 selected species; eleven countries have all eight, including India and the six selected European countries. | Complete transparent artwork for all 74 species; review each against primary references and in actual cards. |
| Supabase | Dedicated MyBirdYearWrapped project, Sydney, active. All three tracked migrations are present. Owner isolation and account flows pass against an isolated test stack. | Production Auth URLs, email delivery, Google OAuth and the private processing worker must be configured and tested before exposing sign-ups. |
| Worker hosting | Worker implementation, Dockerfile, Railway config and recovery guidance are in the repository. | Railway account sign-in, reviewed hosting cost, production database connection and server-only secret, then deployment and queue/retention verification. |
| Custom domain | User selected `mybirdyear.com`. The existing QR points to the working website. | Register in the owner's account, configure DNS/TLS, update Auth callbacks and rebuild/verify all app links and social assets. Do not print the custom domain before it works. |
| Production accounts | Deliberately unavailable in the public build until the required services are ready. Public Actions variables remain empty. | Complete both sign-in methods, two-account isolation, private import, restore, sharing/revocation, data download/deletion, backups and monitoring on the hosted stack. |
| Artwork and community | CC0 source-photo provenance and generated-art prompts/references/hashes are recorded. The photo contribution page is published. | Continue community submissions and species review. Generated art remains labelled as illustration. |
| Operation Eagle Flight | Preserved separately, with verified source and recovery material. Its Supabase project remains paused. | No further action unless resuming that project. |

The remaining account work requires the owner's Supabase/Railway sign-in and provider configuration. Domain registration requires access to the owner's registrar. Do not reuse credentials or resources from the paused project, enable incomplete sign-ups, or start an unapproved recurring subscription.

See [Deployment](deployment.md), [Country bird packs](country-packs.md) and the root design QA report for implementation and validation details.
