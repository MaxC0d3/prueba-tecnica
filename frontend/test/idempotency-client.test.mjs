import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'

test('one write keeps its idempotency key across network retries', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  const originalFetch = globalThis.fetch
  const originalDocument = globalThis.document
  const seen = []
  try {
    globalThis.document = { cookie: '' }
    const { api } = await vite.ssrLoadModule('/src/api/client.ts')
    globalThis.fetch = async (_url, init) => {
      seen.push(init.headers.get('Idempotency-Key'))
      if (seen.length === 1) throw new TypeError('network disconnected')
      return Response.json({ ok: true })
    }

    await api('/products', { method: 'POST', body: '{}' })
    assert.match(seen[0], /^[0-9a-f-]{36}$/i)
    assert.equal(seen[1], seen[0])

    await api('/products', { method: 'POST', body: '{}' })
    assert.notEqual(seen[2], seen[0])

    await api('/products')
    assert.equal(seen[3], null)

    await api('/products', { method: 'PATCH', headers: { 'Idempotency-Key': 'caller-key' }, body: '{}' })
    assert.equal(seen[4], 'caller-key')
  } finally {
    globalThis.fetch = originalFetch
    globalThis.document = originalDocument
    await vite.close()
  }
})
