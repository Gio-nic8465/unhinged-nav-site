# Unhinged Nav - Cloudflare marketing events

This Worker replaces the website marketing-events Supabase Edge Function and writes aggregate event counts to the existing unhinged-nav D1 database.

## Scope and data handling

The endpoint stores aggregate event counts only. It does not store visitor identifiers, IP addresses, names, emails, form values, or full URLs. The date bucket uses the America/Panama timezone, matching the former PostgreSQL function.

## Deployment status

- Worker: unhinged-nav-marketing-events
- Staging Worker is deployed without a workers.dev route; it has no public URL.
- Deployed version: 07091684-83fa-4001-94ee-8feb94100312
- D1 database: unhinged-nav
- Migration 0001_marketing_daily_counts.sql has been applied and verified.
- Local tests: 5/5 passing.
- Live valid-event POST returned HTTP 204. The D1 aggregate row was verified and the temporary test row was removed.
- The branch version of marketing-events.js calls this Worker without a Supabase URL or public anon-key header. The staging Worker is now deployed with workers.dev disabled; the active production API is the separate unhinged-nav-api Worker at api.unhingednav.com.
- The live production website has not yet been published from this branch.

## Release gate

Configure and verify a Cloudflare rate-limiting rule before publishing the website change. Browser Origin headers are not an authentication mechanism; the Worker also validates origin, method, content type, body size, and closed event enumerations.

Keep the Supabase endpoint and source code intact as rollback until the production cutover is verified. Do not place API secrets in this directory or commit them to Git.
