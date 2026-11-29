/**
 * CANALES DE ANIMACIÓN
 * ----------------------------------------------------------------------------
 * Cada canal es un valor 0 → 1 (cerrado → abierto). La UI sólo cambia el
 * "objetivo" booleano de cada canal en el store; el RigDriver avanza el valor
 * real a velocidad constante (duración fija) y applyRig() lo traduce a
 * rotaciones / traslaciones / escalas de los nodos.
 *
 * Separar "canal" de "parte" permite que una parte tenga varias acciones
 * (ej. el panel frontal: abrir ventana  /  desenrollar cortina) y que una
 * acción afecte a varios nodos con secuencias internas (sub-tramos).
 */
export const CHANNELS = [
  'frontOpen', // ventana de malla se enrolla + solapa inferior se abate
  'frontCover', // tiras se sueltan + cortina se desenrolla
  'topLid', // tapa superior (capa de tela) se abre
  'topMesh', // capa de red superior se abre (requiere topLid)
  'handle', // asa se levanta
  'pockets', // bolsillos laterales se abren + botella/plato asoman
  'airflow', // visualización del flujo de aire por las mallas
  'drawer', // compartimento inferior: frente se abate, bandeja sale, cuerpo se eleva
  'buckle', // hebilla de pecho se separa
  'fold', // modo plegado (42 cm → 32 cm)
] as const

export type ChannelId = (typeof CHANNELS)[number]
export type ChannelMap<T> = Record<ChannelId, T>

/** Duración (s) de 0 → 1 de cada canal. */
export const CHANNEL_DURATION: ChannelMap<number> = {
  frontOpen: 1.4,
  frontCover: 1.8,
  topLid: 1.1,
  topMesh: 0.9,
  handle: 0.8,
  pockets: 1.0,
  airflow: 0.6,
  drawer: 1.8,
  buckle: 0.7,
  fold: 1.5,
}

/** Pares que no pueden estar abiertos a la vez (colisionan físicamente). */
const EXCLUSIVE_PAIRS: [ChannelId, ChannelId][] = [['frontOpen', 'frontCover']]

/** Canales que, al activarse, cierran todos los demás. */
const EXCLUSIVE_WITH_ALL: ChannelId[] = ['fold']

/** Dependencias: abrir la red superior implica abrir la tapa. */
export const REQUIRES: Partial<ChannelMap<ChannelId[]>> = {
  topMesh: ['topLid'],
}

export function conflictsOf(ch: ChannelId): ChannelId[] {
  if (EXCLUSIVE_WITH_ALL.includes(ch)) return CHANNELS.filter((c) => c !== ch)
  const out = new Set<ChannelId>()
  for (const [a, b] of EXCLUSIVE_PAIRS) {
    if (a === ch) out.add(b)
    if (b === ch) out.add(a)
  }
  for (const c of EXCLUSIVE_WITH_ALL) if (c !== ch) out.add(c)
  return [...out]
}

export const closedChannels = (): ChannelMap<boolean> =>
  Object.fromEntries(CHANNELS.map((c) => [c, false])) as ChannelMap<boolean>

/** Aplica un cambio respetando exclusiones y dependencias (inmutable). */
export function applyChannel(
  channels: ChannelMap<boolean>,
  ch: ChannelId,
  on: boolean,
): ChannelMap<boolean> {
  let next: ChannelMap<boolean> = { ...channels, [ch]: on }
  if (on) {
    for (const c of conflictsOf(ch)) if (next[c]) next = applyChannel(next, c, false)
    for (const r of REQUIRES[ch] ?? []) if (!next[r]) next = applyChannel(next, r, true)
  } else {
    // cerrar todo lo que dependa de este canal
    for (const c of CHANNELS) {
      if (next[c] && REQUIRES[c]?.includes(ch)) next = applyChannel(next, c, false)
    }
  }
  return next
}
