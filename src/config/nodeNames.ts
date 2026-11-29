/**
 * CONTRATO DE NOMBRES DE NODOS
 * ----------------------------------------------------------------------------
 * Estos nombres son la "API" entre el modelo 3D y la aplicación.
 * - El modelo procedural (BackpackProcedural.tsx) crea grupos con estos nombres.
 * - Un .glb exportado desde Blender DEBE usar exactamente estos nombres de objeto
 *   (Object name, no Mesh data name) para que el rig, el resaltado, los hotspots
 *   y el click funcionen sin tocar código.
 *
 * Convención: los nodos que terminan en `_Pivot` son "bisagras": su ORIGEN
 * (origin en Blender) está ubicado en el eje de giro de la pieza.
 */
export const N = {
  root: 'Mochila_Root',

  // --- Compartimento inferior (base / cajón) -------------------------------
  drawer: 'Compartimento_Inferior',
  drawerShell: 'Cajon_Carcasa',
  drawerFront: 'Cajon_Frente_Pivot', // bisagra en el borde inferior del frente
  drawerTray: 'Cajon_Bandeja', // bandeja interna que se desliza en +Z

  // --- Cuerpo principal ----------------------------------------------------
  bodyLift: 'Cuerpo_Elevador', // se eleva al abrir el cajón (separación)
  bodyFold: 'Cuerpo_Plegable', // escala en Y para el modo plegado
  bodyShell: 'Cuerpo_Carcasa',
  interior: 'Interior',
  bodyTop: 'Cuerpo_Superior', // sigue la altura del cuerpo plegado

  // --- Parte superior ------------------------------------------------------
  handleBase: 'Asa_Base',
  handle: 'Asa_Superior_Pivot', // bisagra en la base del asa
  lid: 'Tapa_Superior_Pivot', // bisagra en el borde trasero de la tapa
  topFrame: 'Marco_Superior',
  topMesh: 'Red_Superior_Pivot', // segunda capa (red) del doble cierre

  // --- Frente --------------------------------------------------------------
  front: 'Panel_Frontal',
  frontFrame: 'Panel_Frontal_Marco',
  frontScreen: 'Ventana_Malla_Pivot', // pivot en el borde SUPERIOR (se enrolla hacia arriba)
  frontFlap: 'Solapa_Malla_Pivot', // pivot en el borde INFERIOR (se abate hacia afuera)
  frontRoll: 'Panel_Frontal_Rollo', // origen en el eje del cilindro
  frontCloth: 'Panel_Frontal_Tela_Pivot', // pivot arriba, tela modelada DESENROLLADA
  strapLeft: 'Tira_Izq_Pivot',
  strapRight: 'Tira_Der_Pivot',

  // --- Laterales -----------------------------------------------------------
  sideMeshLeft: 'Malla_Lateral_L',
  sideMeshRight: 'Malla_Lateral_R',
  pocketLeft: 'Bolsillo_Lateral_L_Pivot', // bisagra en la base del bolsillo
  pocketRight: 'Bolsillo_Lateral_R_Pivot',
  bottle: 'Botella',
  bowl: 'Plato_Plegable',

  // --- Espalda -------------------------------------------------------------
  backStraps: 'Tirantes',
  shoulderLeft: 'Tirante_L_Pivot',
  shoulderRight: 'Tirante_R_Pivot',
  buckleLeft: 'Hebilla_Pecho_L',
  buckleRight: 'Hebilla_Pecho_R',
} as const

export type NodeName = (typeof N)[keyof typeof N]

export const ALL_NODES = Object.values(N) as NodeName[]

/** Nodos imprescindibles para que las animaciones funcionen. */
export const RIGGED_NODES: NodeName[] = [
  N.drawerFront,
  N.drawerTray,
  N.bodyLift,
  N.bodyFold,
  N.bodyTop,
  N.handle,
  N.lid,
  N.topMesh,
  N.frontScreen,
  N.frontFlap,
  N.frontRoll,
  N.frontCloth,
  N.strapLeft,
  N.strapRight,
  N.pocketLeft,
  N.pocketRight,
  N.shoulderLeft,
  N.shoulderRight,
  N.buckleLeft,
  N.buckleRight,
]
