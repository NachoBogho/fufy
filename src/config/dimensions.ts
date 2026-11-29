/**
 * Escala del mundo: 1 unidad three.js = 10 cm.
 * Medidas reales (infografía): Alto 42 cm · Ancho 32 cm · Profundidad 28 cm.
 * Plegada: 32 cm de alto.
 */
export const UNIT_TO_CM = 10

export const DIM = {
  // Compartimento inferior
  DRAWER_W: 3.2,
  DRAWER_D: 2.75,
  DRAWER_H: 0.95,
  DRAWER_R: 0.18,
  // Cuerpo principal
  BODY_W: 3.1,
  BODY_D: 2.6,
  BODY_H: 3.1,
  BODY_R: 0.36,
  // Tapa superior
  LID_H: 0.12,
  // Ventana frontal (coordenadas locales del cuerpo, Y desde la base del cuerpo)
  WINDOW_HALF_W: 0.95,
  WINDOW_Y0: 0.42,
  WINDOW_Y1: 2.25,
  FLAP_H: 0.72,
  ROLL_Y: 2.4,
  ROLL_Z: 0.17,
} as const

/** Altura total (sin asa) en unidades. 0.95 + 3.1 + 0.12 ≈ 4.17 → 42 cm */
export const TOTAL_H = DIM.DRAWER_H + DIM.BODY_H + DIM.LID_H

export const REAL_SPECS = {
  heightCm: 42,
  widthCm: 32,
  depthCm: 28,
  foldedHeightCm: 32,
}
