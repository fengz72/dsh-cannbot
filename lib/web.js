// The stable WebServer's resource routes only accept GET/HEAD. Use a handler
// for account actions and limit both endpoints to the local DSH Web UI.
const local = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

function allowed(req, peer) {
  // Only the Host can provide the verified Peer. Never infer ownership from a
  // cookie or a browser-supplied header. Older Web hosts provide no Peer.
  const owner = peer?.principal?.kind === 'owner' && peer.signal?.aborted === false
  if (peer !== undefined && !owner) return false
  const { host, origin } = req.headers
  if (!local.has(req.socket.remoteAddress) || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return false
  const scheme = req.socket.encrypted ? 'https' : 'http'
  if (origin !== undefined && origin !== scheme + '://' + host) return false
  if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return false
  if (req.headers['x-dsh-cannbot'] !== '1') return false
  if (req.method === 'GET') return true
  // Desktop checks dsh-app://app and strips Origin and Sec-Fetch-Site before
  // forwarding to the loopback Host. Require its authenticated owner instead.
  const forwarded = owner && req.headers['sec-fetch-site'] === undefined
  return (origin !== undefined || forwarded) && req.headers['content-type'] === 'application/json'
}

export function registerWeb(ctx, status, change) {
  return ctx.webServer.register({
    kind: 'exact', path: '/dsh-cannbot/account', auth: 'required',
    async handler(req, res, peer) {
      function send(code, data) {
        res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
        res.end(JSON.stringify(data))
      }
      if (!allowed(req, peer)) return send(403, { error: 'session' })
      try {
        if (req.method === 'GET') return send(200, status())
        if (req.method !== 'POST') return send(405, {})
        let body = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          body += chunk
          if (body.length > 8192) return send(413, {})
        }
        const { action, vk } = JSON.parse(body)
        if (!['login', 'logout', 'refresh'].includes(action)) return send(400, {})
        await change(action, vk)
        send(200, status())
      } catch (error) {
        // Only fixed diagnostic categories cross the Web boundary.
        const codes = new Map([
          ['AUTH', 'auth'], ['INVALID_CREDENTIAL', 'invalid'], ['MISSING_CREDENTIAL', 'invalid'],
          ['TRANSPORT', 'network'], ['TIMEOUT', 'timeout'], ['SERVER', 'gateway'],
          ['MALFORMED_RESPONSE', 'gateway'], ['CREDENTIAL_STORE', 'storage'],
        ])
        send(400, { error: codes.get(error?.code) ?? 'failed' })
      }
    },
  })
}
