import { useState } from 'react'

import { normalizeServerUrl } from '../../shared/native'
import { saveNativeServer } from './session'

interface Props {
  onReady: () => void
}

export function ServerScreen({ onReady }: Props) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const normalized = normalizeServerUrl(url)

    setError('')

    if (!normalized) {
      setError('Escribe la dirección del servidor, por ejemplo la que abres en el navegador.')

      return
    }

    setBusy(true)

    try {
      const res = await fetch(`${normalized}/api/me`, { headers: { accept: 'application/json' } })

      if (res.status !== 200 && res.status !== 401) {
        setError('Esa dirección no parece hermesBot.')

        return
      }
    } catch {
      setError('No llego a esa dirección. Revisa que esté bien escrita y que el iPhone tenga internet.')

      return
    } finally {
      setBusy(false)
    }

    await saveNativeServer(normalized)
    onReady()
  }

  return (
    <main className="login">
      <div className="login-card">
        <span className="brand-mark" aria-hidden="true">h</span>
        <h1>hermesBot</h1>
        <p className="login-sub">La misma conversación, en el iPhone</p>
        <form className="login-form" onSubmit={e => { e.preventDefault(); void submit() }}>
          <p className="login-label">Dirección del servidor compartido. Es la misma que abres en el navegador.</p>
          <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://tu-hermesbot.up.railway.app" autoComplete="off" autoFocus aria-label="Dirección del servidor" inputMode="url" />
          {error && <p className="login-error" role="alert">{error}</p>}
          <button className="btn btn-primary wide" disabled={busy || !url.trim()}>{busy ? 'Comprobando…' : 'Continuar'}</button>
        </form>
      </div>
    </main>
  )
}
