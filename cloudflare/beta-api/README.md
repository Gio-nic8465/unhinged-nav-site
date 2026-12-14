# Unhinged Nav beta API — Cloudflare migration

Isolated replacement candidate for the existing Supabase beta-signup and account-deletion-request endpoints.

- Beta signup preserves the live service's four HTTPS origins, optional Origin header behavior, input validation, honeypot, consent, duplicate handling, and notification format.
- Account deletion preserves the live service's two HTTPS browser origins and permits requests without an Origin header.
- D1 stores signup records, hashed-IP rate limits, and deletion-request receipts. Rate limits are one-way hashed; the Worker never stores raw IP addresses.
- Signup rate limiting preserves the live 10-request / 60-minute window and computes the remaining Retry-After interval.
- Deletion requests preserve the live UTC-day deduplication and 200-request daily cap. Repeated requests on the same UTC day are idempotent.
- The Worker does not delete accounts or trip data.
- The existing Supabase project remains the production system and rollback path.

## D1 migration record — 2026-12-14

The unhinged-nav D1 database now has the beta API schema and a verified copy of the existing application data:

- beta_signups: 16 rows copied from Supabase.
- marketing_daily_counts: 174 rows copied, representing 398 aggregated events.
- beta_signup_rate_limits: no rows imported because existing hashes are short-lived and tied to the previous salt.
- beta_deletion_requests: 0 source rows existed at migration time.

Source and D1 datasets were compared row-for-row using canonical SHA-256 hashes; both datasets matched exactly. The source Supabase records remain intact.

## Cloudflare deployment configuration

- Worker: unhinged-nav-beta-api.
- Git repository: Gio-nic8465/unhinged-nav-site.
- Production build branch: cloudflare-migration/phase-2-beta-apis.
- Root directory: cloudflare/beta-api.
- Deploy command: npx wrangler deploy.
- D1 binding and SUPABASE_URL are defined in wrangler.jsonc.
- IP_HASH_SALT and SUPABASE_ANON_KEY are configured as Cloudflare Worker secrets.
- The Supabase Auth validation path is configured; a live signed-in-user verification remains to be tested.
- RESEND_API_KEY is not configured, so signup records are saved but email notifications are not sent.
- The dedicated Worker is live on its workers.dev address, with no custom domain or production website route.

## Verification

Run from this directory:

    node --check src/index.mjs
    node --test test/worker.test.mjs

The local suite contains 14 passing tests. GitHub Actions runs the syntax check and unit tests for changes to this directory.

Live smoke tests against the deployed Worker returned signup 201, duplicate 200, deletion receipt 202, and CORS preflight 204. Temporary test rows were deleted and zero remaining test rows were verified.

## Remaining before production cutover

- Complete a live signed-in-user test for the Supabase Auth validation path.
- Configure RESEND_API_KEY and verify notification delivery.
- Complete end-to-end website/mobile preview checks before switching endpoints.

No website/mobile endpoint has been switched. Production cutover and Supabase retirement require separate explicit approval.

## Website/mobile integration status

- The public account-deletion page in this PR branch now posts to the Cloudflare Worker.
- The homepage beta-signup form remains on the Supabase endpoint until Resend notification delivery is restored and verified.
- The Android repository currently contains project metadata and package configuration but no tracked app source files; the mobile endpoint cannot be updated until the app source is restored.
- These website changes are branch-only. The production site has not been switched.
