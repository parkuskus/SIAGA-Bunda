import test from "node:test";
import assert from "node:assert/strict";
import { createDeleteAccountHandler } from "./handler.ts";

const user = { id: "test-user" };
const request = (token = "valid") => new Request("http://local/delete-account", {
  method: "POST",
  headers: token ? { Authorization: `Bearer ${token}` } : {},
});

function dependencies(overrides = {}) {
  const calls = { authenticated: [], listed: [], moved: [], removed: [], deleted: [] };
  const bucket = {
    list: async (folder, options) => {
      calls.listed.push([folder, options]);
      return { data: [], error: null };
    },
    move: async (from, to) => {
      calls.moved.push([from, to]);
      return { error: null };
    },
    remove: async (paths) => {
      calls.removed.push(paths);
      return { error: null };
    },
    exists: async () => ({ data: true, error: null }),
  };
  return {
    calls,
    dependencies: {
      authenticate: async (token) => {
        calls.authenticated.push(token);
        return user;
      },
      hasMfa: async () => true,
      bucket,
      deleteUser: async (userId) => {
        calls.deleted.push(userId);
        return { error: null };
      },
      operationId: () => "operation",
      ...overrides,
    },
  };
}

test("rejects unauthenticated requests before touching storage or Auth deletion", async () => {
  const { calls, dependencies: deps } = dependencies();
  const response = await createDeleteAccountHandler(deps)(request(null));
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "unauthorized" });
  assert.deepEqual(calls.authenticated, []);
  assert.deepEqual(calls.listed, []);
  assert.deepEqual(calls.deleted, []);
});

test("requires MFA before listing storage or deleting the account", async () => {
  const { calls, dependencies: deps } = dependencies({ hasMfa: async () => false });
  const response = await createDeleteAccountHandler(deps)(request());
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: "mfa_required" });
  assert.deepEqual(calls.listed, []);
  assert.deepEqual(calls.deleted, []);
});

test("returns avatar cleanup error when storage listing fails", async () => {
  const { calls, dependencies: deps } = dependencies({
    bucket: {
      list: async () => ({ data: null, error: new Error("storage failure") }),
      move: async () => ({ error: null }),
      remove: async () => ({ error: null }),
      exists: async () => ({ data: true, error: null }),
    },
  });
  const response = await createDeleteAccountHandler(deps)(request());
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "avatar_cleanup_failed" });
  assert.deepEqual(calls.deleted, []);
});

test("reports failed rollback after account deletion failure", async () => {
  const bucket = {
    list: async () => ({ data: [{ id: "file-id", name: "avatar.png" }], error: null }),
    move: async (_from, to) => ({ error: to.includes(".delete-") ? null : new Error("restore failure") }),
    remove: async () => ({ error: null }),
    exists: async () => ({ data: false, error: null }),
  };
  const { calls, dependencies: deps } = dependencies({
    bucket,
    deleteUser: async (userId) => {
      calls.deleted.push(userId);
      return { error: new Error("delete failure") };
    },
  });
  const response = await createDeleteAccountHandler(deps)(request());
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "avatar_restore_failed" });
  assert.deepEqual(calls.deleted, [user.id]);
});

test("restores avatars and reports account deletion failure when rollback succeeds", async () => {
  const { calls, dependencies: deps } = dependencies({
    bucket: {
      list: async () => ({ data: [{ id: "file-id", name: "avatar.png" }], error: null }),
      move: async (from, to) => {
        calls.moved.push([from, to]);
        return { error: null };
      },
      remove: async () => ({ error: null }),
      exists: async () => ({ data: true, error: null }),
    },
    deleteUser: async () => ({ error: new Error("delete failure") }),
  });
  const response = await createDeleteAccountHandler(deps)(request());
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "account_delete_failed" });
  assert.deepEqual(calls.moved, [
    ["test-user/avatar.png", "test-user/.delete-operation/avatar.png"],
    ["test-user/.delete-operation/avatar.png", "test-user/avatar.png"],
  ]);
});

test("deletes the authenticated account and its avatars on success", async () => {
  const { calls, dependencies: deps } = dependencies({
    bucket: {
      list: async (folder) => ({
        data: folder ? [{ id: "file-id", name: "avatar.png" }] : [],
        error: null,
      }),
      move: async (from, to) => {
        calls.moved.push([from, to]);
        return { error: null };
      },
      remove: async (paths) => {
        calls.removed.push(paths);
        return { error: null };
      },
      exists: async () => ({ data: true, error: null }),
    },
  });
  const response = await createDeleteAccountHandler(deps)(request());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { deleted: "true" });
  assert.deepEqual(calls.deleted, [user.id]);
  assert.deepEqual(calls.removed, [["test-user/.delete-operation/avatar.png"]]);
});
