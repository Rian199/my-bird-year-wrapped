# Releasing the journal and recap site

The first release can serve guest journals, sample recaps and device-local exports. Account saves require the separate checks below. Keep cloud photo saves, new in-app contributions and Google sign-in disabled until their own checks pass. The standalone prototype is not a deployment source.

## Before merging

1. Run **Verify** on the exact combined branch, including account tests and all three browser engines. Wait for success before merging. A push to main starts **Publish website** separately. Its account gate does not wait for the full browser suite.
2. Configure a **public-facing support mailbox** in the GitHub Pages build variable `NEXT_PUBLIC_SUPPORT_EMAIL` only after receiving a test message and confirming a reply reaches the sender. This address will be visible in static HTML. Never use credentials or a private personal address. If the variable is empty, the invitation-only copy points testers to their organiser. Avoid promoting open registration with that fallback.
3. Review the rendered help and privacy pages against the actual host, sign-in provider, storage, support address and retention settings. The pages use the same account and cloud photo switches as the site. Open the help link with an unsaved journal and verify the original tab remains usable. Check the public bug form with a fictional example. Do not submit during a smoke test.
4. Complete the [phone trial](beta.md) using the candidate. If a device cannot save or play video, verify the PNG and ZIP routes and disclose the limitation before advertising that format. Stop on lost work, unexpected disclosure or a confident misreading of the figures.
5. Confirm a rollback revision and a release owner. Keep the last known working version and its configuration recorded privately. A branch push is sufficient for verification. Never put a private journal, test address or service credential in a public report.

## Accounts and recovery

- Use a disposable address you control. Confirm registration from a real inbox, sign out, sign back in on a second device, request a reset, use the newest link, verify the old password fails and the new one opens the same journal. Check that used or expired links fail safely.
- With only fictional data, save the ZIP, activate the result, replace it, restore the previous journal and download the account archive. Test a link in a separate signed-out browser, revoke it, reload and confirm access ends. Delete only the test account and check the worker finishes cleanup.
- Check **My account → Admin dashboard**. Pause invitations for a stale worker, stalled imports, unexpected failures, overdue erasures or capacity warnings. Verify actual email and storage headroom in the provider consoles. The [operations notes](free-launch.md) describe the limits.
- Keep an encrypted database backup and a separate protected copy of required private Storage objects. Record timestamps, a manifest, retention, the operator who can recover them and the last successful restore drill. A database dump alone does not restore file contents. Never store backups or keys in Git or the website. Test in an isolated environment with outbound mail disabled. Reconcile subsequent deletions and revoked links before returning any restored data to service.
- For a repeatable local database drill, point `PG_BACKUP_BIN` at a matching PostgreSQL client installation and run `node --test tests/database.test.ts`. It checks a restored synthetic database against the fixture snapshot and a revoked link. This cannot prove a hosted backup exists.
- Do not replay migration timestamps from a fresh checkout against a hosted instance without comparing its applied definitions. Follow [cloud photo operations](cloud-photos.md) separately before enabling that feature.

## After an authorised release

Check the Pages deployment for the intended commit. Visit the home page, sample, help and privacy routes in a fresh tab. Test the support link and account callback if configured. Import the synthetic ZIP, review dates and places, save one image and check its contents. Verify the worker checks in again after the test.

If release checks fail, stop invitations. Revert the affected change through a reviewed fix and rebuild. If accounts must be suspended, rebuild without both public account variables while retaining the worker for cleanup and erasures. With community publication enabled, rebuild from current approvals so withdrawn photos stay withdrawn. Avoid rolling back database contents to fix a website fault.

## Public form and hosting notes

- [Data collection by GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection)
- [Supabase backup coverage and Storage limits](https://supabase.com/docs/guides/platform/backups)
- [Password protection options](https://supabase.com/docs/guides/auth/password-security)
