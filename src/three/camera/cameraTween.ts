import * as THREE from 'three'
import type { CameraPose } from '../../data/parts'
import { clamp01, easeInOutCubic, lerp } from '../rig/progress'

/**
 * INTERPOLACIÓN DE CÁMARA
 * ----------------------------------------------------------------------------
 * En vez de interpolar la posición en línea recta (que puede atravesar la
 * mochila al pasar del frente a la espalda), se interpola en COORDENADAS
 * ESFÉRICAS alrededor del target:
 *
 *   target(t)  = lerp(targetA, targetB, k)
 *   radio(t)   = lerp(rA, rB, k) · (1 + arco · sin(π·k))   ← "se aleja y vuelve"
 *   phi(t)     = lerp(phiA, phiB, k)                       ← ángulo polar
 *   theta(t)   = lerp(thetaA, thetaA + Δθ_corto, k)        ← azimut por el camino más corto
 *   cámara     = target(t) + esféricas→cartesianas(radio, phi, theta)
 *
 * con k = easeInOutCubic(tiempo / duración). La duración se calcula según
 * cuánto hay que girar y desplazarse, así un salto chico es rápido y una
 * vuelta completa es más pausada.
 */

export const CAMERA_LIMITS = {
  minDistance: 2.6,
  maxDistance: 22,
  minPolarAngle: 0.15,
  maxPolarAngle: Math.PI * 0.53,
}

export interface CameraTween {
  fromTarget: THREE.Vector3
  toTarget: THREE.Vector3
  from: THREE.Spherical
  to: THREE.Spherical
  arc: number
  elapsed: number
  duration: number
  done: boolean
}

const tmp = new THREE.Vector3()
const sph = new THREE.Spherical()

/** Ángulo equivalente más corto en [-π, π]. */
const shortestAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** En pantallas verticales (celular) aleja la cámara para que entre la mochila completa. */
export function responsiveRadius(aspect: number) {
  if (aspect >= 1.15) return 1
  return Math.min(2.3, Math.pow(1.15 / aspect, 0.9))
}

export function createTween(
  camera: THREE.Camera,
  currentTarget: THREE.Vector3,
  pose: CameraPose,
  aspect: number,
  reducedMotion: boolean,
): CameraTween {
  const fromTarget = currentTarget.clone()
  const from = new THREE.Spherical().setFromVector3(tmp.copy(camera.position).sub(fromTarget))

  const toTarget = new THREE.Vector3(...pose.target)
  const to = new THREE.Spherical().setFromVector3(tmp.set(...pose.position).sub(toTarget))
  to.radius = THREE.MathUtils.clamp(
    to.radius * responsiveRadius(aspect),
    CAMERA_LIMITS.minDistance,
    CAMERA_LIMITS.maxDistance,
  )
  to.phi = THREE.MathUtils.clamp(to.phi, CAMERA_LIMITS.minPolarAngle, CAMERA_LIMITS.maxPolarAngle)
  to.theta = from.theta + shortestAngle(to.theta - from.theta)

  const angular = Math.abs(to.theta - from.theta) + Math.abs(to.phi - from.phi)
  const travel = fromTarget.distanceTo(toTarget) + Math.abs(to.radius - from.radius) * 0.5
  const duration = reducedMotion
    ? 0.001
    : THREE.MathUtils.clamp(0.85 + angular * 0.38 + travel * 0.08, 0.9, 2.4)

  return {
    fromTarget,
    toTarget,
    from,
    to,
    arc: clamp01(angular / Math.PI) * 0.22,
    elapsed: 0,
    duration,
    done: false,
  }
}

/** Avanza el tween y escribe cámara + target de los controles. */
export function stepTween(tw: CameraTween, camera: THREE.Camera, controlsTarget: THREE.Vector3, dt: number) {
  tw.elapsed += dt
  const t = clamp01(tw.elapsed / tw.duration)
  const k = easeInOutCubic(t)

  controlsTarget.lerpVectors(tw.fromTarget, tw.toTarget, k)
  sph.radius = lerp(tw.from.radius, tw.to.radius, k) * (1 + Math.sin(Math.PI * k) * tw.arc)
  sph.phi = lerp(tw.from.phi, tw.to.phi, k)
  sph.theta = lerp(tw.from.theta, tw.to.theta, k)
  sph.makeSafe()

  camera.position.setFromSpherical(sph).add(controlsTarget)
  camera.lookAt(controlsTarget)
  tw.done = t >= 1
}
