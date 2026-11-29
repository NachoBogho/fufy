import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PARTS, type PartDef } from '../data/parts'
import { useViewerStore } from '../store/useViewerStore'
import type { NodeRegistry } from './rig/NodeRegistry'

const toCam = new THREE.Vector3()

function Hotspot({ part, index, registry }: { part: PartDef; index: number; registry: NodeRegistry }) {
  const group = useRef<THREE.Group>(null)
  const button = useRef<HTMLButtonElement>(null)
  const active = useViewerStore((s) => s.activePartId === part.id)
  const hovered = useViewerStore((s) => s.hoveredPartId === part.id)
  const selectPart = useViewerStore((s) => s.selectPart)
  const setHovered = useViewerStore((s) => s.setHovered)

  const offset = useMemo(() => new THREE.Vector3(...part.hotspot.offset), [part])
  const normal = useMemo(() => new THREE.Vector3(...part.hotspot.normal).normalize(), [part])

  useFrame(({ camera }) => {
    const g = group.current
    if (!g) return
    // seguir al nodo ancla (así el punto acompaña al plegado, la elevación, etc.)
    const anchor = registry.get(part.hotspot.anchor)
    if (anchor) anchor.getWorldPosition(g.position)
    else g.position.set(0, 0, 0)
    g.position.add(offset)

    // ocultar los puntos que quedan del otro lado de la mochila (más barato que un raycast)
    const facing = toCam.copy(camera.position).sub(g.position).normalize().dot(normal)
    const hidden = facing < -0.08 && !active
    if (button.current && button.current.dataset.hidden !== String(hidden)) {
      button.current.dataset.hidden = String(hidden)
    }
  })

  return (
    <group ref={group}>
      <Html center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <button
          ref={button}
          type="button"
          className="hotspot"
          data-active={active}
          data-hovered={hovered}
          aria-label={`${index + 1}. ${part.title}`}
          onClick={() => selectPart(part.id)}
          onPointerEnter={() => setHovered(part.id)}
          onPointerLeave={() => setHovered(null)}
        >
          <span className="hotspot__dot">{index + 1}</span>
          <span className="hotspot__label">{part.short}</span>
        </button>
      </Html>
    </group>
  )
}

export function Hotspots({ registry }: { registry: NodeRegistry }) {
  const visible = useViewerStore((s) => s.showHotspots)
  if (!visible) return null
  return (
    <>
      {PARTS.map((p, i) => (
        <Hotspot key={p.id} part={p} index={i} registry={registry} />
      ))}
    </>
  )
}
