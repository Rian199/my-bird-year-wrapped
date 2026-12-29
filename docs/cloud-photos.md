# Cloud photos and contributions

## What a birder can do

An account is required for cloud saves and submissions. The sample journal and device-only edits keep working without cloud storage. Nothing automatically uploads a camera roll, imported file attachment or existing local photo. The optional checkbox in the scrapbook applies to new files for that subject. The default is off. A private photo replaces the illustration on the selected card. Matching saved photos can be used on other cards. The account stores the period, card, species and frame for each saved assignment. Public recap links omit private pictures. Image and video downloads include the selected pictures.

**Account → My photos** holds ten private photos. Replace updates all linked cards for that species. Restore original unlinks a card. Delete removes a library entry and its assignments. **Contribute a copy** creates an independent submission only after the photographer grants permission. Contributors can also start at **Contribute a photo** with a file from their device. They need no GitHub account. **My contributions** shows decisions, questions and withdrawals. Updates appear in the app. No review emails are sent.

A contributor may have three open submissions, independent of their private slots. Questions, flagged items, approvals and staged items still count. Identification evidence is required for feathers. Confirm the exact species, credit and rights before approval. Community photos keep their own copyright. Version `mby-photo-v1` allows credited display, cropping, resizing and redistribution on the site and in downloaded and shared cards and videos. Withdrawal applies to future releases. Existing downloads and shared copies may persist. Review the displayed permission and privacy wording before opening submissions. Change the consent version and retain the previous wording when changing terms.

## Operating the feature

1. Use the existing Supabase project, authentication, operator list and worker. Back up the database and private objects separately. Apply the ordered migrations through `20261223105741_photo_library.sql`. The new buckets are private. Deploy the updated worker before enabling uploads so that it can erase all four buckets. No browser key should have direct access to photo objects or the photo RPC.
2. Deploy the `bird-photos` Edge Function from the repository root with its taxonomy import. The function validates the bearer token with Auth, verifies active sessions in the database and accepts a separate, narrowly scoped publication token. The gateway JWT check is disabled for this dual interface. Keep the service role key inside Supabase. Generate a unique 32-byte random token in hexadecimal. Store the string as the `PHOTO_RELEASE_TOKEN` GitHub Pages environment secret. Set `PHOTO_RELEASE_TOKEN_SHA256` in the Edge Function secrets to the lowercase SHA-256 hex digest of that string without any trailing newline. Rotate both values together. The digest takes precedence over the older direct token setting. Never use a service role key for this token. Restrict the Pages environment to main. Allow the deployed contribution route for email sign-in redirects.
3. Set the existing public Supabase URL and publishable key and the `NEXT_PUBLIC_CLOUD_PHOTOS=true` build variable. Keep the tracked community catalogue empty. Build from a clean checkout. With the switch off, the previous contribution page remains available. The database separately defaults to uploads off.
4. In **Account → Admin dashboard → Review photos and storage**, expand **Free tier**. Check the organisation dashboard. Enter storage used by **other projects** and the current monthly transfers outside the displayed photo counter in decimal MB. Include other projects, unrelated app usage and any extra provider transfer overhead. Use conservative rounded-up values. Select **Reviewers and testers** first. Manage invited user IDs in `bird_private.photo_testers`. Enable submissions separately. Verify the account archive, cleanup worker, a second device, review, publication and withdrawal before **Everyone with an account**.
5. Check the provider's actual storage, transfers, function invocations and database usage at least weekly, at each UTC month boundary and before release. Account for differences from the billing cycle. The app cannot see instantaneous usage by other projects. Its counters are safeguards, not a billing guarantee. Leave paid upgrades off. For a pause, switch cloud saves off or untick contributions. Existing photos, removals and withdrawals remain available subject to download limits. Leave the release workflow active to remove withdrawn images.

| Safeguard | Application limit |
| --- | --- |
| Private library | 300 MB |
| Submissions under review | 50 MB |
| Approved, staged and published copies | 50 MB |
| Total project storage plus other projects and reservations | 800 MB |
| Database size before pausing saves | 400 MB |
| Photo download counter | 1 GB per UTC month |
| Estimated combined transfers | 4 GB per UTC month |
| Public community assets | 50 MB |
| Website before publishing | Under 900 MB |

Warnings start at 70% on the photo meters. Missing or seven-day-old usage checks pause new saves. Transfers of photo bytes, including review, releases and account archives, consume the photo counter. Retry a blocked archive when capacity is available. Public images are served by the static site. A user can always keep the original file on their device.

## Release and withdrawal

Reviewers see contribution copies only. Compare full-size details with current artwork and the scientific name. Flag uncertainty or ask for evidence. Avoid sensitive locations and check public links and credits. Choose **Approve**, then **Queue for release**. The next main deployment or manual **Publish website** run prepares staged and previously published submissions. No private library or pending submission is eligible.

The workflow checks exact taxonomy, re-encodes approved pixels, builds a public catalogue with only the photo ID, species ID and name, subject, credit and optional URL, enforces the site ceiling, then rechecks the batch before deploy. Verification compares the live catalogue and each file with the build before confirming publication. A stale list or unavailable file fails the job. Rebuild from current approvals if this happens. A change during deployment may need another release. Withdrawn photos, retired photos and accounts queued for deletion disappear on the next successful rebuild. For urgent takedowns run it promptly and check caches. Never redeploy an old artifact containing retired photos.

Use the admin dashboard to pause saves if capacity drops. For a full rollback, disable saves first, rebuild with the UI switch off from a clean checkout, and keep the worker and original files until deletion and export obligations are resolved. Private source photos never belong in Git, build logs or a public source archive. The worker cleans abandoned reservations after 24 hours and declined image files after seven days. Removal and withdrawal mark files for the next cleanup. Submission status and review records remain available until account deletion.

## Local verification

Run `npm run typecheck` and `npm test`. The accounts workflow starts an isolated local Supabase stack and runs `node tests/accounts/photos.mjs` before starting the worker. Use the exact environment setup in that workflow with an empty local project. The integration suite creates and removes test accounts. It exercises concurrent uploads, access boundaries, direct storage and RPC denial, replacement, review, release, withdrawal, stale usage checks, cleanup and account deletion. Run the publication script in a disposable checkout. Its modes are `prepare`, `size`, `check` and `confirm`. Only use `confirm` against the matching release environment.
