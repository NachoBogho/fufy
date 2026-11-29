import { create } from 'zustand'
import {
  CHANNELS,
  applyChannel,
  closedChannels,
  type ChannelId,
  type ChannelMap,
} from '../config/channels'
import { HOME_POSE, PARTS, PART_MAP, type CameraPose, type PartId } from '../data/parts'

/**
 * Estado global del visor.
 * - La UI (DOM) y la escena 3D leen/escriben este store.
 * - Dentro de useFrame se usa useViewerStore.getState() para no re-renderizar
 *   React en cada frame.
 */

export interface CameraRequest {
  /** se incrementa en cada pedido, así re-seleccionar la misma parte vuelve a encuadrar */
  id: number
  pose: CameraPose
}

export interface ViewerState {
  activePartId: PartId | null
  hoveredPartId: PartId | null
  channels: ChannelMap<boolean>
  cameraRequest: CameraRequest
  tourPlaying: boolean
  /** cambia en cada paso para reiniciar el temporizador / barra de progreso */
  tourTick: number
  autoRotate: boolean
  showMeasures: boolean
  showHotspots: boolean

  selectPart: (id: PartId, opts?: { fromTour?: boolean }) => void
  stepPart: (dir: 1 | -1) => void
  resetView: () => void
  setHovered: (id: PartId | null) => void

  toggleChannel: (ch: ChannelId) => void
  setChannel: (ch: ChannelId, on: boolean) => void
  openAll: () => void
  closeAll: () => void

  playTour: () => void
  pauseTour: () => void
  toggleTour: () => void
  advanceTour: () => void

  toggleAutoRotate: () => void
  toggleMeasures: () => void
  toggleHotspots: () => void
}

const channelsFor = (id: PartId): ChannelMap<boolean> => {
  let ch = closedChannels()
  for (const c of PART_MAP[id].defaultChannels) ch = applyChannel(ch, c, true)
  return ch
}

export const useViewerStore = create<ViewerState>()((set, get) => ({
  activePartId: null,
  hoveredPartId: null,
  channels: closedChannels(),
  cameraRequest: { id: 0, pose: HOME_POSE },
  tourPlaying: false,
  tourTick: 0,
  autoRotate: false,
  showMeasures: false,
  showHotspots: true,

  selectPart: (id, opts) => {
    const s = get()
    const same = s.activePartId === id
    set({
      activePartId: id,
      // re-seleccionar la misma parte sólo re-encuadra, no resetea los canales
      channels: same ? s.channels : channelsFor(id),
      cameraRequest: { id: s.cameraRequest.id + 1, pose: PART_MAP[id].camera },
      tourPlaying: opts?.fromTour ? s.tourPlaying : false,
      tourTick: s.tourTick + 1,
    })
  },

  stepPart: (dir) => {
    const { activePartId, selectPart } = get()
    const n = PARTS.length
    const idx = activePartId ? PARTS.findIndex((p) => p.id === activePartId) : dir > 0 ? -1 : 0
    selectPart(PARTS[(idx + dir + n) % n].id)
  },

  resetView: () =>
    set((s) => ({
      activePartId: null,
      channels: closedChannels(),
      cameraRequest: { id: s.cameraRequest.id + 1, pose: HOME_POSE },
      tourPlaying: false,
    })),

  setHovered: (id) => {
    if (get().hoveredPartId !== id) set({ hoveredPartId: id })
  },

  toggleChannel: (ch) => get().setChannel(ch, !get().channels[ch]),
  setChannel: (ch, on) => set((s) => ({ channels: applyChannel(s.channels, ch, on) })),

  openAll: () =>
    set(() => {
      let ch = closedChannels()
      for (const c of CHANNELS) {
        if (c === 'fold' || c === 'frontCover') continue // excluyentes con el resto
        ch = applyChannel(ch, c, true)
      }
      return { channels: ch }
    }),
  closeAll: () => set({ channels: closedChannels() }),

  playTour: () => {
    const { activePartId, selectPart } = get()
    set({ tourPlaying: true, autoRotate: false })
    const last = PARTS[PARTS.length - 1].id
    if (!activePartId || activePartId === last) selectPart(PARTS[0].id, { fromTour: true })
    else set((s) => ({ tourTick: s.tourTick + 1 }))
  },
  pauseTour: () => set({ tourPlaying: false }),
  toggleTour: () => (get().tourPlaying ? get().pauseTour() : get().playTour()),
  advanceTour: () => {
    const { activePartId, selectPart, resetView } = get()
    const idx = PARTS.findIndex((p) => p.id === activePartId)
    if (idx === PARTS.length - 1) {
      resetView() // fin del recorrido: vuelve a la vista general
      return
    }
    selectPart(PARTS[idx + 1].id, { fromTour: true })
  },

  toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate })),
  toggleMeasures: () => set((s) => ({ showMeasures: !s.showMeasures })),
  toggleHotspots: () => set((s) => ({ showHotspots: !s.showHotspots })),
}))
