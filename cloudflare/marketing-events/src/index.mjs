const ORIGINS = new Set(["https://unhingednav.com", "https://www.unhingednav.com"]);
const EVENTS = new Set(["page_view", "signup_open", "signup_submit", "signup_success", "signup_duplicate", "signup_error"]);
const PATHS = new Set(["/", "/features/", "/voice-navigation/", "/android-beta/", "/iphone/", "/safety/", "/privacy/", "/terms/", "/account-deletion/", "/philosophy/", "/other/"]);
const SOURCES = new Set(["facebook", "instagram", "tiktok", "youtube", "chatgpt", "organic_social", "direct", "other", "test"]);
const MEDIA = new Set(["short_video", "organic_social", "bio", "referral", "direct", "test"]);
const CAMPAIGNS = new Set(["first-wave", "retention_brenda_20261102", "retention_graham_20261102", "retention_marty_20261102", "personality_battle", "retention_hal_20261101", "retention_roxie_20261103", "qa_signup_20261030", "other"]);
const MAX_BODY_BYTES = 1024;

function panamaDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Panama",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function validateEvent(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const allowedKeys = new Set(["event", "path", "source", "medium", "campaign"]);
  if (Object.keys(value).some((key) => !allowedKeys.has(key))) return false;
  return EVENTS.has(value.event) &&
    PATHS.has(value.path) &&
    SOURCES.has(value.source) &&
    MEDIA.has(value.medium) &&
    CAMPAIGNS.has(value.campaign);
}

function response(status, origin, body = null) {
  const headers = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin",
    "Cache-Control": "no-store",
  };
  if (body !== null) headers["Content-Type"] = "application/json";
  return new Response(body === null ? null : JSON.stringify(body), { status, headers });
}

export async function handleRequest(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin || !ORIGINS.has(origin)) return new Response(null, { status: 403 });

  if (request.method === "OPTIONS") return response(204, origin);
  if (request.method !== "POST") return response(405, origin);
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return response(415, origin);
  }

  const declaredLength = Number(request.headers.get("Content-Length") || 0);
  if (declaredLength > MAX_BODY_BYTES) return response(413, origin);

  let bytes;
  try {
    bytes = new Uint8Array(await request.arrayBuffer());
  } catch {
    return response(400, origin);
  }
  if (bytes.byteLength === 0) return response(400, origin);
  if (bytes.byteLength > MAX_BODY_BYTES) return response(413, origin);

  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return response(400, origin);
  }
  if (!validateEvent(payload)) return response(400, origin);

  try {
    await env.DB.prepare(`
      INSERT INTO marketing_daily_counts
        (day, event, path, source, medium, campaign, events)
      VALUES (?, ?, ?, ?, ?, ?, 1)
      ON CONFLICT(day, event, path, source, medium, campaign)
      DO UPDATE SET events = marketing_daily_counts.events + 1
    `).bind(
      panamaDay(),
      payload.event,
      payload.path,
      payload.source,
      payload.medium,
      payload.campaign,
    ).run();
    return response(204, origin);
  } catch {
    return response(503, origin);
  }
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  },
};
