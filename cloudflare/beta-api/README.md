# Unhinged Nav beta API — Cloudflare migration

Isolated replacement candidate for the existing Supabase beta-signup and account-deletion-request endpoints.

- Beta signup preserves the live service's four HTTPS origins, optional Origin header behavior, input validation, honeypot, consent, duplicate handling, and notification format.
- Account deletion preserves the live service's two HTTPS browser origins and permits requests without an Origin header.
- D1 stores signup records, hashed-IP rate limits, and deletion-request receipts. Rate limits are one-way hashed; the Worker never stores raw IP addresses.
- Signup rate limiting preserves the live 10-request / 60-minute window and computes the remaining Retry-After interval.
- Deletion requests preserve the live UTC-day deduplication and 200-request daily cap. Repeated requests on the same UTC day are idempotent.
- Signed-in deletion temporarily validates identity through the existing Supabase Auth API. The Worker does not delete accounts or trip data.
- Configure `RESEND_API_KEY`, `IP_HASH_SALT`, and `SUPABASE_ANON_KEY` as Worker secrets. Existing rate-limit hashes use the legacy `unhinged-beta` salt; do not import those short-lived rows if rotating to a new `IP_HASH_SALT`.
- The existing Supabase project remains the production system and rollback path.

## Verification

Run from this directory:

```sh
node --check src/index.mjs
node --test test/worker.test.mjs
```

Do not apply the D1 migration, deploy the Worker, migrate records, or change website/mobile endpoints until the live D1 target and secrets are verified and the candidate passes integration tests. Production cutover requires explicit approval.
