import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'

import type { ClientCommand, ServerEvent } from '../shared/protocol'
import { Chat } from './components/Chat'
import { History } from './components/History'
import { Avatar } from './components/Avatar'
import { IconApps, IconGear, IconHistory, IconLogout, IconMoon, IconNewChat, IconPanel, IconSun } from './components/icons'
import { Login } from './components/Login'
import { Palette, type PaletteAction } from './components/Palette'
import { RightPanel } from './components/RightPanel'
import { type Section, Settings } from './components/Settings'
import { Sidebar } from './components/Sidebar'
import { needsAuthFetch } from '../shared/native'
import { type Connection, api, connectDesktop, connectLive } from './lib/connection'
import { connectDemo, DEMO_USERS } from './lib/demo'
import { notifyFor, refreshPush } from './lib/notify'
import { openServerFile } from './platform/files'
import { applyStatusBar, watchExternalLinks, watchKeyboard } from './platform/ios'
import { isNativeApp } from './platform/native'
import { ServerScreen } from './platform/ServerScreen'
import { authHeaders, clearNativeToken, forgetNativeServer, loadNativeSession, nativeBase, nativeToken } from './platform/session'
import { type ClientState, reduce } from './lib/store'

declare const __DEMO__: boolean

type Theme = 'light' | 'dark'

const store = {
  get(key: string) {
    try { return localStorage.getItem(key) } catch { return null }
  },
  set(key: string, value: string | null) {
    try {
      if (value === null) { localStorage.removeItem(key) } else { localStorage.setItem(key, value) }
    } catch { /* sin almacenamiento: no pasa nada */ }
  }
}

function initialTheme(): Theme {
  const saved = store.get('hb-theme')

  if (saved === 'light' || saved === 'dark') { return saved }

  const preset = document.documentElement.dataset.theme

  if (preset === 'light' || preset === 'dark') { return preset }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function App() {
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [auth, setAuth] = useState<'checking' | 'out' | 'setup' | 'in'>(__DEMO__ ? 'out' : 'checking')
  const [demoUser, setDemoUser] = useState<string | null>(null)
  const [state, dispatch] = useReducer(reduce, null)
  const [activeId, setActiveId] = useState<string>(() => store.get('hb-bot') ?? 'chief-of-staff')
  const [panelOpen, setPanelOpen] = useState(() => store.get('hb-panel') === '1' && window.innerWidth > 1100)
  const [mobileChat, setMobileChat] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [settings, setSettings] = useState<null | Section>(null)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)
  const [prefill, setPrefill] = useState<{ botId: string; text: string; n: number } | null>(null)
  // Hasta qué momento ha leído este socio cada chat (para los avisos de mensajes nuevos).
  const [seen, setSeen] = useState<Record<string, number>>(() => {
    try { return JSON.parse(store.get('hb-seen') ?? '{}') as Record<string, number> } catch { return {} }
  })
  const native = isNativeApp()
  const [gate, setGate] = useState<'boot' | 'url' | 'ready'>(native ? 'boot' : 'ready')
  const conn = useRef<Connection | null>(null)
  const latest = useRef<ClientState | null>(null)

  latest.current = state

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    store.set('hb-theme', theme)
    if (native) void applyStatusBar(theme)
  }, [theme, native])

  useEffect(() => {
    if (!native) return

    void loadNativeSession().then(saved => setGate(saved?.url ? 'ready' : 'url'))

    const stopKeyboard = watchKeyboard()
    const stopLinks = watchExternalLinks()

    return () => {
      stopKeyboard()
      stopLinks()
    }
  }, [native])

  useEffect(() => {
    if (__DEMO__ || gate !== 'ready') { return }
    if (window.hermesDesktop && !window.hermesDesktop.serverBase()) { return }
    if (native && !nativeBase()) { setAuth('out'); return }

    fetch(api('/api/me'), nativeToken() ? { headers: authHeaders() } : undefined)
      .then(async r => setAuth(r.ok ? 'in' : (await r.json().catch(() => ({}))).setup ? 'setup' : 'out'))
      .catch(() => setAuth('out'))
  }, [gate, native])

  useEffect(() => {
    const onEvent = (ev: ServerEvent) => {
      notifyFor(ev, latest.current)
      dispatch(ev)
    }

    if (window.hermesDesktop?.serverBase()) {
      const base = window.hermesDesktop.serverBase()

      conn.current = connectLive(onEvent, open => {
        if (open) { conn.current?.send({ t: 'visible', on: document.visibilityState === 'visible' }) }
      }, '', () => { void window.hermesDesktop?.serverDisconnect().then(() => location.reload()) }, base)
    } else if (window.hermesDesktop) {
      conn.current = connectDesktop(onEvent)
    } else if (__DEMO__ && demoUser) {
      conn.current = connectDemo(demoUser, onEvent)
    } else if (!__DEMO__ && auth === 'in') {
      conn.current = connectLive(onEvent, open => {
        if (open) { conn.current?.send({ t: 'visible', on: document.visibilityState === 'visible' }) }
      }, '', () => {
        if (native) void clearNativeToken().then(() => setAuth('out'))
        else location.reload()
      })

      if (native) void import('./platform/ios-notify').then(mod => mod.refreshIosPush())
      else void refreshPush()
    } else {
      return
    }

    return () => {
      conn.current?.close()
      conn.current = null
    }
  }, [auth, demoUser])

  const send = useCallback((cmd: ClientCommand) => conn.current?.send(cmd), [])

  // El servidor sabe si la app está a la vista (para no avisar de más) y a qué chat lleva un aviso pulsado.
  useEffect(() => {
    const onVisible = () => conn.current?.send({ t: 'visible', on: document.visibilityState === 'visible' })
    const open = (id: unknown) => {
      if (typeof id === 'string' && id) {
        setActiveId(id)
        setMobileChat(true)
      }
    }
    const onMessage = (e: MessageEvent) => open((e.data as { openBot?: string } | null)?.openBot)

    open(new URLSearchParams(location.search).get('bot'))
    document.addEventListener('visibilitychange', onVisible)
    navigator.serviceWorker?.addEventListener('message', onMessage)

    if (native) void import('./platform/ios-notify').then(mod => mod.listenIosPush(id => open(id)))

    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      navigator.serviceWorker?.removeEventListener('message', onMessage)
    }
  }, [native])

  const bot = state ? state.bots.find(b => b.id === activeId) ?? state.bots[0]! : null
  const activeCount = bot && state ? (state.messages[bot.id] ?? []).length : 0

  // El chat abierto cuenta como leído mientras la pestaña está a la vista.
  useEffect(() => {
    if (!bot || !state) { return }

    const mark = () => {
      if (document.visibilityState !== 'visible') { return }

      setSeen(prev => {
        const next = { ...prev, [bot.id]: Date.now() }

        // La primera vez, lo que ya había en los demás chats no cuenta como nuevo.
        for (const b of state.bots) { next[b.id] ??= Date.now() }
        store.set('hb-seen', JSON.stringify(next))

        return next
      })
    }

    mark()
    document.addEventListener('visibilitychange', mark)

    return () => document.removeEventListener('visibilitychange', mark)
  }, [bot?.id, activeCount, !!state]) // eslint-disable-line react-hooks/exhaustive-deps

  const unread = useMemo(() => {
    const out: Record<string, number> = {}

    if (!state) { return out }

    for (const b of state.bots) {
      const since = seen[b.id] ?? Infinity

      out[b.id] = (state.messages[b.id] ?? []).filter(m => m.ts > since && m.role !== 'notice' && !(m.role === 'user' && m.authorId === state.me.id) && !m.streaming).length
    }

    return out
  }, [state, seen])

  const totalUnread = bot ? Object.entries(unread).reduce((n, [id, c]) => n + (id === bot.id && document.visibilityState === 'visible' ? 0 : c), 0) : 0

  useEffect(() => {
    document.title = totalUnread ? `(${totalUnread}) hermesBot` : 'hermesBot'
  }, [totalUnread])

  const lastToast = state?.toast

  useEffect(() => {
    if (!lastToast) { return }

    setToast(lastToast)

    const t = window.setTimeout(() => setToast(null), 3200)

    return () => window.clearTimeout(t)
  }, [lastToast])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(o => !o)
      }
    }

    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!native) return

    const onPop = () => setMobileChat(false)

    window.addEventListener('popstate', onPop)

    return () => window.removeEventListener('popstate', onPop)
  }, [native])

  useEffect(() => {
    if (!native) return

    const onClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement | null)?.closest?.('a')

      if (!link) return

      const href = link.getAttribute('href') || ''

      if (!needsAuthFetch(href, nativeBase())) return

      event.preventDefault()
      void openServerFile(href, link.getAttribute('download') || undefined)
    }

    document.addEventListener('click', onClick)

    return () => document.removeEventListener('click', onClick)
  }, [native])

  const logout = async () => {
    if (window.hermesDesktop) {
      setToast({ text: 'En el escritorio no hay sesión que cerrar: las conversaciones se quedan en este Mac.' })

      return
    }

    if (native) {
      await fetch(api('/api/logout'), { method: 'POST', headers: authHeaders() }).catch(() => undefined)
      await clearNativeToken()
      setAuth('out')

      return
    }

    if (__DEMO__) {
      setDemoUser(null)
      dispatch({ t: 'hermes', state: 'demo' })

      return
    }

    await fetch(api('/api/logout'), { method: 'POST' }).catch(() => undefined)
    location.reload()
  }

  if (gate === 'boot') {
    return <div className="loading"><span className="dots"><i /><i /><i /></span></div>
  }

  if (gate === 'url') {
    return <ServerScreen onReady={() => setGate('ready')} />
  }

  if (__DEMO__ && !demoUser) {
    return <Login demoUsers={DEMO_USERS} onDemoPick={setDemoUser} />
  }

  if (!__DEMO__ && !window.hermesDesktop && (auth === 'out' || auth === 'setup')) {
    return <Login setup={auth === 'setup'} onLoggedIn={() => setAuth('in')} onChangeServer={native ? () => { void forgetNativeServer().then(() => setGate('url')) } : undefined} />
  }

  if (!state) {
    return <div className="loading"><span className="dots"><i /><i /><i /></span></div>
  }

  if (!bot) { return null }

  const select = (id: string) => {
    setActiveId(id)
    store.set('hb-bot', id)

    if (native && window.matchMedia('(max-width: 720px)').matches && !mobileChat) history.pushState({ hb: 'chat' }, '')

    setMobileChat(true)
  }
  const togglePanel = () => setPanelOpen(o => { store.set('hb-panel', o ? '0' : '1'); return !o })
  const toggleTheme = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'))
  const ask = (botId: string, text: string) => {
    select(botId)
    setPrefill({ botId, text, n: Date.now() })
  }
  const actions: PaletteAction[] = [
    ...state.bots.map(b => ({ id: `bot-${b.id}`, label: `Hablar con ${b.name}`, hint: b.role, icon: <Avatar name={b.name} color={b.color} size={22} />, run: () => select(b.id) })),
    { id: 'new-chat', label: `Empezar una conversación nueva con ${bot.name}`, hint: 'La actual se guarda en el historial', icon: <IconNewChat width={17} height={17} />, run: () => send({ t: 'chat.new', botId: bot.id }) },
    { id: 'history', label: 'Conversaciones anteriores', hint: bot.name, icon: <IconHistory width={17} height={17} />, run: () => setHistoryOpen(true) },
    { id: 'theme', label: theme === 'dark' ? 'Pasar a modo claro' : 'Pasar a modo oscuro', icon: theme === 'dark' ? <IconSun width={17} height={17} /> : <IconMoon width={17} height={17} />, run: toggleTheme },
    { id: 'panel', label: panelOpen ? 'Cerrar el panel de detalles' : 'Abrir el panel de detalles', hint: 'Actividad, rutinas y biblioteca', icon: <IconPanel width={17} height={17} />, run: togglePanel },
    { id: 'ia', label: 'Cuentas y modelos de IA', hint: 'Inteligencia', icon: <IconGear width={17} height={17} />, run: () => setSettings(state.engine ? 'motor' : 'modelo') },
    { id: 'settings', label: 'Ajustes', hint: 'Perfil, equipo, conexiones y copias', icon: <IconGear width={17} height={17} />, run: () => setSettings('perfil') },
    { id: 'apps', label: 'Conectar aplicaciones', hint: 'Telegram, Notion y más', icon: <IconApps width={17} height={17} />, run: () => setSettings('apps') },
    { id: 'logout', label: 'Cerrar sesión', icon: <IconLogout width={17} height={17} />, run: () => void logout() }
  ]

  return (
    <div className={`app${panelOpen ? ' with-panel' : ''}${mobileChat ? ' mobile-chat' : ''}`}>
      <Sidebar
        state={state}
        activeId={bot.id}
        unread={unread}
        onSelect={select}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogout={() => void logout()}
        onOpenApps={() => setSettings('apps')}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenSettings={() => setSettings('perfil')}
      />
      <Chat
        key={`${bot.id}-${mobileChat ? 'm' : 'd'}`}
        state={state}
        bot={bot}
        send={send}
        onTogglePanel={togglePanel}
        onBack={() => {
          if (native && (history.state as { hb?: string } | null)?.hb === 'chat') history.back()
          else setMobileChat(false)
        }}
        onOpenHistory={() => setHistoryOpen(true)}
        prefill={prefill?.botId === bot.id ? prefill : null}
      />
      {panelOpen && (
        <RightPanel
          state={state}
          bot={bot}
          send={send}
          onClose={() => { setPanelOpen(false); store.set('hb-panel', '0') }}
          onPrefill={text => ask(bot.id, text)}
        />
      )}
      {settings && <Settings state={state} send={send} theme={theme} onTheme={setTheme} onClose={() => setSettings(null)} initial={settings} />}
      {historyOpen && <History state={state} bot={bot} send={send} onClose={() => setHistoryOpen(false)} />}
      {toast && <div className={`toast${toast.error ? ' error' : ''}`} role="status">{toast.text}</div>}
      {paletteOpen && <Palette actions={actions} onClose={() => setPaletteOpen(false)} />}
    </div>
  )
}
