# Unhinged Nav beta API - Cloudflare migration

Cloudflare Worker replacement for beta signup and account-deletion request handling. The homepage signup remains on Supabase until email notification delivery is configured and verified.

## Current architecture

- Worker: unhinged-nav-beta-api
- Staging Worker is deployed without a workers.dev route; it has no public URL.
- Deployed version: 3c304e58-66f7-4376-999c-3733ba89b2c1
- D1 database: unhinged-nav
- Git branch: cloudflare-migration/phase-2-beta-apis
- Worker has no Supabase URL, anonymous key, or authentication lookup. The only configured Worker secret is IP_HASH_SALT; the obsolete SUPABASE_ANON_KEY secret has been deleted.
- Beta signup requests write to D1 and preserve validation, honeypot, consent, duplicate handling, and 10 requests per hour per hashed IP.
- RESEND_API_KEY is not configured. The Worker can save signups but cannot send notification emails. The production homepage therefore remains on its existing Supabase signup endpoint.
- The account-deletion page in this branch submits to the Cloudflare Worker. The Worker stores a pending receipt only; it does not delete accounts or trip data.
- Deletion receipts are deliberately unverified: identity_verified=0 and user_id=NULL. Account and trip ownership must be verified manually before any deletion.
- The separate marketing-events Worker is deployed and the branch version of marketing-events.js points to it. The production website has not been published from this branch.
- Supabase remains intact as rollback for app services and endpoints not yet migrated.

## D1 migration record - 2026-12-14

- beta_signups: 16 rows copied from Supabase.
- marketing_daily_counts: 174 rows copied, representing 398 aggregated events at migration time.
- beta_signup_rate_limits: no rows imported because hashes are short-lived and tied to the previous salt.
- beta_deletion_requests: 0 source rows existed at migration time.
- Source and D1 datasets were compared row-for-row using canonical SHA-256 hashes; both matched exactly. Original Supabase records remain intact.

## Verification

Run from this directory:

    node --check src/index.mjs
    node --test test/worker.test.mjs

Latest local suite: 16/16 tests passed. Wrangler dry-run confirmed only the D1 binding is required.

Live verification:
- Account-deletion request POST returned HTTP 202.
- D1 confirmed the receipt was pending, with user_id NULL and identity_verified=0.
- The temporary deletion test row was deleted.
- Marketing Worker valid-event POST returned HTTP 204; the aggregate row was verified and the temporary test row was deleted.
- No production account or signup records were changed by these smoke tests.

## Remaining release gates

- Configure RESEND_API_KEY and verify email notification delivery before switching the production homepage signup form.
- Configure and verify a Cloudflare rate-limiting rule for the marketing-events Worker before publishing the website change.
- Publish and test the account-deletion page change after full website checks.
- The Android source repository currently has no tracked app source files; the app Settings deletion endpoint has not been changed.
- Keep Supabase active as rollback until the remaining app services and endpoints are migrated and accepted.
