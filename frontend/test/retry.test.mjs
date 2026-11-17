import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchWithRetry } from '../src/api/retry.ts'

test('retries only network failures, up to three attempts, including POST', async () => {
  const originalFetch = globalThis.fetch
  let calls = 0
  try {
    globalThis.fetch = async (_url, init) => {
      calls++
      assert.equal(init.method, 'POST')
      if (calls < 3) throw new TypeError('network disconnected')
      return new Response(null, { status: 201 })
    }
    assert.equal((await fetchWithRetry('/products', { method: 'POST', body: '{}' })).status, 201)
    assert.equal(calls, 3)

    calls = 0
    globalThis.fetch = async () => { calls++; throw new TypeError('network disconnected') }
    await assert.rejects(fetchWithRetry('/products', { method: 'POST', body: '{}' }), TypeError)
    assert.equal(calls, 3)

    calls = 0
    globalThis.fetch = async () => { calls++; return new Response(null, { status: 503 }) }
    assert.equal((await fetchWithRetry('/products', { method: 'POST' })).status, 503)
    assert.equal(calls, 1)

    calls = 0
    const controller = new AbortController()
    controller.abort()
    globalThis.fetch = async () => { calls++; throw new TypeError('network disconnected') }
    await assert.rejects(fetchWithRetry('/products', { signal: controller.signal }), TypeError)
    assert.equal(calls, 1)
  } finally {
    globalThis.fetch = originalFetch
  }
})
