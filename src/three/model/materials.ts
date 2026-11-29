import { useMemo } from 'react'
import * as THREE from 'three'

/**
 * Texturas procedurales (canvas) → cero archivos externos para el prototipo.
 * Al pasar a un .glb, las texturas vienen embebidas en el archivo.
 */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function toTexture(c: HTMLCanvasElement, repeat: number, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Tela texturizada tipo jaspeado (heather) en escala de grises: se multiplica por el color del material. */
function fabricCanvas() {
  const [c, ctx] = canvas(256, 256)
  ctx.fillStyle = '#e9e9e9'
  ctx.fillRect(0, 0, 256, 256)
  // trama fina diagonal
  ctx.globalAlpha = 0.08
  ctx.strokeStyle = '#000'
  for (let i = -256; i < 256; i += 3) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + 256, 256)
    ctx.stroke()
  }
  // moteado
  for (let i = 0; i < 14000; i++) {
    const v = Math.random()
    ctx.globalAlpha = 0.05 + Math.random() * 0.12
    ctx.fillStyle = v > 0.5 ? '#ffffff' : '#000000'
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 1.5, 1)
  }
  ctx.globalAlpha = 1
  return c
}

/** Malla hexagonal: hilos opacos, agujeros transparentes (alphaTest). */
function meshCanvas() {
  const [c, ctx] = canvas(64, 64)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 64, 64)
  ctx.globalCompositeOperation = 'destination-out'
  const holes: [number, number][] = [
    [16, 16], [48, 16], [0, 48], [32, 48], [64, 48], [16, -16], [48, -16], [16, 80], [48, 80],
  ]
  for (const [x, y] of holes) {
    ctx.beginPath()
    ctx.ellipse(x, y, 11.5, 13.5, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  return c
}

function tagCanvas() {
  const [c, ctx] = canvas(256, 84)
  ctx.fillStyle = '#d4d5d4'
  ctx.beginPath()
  ctx.roundRect(2, 2, 252, 80, 14)
  ctx.fill()
  ctx.strokeStyle = '#a9abab'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.fillStyle = '#3e4043'
  ctx.font = '800 54px "Baloo 2", "Nunito", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('FUFY', 128, 46)
  return c
}

export function createBackpackMaterials() {
  const fabricC = fabricCanvas()
  const fabricTex = toTexture(fabricC, 4)
  const fabricBump = toTexture(fabricC, 4, false)
  const fabricFine = toTexture(fabricC, 2)
  const meshTex = toTexture(meshCanvas(), 14, false)

  const fabric = new THREE.MeshStandardMaterial({
    name: 'Tela_Gris_Carbon',
    color: '#5b5e62',
    map: fabricTex,
    bumpMap: fabricBump,
    bumpScale: 0.6,
    roughness: 0.92,
  })
  const fabricDeep = new THREE.MeshStandardMaterial({
    name: 'Tela_Gris_Oscuro',
    color: '#45484c',
    map: fabricTex,
    roughness: 0.95,
  })
  const light = new THREE.MeshStandardMaterial({
    name: 'Tela_Gris_Claro',
    color: '#c7c9ca',
    map: fabricFine,
    roughness: 0.85,
    side: THREE.DoubleSide,
  })
  const piping = new THREE.MeshStandardMaterial({ name: 'Ribete', color: '#d3d5d5', roughness: 0.7 })
  const interior = new THREE.MeshStandardMaterial({
    name: 'Interior',
    color: '#2a2b2e',
    map: fabricTex,
    roughness: 1,
  })
  const mesh = new THREE.MeshStandardMaterial({
    name: 'Malla',
    color: '#3b3d41',
    alphaMap: meshTex,
    alphaTest: 0.5,
    roughness: 0.9,
    side: THREE.DoubleSide,
  })
  const meshBacking = new THREE.MeshStandardMaterial({ name: 'Malla_Fondo', color: '#1d1e21', roughness: 1 })
  const strap = new THREE.MeshStandardMaterial({ name: 'Acolchado', color: '#505357', map: fabricTex, roughness: 0.9 })
  const strapAccent = new THREE.MeshStandardMaterial({ name: 'Tira', color: '#75787c', map: fabricFine, roughness: 0.85 })
  const webbing = new THREE.MeshStandardMaterial({ name: 'Cinta', color: '#3c3e41', roughness: 0.8 })
  const plastic = new THREE.MeshStandardMaterial({ name: 'Plastico', color: '#252628', roughness: 0.45 })
  const metal = new THREE.MeshStandardMaterial({ name: 'Metal', color: '#b9bcc0', metalness: 0.85, roughness: 0.3 })
  const cushion = new THREE.MeshStandardMaterial({ name: 'Colchoneta', color: '#8d9094', map: fabricFine, roughness: 1 })
  const bottle = new THREE.MeshStandardMaterial({ name: 'Botella', color: '#c3c7cc', metalness: 0.8, roughness: 0.25 })
  const bottleCap = new THREE.MeshStandardMaterial({ name: 'Tapa_Botella', color: '#2f3033', roughness: 0.5 })
  const bowl = new THREE.MeshStandardMaterial({ name: 'Silicona', color: '#9eabb1', roughness: 0.6 })
  const snack = new THREE.MeshStandardMaterial({ name: 'Snack', color: '#c9b083', roughness: 0.7 })
  const toy = new THREE.MeshStandardMaterial({ name: 'Juguete', color: '#d98a4e', roughness: 0.55 })
  const bone = new THREE.MeshStandardMaterial({ name: 'Hueso', color: '#efe3c9', roughness: 0.6 })
  const tag = new THREE.MeshStandardMaterial({
    name: 'Etiqueta',
    map: toTexture(tagCanvas(), 1),
    roughness: 0.6,
    transparent: true,
  })
  tag.map!.wrapS = tag.map!.wrapT = THREE.ClampToEdgeWrapping

  return {
    fabric, fabricDeep, light, piping, interior, mesh, meshBacking, strap, strapAccent, webbing,
    plastic, metal, cushion, bottle, bottleCap, bowl, snack, toy, bone, tag,
  }
}

export type BackpackMaterials = ReturnType<typeof createBackpackMaterials>

export function useBackpackMaterials() {
  return useMemo(createBackpackMaterials, [])
}
