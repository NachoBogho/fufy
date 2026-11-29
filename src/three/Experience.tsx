import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import type * as THREE from 'three'
import { NODE_TO_PART, type PartId } from '../data/parts'
import { useViewerStore } from '../store/useViewerStore'
import { Airflow } from './Airflow'
import { CameraRig } from './camera/CameraRig'
import { Hotspots } from './Hotspots'
import { Measures } from './Measures'
import { BackpackGLB, ModelErrorBoundary, getModelUrl } from './model/BackpackGLB'
import { BackpackProcedural } from './model/BackpackProcedural'
import { modelHandle } from './modelHandle'
import { HighlightController } from './rig/HighlightController'
import { NodeRegistry } from './rig/NodeRegistry'
import { RigDriver } from './rig/RigDriver'

/** Sube por la jerarquía hasta encontrar un nodo que pertenezca a una parte. */
function findPart(obj: THREE.Object3D | null): PartId | null {
  let o = obj
  while (o) {
    const id = NODE_TO_PART.get(o.name)
    if (id) return id
    o = o.parent
  }
  return null
}

function Lighting() {
  return (
    <>
      <hemisphereLight args={['#fffaf0', '#b6ae9a', 0.9]} />
      <directionalLight
        position={[5, 9, 6]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={7}
        shadow-camera-bottom={-3}
        shadow-camera-near={1}
        shadow-camera-far={25}
      />
      <directionalLight position={[-6, 5, -5]} intensity={0.75} color="#e9f0ff" />
      {/* Entorno de estudio generado localmente (sin descargar HDRIs) */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 5]} scale={[10, 4, 1]} target={[0, 2, 0]} />
        <Lightformer form="rect" intensity={1.4} position={[-7, 3, 0]} scale={[4, 6, 1]} target={[0, 2, 0]} />
        <Lightformer form="rect" intensity={1.0} position={[7, 3, -3]} scale={[4, 6, 1]} target={[0, 2, 0]} />
        <Lightformer form="ring" intensity={0.8} position={[0, 9, -6]} scale={4} target={[0, 2, 0]} />
      </Environment>
    </>
  )
}

export function Experience() {
  const [root, setRoot] = useState<THREE.Object3D | null>(null)
  const registry = useMemo(() => (root ? new NodeRegistry(root) : null), [root])
  const modelUrl = useMemo(getModelUrl, [])
  const selectPart = useViewerStore((s) => s.selectPart)
  const setHovered = useViewerStore((s) => s.setHovered)

  useEffect(() => {
    modelHandle.registry = registry
    if (registry?.missingRigged.length) {
      console.warn('[FUFY] Faltan nodos animables en el modelo:', registry.missingRigged)
    }
  }, [registry])

  // callback ref: React lo llama con el grupo al montar y con null al desmontar
  const onReady = useCallback((o: THREE.Object3D | null) => setRoot(o), [])

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return // fue un arrastre de cámara, no un click
    const id = findPart(e.object)
    if (id) selectPart(id)
  }

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const id = findPart(e.object)
    setHovered(id)
    document.body.style.cursor = id ? 'pointer' : 'grab'
  }

  const onPointerOut = () => {
    setHovered(null)
    document.body.style.cursor = ''
  }

  const procedural = <BackpackProcedural ref={onReady} />

  return (
    <>
      <Lighting />

      <group onClick={onClick} onPointerMove={onPointerMove} onPointerOut={onPointerOut}>
        {modelUrl ? (
          <ModelErrorBoundary fallback={procedural}>
            <Suspense fallback={null}>
              <BackpackGLB url={modelUrl} onReady={onReady} />
            </Suspense>
          </ModelErrorBoundary>
        ) : (
          procedural
        )}
      </group>

      {registry && (
        <>
          <RigDriver registry={registry} />
          <HighlightController registry={registry} />
          <Hotspots registry={registry} />
        </>
      )}

      <Airflow />
      <Measures />

      <ContactShadows
        position={[0, 0.002, 0]}
        scale={14}
        blur={2.4}
        far={5}
        opacity={0.5}
        resolution={1024}
        color="#3d3a30"
      />

      <CameraRig />
    </>
  )
}
