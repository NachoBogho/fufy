import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { HOME_POSE } from '../../data/parts'
import { useViewerStore } from '../../store/useViewerStore'
import { CAMERA_LIMITS, createTween, stepTween, type CameraTween } from './cameraTween'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Cámara del visor:
 *  - OrbitControls con amortiguación (damping) para rotación/zoom/paneo libres.
 *  - Cada `cameraRequest` del store dispara un tween esférico (ver cameraTween.ts).
 *  - Si el usuario toca los controles durante un tween, el tween se cancela y
 *    el recorrido guiado se pausa: el usuario siempre tiene la última palabra.
 *  - "View offset": desplaza el encuadre para que la mochila no quede tapada
 *    por el panel lateral (escritorio) o la hoja inferior (celular).
 */
export function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const scene = useThree((s) => s.scene)
  const request = useViewerStore((s) => s.cameraRequest)
  const autoRotate = useViewerStore((s) => s.autoRotate)
  const tween = useRef<CameraTween | null>(null)
  const view = useRef({ x: 0, y: 0 })

  // target inicial (no se pasa como prop para que React no lo resetee en cada render)
  useEffect(() => {
    const c = controls.current
    if (!c) return
    c.target.set(...HOME_POSE.target)
    c.update()
    // acceso de depuración desde la consola en desarrollo: window.__fufy
    if (import.meta.env.DEV) {
      Object.assign(window, { __fufy: { camera, scene, controls: c, tween, store: useViewerStore } })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // nuevo pedido de cámara → nuevo tween
  useEffect(() => {
    const c = controls.current
    if (!c) return
    // vaciar la inercia del damping para que no "pelee" con el tween
    c.enableDamping = false
    c.update()
    c.enableDamping = true
    tween.current = createTween(camera, c.target, request.pose, size.width / size.height, prefersReducedMotion())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request.id])

  // interacción del usuario → cancela tween y pausa el tour
  useEffect(() => {
    const c = controls.current
    if (!c) return
    const onStart = () => {
      tween.current = null
      const s = useViewerStore.getState()
      if (s.tourPlaying) s.pauseTour()
    }
    c.addEventListener('start', onStart)
    return () => c.removeEventListener('start', onStart)
  }, [])

  useFrame((_, delta) => {
    const c = controls.current
    if (!c) return
    const dt = Math.min(delta, 0.05)

    const tw = tween.current
    if (tw) {
      stepTween(tw, camera, c.target, dt)
      if (tw.done) tween.current = null
    }

    // desplazamiento del encuadre según la UI
    const hasPart = useViewerStore.getState().activePartId !== null
    const desktop = size.width >= 900
    const goalX = desktop ? Math.min(210, size.width * 0.16) : 0
    const goalY = desktop ? 0 : size.height * (hasPart ? 0.2 : 0.07)
    const k = 1 - Math.exp(-6 * dt)
    view.current.x += (goalX - view.current.x) * k
    view.current.y += (goalY - view.current.y) * k
    camera.setViewOffset(size.width, size.height, view.current.x, view.current.y, size.width, size.height)
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.7}
      zoomSpeed={0.8}
      panSpeed={0.6}
      screenSpacePanning
      minDistance={CAMERA_LIMITS.minDistance}
      maxDistance={CAMERA_LIMITS.maxDistance}
      minPolarAngle={CAMERA_LIMITS.minPolarAngle}
      maxPolarAngle={CAMERA_LIMITS.maxPolarAngle}
      autoRotate={autoRotate}
      autoRotateSpeed={0.7}
    />
  )
}
