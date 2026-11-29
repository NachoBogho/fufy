import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DIM } from '../config/dimensions'
import { eased } from './rig/progress'

const COUNT = 220
const X_RANGE = 3.2

function dotTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/**
 * Visualización del flujo de aire a través de las mallas laterales
 * (canal 'airflow'). Partículas que cruzan el cuerpo de lado a lado; el
 * propio cuerpo las tapa por profundidad, así parecen entrar por una malla
 * y salir por la otra.
 */
export function Airflow() {
  const points = useRef<THREE.Points>(null)

  const { geometry, speeds, phases } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3)
    const speeds = new Float32Array(COUNT)
    const phases = new Float32Array(COUNT)
    const y0 = DIM.DRAWER_H + 1.25
    for (let i = 0; i < COUNT; i++) {
      pos[i * 3] = (Math.random() * 2 - 1) * X_RANGE
      pos[i * 3 + 1] = y0 + Math.random() * 1.4
      pos[i * 3 + 2] = (Math.random() * 2 - 1) * 0.78
      speeds[i] = 0.9 + Math.random() * 0.9
      phases[i] = Math.random() * Math.PI * 2
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return { geometry, speeds, phases }
  }, [])

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.075,
        map: dotTexture(),
        color: '#9fd3e6',
        transparent: true,
        depthWrite: false,
        opacity: 0,
      }),
    [],
  )

  useFrame((state, delta) => {
    const p = points.current
    if (!p) return
    const k = eased('airflow')
    material.opacity = k * 0.95
    p.visible = k > 0.01
    if (!p.visible) return
    const t = state.clock.elapsedTime
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    const dt = Math.min(delta, 0.05)
    for (let i = 0; i < COUNT; i++) {
      let x = arr[i * 3] + speeds[i] * dt
      if (x > X_RANGE) x = -X_RANGE
      arr[i * 3] = x
      arr[i * 3 + 1] += Math.sin(t * 2 + phases[i]) * 0.002
    }
    attr.needsUpdate = true
  })

  return <points ref={points} geometry={geometry} material={material} visible={false} />
}
