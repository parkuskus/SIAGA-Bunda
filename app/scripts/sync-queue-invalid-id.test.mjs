import test from "node:test"
import assert from "node:assert/strict"
import "fake-indexeddb/auto"
import { createServer } from "vite"

Object.defineProperty(globalThis, "navigator", { configurable: true, value: { onLine: true } })
globalThis.syncQueueSent = []
const userId = "a393237a-d293-44af-ab39-3068bf35728a"
const server = await createServer({
  cacheDir: "node_modules/.vite-test-sync-queue-invalid-id",
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
  plugins: [{
    name: "mock-supabase-for-sync-queue-invalid-id",
    enforce: "pre",
    resolveId(id) {
      return /^\.\/supabase(?:\.ts)?$/.test(id) ? "\0supabase-sync-queue-invalid-id" : null
    },
    load(id) {
      if (id !== "\0supabase-sync-queue-invalid-id") return null
      return `
        export const supabase = {
          auth: { getSession: async () => ({ data: { session: { user: { id: "${userId}" } } } }) },
          from: (table) => ({
            insert: (payload) => { globalThis.syncQueueSent.push({ table, payload }); return Promise.resolve({ error: null }) },
            upsert: (payload) => { globalThis.syncQueueSent.push({ table, payload }); return Promise.resolve({ error: null }) },
            delete: () => ({ match: (payload) => { globalThis.syncQueueSent.push({ table, payload }); return Promise.resolve({ error: null }) } }),
          }),
        }
      `
    },
  }],
})

try {
  const { db } = await server.ssrLoadModule("/src/data/db.ts")
  const { flushSyncQueue } = await server.ssrLoadModule("/src/data/sync.ts")
  const legacyId = "demo-1732896000000-abc123"
  await db.screeningResults.put({
    id: legacyId, userId, tipe: "uji", skor: 0, kategori: "HIJAU", detail: {}, createdAt: "2026-11-29T00:00:00.000Z",
  })
  await db.syncQueue.add({
    table: "screening_results",
    op: "insert",
    payload: { id: legacyId, user_id: userId, tipe: "uji", skor: 0, kategori: "HIJAU", detail: {}, created_at: "2026-11-29T00:00:00.000Z" },
    createdAt: "2026-11-29T00:00:00.000Z",
  })

  await flushSyncQueue()

  const local = await db.screeningResults.toArray()
  assert.equal(local.length, 1, "legacy local screening remains available")
  assert.match(local[0].id, /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i)
  assert.deepEqual({ tipe: local[0].tipe, detail: local[0].detail }, { tipe: "uji", detail: {} })
  assert.equal(globalThis.syncQueueSent.length, 1)
  assert.equal(globalThis.syncQueueSent[0].payload.id, local[0].id)
  assert.equal(await db.syncQueue.count(), 0, "successful retry clears only the repaired queue item")
} finally {
  await server.close()
  delete globalThis.syncQueueSent
}
