# Unhinged Nav — Cloudflare marketing-events migration

This is the first isolated migration slice from the Unhinged Nav Supabase project.

## Scope

Replaces only the existing `marketing-events` Supabase Edge Function and its `public.marketing_daily_counts` aggregate table.

The endpoint stores aggregate event counts only. It does not store visitor identifiers, IP addresses, names, emails, form values, or full URLs. The date bucket uses the `America/Panama` timezone, matching the existing PostgreSQL function.

## Files

- `src/index.mjs`: Cloudflare Worker request handler.
- `migrations/0001_marketing_daily_counts.sql`: D1 table and constraints.
- `wrangler.jsonc`: Wrangler configuration for the existing `unhinged-nav` D1 database.

## Current status

The destination D1 database exists in the owner's Cloudflare account, and `wrangler.jsonc` contains its verified database ID. The Worker has not been deployed and the D1 migration has not yet been applied. The website continues to use the existing Supabase endpoint. No production endpoint or domain has been changed.

## Deployment and cutover sequence

1. Apply the D1 migration to the existing `unhinged-nav` database.
2. Configure a Cloudflare rate-limiting rule for this endpoint before public use.
3. Deploy to a temporary `workers.dev` URL.
4. Test valid events, invalid payloads, CORS, size limits, and D1 writes.
5. Compare aggregate counts against Supabase.
6. Only after explicit approval, change `marketing-events.js` to the Worker URL and remove its Supabase endpoint and public key headers.
7. Retain Supabase as rollback until the cutover is verified.

## Security notes

The old Supabase endpoint used gateway JWT verification with the public anon key. That key is publicly embedded in the marketing page and is not a private credential. The Worker therefore enforces a strict origin allowlist, method, content type, body-size limit, and closed enumerations. A Cloudflare rate-limit rule is required before public production use because browser Origin headers are not an authentication mechanism.

Do not place API secrets in this directory or commit them to Git. Configure any secrets through the Cloudflare dashboard or Wrangler secrets after the Worker has been reviewed.
