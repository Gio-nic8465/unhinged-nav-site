# Unhinged Nav beta API — Cloudflare migration

Isolated replacement candidate for Supabase beta-signup and account-deletion-request.
- D1 stores signup records, hashed-IP signup rate limits, and deletion-request receipts.
- Preserves signup validation, duplicate handling, consent, notification format, and Panama-day deletion deduplication.
- Signed-in deletion temporarily validates through existing Supabase Auth. No account or trip data is deleted.
- Configure RESEND_API_KEY, IP_HASH_SALT, and SUPABASE_ANON_KEY as Worker secrets.
- Do not cut over public endpoints until records are migrated and reconciled, tests pass, and explicit approval is given.

Run: node --test test/worker.test.mjs
