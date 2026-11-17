import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'

test('email validation and form values handle long input and files', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  try {
    const { validEmail, validateRegistration } = await vite.ssrLoadModule('/src/auth/credentials.ts')
    const { formString, validateNewUser } = await vite.ssrLoadModule('/src/features/users/types.ts')
    assert.equal(validEmail('person@sub.example.com'), true)
    assert.equal(validEmail(`person@${'a'.repeat(100_000)}`), false)
    assert.equal(validEmail('person@@example.com'), false)
    assert.equal(validateRegistration(' person@example.com ', 'Password123!'), '')
    assert.equal(validateNewUser({ name: 'Ana', email: 'ana@example.com', password: '123456789012', role: 'client' }), '')
    const data = new FormData()
    data.set('name', 'Ana')
    data.set('file', new Blob(['data']), 'file.txt')
    assert.equal(formString(data, 'name'), 'Ana')
    assert.equal(formString(data, 'file'), '')
    assert.equal(formString(data, 'missing'), '')
  } finally {
    await vite.close()
  }
})

test('image reader rejects a non-text result', async () => {
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  const originalFileReader = globalThis.FileReader
  try {
    const { fileToBase64 } = await vite.ssrLoadModule('/src/features/products/types.ts')
    globalThis.FileReader = class {
      result = new ArrayBuffer(1)
      readAsDataURL() { this.onload() }
    }
    await assert.rejects(fileToBase64(new Blob(['image'])), /No se pudo leer la imagen/)
  } finally {
    globalThis.FileReader = originalFileReader
    await vite.close()
  }
})
