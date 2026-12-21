# Deployment

## Static guest site

Run `npm ci && npm run build` with Node 24, then serve `out/` over HTTPS. The web importer uses a dedicated worker and Web Crypto. Self-hosting with `docker compose up --build web` binds the app to localhost on port 8080. Put a TLS reverse proxy in front for public use.

Set `NEXT_PUBLIC_APP_URL` to your public HTTPS website URL at build time to send scans, captions and social previews to your own deployment.

## GitHub Pages

For `mybirdyear.com`, set the repository's Pages custom domain to `mybirdyear.com` and import the [Cloudflare DNS file](mybirdyear-cloudflare.txt) into that zone. It contains the [GitHub Pages addresses](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and the `www` alias, all DNS only. Enable HTTPS enforcement when GitHub issues the certificate.

The Pages workflow publishes the static guest app from this repository. It takes the host and base path from GitHub Pages settings and builds HTTPS links. After a domain change, regenerate the [preview image and closing film](art.md) with the new `NEXT_PUBLIC_APP_URL` and publish the updated assets. The app draws recap QR codes at runtime, while the preview and film have QR codes embedded in the files. Check all three after deployment. Visitors with guest journals need to reimport their files when the browser origin changes.

Pages waits for the disposable account tests before deploying. Only after the worker and external sign-in emails have been verified, set the repository Actions variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the dedicated project's URL and publishable key, then rerun **Publish website**. These two values are included in the public browser build. Configure the worker's database connection and server secret in its hosting service. With both public variables empty, the Pages build provides guest journals.

## Cloudflare Pages

Connect just the public repository through [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/). Choose the main branch, no framework preset, build command `npm run build:cloudflare` and output directory `out`. Set `NODE_VERSION` to `24`. Keep the base path empty. Cloudflare supplies the Git commit ID. Forks must set `SOURCE_REPOSITORY` to the public GitHub owner and repository of their deployment.

The optional build checks the [25 MiB per-file limit](https://developers.cloudflare.com/pages/platform/limits/) and redirects the large source download to the matching GitHub archive. The app, packs and review remain static assets. Other hosts still receive the original source archive.

Check the preview and attach the apex name under [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/). Once the certificate is active, set `NEXT_PUBLIC_APP_URL` to the verified HTTPS origin and rebuild. Verify an exported QR and a copied link on the new host. Existing guest journals are browser-origin specific. Export or retain the original imports before changing hosts.

## Enable cloud accounts

1. Create a dedicated Supabase project. In a clean local installation, `npx supabase start` and `npx supabase db reset` apply the tracked migration. Reset is for disposable local databases. For a new hosted project, use `npx supabase link --project-ref YOUR_REF`, review `npx supabase db push --dry-run`, then `npx supabase db push`.
2. Set the production site URL and allowed callback URL in Auth to the HTTPS app root, including its base path. Enable email and password sign-ups, email confirmation, secure password changes and confirmation from both inboxes for email changes. Match the local minimum of 12 characters in the hosted Auth settings. Configure SMTP for confirmation, sign-in and password reset emails. Keep the Supabase confirmation URL in all three templates so the app can distinguish recovery links. Google is optional. Keep NEXT_PUBLIC_GOOGLE_AUTH_ENABLED unset until a Google web client is configured in Supabase and the production callback is verified. Keep the Google secret in Supabase.
3. Set the public URL and publishable key as web build arguments. Configure the worker with its server-only database connection, project URL and secret key. Use the PostgreSQL session pooler for the worker if direct IPv6 is unavailable. Keep verification of the database TLS certificate enabled. Use the private Storage buckets created by the migration. Raise the project’s Storage file limit to at least 100 MB if the plan supports it. The build works in local guest mode with empty public settings.
4. Start both services with `docker compose --profile accounts up --build`. Test two independent accounts, upload the synthetic ZIP, preview, activate and revoke a shared link before inviting users.
5. Configure automatic Postgres backups and independent backups of the private snapshot bucket. Supabase Database backups contain Storage metadata. Object bytes require a separate Storage backup. Keep retention and bucket lifecycle consistent with your published privacy terms.

[Supabase Auth providers](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Storage access control](https://supabase.com/docs/guides/storage/security/access-control) · [Database backups](https://supabase.com/docs/guides/platform/backups)

## Railway

Create a new project with two services from the same source. Set the web service config path to `/railway.toml` and the worker config path to `/railway.worker.toml`. Use Railway's variables panel for the appropriate values in `.env.example`. Generate an HTTPS domain for the web service. The worker needs outbound access and a continuously running instance. It claims jobs with database leases and can be restarted safely. Keep one or more workers online for retention cleanup.

The source archive, web app and importer ship together. A changed web build-time setting requires a rebuild. Validate the public homepage, guest recap, PNG download, account sign-ins and worker queue after deployment. A previous web release can be redeployed from the provider's deployment history. Use forward migrations for schema compatibility.

## Retention and recovery

The worker removes raw inputs after validation or terminal failure. A sweep runs every minute and picks up abandoned uploads from 23 hours old. The worker emits a `bird_worker_health` log every minute with aggregate queue sizes, age, failures and pending account deletions. Alert on worker downtime, raw files approaching 24 hours, queued jobs older than ten minutes, repeated failures, and snapshot cleanup backlog. Guest previous versions expire on the next access after seven days. Account previous versions become unreadable when their deadline passes. Object cleanup follows on the next worker sweep.

A stale preview cannot replace a newly activated dataset. The Account screen can restore the prior version during the retention window. For disaster recovery, restore a database backup and matching objects to an isolated project. Verify owner-specific reads and token revocation before switching traffic. Invalidate shared links revoked since the backup and refresh Auth and SMTP secrets where required.

Account deletion revokes shares and clears journal and preference rows in one transaction. The worker removes account objects from both private buckets before deleting the Auth identity. Failed Storage or Auth calls retry. Monitor the age of requests in `bird_private.account_deletions` and reconcile account erasures and revoked links before exposing any restored backup.

Set a spending alert in each hosting provider before opening account sign-ups, and review resource usage after large imports. [Railway usage controls](https://docs.railway.com/pricing/cost-control) · [Supabase cost control](https://supabase.com/docs/guides/platform/cost-control)

## Account regression checks

New users choose **Create account**, confirm their email and then use **Sign in with password**. People with an email-link account can choose **My account → Set or change password** or **Forgot password?** using the same address. The recovery email opens a password form for that account. No journal transfer is necessary. Passwords go directly to Supabase Auth and never into journal settings, files or exports.

Before enabling public accounts, test registration and confirmation in a real inbox. Upload the synthetic ZIP, sign out, and sign in with the password on another device. Recover the password and verify that the new password opens the original journal. Check the same flow for an existing email-link user. Verify that the callback address no longer contains session details and that expired or reused links give a safe way back to sign-in.

The Pages job runs the account browser tests with local Supabase, a worker and Mailpit before deploying. This covers the app code and local configuration. Verify the hosted site URL, secure change of email, custom SMTP sender, backup recovery and worker separately.

To repeat the concurrency test on an isolated local stack, use the local variables from the account workflow, start the worker and run `node tests/accounts/load.mjs 20`. The test accepts only loopback services, with a maximum of 25 synthetic accounts. It exercises simultaneous sign-in, conflicting edits, replacement and restoration, share ownership, download, revocation, returning sign-in and deletion. It writes timings to `test-results/account-load/`. Discard the test stack afterwards.
