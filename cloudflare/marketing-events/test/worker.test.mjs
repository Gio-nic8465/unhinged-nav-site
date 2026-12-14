import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../src/index.mjs";

const origin = "https://unhingednav.com";
const valid = {
  event: "page_view",
  path: "/",
  source: "direct",
  medium: "direct",
  campaign: "first-wave",
};

function mockEnv() {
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
            };
          },
        };
      },
    },
  };
}

test("rejects requests from unapproved origins", async () => {
  const env = mockEnv();
  const response = await handleRequest(new Request("https://worker.test", {
    method: "POST",
    headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
    body: JSON.stringify(valid),
  }), env);
  assert.equal(response.status, 403);
  assert.equal(env.calls.length, 0);
});

test("answers CORS preflight for approved origin", async () => {
  const response = await handleRequest(new Request("https://worker.test", {
    method: "OPTIONS",
    headers: { Origin: origin },
  }), mockEnv());
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
});

test("rejects invalid event values without writing", async () => {
  const env = mockEnv();
  const response = await handleRequest(new Request("https://worker.test", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ ...valid, event: "capture_email" }),
  }), env);
  assert.equal(response.status, 400);
  assert.equal(env.calls.length, 0);
});

test("writes one aggregate event to D1", async () => {
  const env = mockEnv();
  const response = await handleRequest(new Request("https://worker.test", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(valid),
  }), env);
  assert.equal(response.status, 204);
  assert.equal(env.calls.length, 1);
  assert.match(env.calls[0].sql, /ON CONFLICT/);
  assert.equal(env.calls[0].values.length, 6);
  assert.equal(env.calls[0].values[1], "page_view");
});

test("rejects oversized event payloads", async () => {
  const env = mockEnv();
  const response = await handleRequest(new Request("https://worker.test", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: "x".repeat(1100),
  }), env);
  assert.equal(response.status, 413);
  assert.equal(env.calls.length, 0);
});
