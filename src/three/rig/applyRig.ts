import type { ChannelMap } from '../../config/channels'
import { N } from '../../config/nodeNames'
import { RIG } from '../../config/rig'
import type { NodeRegistry } from './NodeRegistry'
import { easeInOutCubic, lerp, seg } from './progress'

/**
 * Traduce el progreso lineal de cada canal (0..1) a transformaciones de nodos.
 * Se llama una vez por frame desde <RigDriver/>.
 *
 * Reglas:
 *  - Todo es relativo a la pose de reposo (ver NodeRegistry).
 *  - Las secuencias internas se arman con seg(v, a, b): sub-tramos con easing.
 *  - Ningún valor depende del frame anterior → idempotente e interrumpible.
 */
export function applyRig(reg: NodeRegistry, raw: ChannelMap<number>) {
  const e = (v: number) => easeInOutCubic(v)

  // ── MODO PLEGADO ─────────────────────────────────────────────────────────
  // Cuerpo_Plegable escala en Y; Cuerpo_Superior (tapa, asa) baja en la misma
  // proporción para quedar apoyado sobre el cuerpo comprimido.
  const foldScale = lerp(1, RIG.foldRatio, e(raw.fold))
  reg.scaleBy(N.bodyFold, 'y', foldScale)
  const foldRest = reg.restOf(N.bodyFold)
  const topRest = reg.restOf(N.bodyTop)
  if (foldRest && topRest) {
    const base = foldRest.position.y
    reg.setPosition(N.bodyTop, 'y', base + (topRest.position.y - base) * foldScale)
  }

  // ── COMPARTIMENTO INFERIOR ───────────────────────────────────────────────
  // 0.00–0.55 frente se abate  |  0.00–0.50 cuerpo se eleva  |  0.40–1.00 bandeja sale
  const d = raw.drawer
  reg.rotate(N.drawerFront, 'x', seg(d, 0, 0.55) * RIG.drawerFlapAngle)
  reg.translate(N.bodyLift, 'y', seg(d, 0, 0.5) * RIG.drawerLift)
  reg.translate(N.drawerTray, 'z', seg(d, 0.4, 1) * RIG.drawerTraySlide)

  // ── PANEL FRONTAL: ventana de malla + solapa ─────────────────────────────
  // 0.00–0.60 la malla se enrolla hacia arriba (escala Y desde su pivot superior)
  // 0.35–1.00 la solapa inferior se abate hacia afuera
  const fo = raw.frontOpen
  const screenK = seg(fo, 0, 0.6)
  const flapK = seg(fo, 0.35, 1)
  const screenScale = lerp(1, RIG.screenMinScale, screenK)
  reg.scaleBy(N.frontScreen, 'y', screenScale)
  reg.setVisible(N.frontScreen, screenScale > RIG.screenMinScale + 0.001)
  reg.rotate(N.frontFlap, 'x', flapK * RIG.flapAngle)

  // ── PANEL FRONTAL: cortina enrollable ────────────────────────────────────
  // 0.00–0.35 las tiras se sueltan  |  0.30–1.00 el rollo baja girando y la tela crece
  const fc = raw.frontCover
  const strapK = seg(fc, 0, 0.35)
  const coverK = seg(fc, 0.3, 1)
  reg.rotate(N.strapLeft, 'x', strapK * RIG.strapSwing)
  reg.rotate(N.strapRight, 'x', strapK * RIG.strapSwing)
  reg.scaleBy(N.frontCloth, 'y', Math.max(coverK, 0.001))
  reg.setVisible(N.frontCloth, coverK > 0.002)
  reg.translate(N.frontRoll, 'y', -coverK * RIG.coverLength)
  // rodar sin patinar: ángulo = distancia / radio
  reg.rotate(N.frontRoll, 'x', (coverK * RIG.coverLength) / RIG.rollRadius)
  const rollScale = (1 + screenK * RIG.rollGrow) * (1 - coverK * RIG.rollShrink)
  reg.scaleBy(N.frontRoll, 'y', rollScale)
  reg.scaleBy(N.frontRoll, 'z', rollScale)

  // ── VENTANA SUPERIOR (doble cierre) ──────────────────────────────────────
  // La red nunca se abre más que la tela (min) → no se atraviesan.
  const lid = e(raw.topLid)
  reg.rotate(N.lid, 'x', lid * RIG.lidAngle)
  reg.rotate(N.topMesh, 'x', Math.min(e(raw.topMesh), lid) * RIG.topMeshAngle)

  // ── ASA ──────────────────────────────────────────────────────────────────
  reg.rotate(N.handle, 'x', e(raw.handle) * RIG.handleRaise)

  // ── BOLSILLOS LATERALES ──────────────────────────────────────────────────
  // 0.00–0.70 los bolsillos se abren  |  0.30–1.00 botella y plato asoman
  const p = raw.pockets
  const flare = seg(p, 0, 0.7) * RIG.pocketFlare
  reg.rotate(N.pocketLeft, 'z', flare) // +Z gira la parte superior hacia -X (afuera)
  reg.rotate(N.pocketRight, 'z', -flare)
  reg.translate(N.bottle, 'y', seg(p, 0.3, 1) * RIG.bottleRise)
  reg.translate(N.bowl, 'y', seg(p, 0.3, 1) * RIG.bowlRise)

  // ── TIRANTES / HEBILLA ───────────────────────────────────────────────────
  const b = e(raw.buckle)
  reg.translate(N.buckleLeft, 'x', -b * RIG.buckleSpread)
  reg.translate(N.buckleRight, 'x', b * RIG.buckleSpread)
  reg.rotate(N.shoulderLeft, 'x', b * RIG.shoulderSwing)
  reg.rotate(N.shoulderRight, 'x', b * RIG.shoulderSwing)
}
