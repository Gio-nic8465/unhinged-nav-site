import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../src/index.mjs";

const origin = "https://unhingednav.com";
const alternateSignupOrigins = [
  "https://www.unhingednav.com",
  "https://unhinged-nav.gnicola8465.chatgpt.site",
  "https://gio-nic8465.github.io",
];

function envMock({ rateLimit = { request_count: 1 }, deletion = { id: "request-id" }, rateWindowStart = null } = {}) {
  const calls = [];
  return {
    calls,
    DB: {
      prepare(sql) {
        return {
          bind(...values) {
            return {
              async run() {
                calls.push({ sql, values });
                return { success: true };
              },
              async first() {
                calls.push({ sql, values });
                if (sql.includes("SELECT window_start")) return rateWindowStart ? { window_start: rateWindowStart } : null;
                if (sql.includes("beta_signup_rate_limits")) return rateLimit;
                if (sql.includes("beta_deletion_requests")) return deletion;
                return null;
              },
            };
          },
        };
      },
    },
  };
}

function req(path, body, extra = {}) {
  return new Request("https://worker.test" + path, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", ...extra },
    body: JSON.stringify(body),
  });
}

const validSignup = {
  name: "Tester",
  email: "test@example.com",
  phone_type: "android",
  country: "US",
  email_consent: true,
};

test("blocks unapproved origins without reflecting them in CORS", async () => {
  const e = envMock();
  const r = await handleRequest(req("/beta-signup", validSignup, { Origin: "https://evil.example" }), e);
  assert.equal(r.status, 403);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), null);
  assert.equal(e.calls.length, 0);
});

test("answers CORS preflight for the primary site", async () => {
  const r = await handleRequest(
    new Request("https://worker.test/beta-signup", { method: "OPTIONS", headers: { Origin: origin } }),
    envMock(),
  );
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), origin);
});

test("uses the primary-site CORS origin for beta preflight without an Origin header", async () => {
  const r = await handleRequest(new Request("https://worker.test/beta-signup", { method: "OPTIONS" }), envMock());
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), origin);
});

test("accepts all existing beta-signup origins", async () => {
  for (const allowedOrigin of [origin, ...alternateSignupOrigins]) {
    const r = await handleRequest(req("/beta-signup", validSignup, { Origin: allowedOrigin }), envMock());
    assert.equal(r.status, 201, allowedOrigin);
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), allowedOrigin);
  }
});

test("allows beta signup requests without an Origin header", async () => {
  const r = await handleRequest(
    new Request("https://worker.test/beta-signup", {
      method: "POST",
      body: JSON.stringify(validSignup),
    }),
    envMock(),
  );
  assert.equal(r.status, 201);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), origin);
});

test("allows account-deletion requests without an Origin header", async () => {
  const r = await handleRequest(
    new Request("https://worker.test/account-deletion-request", {
      method: "POST",
      body: JSON.stringify({ email: "test@example.com", confirm: true }),
    }),
    envMock(),
  );
  assert.equal(r.status, 202);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), null);
});

test("rejects unknown routes", async () => {
  assert.equal((await handleRequest(req("/unknown", {}), envMock())).status, 404);
});

test("requires signup consent", async () => {
  const e = envMock();
  const { email_consent, ...withoutConsent } = validSignup;
  const r = await handleRequest(req("/beta-signup", withoutConsent), e);
  assert.equal(r.status, 400);
  assert.equal(e.calls.length, 0);
});

test("stores a valid signup", async () => {
  const e = envMock();
  const r = await handleRequest(req("/beta-signup", validSignup), e);
  assert.equal(r.status, 201);
  assert.equal(e.calls.length, 1);
  assert.match(e.calls[0].sql, /INSERT INTO beta_signups/);
});

test("enforces the signup rate limit", async () => {
  const e = envMock({ rateLimit: null });
  const r = await handleRequest(req("/beta-signup", validSignup, { "CF-Connecting-IP": "203.0.113.10" }), e);
  assert.equal(r.status, 429);
  assert.equal(r.headers.get("Retry-After"), "3600");
  assert.equal(e.calls.length, 2);
});

test("returns the remaining signup rate-limit window", async () => {
  const started = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const e = envMock({ rateLimit: null, rateWindowStart: started });
  const r = await handleRequest(req("/beta-signup", validSignup, { "CF-Connecting-IP": "203.0.113.11" }), e);
  assert.equal(r.status, 429);
  const retry = Number(r.headers.get("Retry-After"));
  assert.ok(retry >= 1790 && retry <= 1800, retry);
});

test("requires explicit deletion confirmation", async () => {
  const e = envMock();
  const r = await handleRequest(req("/account-deletion-request", { email: "test@example.com", confirm: false }), e);
  assert.equal(r.status, 400);
  assert.equal(e.calls.length, 0);
});

test("stores deletion receipts and uses an idempotent daily upsert", async () => {
  const e = envMock();
  const r = await handleRequest(req("/account-deletion-request", { email: "test@example.com", confirm: true }), e);
  assert.equal(r.status, 202);
  assert.equal(e.calls.length, 1);
  assert.match(e.calls[0].sql, /ON CONFLICT\(email,requested_on\) DO UPDATE/);
  assert.match(e.calls[0].sql, /COUNT\(\*\).*<200/);
});

test("does not depend on Supabase or trust bearer tokens for deletion identity", async () => {
  const e = envMock();
  const r = await handleRequest(
    req("/account-deletion-request", { email: "  TEST@example.com ", confirm: true }, { Authorization: "Bearer stale-or-supabase-token" }),
    e,
  );
  assert.equal(r.status, 202);
  assert.equal(e.calls.length, 1);
  assert.equal(e.calls[0].values[1], "test@example.com");
  assert.equal(e.calls[0].values[2], null);
  assert.equal(e.calls[0].values[3], 0);
});

test("rejects invalid deletion email addresses", async () => {
  const e = envMock();
  const r = await handleRequest(req("/account-deletion-request", { email: "not-an-email", confirm: true }), e);
  assert.equal(r.status, 400);
  assert.equal(e.calls.length, 0);
});
test("returns service unavailable when the daily deletion cap blocks a new request", async () => {
  const e = envMock({ deletion: null });
  const r = await handleRequest(req("/account-deletion-request", { email: "new@example.com", confirm: true }), e);
  assert.equal(r.status, 503);
});
