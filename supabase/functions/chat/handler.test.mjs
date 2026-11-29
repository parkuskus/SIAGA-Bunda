import test from "node:test";
import assert from "node:assert/strict";
import { createChatHandler } from "./handler.ts";

function dependencies(overrides = {}) {
  const calls = [];
  return {
    calls,
    authenticate: async (token) => {
      calls.push(["authenticate", token]);
      return { user: { id: "user-1" }, mfa: true };
    },
    consumeRateLimit: async (userId) => {
      calls.push(["rate", userId]);
      return true;
    },
    embed: async (text) => {
      calls.push(["embed", text]);
      return [0.1];
    },
    retrieve: async (...args) => {
      calls.push(["retrieve", ...args]);
      return { chunks: [] };
    },
    complete: async (...args) => {
      calls.push(["complete", ...args]);
      return new Response(
        'data: {"choices":[{"delta":{"content":"Halo, Bunda."},"finish_reason":null}]}\n\n' +
        'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\n' +
        "data: [DONE]\n\n",
        { headers: { "Content-Type": "text/event-stream" } },
      );
    },
    saveHistory: async (...args) => calls.push(["save", ...args]),
    now: () => 100,
    randomUUID: () => "request-1",
    config: { diagnostics: false },
    ...overrides,
  };
}

const request = (body = {}, authorization = "Bearer access-token", method = "POST") =>
  new Request("https://edge.test/chat", {
    method,
    headers: { ...(authorization ? { Authorization: authorization } : {}), "Content-Type": "application/json" },
    body: method === "POST" ? JSON.stringify(body) : undefined,
  });
const payload = { message: "Apa kabar?", externalConsent: true };

test("rejects unauthenticated requests without calling protected dependencies", async () => {
  const deps = dependencies();
  const response = await createChatHandler({ ...deps, authenticate: async () => null })(request(payload, null));

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "unauthorized" });
  assert.deepEqual(deps.calls, []);
});

test("denies users without MFA", async () => {
  const deps = dependencies({ authenticate: async () => ({ user: { id: "user-1" }, mfa: false }) });
  const response = await createChatHandler(deps)(request(payload));

  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: "mfa_required" });
  assert.equal(deps.calls.some(([name]) => name === "rate"), false);
});

test("rejects invalid payloads and missing external consent before rate limiting", async () => {
  const handler = createChatHandler(dependencies());

  const invalid = await handler(request({ message: " " }));
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: "message kosong" });

  const consent = await handler(request({ message: "Apa kabar?" }));
  assert.equal(consent.status, 403);
  assert.deepEqual(await consent.json(), { error: "persetujuan diperlukan sebelum memakai AI eksternal" });
});

test("returns rate-limit response without contacting providers", async () => {
  const deps = dependencies({ consumeRateLimit: async () => false });
  const response = await createChatHandler(deps)(request(payload));

  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "600");
  assert.deepEqual(await response.json(), { error: "batas penggunaan chat tercapai, coba lagi nanti" });
  assert.equal(deps.calls.some(([name]) => name === "embed"), false);
});

test("maps provider failures to the existing 502 response", async () => {
  const deps = dependencies({ complete: async () => { throw new Error("provider unavailable"); } });
  const response = await createChatHandler(deps)(request(payload));

  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "layanan chat sementara tidak tersedia" });
});

test("streams a mocked answer and persists history through injected dependencies", async () => {
  const deps = dependencies();
  const response = await createChatHandler(deps)(request(payload));
  const text = await response.text();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Chat-Request-ID"), "request-1");
  assert.match(text, /"type":"delta","text":"Halo, Bunda\."/);
  assert.match(text, /"type":"done","answer":"Halo, Bunda\."/);
  assert.deepEqual(deps.calls.map(([name]) => name), ["authenticate", "rate", "embed", "retrieve", "complete", "save"]);
  assert.deepEqual(deps.calls.find(([name]) => name === "save"), [
    "save", "access-token", "user-1", "Apa kabar?", "Halo, Bunda.", [],
  ]);
});
