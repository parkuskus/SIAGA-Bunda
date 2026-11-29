import test from "node:test";
import assert from "node:assert/strict";
import { createReminderHandler } from "./handler.ts";

const at = (time = "2026-11-29T02:00:00.000Z") => new Date(time);

function harness({ authorized = true, subscriptions = [], reminders = [], visits = [], doseLogs = [], claimError, pushError, env = {
  VAPID_PUBLIC_KEY: "public", VAPID_PRIVATE_KEY: "private", VAPID_SUBJECT: "mailto:test@example.test",
}, now = at() } = {}) {
  const calls = { sent: [], inserted: [], deleted: [], vapid: [] };
  const db = {
    async rpc(name, args) {
      calls.rpc = [name, args];
      return { data: authorized, error: null };
    },
    from(table) {
      const query = { table, action: "select", filters: {}, values: null };
      const builder = {
        select() { query.action = "select"; return builder; },
        insert(values) { query.action = "insert"; query.values = values; calls.inserted.push([table, values]); return builder; },
        delete() { query.action = "delete"; calls.deleted.push([table, query.filters]); return builder; },
        eq(key, value) { query.filters[key] = value; return builder; },
        then(resolve, reject) {
          let result;
          if (query.action === "insert") result = { error: claimError ?? null };
          else if (query.action === "delete") result = { error: null };
          else if (table === "push_subscriptions") result = { data: subscriptions, error: null };
          else if (table === "supplement_reminders") result = { data: reminders, error: null };
          else if (table === "anc_visits") result = { data: visits, error: null };
          else if (table === "dose_logs") result = { data: doseLogs, error: null };
          else result = { data: [], error: null };
          return Promise.resolve(result).then(resolve, reject);
        },
      };
      return builder;
    },
  };
  const push = {
    setVapidDetails(...args) { calls.vapid.push(args); },
    async sendNotification(subscription, payload, options) {
      calls.sent.push({ subscription, payload: JSON.parse(payload), options });
      if (pushError) throw pushError;
    },
  };
  return {
    calls,
    handler: createReminderHandler({ db, push, now: () => now, env, logger: { error() {}, warn() {} } }),
  };
}

const request = (secret = "secret") => new Request("https://function.test/dispatch-reminders", {
  method: "POST",
  headers: { "x-reminder-secret": secret },
});

test("rejects a wrong dispatch secret before loading subscriptions", async () => {
  const { handler, calls } = harness({ authorized: false });
  const response = await handler(request());
  assert.equal(response.status, 401);
  assert.equal(calls.rpc[0], "verify_reminder_dispatch");
  assert.equal(calls.sent.length, 0);
});

test("requires VAPID configuration before loading subscriptions", async () => {
  const { handler, calls } = harness({ env: {} });
  const response = await handler(request());
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, "VAPID is not configured");
  assert.equal(calls.sent.length, 0);
});

test("sends only to trusted push endpoints", async () => {
  const subscriptions = [
    { id: "trusted", user_id: "u1", endpoint: "https://fcm.googleapis.com/push/1", p256dh: "key", auth: "auth", time_zone: "UTC" },
    { id: "untrusted", user_id: "u1", endpoint: "https://attacker.example/push", p256dh: "key", auth: "auth", time_zone: "UTC" },
  ];
  const reminders = [{ id: "r1", client_id: "r1", nama_suplemen: "Zat besi", waktu: "02:00", status_aktif: true }];
  const { handler, calls } = harness({ subscriptions, reminders });
  const response = await handler(request());
  assert.equal(response.status, 200);
  assert.equal((await response.json()).sent, 1);
  assert.equal(calls.sent.length, 1);
  assert.equal(calls.inserted.length, 1);
});

test("does not send a duplicate delivery after its claim already exists", async () => {
  const subscriptions = [{ id: "s1", user_id: "u1", endpoint: "https://fcm.googleapis.com/push/1", p256dh: "key", auth: "auth", time_zone: "UTC" }];
  const reminders = [{ id: "r1", client_id: "r1", nama_suplemen: "Zat besi", waktu: "02:00", status_aktif: true }];
  const { handler, calls } = harness({ subscriptions, reminders, claimError: { code: "23505" } });
  const response = await handler(request());
  assert.equal(response.status, 200);
  assert.equal((await response.json()).sent, 0);
  assert.equal(calls.sent.length, 0);
});

test("clears the delivery claim when push provider fails", async () => {
  const subscriptions = [{ id: "s1", user_id: "u1", endpoint: "https://fcm.googleapis.com/push/1", p256dh: "key", auth: "auth", time_zone: "UTC" }];
  const reminders = [{ id: "r1", client_id: "r1", nama_suplemen: "Zat besi", waktu: "02:00", status_aktif: true }];
  const { handler, calls } = harness({ subscriptions, reminders, pushError: new Error("provider unavailable") });
  const response = await handler(request());
  assert.equal(response.status, 200);
  assert.equal((await response.json()).sent, 0);
  assert.equal(calls.sent.length, 1);
  assert.equal(calls.deleted.some(([table]) => table === "reminder_deliveries"), true);
});

test("skips doses already marked taken or skipped", async () => {
  const subscriptions = [{ id: "s1", user_id: "u1", endpoint: "https://fcm.googleapis.com/push/1", p256dh: "key", auth: "auth", time_zone: "UTC" }];
  const reminders = [{ id: "r1", client_id: "r1", nama_suplemen: "Zat besi", waktu_list: ["02:00", "02:01", "02:02"], status_aktif: true }];
  const doseLogs = [
    { suplemen_id: "r1", waktu: "02:00", status: "taken" },
    { suplemen_id: "r1", waktu: "02:01", status: "skip" },
  ];
  const { handler, calls } = harness({ subscriptions, reminders, doseLogs, now: at("2026-11-29T02:02:00.000Z") });
  const response = await handler(request());
  assert.equal(response.status, 200);
  assert.equal((await response.json()).sent, 1);
  assert.equal(calls.sent.length, 1);
  assert.equal(calls.sent[0].payload.tag, "medicine:r1:2026-11-29:02:02");
});

test("does not dispatch outside the two-minute late window", async () => {
  const subscriptions = [{ id: "s1", user_id: "u1", endpoint: "https://fcm.googleapis.com/push/1", p256dh: "key", auth: "auth", time_zone: "UTC" }];
  const reminders = [{ id: "r1", client_id: "r1", nama_suplemen: "Zat besi", waktu: "01:57", status_aktif: true }];
  const { handler, calls } = harness({ subscriptions, reminders });
  await handler(request());
  assert.equal(calls.sent.length, 0);
});

test("dispatches at the inclusive two-minute late-window boundary", async () => {
  const subscriptions = [{ id: "s1", user_id: "u1", endpoint: "https://fcm.googleapis.com/push/1", p256dh: "key", auth: "auth", time_zone: "UTC" }];
  const reminders = [{ id: "r1", client_id: "r1", nama_suplemen: "Zat besi", waktu: "02:00", status_aktif: true }];
  const { handler, calls } = harness({ subscriptions, reminders, now: at("2026-11-29T02:02:00.000Z") });
  await handler(request());
  assert.equal(calls.sent.length, 1);
});
