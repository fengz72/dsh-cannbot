import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AuthManager } from '../lib/auth.js'
import { CatalogStore, fetchCatalog } from '../lib/catalog.js'
import { reasoningOf, thinkingParams } from '../lib/capabilities.js'
import { createTransport } from '../lib/http.js'
import { providerFailure } from '../lib/errors.js'

test('concurrent requests share login and renew a short token halfway through its lifetime', async t => {
  let now = 100000
  t.mock.method(Date, 'now', () => now)
  let calls = 0
  const auth = new AuthManager(async (url, init) => {
    assert.match(url, /auth\/authenticate$/)
    assert.equal(init.headers['x-api-vkey'], 'vk-test')
    assert.equal(JSON.parse(init.body).type, 'cli')
    return Response.json({ accessToken: 't' + ++calls, expiresIn: 60 })
  }, ' vk-test ')
  const first = await Promise.all(Array.from({ length: 10 }, () => auth.credentials()))
  assert.ok(first.every(x => x.token === 't1'))
  now += 29999
  assert.equal((await auth.credentials()).token, 't1')
  now++
  assert.equal((await auth.credentials()).token, 't2')
  assert.equal(calls, 2)
})

test('one cancellation leaves the shared login running', async () => {
  const pending = Promise.withResolvers()
  const auth = new AuthManager(() => pending.promise, 'test')
  const controller = new AbortController()
  const first = auth.credentials(controller.signal)
  const second = auth.credentials()
  controller.abort()
  await assert.rejects(first, { name: 'AbortError' })
  pending.resolve(Response.json({ accessToken: 'valid' }))
  assert.equal((await second).token, 'valid')
})

test('persistent 401 retries once, 403 does not retry', async () => {
  for (const status of [401, 403]) {
    let attempts = 0
    const auth = new AuthManager(async () => Response.json({ accessToken: 'a' }), 'test')
    await auth.authorized(async () => {
      attempts++
      return new Response('', { status })
    }, auth.signal)
    assert.equal(attempts, status === 401 ? 2 : 1)
  }
})

test('malformed VK, error bodies, redirects to another origin and diagnostic leaks', async () => {
  const transport = createTransport()
  assert.throws(() => transport.request('https://example.com', {}))
  await assert.rejects(new AuthManager(null, 'abc\nxyz').credentials(), { code: 'INVALID_CREDENTIAL' })
  const auth = new AuthManager(async () => new Response('vk-secret', { status: 401 }), 'vk-secret')
  await assert.rejects(auth.credentials(), e => e.code === 'AUTH' && !e.message.includes('vk-secret'))
  assert.doesNotMatch(providerFailure(400, 'vk-secret', null, ['vk-secret']).message, /vk-secret/)
  assert.equal(providerFailure(403, 'model test not allowed').code, 'MODEL_UNSUPPORTED')
})

test('catalog pagination, status filter, duplicate IDs and preservation after a partial fetch', async () => {
  let fail = false
  const auth = new AuthManager(async () => Response.json({ accessToken: 'secret' }), 'test')
  const load = () => fetchCatalog(auth, async (url, init) => {
    assert.equal(init.headers.authorization, 'Bearer secret')
    const page = Number(new URL(url).searchParams.get('page'))
    if (fail && page === 2) return new Response('', { status: 500 })
    return Response.json({ page, totalPages: 2, models: [
      { model: 'inactive', status: 0 }, { model: 'a' }, { model: 'm' + page, status: 1 },
    ] })
  })
  const store = new CatalogStore(load, () => {})
  await store.refresh()
  assert.deepEqual(store.models.map(m => m.id), ['a', 'm1', 'm2'])
  fail = true
  await store.refresh()
  assert.equal(store.status.lastFailure, 'server')
  assert.equal(store.models.length, 3)
})

test('disposed catalog never publishes late account data', async () => {
  let count = 0
  const pending = Promise.withResolvers()
  const store = new CatalogStore(() => pending.promise, () => count++)
  const done = store.refresh()
  store.dispose()
  pending.resolve({ models: [{ id: 'late' }], keys: new Map() })
  await done
  assert.equal(count, 0)
  assert.deepEqual(store.models, [])
})

test('family-specific thinking', () => {
  assert.deepEqual(thinkingParams('deepseek-v4', 'off'), { thinking: { type: 'disabled' } })
  assert.deepEqual(thinkingParams('qwen3', 'off'), { reasoning_effort: 'none' })
  assert.deepEqual(reasoningOf('glm-5.4').efforts.map(x => x.id), ['low', 'high', 'max'])
  assert.equal(reasoningOf('unknown'), undefined)
})
