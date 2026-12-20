import { AuthManager, normalizeKey } from './auth.js'

async function persist(operation) {
  try {
    await operation()
  } catch {
    throw Object.assign(new Error('DSH credential store unavailable'), { code: 'CREDENTIAL_STORE' })
  }
}

export const RECORD = 'llm-cannbot/cannbot'

// Only the VK is persisted in DSH. The token belongs to one in-memory session.
export class Credentials {
  #provider
  #activeKey
  #disposed = false
  #queue = Promise.resolve()
  #request
  #activate
  #candidate
  source = 'none'

  constructor(request, activate, env) {
    this.#request = request
    this.#activate = activate
    if (env?.trim()) this.#switch(env.trim(), 'env')
  }

  get writable() { return this.source !== 'env' && Boolean(this.#provider) }

  #switch(key, source, auth = new AuthManager(this.#request, key)) {
    if (this.#disposed) return
    this.#activeKey = key
    this.source = source
    this.#activate(auth, Boolean(key))
  }

  #enqueue(fn) {
    const task = this.#queue.then(() => {
      if (this.#disposed) throw new Error('Disposed')
      return fn()
    })
    this.#queue = task.catch(() => {})
    return task
  }

  attach(provider) {
    this.#provider = provider
    return this.reload()
  }

  reload() {
    return this.#enqueue(async () => {
      if (this.source === 'env') return
      const record = await this.#provider?.readRecord(RECORD)
      const key = record?.kind === 'api-key' ? record.key : undefined
      if (key !== this.#activeKey) this.#switch(key, key ? 'stored' : 'none')
    })
  }

  change(action, value) {
    return this.#enqueue(async () => {
      if (!this.writable) throw new Error('Read-only')
      const provider = this.#provider
      if (action === 'logout') {
        await persist(() => provider.deleteRecord(RECORD))
        this.#switch(undefined, 'none')
        return
      }
      if (action !== 'login') throw new Error('Unsupported action')
      const vk = normalizeKey(value)
      const candidate = this.#candidate = new AuthManager(this.#request, vk)
      try {
        await candidate.credentials()
        if (this.#disposed || provider !== this.#provider) throw new Error('Unavailable')
        await persist(() => provider.modifyRecord(RECORD, async () => ({ kind: 'api-key', key: vk })))
        this.#switch(vk, 'stored', candidate)
      } catch (error) {
        candidate.dispose()
        throw error
      } finally {
        this.#candidate = undefined
      }
    })
  }

  dispose() {
    this.#disposed = true
    this.#activeKey = undefined
    this.#candidate?.dispose()
  }
}
