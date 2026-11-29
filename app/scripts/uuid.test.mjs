import test from "node:test"
import assert from "node:assert/strict"
import { createUuid, isUuid } from "../src/data/uuid.ts"

test("UUID fallback keeps cloud primary-key IDs in PostgreSQL UUID format", () => {
  const originalCrypto = globalThis.crypto
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: { getRandomValues: (bytes) => bytes.fill(1) },
  })
  try {
    const id = createUuid()
    assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
    assert.equal(isUuid("anc-123-abc"), false)
    assert.equal(isUuid(id), true)
  } finally {
    Object.defineProperty(globalThis, "crypto", { configurable: true, value: originalCrypto })
  }
})
