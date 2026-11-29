import { useFrame } from '@react-three/fiber'
import { useViewerStore } from '../../store/useViewerStore'
import { modelHandle } from '../modelHandle'
import { applyRig } from './applyRig'
import type { NodeRegistry } from './NodeRegistry'
import { anim, stepChannels } from './progress'

/**
 * Motor de animación: un único useFrame que
 *   1) avanza el progreso de cada canal hacia su objetivo (store.channels)
 *   2) aplica el rig sobre los nodos registrados.
 * No dispara renders de React: todo ocurre sobre objetos three.js mutables.
 */
export function RigDriver({ registry }: { registry: NodeRegistry }) {
  useFrame((_, delta) => {
    if (modelHandle.frozen) return // exportando GLB en pose de reposo
    const dt = Math.min(delta, 0.1) // evita saltos al volver de otra pestaña
    stepChannels(useViewerStore.getState().channels, dt)
    applyRig(registry, anim.raw)
  })
  return null
}
