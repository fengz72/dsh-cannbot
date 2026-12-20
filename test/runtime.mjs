import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { Context } from '@deepseek-ai/cordis'
import { LlmRuntime } from '@deepseek-ai/dsh-llm'
import { mount } from '../lib/index.js'

test('native LlmRuntime resolves catalog, projects attachments, streams text and releases the route', async t => {
  const ctx = new Context()
  t.after(() => ctx.fiber.dispose())
  new LlmRuntime(ctx)
  const data = Buffer.from('image')
  ctx.provide('attachments', {
    imageHostPath: () => undefined,
    readImageRequest: async ref => ({ attachment: ref, mediaType: ref.mediaType, data, bytes: data.length }),
  })
  let body
  const request = async (url, init) => {
    if (url.endsWith('/authenticate')) return Response.json({ accessToken: 'test-token' })
    if (url.includes('/models/list')) return Response.json({ models: [{ model: 'glm-5.4' }] })
    body = JSON.parse(init.body)
    return new Response('data: {"choices":[{"delta":{"content":"ok"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n')
  }
  const release = mount(ctx, {}, { request, close() {} }, { CANNBOT_VK: 'vk-test' })
  await setImmediate()
  assert.equal((await ctx.llm.listModels('cannbot'))[0].id, 'glm-5.4')
  const model = await ctx.llm.resolveModelInfo('cannbot', 'glm-5.4')
  assert.equal(model.reasoning.efforts[0].id, 'low')
  const attachment = { attachmentId: 'test', mediaType: 'image/png', bytes: data.length, width: 64, height: 64 }
  const chunks = await Array.fromAsync(ctx.llm.stream({
    model: model.id, provider: 'cannbot', reasoningEffort: 'low',
    messages: [{ id: 'm', role: 'user', source: { kind: 'user' },
      content: [{ type: 'text', text: 'test' }, { type: 'image', attachment }] }],
  }))
  assert.equal(body.reasoning_effort, 'low')
  assert.equal(body.messages[0].content.at(-1).image_url.url, 'data:image/png;base64,' + data.toString('base64'))
  assert.equal(chunks.find(c => c.type === 'text-delta').text, 'ok')
  release()
  assert.equal(ctx.llm.listProviders().length, 0)
})
