import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg'

/** Caja redondeada sin grupos de material (requisito para CSG y materiales únicos). */
export function roundedBox(w: number, h: number, d: number, r: number, segments = 3) {
  const g = new RoundedBoxGeometry(w, h, d, segments, r)
  g.clearGroups()
  return g
}

export interface Cut {
  geometry: THREE.BufferGeometry
  position: [number, number, number]
}

const OUTER = new THREE.MeshBasicMaterial()
const INNER = new THREE.MeshBasicMaterial()

/**
 * Resta volúmenes (CSG) a una geometría para crear cavidades reales:
 * ventana frontal, abertura superior y hueco del cajón.
 * Devuelve una geometría con 2 grupos de material:
 *   0 → superficie exterior (tela)   1 → paredes internas (interior oscuro)
 */
export function carve(outer: THREE.BufferGeometry, cuts: Cut[]): THREE.BufferGeometry {
  const evaluator = new Evaluator()
  evaluator.useGroups = true
  evaluator.attributes = ['position', 'uv', 'normal']

  let result = new Brush(outer, OUTER)
  result.updateMatrixWorld()
  for (const cut of cuts) {
    cut.geometry.clearGroups()
    const b = new Brush(cut.geometry, INNER)
    b.position.set(...cut.position)
    b.updateMatrixWorld()
    result = evaluator.evaluate(result, b, SUBTRACTION)
  }

  const geometry = result.geometry
  const mats = Array.isArray(result.material) ? result.material : [result.material]
  for (const group of geometry.groups) {
    group.materialIndex = mats[group.materialIndex ?? 0] === INNER ? 1 : 0
  }
  geometry.computeBoundingSphere()
  return geometry
}

/** Puntos de un rectángulo redondeado centrado (sentido antihorario). */
export function roundedRectPoints(w: number, h: number, r: number, seg = 6): THREE.Vector2[] {
  const hw = w / 2
  const hh = h / 2
  const pts: THREE.Vector2[] = []
  const corners: [number, number, number][] = [
    [hw - r, hh - r, 0],
    [-hw + r, hh - r, Math.PI / 2],
    [-hw + r, -hh + r, Math.PI],
    [hw - r, -hh + r, Math.PI * 1.5],
  ]
  for (const [cx, cy, start] of corners) {
    for (let i = 0; i <= seg; i++) {
      const a = start + (i / seg) * (Math.PI / 2)
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r))
    }
  }
  return pts
}

/** Tubo cerrado que recorre un rectángulo redondeado (ribetes, cierres). */
export function rectLoopTube(
  w: number,
  h: number,
  r: number,
  radius: number,
  to3D: (p: THREE.Vector2) => THREE.Vector3,
) {
  const pts = roundedRectPoints(w, h, r).map(to3D)
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal')
  return new THREE.TubeGeometry(curve, pts.length * 6, radius, 6, true)
}

/** Tubo abierto a partir de puntos (asa, tiras, tirantes). */
export function pathTube(points: [number, number, number][], radius: number, radial = 10, segments = 48) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    false,
    'centripetal',
  )
  return new THREE.TubeGeometry(curve, segments, radius, radial, false)
}

/** Arco tipo "ventana" (rectángulo con remate semicircular) — paneles laterales de malla. */
export function archPath<T extends THREE.Path>(p: T, hw: number, yBottom: number, ySpring: number): T {
  p.moveTo(-hw, yBottom)
  p.lineTo(hw, yBottom)
  p.lineTo(hw, ySpring)
  p.absarc(0, ySpring, hw, 0, Math.PI, false)
  p.lineTo(-hw, yBottom)
  return p
}

/** Solapa con esquinas inferiores redondeadas — solapa frontal de malla. */
export function flapPath<T extends THREE.Path>(p: T, hw: number, y0: number, y1: number, r: number): T {
  p.moveTo(-hw, y1)
  p.lineTo(-hw, y0 + r)
  p.quadraticCurveTo(-hw, y0, -hw + r, y0)
  p.lineTo(hw - r, y0)
  p.quadraticCurveTo(hw, y0, hw, y0 + r)
  p.lineTo(hw, y1)
  p.lineTo(-hw, y1)
  return p
}

export function rectShape(x0: number, y0: number, x1: number, y1: number) {
  const s = new THREE.Shape()
  s.moveTo(x0, y0)
  s.lineTo(x1, y0)
  s.lineTo(x1, y1)
  s.lineTo(x0, y1)
  s.lineTo(x0, y0)
  return s
}
