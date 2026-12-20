import { resolveImageAttachmentAccess } from '@deepseek-ai/dsh-llm'
import { CannbotAdapter } from './adapter.js'
import { AuthManager } from './auth.js'
import { CatalogStore, fetchCatalog } from './catalog.js'
import { readConfig, modelFacingChanged } from './config-runtime.js'
import { PROVIDER, VERSION } from './constants.js'
import { Credentials, RECORD } from './credentials.js'
import { createTransport } from './http.js'
import { registerWeb } from './web.js'

export { Config } from './config.js'
export const name = 'llm-cannbot'
export const inject = ['llm']

export function apply(ctx, config = {}) {
  return mount(ctx, config, createTransport(), process.env)
}

export function mount(ctx, config, transport, env) {
  const mode = env.CANNBOT_CATALOG === 'personal' ? 'personal' : 'list'
  const { request } = transport
  let current = readConfig(config)
  let account
  const adapter = new CannbotAdapter(current, {
    request, account: () => account,
    resolveAttachments: () => ctx.get('attachments'),
    resolveImageAccess: (attachments, ref) =>
      resolveImageAttachmentAccess(attachments, path => ctx.get('fs')?.processPathFromHostPath(path), ref),
  })
  function publish(models) {
    adapter.adoptCatalog(models)
    ctx.emit('llm/adapters-updated')
    ctx.emit('llm/models-updated', PROVIDER)
  }
  function activate(auth, configured) {
    account?.auth.dispose()
    account?.store.dispose()
    const store = new CatalogStore(() => fetchCatalog(auth, request, mode), publish)
    account = { auth, store, mode, configured }
    if (adapter.catalog.length) publish([])
    if (configured) {
      store.schedule(current.catalogRefreshMs)
      void store.refresh()
    }
  }
  activate(new AuthManager(request), false)
  const release = ctx.llm.registerAdapter([PROVIDER], adapter)
  const credentials = new Credentials(request, activate, env.CANNBOT_VK)
  const warn = () => ctx.logger.warn('CANNBOT credential store unavailable')
  ctx.inject(['credentials'], child => {
    void credentials.attach(child.credentials).catch(warn)
    child.on('credentials/record-updated', key => {
      if (key === RECORD) void credentials.reload().catch(warn)
    })
    child.effect(() => () => { void credentials.attach(undefined).catch(() => {}) })
  })
  ctx.on('loader/volatile-update', () => {
    const next = readConfig(config)
    adapter.updateConfig(next)
    if (account.configured && next.catalogRefreshMs !== current.catalogRefreshMs) {
      account.store.schedule(next.catalogRefreshMs)
    }
    if (modelFacingChanged(current, next)) ctx.emit('llm/models-updated', PROVIDER)
    current = next
  })

  const status = () => ({
    version: VERSION, mode, settingsNs: ctx.fiber?.entry?.options?.id ?? name,
    source: credentials.source, writable: credentials.writable,
    expiresAt: account.auth.expiresAt, catalog: account.store.status,
    models: account.store.models, modelCount: account.store.models.length,
  })
  async function change(action, vk) {
    if (action !== 'refresh') await credentials.change(action, vk)
    if (account.configured) await account.store.refresh()
  }
  ctx.inject(['webServer'], child => {
    child.effect(() => registerWeb(child, status, change))
  })
  ctx.inject(['settings'], child => {
    if (child.settings.configure && ctx.fiber) child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })
  ctx.effect(() => () => {
    credentials.dispose()
    account.auth.dispose()
    account.store.dispose()
    return transport.close()
  })
  return release
}
