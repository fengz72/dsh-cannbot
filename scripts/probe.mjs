// Explicit live check. Without --model, no inference requests are sent.
import { parseArgs } from 'node:util'
import { AuthManager } from '../lib/auth.js'
import { fetchCatalog } from '../lib/catalog.js'
import { CannbotAdapter } from '../lib/adapter.js'
import { createTransport } from '../lib/http.js'

const { values: { model, tools } } = parseArgs({
  options: { model: { type: 'string' }, tools: { type: 'boolean' } },
})
const mode = process.env.CANNBOT_CATALOG === 'personal' ? 'personal' : 'list'
if (!process.env.CANNBOT_VK?.trim() || (tools && !model)) {
  console.error('Set CANNBOT_VK first. Usage: npm run probe -- [--model ID [--tools]]')
  process.exit(2)
}
const transport = createTransport()
const auth = new AuthManager(transport.request, process.env.CANNBOT_VK)
const failure = error => error?.code ?? 'NETWORK_ERROR'

async function checkModel(catalog) {
  if (!catalog.models.some(item => item.id === model)) throw new Error('Unknown model')
  const store = { models: catalog.models, keyFor: id => catalog.keys.get(id), refresh() {} }
  const adapter = new CannbotAdapter({}, {
    request: transport.request, account: () => ({ mode, store, auth }),
  })
  adapter.adoptCatalog(catalog.models)
  const messages = [{ role: 'user', content: [{ type: 'text', text: tools
    ? 'Call the ping tool once, then repeat its result.' : 'Reply with PONG.' }] }]
  const definitions = tools ? [{
    name: 'ping', description: 'Returns a short test string.',
    parameters: { type: 'object', properties: {} },
  }] : undefined
  const turn = async () => {
    const chunks = await Array.fromAsync(adapter.stream({
      model, messages, tools: definitions, signal: AbortSignal.timeout(90000),
    }))
    return chunks.filter(c => c.type === 'block-end').map(c => c.block)
  }
  let blocks = await turn()
  if (tools) {
    const calls = blocks.filter(b => b.type === 'tool-call')
    if (calls.length !== 1 || calls[0].name !== 'ping') throw new Error('No ping tool call')
    messages.push({ role: 'assistant', content: blocks },
      { role: 'tool', toolCallId: calls[0].id, content: [{ type: 'text', text: 'PONG' }] })
    blocks = await turn()
  }
  if (!blocks.some(b => b.type === 'text' && /pong/i.test(b.text))) throw new Error('No PONG')
  console.log('Streaming check passed' + (tools ? ' including tool replay.' : '.'))
}

try {
  await auth.credentials()
  console.log('Authenticated. Selected catalog:', mode)
  let selected
  for (const source of ['list', 'personal']) {
    try {
      const catalog = await fetchCatalog(auth, transport.request, source)
      console.log(source, JSON.stringify(catalog.models.map(m => m.id)), 'model keys:', catalog.keys.size)
      if (source === mode) selected = catalog
    } catch (error) {
      console.error(source, failure(error))
    }
  }
  if (!selected) process.exitCode = 1
  else if (model) await checkModel(selected)
} catch (error) {
  console.error('Probe failed:', error.code ?? 'Check model selection, response and network.')
  process.exitCode = 1
} finally {
  auth.dispose()
  await transport.close()
}
