// En el iPhone, una imagen del servidor no manda sola el pase. Se pide con la sesión y se muestra.
import { useEffect, useState } from 'react'

import { needsAuthFetch } from '../../shared/native'
import { api } from '../lib/connection'
import { authHeaders, nativeBase } from './session'

export async function openServerFile(url: string, name?: string): Promise<void> {
  const res = await fetch(api(url), { headers: authHeaders() })

  if (!res.ok) return

  const href = URL.createObjectURL(await res.blob())
  const link = document.createElement('a')

  link.href = href
  link.target = '_blank'
  link.rel = 'noreferrer'
  if (name) link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(href), 60_000)
}

export function ServerImage({ url, alt }: { url: string; alt: string }) {
  const [src, setSrc] = useState(url.startsWith('data:') || url.startsWith('blob:') ? url : '')

  useEffect(() => {
    if (!needsAuthFetch(url, nativeBase()) && !url.startsWith('/')) {
      setSrc(url)

      return
    }

    if (url.startsWith('data:') || url.startsWith('blob:')) {
      setSrc(url)

      return
    }

    let dead = false
    let revoke = ''

    void fetch(api(url), { headers: authHeaders() }).then(async res => {
      if (!res.ok || dead) return

      revoke = URL.createObjectURL(await res.blob())
      if (!dead) setSrc(revoke)
    }).catch(() => undefined)

    return () => {
      dead = true
      if (revoke) URL.revokeObjectURL(revoke)
    }
  }, [url])

  if (!src) return <span className="att-icon" aria-hidden="true" />

  return <img src={src} alt={alt} loading="lazy" />
}
