# Unhinged Nav beta API — Cloudflare migration

Isolated replacement candidate for the existing Supabase beta-signup and account-deletion-request endpoints.

- Beta signup preserves the live service's four HTTPS origins, optional Origin header behavior, input validation, honeypot, consent, duplicate handling, and notification format.
- Account deletion preserves the live service's two HTTPS browser origins and permits requests without an Origin header.
- D1 stores signup records, hashed-IP rate limits, and deletion-request receipts. Rate limits are one-way hashed; the Worker never stores raw IP addresses.
- Signup rate limiting preserves the live 10-request / 60-minute window and computes the remaining Retry-After interval.
- Deletion requests preserve the live UTC-day deduplication and 200-request daily cap. Repeated requests on the same UTC day are idempotent.
- Signed-in deletion temporarily validates identity through the existing Supabase Auth API.
- Configure RESEND_API_KEY, IP_HASH_SALT, and SUPABASE_ANON_KEY as Worker secrets/variables before enabling signup notifications or authenticated deletion verification.
- The existing Supabase project remains the production system and rollback path.

## D1 migration record — 2026-12-14

The unhinged-nav D1 database now has the beta API schema and a verified copy of the existing application data:

- beta_signups: 16 rows copied from Supabase.
- marketing_daily_counts: 174 rows copied, representing 398 aggregated events.
- beta_signup_rate_limits: no rows imported because existing hashes are short-lived and tied to the previous salt.
- beta_deletion_requests: 0 source rows existed at migration time.

Source and D1 datasets were compared row-for-row using canonical SHA-256 hashes; both datasets matched exactly. The source Supabase records remain intact. No website/mobile endpoint was switched, and Supabase remains production.

## Verification

Run from this directory:

    node --check src/index.mjs
    node --test test/worker.test.mjs

The local suite currently contains 14 passing tests. GitHub Actions runs the syntax check and unit tests for changes to this directory.

## Remaining before production cutover

- Complete the Worker source deployment and configure D1, SUPABASE_URL, SUPABASE_ANON_KEY, and IP_HASH_SALT.
- Restore the existing Resend notification integration by setting RESEND_API_KEY.
- Run live D1 integration tests and preview endpoint checks.
- Update and verify website/mobile endpoint configuration only after preview acceptance.

Production cutover and Supabase retirement require separate explicit approval.
