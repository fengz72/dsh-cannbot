import { LlmError } from '@deepseek-ai/dsh-llm'
import { MODELS_URL } from './constants.js'
import { readJson } from './http.js'

function invalidCatalog() {
  return new LlmError('Invalid or empty CANNBOT model catalog', 'INVALID_CATALOG')
}

function limit(n) {
  return typeof n === 'number' && n >= 1 && Number.isSafeInteger(Math.floor(n)) ? Math.floor(n) : undefined
}

export async function fetchCatalog(auth, request, mode = 'list') {
  const signal = AbortSignal.any([auth.signal, AbortSignal.timeout(15000)])
  const personal = mode === 'personal'
  const models = new Map()
  const keys = new Map()
  let pages = 1
  for (let page = 1; page <= pages; page++) {
    const url = personal ? MODELS_URL.replace(/list$/, 'personal') : MODELS_URL + `?page=${page}&size=100`
    const { response } = await auth.authorized(({ token }) =>
      request(url, { signal, headers: { authorization: 'Bearer ' + token } }), signal)
    const data = await readJson(response)
    let rows
    if (personal) {
      if (data?.success !== true || !data.data) throw invalidCatalog()
      rows = [...(data.data.personalModels ?? []), ...(data.data.builtinModels ?? [])]
    } else {
      if (page === 1) pages = data?.totalPages ?? 1
      rows = data?.models
      if (!Array.isArray(rows) || !rows.length || !Number.isSafeInteger(pages) || pages < 1 ||
          (data.page !== undefined && data.page !== page)) throw invalidCatalog()
    }
    for (const row of rows) {
      const id = typeof row?.model === 'string' && row.model.trim()
      if (!id || models.has(id) || (row.status !== undefined && row.status !== 1)) continue
      const title = typeof row.title === 'string' && row.title.trim()
      models.set(id, {
        id, name: title || id, contextWindow: limit(row.contextLength),
        maxTokens: limit(row.maxTokens ?? row.completionOptions?.maxTokens),
      })
      if (personal && typeof row.apiKey === 'string' && row.apiKey) keys.set(id, row.apiKey)
    }
  }
  if (!models.size) throw invalidCatalog()
  return { models: [...models.values()], keys }
}

export class CatalogStore {
  #timer
  #pending
  #keys = new Map()
  #load
  #publish
  #disposed = false
  #lastAttempt = 0
  models = []
  status = {}

  constructor(load, publish) {
    this.#load = load
    this.#publish = publish
  }

  keyFor(id) { return this.#keys.get(id) }

  schedule(ms) {
    clearInterval(this.#timer)
    if (ms > 0 && !this.#disposed) {
      this.#timer = setInterval(() => this.refresh(), ms)
      this.#timer.unref()
    }
  }

  refresh(automatic = false) {
    if (this.#disposed || this.#pending) return this.#pending
    if (automatic && Date.now() - this.#lastAttempt < 10000) return
    this.#lastAttempt = Date.now()
    this.status.isRefreshing = true
    this.#pending = this.#load().then(({ models, keys }) => {
      if (this.#disposed) return
      this.#keys = keys
      this.models = models
      this.status = { lastRefreshAt: Date.now() }
      this.#publish(models)
    }).catch(error => {
      if (this.#disposed) return
      this.status.lastFailure = ['AUTH', 'INVALID_CREDENTIAL', 'MISSING_CREDENTIAL'].includes(error.code)
        ? 'auth' : ['SERVER', 'INVALID_CATALOG', 'MALFORMED_RESPONSE'].includes(error.code) ? 'server' : 'network'
    }).finally(() => {
      this.status.isRefreshing = false
      this.#pending = undefined
    })
    return this.#pending
  }

  dispose() {
    this.#disposed = true
    clearInterval(this.#timer)
    this.#keys.clear()
    this.models = []
  }
}
