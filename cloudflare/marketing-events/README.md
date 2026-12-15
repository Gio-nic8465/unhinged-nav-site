# Legacy marketing-events Worker

This folder is retained as historical source for the earlier isolated migration slice. The current production architecture consolidates this endpoint into the `unhinged-nav-api` Worker at:

`https://api.unhingednav.com/functions/v1/marketing-events`

The static website's `marketing-events.js` has been updated to call that Cloudflare endpoint without a Supabase URL or public anon-key header. Do not deploy this standalone Worker or switch the site back to Supabase.

The old Supabase handler and SQL remain only as rollback/reference material until final acceptance. The active API implementation and D1 migration are in `cloudflare/api/`.
