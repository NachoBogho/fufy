import type { Euler, Object3D, Vector3 } from 'three'
import { ALL_NODES, RIGGED_NODES } from '../../config/nodeNames'

export interface RestPose {
  position: Vector3
  rotation: Euler
  scale: Vector3
  visible: boolean
}

type Axis = 'x' | 'y' | 'z'

/**
 * Registro de nodos del modelo (procedural o .glb).
 * Busca cada nombre del contrato, guarda su pose de reposo y expone
 * helpers que aplican transformaciones RELATIVAS a ese reposo.
 * Gracias a esto el mismo rig funciona con cualquier modelo que respete
 * los nombres y la ubicación de los pivots.
 */
export class NodeRegistry {
  readonly nodes = new Map<string, Object3D>()
  readonly rest = new Map<string, RestPose>()
  readonly missing: string[] = []
  readonly missingRigged: string[] = []

  constructor(readonly root: Object3D) {
    for (const name of ALL_NODES) {
      const node = root.name === name ? root : root.getObjectByName(name)
      if (!node) {
        this.missing.push(name)
        if (RIGGED_NODES.includes(name)) this.missingRigged.push(name)
        continue
      }
      this.nodes.set(name, node)
      this.rest.set(name, capture(node))
    }
  }

  get(name: string) {
    return this.nodes.get(name)
  }

  restOf(name: string) {
    return this.rest.get(name)
  }

  /** rotation[axis] = reposo + delta */
  rotate(name: string, axis: Axis, delta: number) {
    const n = this.nodes.get(name)
    const r = this.rest.get(name)
    if (n && r) n.rotation[axis] = r.rotation[axis] + delta
  }

  /** position[axis] = reposo + delta */
  translate(name: string, axis: Axis, delta: number) {
    const n = this.nodes.get(name)
    const r = this.rest.get(name)
    if (n && r) n.position[axis] = r.position[axis] + delta
  }

  /** position[axis] = valor absoluto (espacio del padre) */
  setPosition(name: string, axis: Axis, value: number) {
    const n = this.nodes.get(name)
    if (n) n.position[axis] = value
  }

  /** scale[axis] = reposo × factor */
  scaleBy(name: string, axis: Axis, factor: number) {
    const n = this.nodes.get(name)
    const r = this.rest.get(name)
    if (n && r) n.scale[axis] = r.scale[axis] * factor
  }

  setVisible(name: string, visible: boolean) {
    const n = this.nodes.get(name)
    const r = this.rest.get(name)
    if (n && r) n.visible = r.visible && visible
  }

  snapshot() {
    const snap = new Map<string, RestPose>()
    for (const [name, node] of this.nodes) snap.set(name, capture(node))
    return snap
  }

  restore(snap: Map<string, RestPose>) {
    for (const [name, pose] of snap) {
      const n = this.nodes.get(name)
      if (!n) continue
      n.position.copy(pose.position)
      n.rotation.copy(pose.rotation)
      n.scale.copy(pose.scale)
      n.visible = pose.visible
    }
  }

  resetToRest() {
    this.restore(this.rest)
  }
}

function capture(node: Object3D): RestPose {
  return {
    position: node.position.clone(),
    rotation: node.rotation.clone(),
    scale: node.scale.clone(),
    visible: node.visible,
  }
}
