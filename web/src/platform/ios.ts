// Arranque de la app del iPhone: hueco de la cámara, teclado, barra de estado y pantalla de arranque.
// En el navegador no se llama.
import { needsAuthFetch } from '../../shared/native'
import { isNativeApp } from './native'
import { nativeBase } from './session'

export async function bootIos(): Promise<void> {
  if (!isNativeApp()) return

  document.documentElement.dataset.native = 'ios'

  const [{ Keyboard, KeyboardResize }, { SplashScreen }, { StatusBar }] = await Promise.all([
    import('@capacitor/keyboard'),
    import('@capacitor/splash-screen'),
    import('@capacitor/status-bar')
  ])

  await Keyboard.setResizeMode({ mode: KeyboardResize.Body }).catch(() => undefined)
  await Keyboard.setAccessoryBarVisible({ isVisible: true }).catch(() => undefined)
  await StatusBar.setOverlaysWebView({ overlay: true }).catch(() => undefined)
  await SplashScreen.hide().catch(() => undefined)
}

export async function applyStatusBar(theme: 'light' | 'dark'): Promise<void> {
  if (!isNativeApp()) return

  const { StatusBar, Style } = await import('@capacitor/status-bar')

  await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light }).catch(() => undefined)
}

/** El teclado no debe dejar la caja de escribir fuera de la vista. */
export function watchKeyboard(): () => void {
  if (!isNativeApp()) return () => undefined

  const onFocus = (event: FocusEvent) => {
    const target = event.target

    if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) {
      window.setTimeout(() => target.scrollIntoView({ block: 'center' }), 80)
    }
  }

  document.addEventListener('focusin', onFocus)

  return () => document.removeEventListener('focusin', onFocus)
}

/** Un enlace de fuera del servidor se abre en el navegador del iPhone, no dentro de la app. */
export function watchExternalLinks(): () => void {
  if (!isNativeApp()) return () => undefined

  const onClick = (event: MouseEvent) => {
    const link = (event.target as HTMLElement | null)?.closest?.('a')

    if (!link) return

    const href = link.getAttribute('href') || ''

    if (!/^https?:\/\//i.test(href)) return

    const base = nativeBase()

    if ((base && href.startsWith(base)) || needsAuthFetch(href, base)) return

    event.preventDefault()
    void import('@capacitor/browser').then(({ Browser }) => Browser.open({ url: href }))
  }

  document.addEventListener('click', onClick)

  return () => document.removeEventListener('click', onClick)
}
