/** Avisar solo si Dani no está mirando la ventana. */
export function shouldNotify(focused: boolean, visible: boolean): boolean {
  return !focused || !visible
}
