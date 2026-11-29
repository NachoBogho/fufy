import { Html, Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type * as THREE from 'three'
import { DIM, REAL_SPECS } from '../config/dimensions'
import { RIG } from '../config/rig'
import { useViewerStore } from '../store/useViewerStore'
import { anim, eased, lerp, seg } from './rig/progress'

const COLOR = '#6b7a45'
const TICK = 0.12

/**
 * Cotas tipo infografía (alto / ancho / profundidad).
 * La cota de altura se actualiza en vivo con el plegado: 42 cm → 32 cm.
 */
export function Measures() {
  const show = useViewerStore((s) => s.showMeasures)
  const heightGroup = useRef<THREE.Group>(null)
  const topTick = useRef<THREE.Group>(null)
  const label = useRef<THREE.Group>(null)
  const labelText = useRef<HTMLSpanElement>(null)

  useFrame(() => {
    if (!show) return
    const fold = eased('fold')
    const lift = seg(anim.raw.drawer, 0, 0.5) * RIG.drawerLift
    const h = DIM.DRAWER_H + DIM.BODY_H * lerp(1, RIG.foldRatio, fold) + DIM.LID_H + lift
    heightGroup.current?.scale.set(1, h, 1)
    topTick.current?.position.setY(h)
    label.current?.position.setY(h / 2)
    if (labelText.current) {
      const cm = Math.round(lerp(REAL_SPECS.heightCm, REAL_SPECS.foldedHeightCm, fold))
      labelText.current.textContent = `${cm} cm`
    }
  })

  if (!show) return null

  const hx = -DIM.DRAWER_W / 2 - 0.45
  const hz = DIM.DRAWER_D / 2
  const wz = DIM.DRAWER_D / 2 + 0.55
  const dx = DIM.DRAWER_W / 2 + 0.45

  return (
    <group>
      {/* Alto */}
      <group position={[hx, 0, hz]}>
        <group ref={heightGroup}>
          <Line points={[[0, 0, 0], [0, 1, 0]]} color={COLOR} lineWidth={1.6} />
        </group>
        <Line points={[[-TICK, 0, 0], [TICK, 0, 0]]} color={COLOR} lineWidth={1.6} />
        <group ref={topTick}>
          <Line points={[[-TICK, 0, 0], [TICK, 0, 0]]} color={COLOR} lineWidth={1.6} />
        </group>
        <group ref={label}>
          <Html center zIndexRange={[15, 0]}>
            <span className="measure-chip" ref={labelText}>
              {REAL_SPECS.heightCm} cm
            </span>
          </Html>
        </group>
      </group>

      {/* Ancho */}
      <group position={[0, 0.01, wz]}>
        <Line points={[[-DIM.DRAWER_W / 2, 0, 0], [DIM.DRAWER_W / 2, 0, 0]]} color={COLOR} lineWidth={1.6} />
        <Line points={[[-DIM.DRAWER_W / 2, 0, -TICK], [-DIM.DRAWER_W / 2, 0, TICK]]} color={COLOR} lineWidth={1.6} />
        <Line points={[[DIM.DRAWER_W / 2, 0, -TICK], [DIM.DRAWER_W / 2, 0, TICK]]} color={COLOR} lineWidth={1.6} />
        <Html center position={[0, 0, 0.25]} zIndexRange={[15, 0]}>
          <span className="measure-chip">{REAL_SPECS.widthCm} cm</span>
        </Html>
      </group>

      {/* Profundidad */}
      <group position={[dx, 0.01, 0]}>
        <Line points={[[0, 0, -DIM.DRAWER_D / 2], [0, 0, DIM.DRAWER_D / 2]]} color={COLOR} lineWidth={1.6} />
        <Line points={[[-TICK, 0, -DIM.DRAWER_D / 2], [TICK, 0, -DIM.DRAWER_D / 2]]} color={COLOR} lineWidth={1.6} />
        <Line points={[[-TICK, 0, DIM.DRAWER_D / 2], [TICK, 0, DIM.DRAWER_D / 2]]} color={COLOR} lineWidth={1.6} />
        <Html center position={[0.3, 0, 0]} zIndexRange={[15, 0]}>
          <span className="measure-chip">{REAL_SPECS.depthCm} cm</span>
        </Html>
      </group>
    </group>
  )
}
