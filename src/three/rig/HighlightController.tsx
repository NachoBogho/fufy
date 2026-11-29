import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { PARTS, type PartId } from '../../data/parts'
import { useViewerStore } from '../../store/useViewerStore'
import type { NodeRegistry } from './NodeRegistry'

const HIGHLIGHT = new THREE.Color('#d6e6a0')

type EmissiveMaterial = THREE.Material & { emissive: THREE.Color; emissiveIntensity: number }

interface MatEntry {
  mat: EmissiveMaterial
  baseColor: THREE.Color
  baseIntensity: number
}

interface PartEntry {
  id: PartId
  mats: MatEntry[]
  level: number
}

const isEmissive = (m: THREE.Material): m is EmissiveMaterial =>
  'emissive' in m && (m as EmissiveMaterial).emissive instanceof THREE.Color

/**
 * Resaltado visual de la parte activa / con hover.
 * Clona los materiales de cada mesh de la parte (una sola vez) para poder
 * iluminarlos sin afectar al resto del modelo, y anima su emissive con
 * amortiguación exponencial + un pulso suave en la parte activa.
 * Funciona igual con el modelo procedural y con un .glb.
 */
export function HighlightController({ registry }: { registry: NodeRegistry }) {
  const entries = useMemo<PartEntry[]>(() => {
    const cloned = new WeakMap<THREE.Mesh, MatEntry[]>()
    return PARTS.map((part) => {
      const mats: MatEntry[] = []
      for (const name of part.nodes) {
        registry.get(name)?.traverse((o) => {
          const mesh = o as THREE.Mesh
          if (!mesh.isMesh) return
          let list = cloned.get(mesh)
          if (!list) {
            list = []
            const src = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
            const copies = src.map((m) => {
              const c = m.clone()
              if (isEmissive(c)) {
                list!.push({ mat: c, baseColor: c.emissive.clone(), baseIntensity: c.emissiveIntensity })
              }
              return c
            })
            mesh.material = Array.isArray(mesh.material) ? copies : copies[0]
            cloned.set(mesh, list)
          }
          mats.push(...list)
        })
      }
      return { id: part.id, mats, level: 0 }
    })
  }, [registry])

  useFrame((state, delta) => {
    const { activePartId, hoveredPartId } = useViewerStore.getState()
    const t = state.clock.elapsedTime
    const k = 1 - Math.exp(-10 * Math.min(delta, 0.1)) // damping independiente del framerate
    for (const entry of entries) {
      const target =
        entry.id === activePartId
          ? 0.1 + 0.08 * (0.5 + 0.5 * Math.sin(t * 3.2))
          : entry.id === hoveredPartId
            ? 0.12
            : 0
      entry.level += (target - entry.level) * k
      const off = entry.level < 0.002
      for (const { mat, baseColor, baseIntensity } of entry.mats) {
        if (off) {
          mat.emissive.copy(baseColor)
          mat.emissiveIntensity = baseIntensity
        } else {
          mat.emissive.copy(HIGHLIGHT)
          mat.emissiveIntensity = entry.level
        }
      }
    }
  })

  return null
}
