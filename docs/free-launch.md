# Running the free account service

The static site can run with both public Supabase variables unset. Guest imports, artwork selection and exports work in the browser. A cloud journal requires explicit selection and separate activation. Server secrets never belong in the web build.

## Owner checks

After the owner has confirmed their email, a database operator can grant access using the verified account UUID. Confirm the UUID with the owner before running this in the correct project. Removing the row revokes access on the next request. Deleting the account removes the grant.

```sql
insert into bird_private.operators (user_id)
select id from auth.users
where id = '<verified-owner-uuid>'::uuid and email_confirmed_at is not null;
```

Open **My account → Admin dashboard**. The panel refreshes once a minute while open. Only verified operators with a current Auth session can read the totals. It contains no email addresses, locations or observations. New accounts use Perth midnight. Import statistics describe retained jobs, so deletion may reduce the totals. The storage reading counts object sizes. Database size includes indexes. Check the provider consoles for organisation-wide usage, bandwidth and billing.

## Capacity and recovery

- The free budget is $0. No automatic plan change is implemented. Watch database and storage at 80% of 500 MB and 1 GB. Keep room for temporary files and the previous journal. The project limits individual uploads and snapshots to 50 MB. Browser imports support 100 MB. Larger uploads resume on a short interruption with the upload tab open.
- Resend allows 100 emails a day and 3,000 a month on the connected free plan. Sign-ups, links and resets share that allowance. Keep password sign-in available. The worker optionally checks the aggregate [Usage API](https://resend.com/changelog/account-usage-api) every five minutes. This requires a separate full-access key. Missing, stale or unexpected readings are unavailable. Never reuse the SMTP key for monitoring.
- A stale heartbeat after three minutes, a queue older than two minutes, recent failures or 80% usage are highlighted in the dashboard. Alerts appear in the panel only. Avoid launching another invitation wave until the issue is resolved.
- The owner’s PC runs a Linux user service. It starts at login, reconnects after downtime and needs an awake, connected PC. Check `systemctl --user status mybirdyear-worker` and `journalctl --user -u mybirdyear-worker -n 20`. Restart with `systemctl --user restart mybirdyear-worker`. Only aggregate health goes to the log. Keep runtime and credentials outside the repository. Redeploy the worker copy separately after changing worker code or taxonomy.
- One processing lane handles any file. Additional lanes only claim small first uploads. Default maximum two, hard maximum three per process. An expired ten-minute lease can be reclaimed. After three attempts an interrupted job fails. The next cleanup discards unfinished imports older than 23 hours, unactivated results after 24 hours and previous journals after seven days. Deletion requests wait for the worker. Restore a stalled worker promptly.
- To roll back the public interface, unset both public Supabase variables and rebuild. Leave the worker running for outstanding jobs and erasures. Revoke compromised credentials independently and replace the corresponding service credential. Never publish a server key.

## Isolated tests

Use a disposable local Supabase instance and Mailpit. The account workflow sets the necessary public and server variables. With the standalone worker stopped, run `node tests/accounts/burst.mjs` to exercise 250 staged fixture jobs, lease recovery, permission checks and a disconnected pool. Restart the worker, then run `node tests/accounts/load.mjs 25` for 25 simulated user lifecycles. Use a fresh local stack. After a static build, `node tests/accounts/traffic.mjs` requests only the local HTML at three concurrency levels. It does not simulate complete phones or CDN traffic. Run `npm run benchmark` for large local exports.
