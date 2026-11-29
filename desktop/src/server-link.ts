// Puente local: la ventana habla con el servidor de la web como si estuviera
// en su misma dirección. El servidor sigue siendo quien guarda el chat.
import { request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import type { IncomingMessage } from 'node:http'
import { createServer } from 'node:http'
import type { Duplex } from 'node:stream'

export interface ServerLink {
  base: string
  close(): Promise<void>
}

function cookieHeader(setCookie: string[] | string | undefined): string {
  const list = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : []

  return list.map(item => item.split(';')[0]).filter(Boolean).join('; ')
}

function rewriteSetCookie(value: string | string[] | undefined): string[] {
  const list = Array.isArray(value) ? value : value ? [value] : []

  return list.map(item => item.replace(/; *Secure/ig, '').replace(/; *Domain=[^;]*/ig, ''))
}

/** Abre un puente en este Mac hacia el servidor. `cookie` es la sesión ya iniciada, si la hay. */
export function startServerLink(upstream: string, cookie = ''): Promise<ServerLink> {
  const remote = new URL(upstream)
  const libRequest = remote.protocol === 'https:' ? httpsRequest : httpRequest
  let saved = cookie

  const server = createServer((req, res) => {
    const headers = { ...req.headers, host: remote.host, origin: remote.origin }

    if (!headers.cookie && saved) headers.cookie = saved

    const preq = libRequest(new URL(req.url || '/', remote), { method: req.method, headers }, (pres) => {
      const got = cookieHeader(pres.headers['set-cookie'])

      if (got) saved = saved ? `${saved}; ${got}` : got

      const out = { ...pres.headers }

      if (pres.headers['set-cookie']) out['set-cookie'] = rewriteSetCookie(pres.headers['set-cookie'])

      res.writeHead(pres.statusCode || 502, out)
      pres.pipe(res)
    })

    preq.on('error', () => {
      if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' })

      res.end('No pude llegar al servidor.')
    })
    req.pipe(preq)
  })

  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const headers = { ...req.headers, host: remote.host, origin: remote.origin }

    if (!headers.cookie && saved) headers.cookie = saved

    const preq = libRequest({
      protocol: remote.protocol,
      hostname: remote.hostname,
      port: remote.port || (remote.protocol === 'https:' ? 443 : 80),
      path: req.url,
      method: req.method,
      headers
    })

    preq.on('upgrade', (pres, psocket, phead) => {
      const lines = [`HTTP/1.1 ${pres.statusCode ?? 101} ${pres.statusMessage ?? 'Switching Protocols'}`]

      for (const [key, value] of Object.entries(pres.headers)) {
        if (value == null) continue

        const list = Array.isArray(value) ? value : [value]

        for (const item of list) lines.push(`${key}: ${item}`)
      }

      socket.write(`${lines.join('\r\n')}\r\n\r\n`)

      if (phead.length) socket.write(phead)

      if (head.length) psocket.write(head)

      psocket.pipe(socket)
      socket.pipe(psocket)
      psocket.on('error', () => socket.destroy())
      socket.on('error', () => psocket.destroy())
    })
    preq.on('error', () => socket.destroy())
    preq.on('response', (pres) => {
      socket.write(`HTTP/1.1 ${pres.statusCode ?? 502} ${pres.statusMessage ?? ''}\r\n\r\n`)
      socket.destroy()
    })
    preq.end()
  })

  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = address && typeof address === 'object' ? address.port : 0

      resolve({
        base: `http://127.0.0.1:${port}`,
        close: () => new Promise(done => server.close(() => done()))
      })
    })
  })
}
