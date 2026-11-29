import type { ThreeElements } from '@react-three/fiber'
import { forwardRef, useMemo } from 'react'
import * as THREE from 'three'
import { DIM } from '../../config/dimensions'
import { N } from '../../config/nodeNames'
import { RIG } from '../../config/rig'
import {
  archPath,
  carve,
  flapPath,
  pathTube,
  rectLoopTube,
  rectShape,
  roundedBox,
} from './geometry'
import { useBackpackMaterials, type BackpackMaterials } from './materials'

/**
 * MODELO PROCEDURAL MODULAR
 * ----------------------------------------------------------------------------
 * Réplica estilizada de la mochila de referencia, construida 100% en código
 * para poder probar la app sin ningún archivo 3D. Su jerarquía y nombres son
 * EXACTAMENTE los del contrato (config/nodeNames.ts), así que:
 *   - el rig, el resaltado y los hotspots funcionan igual con un .glb;
 *   - el botón "Exportar GLB base" genera un archivo con esta jerarquía para
 *     usar como plantilla en Blender.
 *
 * Jerarquía (Y arriba, +Z frente, 1 u = 10 cm):
 *
 * Mochila_Root
 * ├─ Compartimento_Inferior
 * │  ├─ Cajon_Carcasa                (malla CSG con hueco frontal)
 * │  ├─ Cajon_Frente_Pivot           (bisagra borde inferior frontal)
 * │  └─ Cajon_Bandeja                (bandeja + objetos)
 * └─ Cuerpo_Elevador
 *    ├─ Cuerpo_Plegable              (origen en la base del cuerpo)
 *    │  ├─ Cuerpo_Carcasa            (malla CSG con cavidad frontal y superior)
 *    │  ├─ Interior
 *    │  ├─ Panel_Frontal
 *    │  │  ├─ Panel_Frontal_Marco
 *    │  │  ├─ Ventana_Malla_Pivot    (pivot arriba)
 *    │  │  ├─ Solapa_Malla_Pivot     (pivot abajo)
 *    │  │  ├─ Panel_Frontal_Rollo
 *    │  │  ├─ Panel_Frontal_Tela_Pivot
 *    │  │  ├─ Tira_Izq_Pivot / Tira_Der_Pivot
 *    │  ├─ Malla_Lateral_L / Malla_Lateral_R
 *    │  ├─ Bolsillo_Lateral_L_Pivot / Bolsillo_Lateral_R_Pivot
 *    │  ├─ Botella / Plato_Plegable
 *    │  └─ Tirantes
 *    │     ├─ Tirante_L_Pivot / Tirante_R_Pivot
 *    │     └─ Hebilla_Pecho_L / Hebilla_Pecho_R
 *    └─ Cuerpo_Superior              (origen sobre la cara superior del cuerpo)
 *       ├─ Asa_Base / Asa_Superior_Pivot
 *       ├─ Marco_Superior
 *       ├─ Red_Superior_Pivot
 *       └─ Tapa_Superior_Pivot
 */

const {
  DRAWER_W, DRAWER_D, DRAWER_H, DRAWER_R,
  BODY_W, BODY_D, BODY_H, BODY_R,
  WINDOW_HALF_W, WINDOW_Y0, WINDOW_Y1, FLAP_H, ROLL_Y, ROLL_Z,
} = DIM

const HALF_PI = Math.PI / 2

/** Puntos del tirante izquierdo (relativos a su pivot). Se escalan en la malla para aplanar el tubo. */
const SHOULDER_POINTS: [number, number, number][] = [
  [0, 0, 0.02],
  [0, -0.22, -0.2],
  [-0.02, -0.85, -0.36],
  [-0.08, -1.6, -0.33],
  [-0.18, -2.2, -0.18],
  [-0.28, -2.42, -0.04],
]
const SHOULDER_SCALE: [number, number, number] = [2.2, 1, 0.6]

function useBackpackGeometries() {
  return useMemo(() => {
    // ── Carcasas con cavidades reales (CSG) ────────────────────────────────
    const drawerOuter = roundedBox(DRAWER_W, DRAWER_H, DRAWER_D, DRAWER_R, 4)
    drawerOuter.translate(0, DRAWER_H / 2, 0)
    const drawerShell = carve(drawerOuter, [
      { geometry: new THREE.BoxGeometry(2.8, 0.62, 2.8), position: [0, 0.45, 0.2] },
    ])

    const bodyOuter = roundedBox(BODY_W, BODY_H, BODY_D, BODY_R, 5)
    bodyOuter.translate(0, BODY_H / 2, 0)
    const windowH = WINDOW_Y1 - WINDOW_Y0
    const bodyShell = carve(bodyOuter, [
      // cavidad principal, abierta al frente por la ventana
      {
        geometry: new THREE.BoxGeometry(WINDOW_HALF_W * 2, windowH, 2.2),
        position: [0, (WINDOW_Y0 + WINDOW_Y1) / 2, 0.5],
      },
      // abertura superior conectada con la cavidad
      { geometry: new THREE.BoxGeometry(2.1, 1.25, 0.95), position: [0, 2.775, 0.325] },
    ])

    // ── Ribetes y cierres ──────────────────────────────────────────────────
    const drawerTopZip = rectLoopTube(DRAWER_W + 0.02, DRAWER_D + 0.02, DRAWER_R + 0.01, 0.022, (p) =>
      new THREE.Vector3(p.x, DRAWER_H - DRAWER_R, p.y),
    )
    const drawerBottomPiping = rectLoopTube(DRAWER_W + 0.02, DRAWER_D + 0.02, DRAWER_R + 0.01, 0.018, (p) =>
      new THREE.Vector3(p.x, DRAWER_R, p.y),
    )
    const drawerFlapPiping = rectLoopTube(3.0, 0.66, 0.04, 0.014, (p) => new THREE.Vector3(p.x, p.y, 0))
    const cornerPiping = new THREE.CylinderGeometry(0.028, 0.028, BODY_H - 2 * BODY_R + 0.02, 8)
    const windowTrim = rectLoopTube(WINDOW_HALF_W * 2 + 0.02, windowH + 0.02, 0.06, 0.02, (p) =>
      new THREE.Vector3(p.x, p.y + (WINDOW_Y0 + WINDOW_Y1) / 2, 0.012),
    )
    const lidZip = rectLoopTube(2.42, 1.17, 0.07, 0.018, (p) => new THREE.Vector3(p.x, 0.02, p.y + 0.575))
    const lidPiping = rectLoopTube(2.3, 1.05, 0.06, 0.012, (p) => new THREE.Vector3(p.x, 0.122, p.y + 0.575))
    const topFrame = rectLoopTube(2.14, 0.99, 0.06, 0.016, (p) => new THREE.Vector3(p.x, 0.006, p.y + 0.325))

    // ── Frente ─────────────────────────────────────────────────────────────
    const frontBand = roundedBox(0.22, 2.32, 0.035, 0.015, 2)
    const screenLen = windowH - FLAP_H + 0.03
    const screen = new THREE.ShapeGeometry(rectShape(-0.93, -screenLen, 0.93, 0))
    const flapOuter = flapPath(new THREE.Shape(), 0.9, 0, FLAP_H, 0.28)
    flapOuter.holes.push(flapPath(new THREE.Path(), 0.8, 0.09, FLAP_H - 0.07, 0.2))
    const flapRing = new THREE.ExtrudeGeometry(flapOuter, { depth: 0.03, bevelEnabled: false })
    const flapMesh = new THREE.ShapeGeometry(flapPath(new THREE.Shape(), 0.82, 0.07, FLAP_H - 0.05, 0.22))
    const roll = new THREE.CylinderGeometry(RIG.rollRadius, RIG.rollRadius, 2.0, 32, 1).rotateZ(HALF_PI)
    const cloth = new THREE.ShapeGeometry(rectShape(-0.98, -RIG.coverLength, 0.98, 0))
    const strap = pathTube(
      [
        [0, 0, 0],
        [0, -0.05, 0.13],
        [0, -0.12, 0.27],
        [0, -0.26, 0.345],
        [0, -0.4, 0.3],
        [0, -0.47, 0.2],
      ],
      0.03,
      8,
      32,
    )
    const tag = new THREE.PlaneGeometry(0.5, 0.165)

    // ── Laterales ──────────────────────────────────────────────────────────
    const ARCH_HW = 0.85
    const ARCH_Y0 = 1.2
    const ARCH_YS = 1.8
    const archMesh = new THREE.ShapeGeometry(archPath(new THREE.Shape(), ARCH_HW, ARCH_Y0, ARCH_YS), 24)
    const archOuter = archPath(new THREE.Shape(), ARCH_HW + 0.08, ARCH_Y0 - 0.08, ARCH_YS)
    archOuter.holes.push(archPath(new THREE.Path(), ARCH_HW, ARCH_Y0, ARCH_YS))
    const archRing = new THREE.ExtrudeGeometry(archOuter, { depth: 0.025, bevelEnabled: false, curveSegments: 24 })
    const pocketFront = roundedBox(0.07, 0.95, 1.9, 0.03, 2)
    const pocketTrim = roundedBox(0.09, 0.09, 1.92, 0.035, 2)
    const pocketGusset = new THREE.BoxGeometry(0.32, 0.9, 0.03)
    const pocketBottom = new THREE.BoxGeometry(0.32, 0.03, 1.9)
    const bottleBody = new THREE.CylinderGeometry(0.13, 0.13, 0.95, 24)
    const bottleCap = new THREE.CylinderGeometry(0.09, 0.1, 0.12, 20)
    const bowl = new THREE.CylinderGeometry(0.32, 0.24, 0.12, 32).rotateZ(HALF_PI)

    // ── Interior ───────────────────────────────────────────────────────────
    const cushion = roundedBox(1.8, 0.08, 1.8, 0.03, 2)
    const innerPocket = new THREE.ShapeGeometry(rectShape(-0.7, 0.75, 0.7, 1.85))

    // ── Espalda ────────────────────────────────────────────────────────────
    const backPanel = roundedBox(2.2, 2.3, 0.1, 0.05, 3)
    const toTube = (mirror: 1 | -1) =>
      pathTube(
        SHOULDER_POINTS.map(([x, y, z]) => [(x * mirror) / SHOULDER_SCALE[0], y, z / SHOULDER_SCALE[2]]),
        0.07,
        12,
        64,
      )
    const shoulderL = toTube(1)
    const shoulderR = toTube(-1)

    // ── Superior ───────────────────────────────────────────────────────────
    const handle = pathTube(
      [
        [-0.55, 0, 0],
        [-0.5, 0.22, 0],
        [-0.3, 0.4, 0],
        [0, 0.46, 0],
        [0.3, 0.4, 0],
        [0.5, 0.22, 0],
        [0.55, 0, 0],
      ],
      0.07,
      12,
      48,
    )
    const lid = roundedBox(2.4, 0.12, 1.15, 0.05, 3)
    const topMesh = new THREE.ShapeGeometry(rectShape(-1.05, 0, 1.05, 0.95))

    return {
      drawerShell, bodyShell, drawerTopZip, drawerBottomPiping, drawerFlapPiping, cornerPiping,
      windowTrim, lidZip, lidPiping, topFrame, frontBand, screen, flapRing, flapMesh, roll, cloth,
      strap, tag, archMesh, archRing, pocketFront, pocketTrim, pocketGusset, pocketBottom,
      bottleBody, bottleCap, bowl, cushion, innerPocket, backPanel, shoulderL, shoulderR, handle,
      lid, topMesh,
    }
  }, [])
}

type Geo = ReturnType<typeof useBackpackGeometries>
type GroupProps = ThreeElements['group']

function ZipperPull({ m, ...props }: GroupProps & { m: BackpackMaterials }) {
  return (
    <group {...props}>
      <mesh material={m.metal}>
        <boxGeometry args={[0.06, 0.035, 0.05]} />
      </mesh>
      <mesh material={m.plastic} position={[0, -0.075, 0.012]}>
        <boxGeometry args={[0.045, 0.11, 0.014]} />
      </mesh>
    </group>
  )
}

function SideMesh({ side, name, m, g }: { side: 1 | -1; name: string; m: BackpackMaterials; g: Geo }) {
  return (
    <group name={name} position={[(side * BODY_W) / 2, 0, 0]} rotation={[0, side * HALF_PI, 0]}>
      <mesh geometry={g.archMesh} material={m.meshBacking} position={[0, 0, 0.004]} />
      <mesh geometry={g.archMesh} material={m.mesh} position={[0, 0, 0.014]} />
      <mesh geometry={g.archRing} material={m.light} position={[0, 0, 0.004]} castShadow />
    </group>
  )
}

function SidePocket({ side, name, m, g }: { side: 1 | -1; name: string; m: BackpackMaterials; g: Geo }) {
  return (
    <group name={name} position={[(side * BODY_W) / 2, 0.08, 0.1]}>
      <mesh geometry={g.pocketFront} material={m.fabric} position={[side * 0.31, 0.475, 0]} castShadow receiveShadow />
      <mesh geometry={g.pocketTrim} material={m.light} position={[side * 0.315, 0.93, 0]} />
      <mesh geometry={g.pocketGusset} material={m.fabric} position={[side * 0.16, 0.45, 0.935]} />
      <mesh geometry={g.pocketGusset} material={m.fabric} position={[side * 0.16, 0.45, -0.935]} />
      <mesh geometry={g.pocketBottom} material={m.fabric} position={[side * 0.16, 0.015, 0]} />
    </group>
  )
}

function Shoulder({ side, m, g }: { side: 1 | -1; m: BackpackMaterials; g: Geo }) {
  const isLeft = side === -1
  return (
    <group name={isLeft ? N.shoulderLeft : N.shoulderRight} position={[side * 0.55, 2.72, -0.1]}>
      <mesh geometry={isLeft ? g.shoulderL : g.shoulderR} material={m.strap} scale={SHOULDER_SCALE} castShadow />
      {/* cinta de ajuste inferior */}
      <mesh material={m.webbing} position={[side * 0.3, -2.5, -0.02]}>
        <boxGeometry args={[0.12, 0.2, 0.02]} />
      </mesh>
      <mesh material={m.plastic} position={[side * 0.29, -2.36, -0.06]}>
        <boxGeometry args={[0.14, 0.06, 0.04]} />
      </mesh>
    </group>
  )
}

export const BackpackProcedural = forwardRef<THREE.Group>(function BackpackProcedural(_props, ref) {
  const m = useBackpackMaterials()
  const g = useBackpackGeometries()

  return (
    <group ref={ref} name={N.root}>
      {/* ═════════════ COMPARTIMENTO INFERIOR ═════════════ */}
      <group name={N.drawer}>
        <mesh name={N.drawerShell} geometry={g.drawerShell} material={[m.fabric, m.interior]} castShadow receiveShadow />
        <mesh geometry={g.drawerTopZip} material={m.piping} />
        <mesh geometry={g.drawerBottomPiping} material={m.piping} />

        <group name={N.drawerFront} position={[0, 0.11, DRAWER_D / 2]}>
          <mesh material={m.fabric} position={[0, 0.33, 0]} castShadow receiveShadow>
            <primitive object={roundedBox(3.0, 0.66, 0.06, 0.03, 2)} attach="geometry" />
          </mesh>
          <mesh geometry={g.drawerFlapPiping} material={m.piping} position={[0, 0.33, 0.032]} />
          <ZipperPull m={m} position={[-0.09, 0.6, 0.05]} />
          <ZipperPull m={m} position={[0.09, 0.6, 0.05]} />
        </group>

        <group name={N.drawerTray} position={[0, 0.14, 0]}>
          <mesh material={m.cushion} position={[0, 0.02, 0]} receiveShadow>
            <primitive object={roundedBox(2.6, 0.04, 2.2, 0.015, 2)} attach="geometry" />
          </mesh>
          {/* bolsa de snacks */}
          <mesh material={m.snack} position={[-0.7, 0.24, 0.45]} rotation={[0, 0.25, 0]} castShadow>
            <primitive object={roundedBox(0.7, 0.4, 0.28, 0.07, 3)} attach="geometry" />
          </mesh>
          {/* pelota */}
          <mesh material={m.toy} position={[0.1, 0.2, 0.55]} castShadow>
            <sphereGeometry args={[0.16, 24, 16]} />
          </mesh>
          {/* hueso */}
          <group position={[0.85, 0.11, 0.3]} rotation={[0, -0.4, 0]}>
            <mesh material={m.bone} rotation={[0, 0, HALF_PI]} castShadow>
              <cylinderGeometry args={[0.05, 0.05, 0.5, 12]} />
            </mesh>
            {[-0.25, 0.25].flatMap((x) =>
              [-0.055, 0.055].map((z) => (
                <mesh key={`${x}${z}`} material={m.bone} position={[x, 0, z]} castShadow>
                  <sphereGeometry args={[0.075, 16, 12]} />
                </mesh>
              )),
            )}
          </group>
        </group>
      </group>

      {/* ═════════════ CUERPO ═════════════ */}
      <group name={N.bodyLift}>
        <group name={N.bodyFold} position={[0, DRAWER_H, 0]}>
          <mesh name={N.bodyShell} geometry={g.bodyShell} material={[m.fabric, m.interior]} castShadow receiveShadow />

          {/* ribetes verticales en las 4 aristas */}
          {[1, -1].flatMap((sx) =>
            [1, -1].map((sz) => (
              <mesh
                key={`${sx}${sz}`}
                geometry={g.cornerPiping}
                material={m.piping}
                position={[sx * (BODY_W / 2 - BODY_R + BODY_R * Math.SQRT1_2), BODY_H / 2, sz * (BODY_D / 2 - BODY_R + BODY_R * Math.SQRT1_2)]}
              />
            )),
          )}

          {/* interior visible por la ventana */}
          <group name={N.interior}>
            <mesh geometry={g.cushion} material={m.cushion} position={[0, WINDOW_Y0 + 0.04, 0.35]} receiveShadow />
            {[1, -1].map((s) => (
              <mesh
                key={s}
                geometry={g.innerPocket}
                material={m.mesh}
                position={[s * (WINDOW_HALF_W - 0.006), 0, 0.3]}
                rotation={[0, -s * HALF_PI, 0]}
              />
            ))}
          </group>

          {/* ─────────── PANEL FRONTAL ─────────── */}
          <group name={N.front} position={[0, 0, BODY_D / 2]}>
            <group name={N.frontFrame}>
              <mesh geometry={g.frontBand} material={m.light} position={[-1.07, 1.56, 0.012]} castShadow />
              <mesh geometry={g.frontBand} material={m.light} position={[1.07, 1.56, 0.012]} castShadow />
              <mesh geometry={g.windowTrim} material={m.piping} />
              <mesh geometry={g.tag} material={m.tag} position={[0, 2.66, 0.008]} />
            </group>

            {/* malla superior de la ventana: se enrolla hacia arriba */}
            <group name={N.frontScreen} position={[0, WINDOW_Y1, 0.02]}>
              <mesh geometry={g.screen} material={m.mesh} />
            </group>

            {/* solapa inferior: se abate hacia afuera/abajo */}
            <group name={N.frontFlap} position={[0, WINDOW_Y0, 0.035]}>
              <mesh geometry={g.flapRing} material={m.strapAccent} castShadow />
              <mesh geometry={g.flapMesh} material={m.mesh} position={[0, 0, 0.012]} />
            </group>

            {/* rollo de la cortina */}
            <group name={N.frontRoll} position={[0, ROLL_Y, ROLL_Z]}>
              <mesh geometry={g.roll} material={m.light} castShadow />
            </group>

            {/* tela de la cortina (modelada desenrollada; el rig la escala en Y) */}
            <group name={N.frontCloth} position={[0, ROLL_Y, ROLL_Z + 0.13]}>
              <mesh geometry={g.cloth} material={m.light} castShadow />
            </group>

            {/* tiras de sujeción del rollo */}
            {[-1, 1].map((s) => (
              <group key={s} name={s < 0 ? N.strapLeft : N.strapRight} position={[s * 0.55, 2.66, 0.02]}>
                <mesh geometry={g.strap} material={m.strapAccent} scale={[2.6, 1, 1]} castShadow />
                <mesh material={m.plastic} position={[0, -0.47, 0.2]}>
                  <boxGeometry args={[0.13, 0.05, 0.05]} />
                </mesh>
              </group>
            ))}
          </group>

          {/* ─────────── LATERALES ─────────── */}
          <SideMesh side={-1} name={N.sideMeshLeft} m={m} g={g} />
          <SideMesh side={1} name={N.sideMeshRight} m={m} g={g} />
          <SidePocket side={-1} name={N.pocketLeft} m={m} g={g} />
          <SidePocket side={1} name={N.pocketRight} m={m} g={g} />

          <group name={N.bottle} position={[BODY_W / 2 + 0.17, 0.58, 0.45]}>
            <mesh geometry={g.bottleBody} material={m.bottle} castShadow />
            <mesh geometry={g.bottleCap} material={m.bottleCap} position={[0, 0.535, 0]} />
          </group>
          <group name={N.bowl} position={[-(BODY_W / 2 + 0.17), 0.5, 0.2]}>
            <mesh geometry={g.bowl} material={m.bowl} castShadow />
          </group>

          {/* ─────────── ESPALDA ─────────── */}
          <group name={N.backStraps} position={[0, 0, -BODY_D / 2]}>
            <mesh geometry={g.backPanel} material={m.fabricDeep} position={[0, 1.5, -0.05]} castShadow receiveShadow />
            <Shoulder side={-1} m={m} g={g} />
            <Shoulder side={1} m={m} g={g} />
            <group name={N.buckleLeft} position={[0, 1.72, -0.52]}>
              <mesh material={m.strapAccent} position={[-0.345, 0, 0]}>
                <boxGeometry args={[0.55, 0.08, 0.025]} />
              </mesh>
              <mesh material={m.plastic} position={[-0.07, 0, -0.01]}>
                <primitive object={roundedBox(0.14, 0.11, 0.04, 0.015, 2)} attach="geometry" />
              </mesh>
            </group>
            <group name={N.buckleRight} position={[0, 1.72, -0.52]}>
              <mesh material={m.strapAccent} position={[0.345, 0, 0]}>
                <boxGeometry args={[0.55, 0.08, 0.025]} />
              </mesh>
              <mesh material={m.plastic} position={[0.08, 0, -0.01]}>
                <primitive object={roundedBox(0.16, 0.13, 0.05, 0.015, 2)} attach="geometry" />
              </mesh>
            </group>
          </group>
        </group>

        {/* ═════════════ SUPERIOR ═════════════ */}
        <group name={N.bodyTop} position={[0, DRAWER_H + BODY_H, 0]}>
          <group name={N.handleBase}>
            {[-1, 1].map((s) => (
              <mesh key={s} material={m.strap} position={[s * 0.55, 0.02, -0.75]}>
                <primitive object={roundedBox(0.24, 0.05, 0.22, 0.02, 2)} attach="geometry" />
              </mesh>
            ))}
          </group>
          {/* asa modelada PLEGADA hacia atrás (reposo) */}
          <group name={N.handle} position={[0, 0.04, -0.75]} rotation={[-RIG.handleRaise, 0, 0]}>
            <mesh geometry={g.handle} material={m.strap} castShadow />
          </group>

          <mesh name={N.topFrame} geometry={g.topFrame} material={m.piping} />

          {/* capa de red (segunda capa del doble cierre) */}
          <group name={N.topMesh} position={[0, -0.012, -0.15]}>
            <mesh geometry={g.topMesh} material={m.mesh} rotation={[HALF_PI, 0, 0]} />
          </group>

          {/* capa de tela (tapa) */}
          <group name={N.lid} position={[0, 0, -0.25]}>
            <mesh geometry={g.lid} material={m.fabric} position={[0, 0.06, 0.575]} castShadow receiveShadow />
            <mesh geometry={g.lidZip} material={m.piping} />
            <mesh geometry={g.lidPiping} material={m.piping} />
            <ZipperPull m={m} position={[-0.09, 0.05, 1.17]} />
            <ZipperPull m={m} position={[0.09, 0.05, 1.17]} />
          </group>
        </group>
      </group>
    </group>
  )
})
