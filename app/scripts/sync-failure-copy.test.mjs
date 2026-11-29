import test from "node:test"
import assert from "node:assert/strict"
import { syncFailureMessage } from "../src/features/sync/syncFailureCopy.ts"

test("sync failure copy identifies Supabase authorization, duplicate, and transport errors", () => {
  assert.match(syncFailureMessage({ code: "42501", message: "new row violates row-level security policy" }), /izin akun|server/i)
  assert.match(syncFailureMessage({ code: "23505", message: "duplicate key value violates unique constraint" }), /sudah ada/i)
  assert.match(syncFailureMessage({ message: "Failed to fetch" }), /layanan sinkronisasi/i)
})

test("invalid text representation points to the affected record type without showing its value", () => {
  const message = syncFailureMessage(
    { code: "22P02", message: 'invalid input syntax for type uuid: "anc-123-secret"' },
    "anc_visits",
  )
  assert.match(message, /Jadwal ANC/)
  assert.match(message, /UUID/)
  assert.doesNotMatch(message, /anc-123-secret/)
})
