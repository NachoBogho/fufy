import { CHANNELS, CHANNEL_DURATION, type ChannelId, type ChannelMap } from '../../config/channels'

/**
 * Progreso LINEAL (0..1) de cada canal. Es un singleton mutable a propósito:
 * se actualiza 60 veces por segundo dentro de useFrame y lo leen el rig,
 * el flujo de aire y las medidas sin pasar por React.
 */
export const anim: { raw: ChannelMap<number> } = {
  raw: Object.fromEntries(CHANNELS.map((c) => [c, 0])) as ChannelMap<number>,
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** ease-in-out cúbico: arranque y frenado suaves, simétrico al cerrar. */
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

/**
 * Sub-tramo de un canal: remapea el progreso lineal v del intervalo [a, b]
 * a 0..1 y lo suaviza. Permite secuencias dentro de una misma acción
 * (ej. primero se abate el frente del cajón y luego sale la bandeja).
 * Al cerrar, la secuencia se ejecuta automáticamente al revés.
 */
export const seg = (v: number, a: number, b: number) => easeInOutCubic(clamp01((v - a) / (b - a)))

export const eased = (ch: ChannelId) => easeInOutCubic(anim.raw[ch])

/**
 * Avanza cada canal hacia su objetivo (0 o 1) a velocidad constante.
 * Velocidad constante + easing en el rig = movimiento predecible e
 * interrumpible: si el usuario cierra a mitad de camino, vuelve desde ahí.
 */
export function stepChannels(targets: ChannelMap<boolean>, dt: number) {
  for (const ch of CHANNELS) {
    const target = targets[ch] ? 1 : 0
    const cur = anim.raw[ch]
    if (cur === target) continue
    const step = dt / CHANNEL_DURATION[ch]
    anim.raw[ch] = target > cur ? Math.min(target, cur + step) : Math.max(target, cur - step)
  }
}
