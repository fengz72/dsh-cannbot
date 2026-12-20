import { readFileSync } from 'node:fs'
import { rootCertificates } from 'node:tls'
import { EnvHttpProxyAgent, fetch } from 'undici'
import { LlmError } from '@deepseek-ai/dsh-llm'

export const origin = 'https://cannbot.hicann.cn'

// One dispatcher per plugin, shared by login, catalog and inference.
export function createTransport() {
  let dispatcher
  return {
    request(url, init) {
      if (new URL(url).origin !== origin) throw new Error('Unexpected CANNBOT origin')
      if (!dispatcher) {
        const extra = [process.env.NODE_EXTRA_CA_CERTS, process.env.SSL_CERT_FILE]
          .filter(Boolean).map(file => readFileSync(file, 'utf8'))
        const ca = [...rootCertificates, ...extra]
        dispatcher = new EnvHttpProxyAgent({
          allowH2: false, proxyTunnel: true, headersTimeout: 0, bodyTimeout: 0,
          connect: { ca }, requestTls: { ca },
        })
      }
      return fetch(url, { ...init, dispatcher, redirect: 'error' })
    },
    close: () => dispatcher?.destroy(),
  }
}

// Never include response bodies or JSON parser excerpts in diagnostics.
export async function readJson(response) {
  if (!response.ok) {
    await response.body?.cancel()
    const code = [401, 403].includes(response.status) ? 'AUTH' : 'SERVER'
    throw new LlmError(`CANNBOT HTTP ${response.status}`, code, { status: response.status })
  }
  try {
    return await response.json()
  } catch {
    throw new LlmError('Invalid CANNBOT response', 'MALFORMED_RESPONSE')
  }
}
