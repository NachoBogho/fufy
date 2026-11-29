/**
 * PARÁMETROS DEL RIG (en unidades del modelo y radianes)
 * ----------------------------------------------------------------------------
 * Todos los movimientos son RELATIVOS a la pose de reposo de cada nodo
 * (la pose con la que viene del modelo procedural o del .glb).
 * Si reemplazás el modelo por uno de Blender y algo abre "para el lado
 * equivocado" o "demasiado", ajustá estos valores, no el código del rig.
 */
export const RIG = {
  // Modo plegado: altura del cuerpo pasa de 3.1 a ~2.1 → total 42 cm → 32 cm
  foldRatio: 0.677,

  // Compartimento inferior
  drawerFlapAngle: 1.45, // rotación X del frente (abate hacia afuera/abajo)
  drawerTraySlide: 1.05, // desplazamiento +Z de la bandeja
  drawerLift: 0.22, // elevación del cuerpo (separación visible del cierre)

  // Tapa superior (doble cierre)
  lidAngle: -1.7, // rotación X (negativa = se abre hacia atrás)
  topMeshAngle: -1.5,

  // Asa (se modela PLEGADA hacia atrás; el rig la levanta)
  handleRaise: 1.2,

  // Panel frontal — ventana de malla + solapa
  screenMinScale: 0.04, // escala Y mínima de la malla al enrollarse
  rollGrow: 0.22, // el rollo engorda al recibir la malla
  flapAngle: 1.9, // rotación X de la solapa inferior

  // Panel frontal — cortina enrollable
  coverLength: 1.95, // largo de la tela desenrollada (= recorrido del rollo)
  rollRadius: 0.15, // radio del rollo (para que gire "sin patinar")
  rollShrink: 0.4, // el rollo adelgaza al desenrollarse
  strapSwing: -1.35, // las tiras se sueltan y se levantan

  // Bolsillos laterales
  pocketFlare: 0.38, // rotación Z (apertura hacia afuera)
  bottleRise: 0.55,
  bowlRise: 0.42,

  // Tirantes / hebilla de pecho
  buckleSpread: 0.22,
  shoulderSwing: 0.08,
} as const
