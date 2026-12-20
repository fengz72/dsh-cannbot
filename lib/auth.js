import { networkInterfaces } from 'node:os'
import { LlmError } from '@deepseek-ai/dsh-llm'
import { origin, readJson } from './http.js'

function primaryMac() {
  return Object.values(networkInterfaces()).flat()
    .find(i => i && !i.internal && i.mac && i.mac !== '00:00:00:00:00:00')?.mac ?? '00:00:00:00:00:00'
}

export function normalizeKey(value) {
  const vk = typeof value === 'string' ? value.trim() : ''
  if (!vk) throw new LlmError('Set CANNBOT_VK or sign in to CANNBOT', 'MISSING_CREDENTIAL')
  if (!/^[!-~]{1,4096}$/.test(vk)) throw new LlmError('Invalid CANNBOT Virtual Key', 'INVALID_CREDENTIAL')
  return vk
}

async function authenticate(request, vk, signal) {
  const response = await request(origin + '/cannbot/api/auth/authenticate', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-vkey': vk },
    body: JSON.stringify({ type: 'cli', mac: primaryMac() }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  })
  const data = await readJson(response)
  const token = data?.accessToken
  if (typeof token !== 'string' || !/^[!-~]+$/.test(token)) {
    throw new LlmError('Missing or invalid CANNBOT access token', 'MALFORMED_RESPONSE')
  }
  const ttl = Number.isFinite(data.expiresIn) && data.expiresIn > 0 ? data.expiresIn * 1000 : 86400000
  const expiresAt = Date.now() + ttl
  return { token, expiresAt, refreshAt: expiresAt - Math.min(300000, ttl / 2) }
}

// A caller may leave without cancelling a login shared by other requests.
export async function waitFor(promise, signal) {
  signal.throwIfAborted()
  let abort
  const cancelled = new Promise((_, reject) => {
    abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
  })
  try {
    return await Promise.race([promise, cancelled])
  } finally {
    signal.removeEventListener('abort', abort)
  }
}

// Each instance belongs to exactly one account. Replacing the instance cancels
// outstanding exchanges and streams and cannot publish a previous account's data.
export class AuthManager {
  #vk
  #request
  #session
  #pending
  #controller = new AbortController()

  constructor(request, key) {
    this.#request = request
    this.#vk = key
  }

  get signal() { return this.#controller.signal }
  get expiresAt() { return this.#session?.expiresAt }

  async credentials(signal = this.signal) {
    this.signal.throwIfAborted()
    signal.throwIfAborted()
    const vk = normalizeKey(this.#vk)
    if (!this.#session || Date.now() >= this.#session.refreshAt) {
      this.#pending ??= authenticate(this.#request, vk, this.signal)
        .then(session => {
          this.signal.throwIfAborted()
          this.#session = session
        })
        .catch(error => {
          if (error instanceof LlmError) throw error
          throw new LlmError('CANNBOT authentication unavailable', error.name === 'TimeoutError' ? 'TIMEOUT' : 'TRANSPORT')
        })
        .finally(() => { this.#pending = undefined })
      await waitFor(this.#pending, signal)
    }
    this.signal.throwIfAborted()
    return { vk, token: this.#session.token }
  }

  // Retry only an HTTP 401, before a stream has yielded anything.
  async authorized(send, signal = this.signal) {
    for (let attempt = 0; ; attempt++) {
      const credentials = await this.credentials(signal)
      this.signal.throwIfAborted()
      signal.throwIfAborted()
      const response = await send(credentials)
      if (response.status !== 401) return { response, ...credentials }
      if (this.#session?.token === credentials.token) this.#session = undefined
      if (attempt) return { response, ...credentials }
      await response.body?.cancel()
    }
  }

  dispose() {
    this.#controller.abort()
    this.#session = this.#vk = undefined
  }
}
