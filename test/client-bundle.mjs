/**
 * Offline checks for the browser half's registration shape.
 *
 * The client module cannot be rendered without a React runtime, but its loader
 * entry, required services, and the two slot registrations are pure functions
 * of the module and can be exercised with a stub context. This catches a
 * missing `settings.models.footer` or a wrong settings namespace before the
 * page silently renders nothing.
 */
let failures = 0
const fail = (message) => {
  console.error(`FAIL: ${message}`)
  failures += 1
}
const ok = (message) => console.log(`ok   ${message}`)
const eq = (label, actual, expected) => {
  if (Object.is(actual, expected)) ok(`${label} = ${JSON.stringify(actual)}`)
  else fail(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
}
const check = (label, predicate, detail) => {
  if (predicate) ok(label)
  else fail(`${label}${detail === undefined ? '' : `: ${detail}`}`)
}

let entry
globalThis.window = {
  __ModuleLoader__: {
    load(value) { entry = value },
  },
}

await import(`${new URL('../client.js', import.meta.url).href}?test=${Date.now()}`)
check('the client registers a loader entry', entry !== undefined)
eq('the loader id is the package name', entry?.id, 'dsh-cannbot')

const FakeReact = {
  createElement: () => null,
  useCallback: () => {},
  useEffect: () => {},
  useId: () => '',
  useMemo: () => {},
  useRef: () => ({}),
  useState: () => [],
  useSyncExternalStore: () => ({}),
}
const client = entry.factory((name) => {
  if (name === 'react') return FakeReact
  throw new Error(`unexpected client require: ${name}`)
})
eq('the client requires slots and locale', client.inject.join(','), 'slots,locale')

const namespaces = []
const registrations = []
const child = {
  configForms: {
    get: (ns) => {
      namespaces.push(ns)
      return { ns, getSnapshot: () => ({ status: 'ready' }) }
    },
  },
  slots: {
    inject: (_name, callback) => { callback(); return () => {} },
    register: (options, component) => {
      registrations.push({ options, component })
      return () => {}
    },
  },
  effect: (body) => { body(); return () => {} },
}
const ctx = {
  effect: (body) => { body(); return () => {} },
  locale: { register: () => () => {}, bind: () => (key) => key },
  inject: (services, callback) => { if (services.includes('configForms')) callback(child) },
}
client.apply(ctx)

eq(
  'the client registers the Settings section and Models footer',
  registrations.map(({ options }) => `${options.name}:${options.id}`).sort().join(','),
  'settings.models.footer:dsh-cannbot,settings.section:dsh-cannbot',
)
check(
  'the primary settings namespace is llm-cannbot',
  namespaces.includes('llm-cannbot'),
  namespaces.join(','),
)
check(
  'the section registration carries a label',
  typeof registrations.find(({ options }) => options.name === 'settings.section')?.options.label === 'function',
)

delete globalThis.window

if (failures > 0) {
  console.error(`\nFAIL: ${failures} client-bundle check(s) failed.`)
  process.exit(1)
}
console.log('\nPASS: the client loader registers both surfaces against the plugin namespace.')

// Render the panel with a minimal hook harness and submit the actual login form.
const status = { source: 'none', writable: true, models: [], modelCount: 0, catalog: {} }
const elements = []
const render = entry.factory(() => ({
  createElement(type, props, ...children) {
    if (typeof type === 'function') return type({ ...props, children })
    const element = { type, ...props, children }
    elements.push(element)
    return element
  },
  useState: x => [x?.kind === 'loading' ? { kind: 'ready', data: status } : x, () => {}],
  useId: () => 'test', useMemo: fn => fn(), useCallback: fn => fn, useEffect: () => {},
  useRef: current => ({ current }),
  useSyncExternalStore: (_, read) => read(),
}))
registrations.length = 0
render.apply(ctx)
const section = registrations[0]
section.component(section.options.inject())
const input = elements.find(e => e.type === 'password')
const form = elements.find(e => e.type === 'form')
input.ref.current = { value: 'vk-example' }
const requests = []
const originalFetch = globalThis.fetch
globalThis.fetch = async (path, options) => {
  requests.push({ path, ...options })
  return Response.json(status)
}
form.onSubmit({ preventDefault() {} })
await new Promise(resolve => setImmediate(resolve))
globalThis.fetch = originalFetch
eq('login posts to the local account route', requests[0].path, '/dsh-cannbot/account')
eq('login uses POST', requests[0].method, 'POST')
eq('VK is cleared immediately', input.ref.current.value, '')
eq('login sends a JSON action', JSON.parse(requests[0].body).action, 'login')
eq('refresh status after login', requests.length, 2)
if (failures) process.exit(1)
