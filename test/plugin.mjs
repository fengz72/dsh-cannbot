import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import { Readable } from 'node:stream'
import { setImmediate } from 'node:timers/promises'
import { Config, mount } from '../lib/index.js'
import { RECORD } from '../lib/credentials.js'

async function host(t, env = {}, chat, saved) {
  const root = new Context()
  t.after(() => root.fiber.dispose())
  const state = { calls: [], saved }
  root.provide('llm', { registerAdapter(ids, adapter) {
    assert.deepEqual(ids, ['cannbot'])
    state.adapter = adapter
    return () => {}
  } })
  root.provide('credentials', {
    readRecord: async () => state.saved,
    modifyRecord: async (key, fn) => {
      assert.equal(key, RECORD)
      if (state.writeError) throw state.writeError
      state.saved = await fn(state.saved)
      root.emit('credentials/record-updated', key)
    },
    deleteRecord: async key => {
      state.saved = undefined
      root.emit('credentials/record-updated', key)
    },
  })
  root.provide('webServer', { register(route) {
    state.route = route
    return () => {}
  } })
  const request = async (url, init) => {
    state.calls.push({ url, init })
    if (url.endsWith('/authenticate')) {
      const key = init.headers['x-api-vkey']
      if (key === 'bad') return new Response('denied', { status: 401 })
      return Response.json({ accessToken: 'secret-' + key })
    }
    if (url.includes('/models/list')) {
      const id = init.headers.authorization.endsWith('second') ? 'qwen3' : 'glm-5.4'
      return Response.json({ models: [{ model: id, maxTokens: 256, contextLength: 1024 }] })
    }
    if (url.endsWith('/models/personal')) return Response.json({
      success: true, data: { personalModels: [{ model: 'glm-5.4', apiKey: 'row-key' }],
        builtinModels: [{ model: 'glm-5.4', apiKey: 'wrong' }] },
    })
    return chat(init)
  }
  const plugin = { name: 'llm-cannbot', inject: ['llm'], Config,
    apply: (ctx, config) => mount(ctx, config, { request, close() {} }, env) }
  await root.plugin(plugin)
  await setImmediate()
  state.web = async (action, vk, headers = {}, remoteAddress = '127.0.0.1', peer) => {
    const req = Object.assign(Readable.from([JSON.stringify({ action, vk })]), {
      socket: { remoteAddress }, method: action ? 'POST' : 'GET',
      headers: { host: 'localhost:8080', origin: 'http://localhost:8080', 'x-dsh-cannbot': '1',
        'content-type': 'application/json', ...headers },
    })
    const result = {}
    await state.route.handler(req, {
      writeHead(code) { result.code = code },
      end(body) { result.body = JSON.parse(body) },
    }, peer)
    return result
  }
  state.stream = () => Array.fromAsync(state.adapter.stream({
    model: 'glm-5.4', messages: [{ role: 'user', content: [{ type: 'text', text: 'test' }] }],
  }))
  return state
}

test('Cordis login, failed replacement, account switching, refresh and logout', async t => {
  const s = await host(t)
  assert.deepEqual(await s.adapter.listModels(), [])
  await assert.rejects(s.stream(), { code: 'MISSING_CREDENTIAL' })
  const result = await s.web('login', 'vk-first')
  assert.equal(result.code, 200)
  assert.doesNotMatch(JSON.stringify(result), /vk-first|secret-/)
  assert.deepEqual(s.saved, { kind: 'api-key', key: 'vk-first' })
  assert.equal((await s.adapter.listModels())[0].id, 'glm-5.4')
  assert.deepEqual(await s.web('login', 'bad'), { code: 400, body: { error: 'auth' } })
  assert.equal(s.saved.key, 'vk-first')
  await s.web('login', 'vk-second')
  assert.deepEqual((await s.web('refresh')).body.models.map(m => m.id), ['qwen3'])
  await s.web('logout')
  assert.equal(s.saved, undefined)
  assert.deepEqual(await s.adapter.listModels(), [])
})

test('auth input and credential store failures are distinct and do not leak secrets', async t => {
  const s = await host(t)
  assert.equal((await s.web('login', 'vk with space')).body.error, 'invalid')
  assert.equal(s.calls.length, 0)
  s.writeError = new Error('secret details')
  assert.deepEqual(await s.web('login', 'vk-test'), { code: 400, body: { error: 'storage' } })
  assert.equal((await s.web()).body.source, 'none')
})

test('Desktop forwards account actions without Origin after DSH owner authentication', async t => {
  const s = await host(t)
  const owner = { principal: { kind: 'owner' }, signal: new AbortController().signal }
  const desktop = (action, headers = {}, peer = owner) => s.web(action, 'vk-desktop',
    { host: '127.0.0.1:3030', origin: undefined, ...headers }, '127.0.0.1', peer)
  assert.equal(s.route.auth, 'required')
  assert.equal((await desktop('login')).code, 200)
  assert.equal(s.saved.key, 'vk-desktop')
  assert.equal((await desktop('refresh')).body.modelCount, 1)
  assert.equal((await desktop('logout', { origin: 'https://other' })).code, 403)
  assert.equal((await desktop('logout', { 'sec-fetch-site': 'cross-site' })).code, 403)
  assert.equal((await desktop('logout', { 'x-dsh-cannbot': undefined })).code, 403)
  assert.equal((await desktop('logout', { 'content-type': 'text/plain' })).code, 403)
  assert.equal((await desktop('logout', {}, { principal: { kind: 'guest' } })).code, 403)
  assert.equal((await desktop('logout', {}, { ...owner, signal: AbortSignal.abort() })).code, 403)
  assert.equal(s.saved.key, 'vk-desktop')
  assert.equal((await desktop('logout')).code, 200)
  assert.equal(s.saved, undefined)
})

test('account handler rejects foreign origins, missing custom headers and remote peers', async t => {
  const s = await host(t)
  for (const headers of [{ origin: 'https://other' }, { origin: undefined }, { 'x-dsh-cannbot': undefined },
    { host: 'other', origin: 'http://other' }]) {
    assert.equal((await s.web('login', 'vk', headers)).code, 403)
  }
  assert.equal((await s.web(undefined, undefined, {}, '192.0.2.1')).code, 403)
  assert.equal(s.calls.length, 0)
})

function sse(...events) {
  return new Response(events.map(e => 'data: ' + JSON.stringify(e) + '\n\n').join('') + 'data: [DONE]\n\n')
}

test('env precedence, metadata, one 401 retry, tool call and disjoint usage', async t => {
  const calls = []
  const s = await host(t, { CANNBOT_VK: 'vk-env' }, init => {
    calls.push(init)
    if (calls.length === 1) return new Response('', { status: 401 })
    return sse({ choices: [{ delta: { reasoning_content: 'thinking', tool_calls: [
      { index: 0, id: 'id', function: { name: 'test', arguments: '{}' } },
    ] }, finish_reason: 'tool_calls' }] }, { usage: { prompt_tokens: 5, completion_tokens: 2, prompt_cache_hit_tokens: 3 } })
  }, { kind: 'api-key', key: 'stored' })
  assert.equal((await s.web()).body.source, 'env')
  assert.equal((await s.web('logout')).code, 400)
  const meta = await s.adapter.resolveModel('cannbot', 'glm-5.4')
  assert.deepEqual(meta.inputModalities, ['text', 'image'])
  assert.equal(meta.defaultMaxTokens, 256)
  const chunks = await s.stream()
  assert.equal(calls.length, 2)
  assert.equal(calls[0].headers.Authorization, 'Bearer secret-vk-env')
  assert.equal(calls[0].headers['x-api-vkey'], 'vk-env')
  assert.equal(calls[0].headers['api-key'], undefined)
  assert.equal(chunks.at(-1).reason.kind, 'tool-calls')
  assert.equal(chunks.find(c => c.type === 'usage').usage.inputTokens, 2)
  assert.equal(chunks.find(c => c.type === 'reasoning-delta').text, 'thinking')
})

test('stored key, personal row priority and secret-free status', async t => {
  let headers
  const s = await host(t, { CANNBOT_CATALOG: 'personal' }, init => {
    headers = init.headers
    return sse({ choices: [{ delta: { content: 'hello' }, finish_reason: 'stop' }] })
  }, { kind: 'api-key', key: 'vk-stored' })
  assert.equal((await s.stream()).at(-1).reason.kind, 'stop')
  assert.equal(headers['api-key'], 'row-key')
  assert.equal(headers['x-api-vkey'], 'row-key')
  assert.doesNotMatch(JSON.stringify(await s.web()), /row-key|vk-stored|secret-/)
})

test('no replay after in-band stream errors', async t => {
  let count = 0
  const s = await host(t, { CANNBOT_VK: 'test' }, () => {
    count++
    return sse({ choices: [{ delta: { content: 'hello' } }] }, { error: { status: 401 } })
  })
  await assert.rejects(s.stream(), { code: 'AUTH' })
  assert.equal(count, 1)
})
