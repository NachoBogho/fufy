import * as THREE from 'three'
import type { NodeRegistry } from './rig/NodeRegistry'

/**
 * Puente mínimo entre la escena (dentro del Canvas) y la UI (DOM).
 * La UI no tiene acceso a useThree(), así que la escena publica acá
 * el registro de nodos para acciones puntuales como exportar el GLB.
 */
export const modelHandle: { registry: NodeRegistry | null; frozen: boolean } = {
  registry: null,
  frozen: false,
}

/**
 * Exporta el modelo actual EN POSE DE REPOSO como .glb, con la jerarquía y
 * los nombres del contrato. Sirve como punto de partida para Blender:
 * importás este archivo, reemplazás las mallas respetando nombres y pivots,
 * y exportás de nuevo.
 */
export async function exportBaseGLB(filename = 'mochila-fufy-base.glb') {
  const reg = modelHandle.registry
  if (!reg) return
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js')

  modelHandle.frozen = true
  const snap = reg.snapshot()
  reg.resetToRest()

  // quitar el resaltado temporalmente
  const emissive: [THREE.MeshStandardMaterial, number][] = []
  reg.root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        const sm = m as THREE.MeshStandardMaterial
        emissive.push([sm, sm.emissiveIntensity])
        sm.emissiveIntensity = 0
      }
    }
  })
  reg.root.updateMatrixWorld(true)

  try {
    const result = await new GLTFExporter().parseAsync(reg.root, { binary: true, onlyVisible: false })
    const blob = new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  } finally {
    reg.restore(snap)
    for (const [m, v] of emissive) m.emissiveIntensity = v
    modelHandle.frozen = false
  }
}
