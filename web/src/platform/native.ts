import { Capacitor } from '@capacitor/core'

/** Verdadero solo dentro de la app del iPhone (o de otra app nativa). En el navegador y en el Mac, no. */
export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}
