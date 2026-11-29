import { useGLTF } from '@react-three/drei'
import { Component, useLayoutEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { N } from '../../config/nodeNames'

/**
 * Carga un .glb exportado desde Blender que respete el contrato de nombres.
 * - Clona la escena (así el cache de useGLTF queda intacto).
 * - Activa sombras en todas las mallas.
 * - Devuelve el nodo `Mochila_Root` (o la escena entera si no existe) al padre
 *   para que construya el NodeRegistry.
 */
export function BackpackGLB({ url, onReady }: { url: string; onReady: (root: THREE.Object3D | null) => void }) {
  const { scene } = useGLTF(url)

  const root = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    return clone
  }, [scene])

  useLayoutEffect(() => {
    onReady(root.getObjectByName(N.root) ?? root)
  }, [root, onReady])

  return <primitive object={root} />
}

/** Si el .glb falla (404, archivo corrupto), cae al modelo procedural. */
export class ModelErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('[FUFY] No se pudo cargar el modelo .glb, uso el procedural.', error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** URL del modelo: ?model=/models/mochila.glb  o  VITE_MODEL_URL en .env */
export function getModelUrl(): string | null {
  const fromQuery = new URLSearchParams(window.location.search).get('model')
  const fromEnv = import.meta.env.VITE_MODEL_URL as string | undefined
  return fromQuery || fromEnv || null
}
