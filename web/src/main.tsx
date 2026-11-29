import './styles.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './App'
import { Embed } from './Embed'
import { bootIos } from './platform/ios'
import { isNativeApp } from './platform/native'

declare const __DEMO__: boolean

const embedded = !__DEMO__ && location.pathname === '/embed'
const native = isNativeApp()

if (native) {
  document.documentElement.dataset.native = 'ios'
  void bootIos()
}

// La app instalable y los avisos necesitan este pequeño ayudante del navegador.
// En el iPhone nativo no: el aviso lo lleva el sistema, no este ayudante.
if (!__DEMO__ && !embedded && !native && !window.hermesDesktop && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => undefined))
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {embedded ? <Embed /> : <App />}
  </StrictMode>
)
