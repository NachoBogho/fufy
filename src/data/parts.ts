import type { ChannelId } from '../config/channels'
import { N, type NodeName } from '../config/nodeNames'
import type { IconName } from '../ui/Icon'

export type Vec3 = [number, number, number]

export interface CameraPose {
  /** posición de la cámara (mundo) */
  position: Vec3
  /** punto que mira la cámara = target de OrbitControls (mundo) */
  target: Vec3
}

export type PartId =
  | 'panel-frontal'
  | 'ventana-superior'
  | 'compartimento-inferior'
  | 'malla-lateral'
  | 'tirantes'
  | 'asa'
  | 'plegable'
  | 'bolsillo-lateral'

export interface PartAction {
  channel: ChannelId
  /** texto del botón cuando el canal está cerrado */
  labelOpen: string
  /** texto del botón cuando el canal está abierto */
  labelClose: string
}

export interface PartDef {
  id: PartId
  short: string
  title: string
  tagline: string
  icon: IconName
  description: string
  specs: { label: string; value: string }[]
  /** nodos que pertenecen a la parte (resaltado + click) */
  nodes: NodeName[]
  /** si es false, tocar la malla no selecciona la parte (sólo resalta) */
  clickable?: boolean
  camera: CameraPose
  hotspot: {
    /** nodo al que se "pega" el hotspot (sigue sus animaciones) */
    anchor: NodeName
    /** desplazamiento en espacio mundo desde la posición del ancla */
    offset: Vec3
    /** normal aproximada de la superficie: oculta el punto si mira hacia atrás */
    normal: Vec3
  }
  /** canales que se abren automáticamente al seleccionar la parte */
  defaultChannels: ChannelId[]
  actions: PartAction[]
}

export const HOME_POSE: CameraPose = {
  position: [7.6, 5.3, 11.4],
  target: [0, 2.0, 0],
}

/** El orden del array define el orden del recorrido guiado (gira alrededor de la mochila). */
export const PARTS: PartDef[] = [
  {
    id: 'panel-frontal',
    short: 'Panel frontal',
    title: 'Panel frontal enrollable',
    tagline: 'Ventana de malla, solapa abatible y cortina',
    icon: 'front',
    description:
      'La ventana de malla se enrolla hacia arriba y la solapa inferior se abate hacia afuera para que tu mascota asome la cabeza con seguridad. Arriba, una cortina de tela gris claro se mantiene enrollada con dos tiras: desenrollala para darle sombra y privacidad durante el viaje.',
    specs: [
      { label: 'Apertura', value: 'Malla enrollable + solapa abatible' },
      { label: 'Cortina', value: 'Enrollable, 2 tiras de sujeción' },
      { label: 'Materiales', value: 'Tela impermeable y malla reforzada' },
      { label: 'Uso', value: 'Ventilación y contacto visual' },
    ],
    nodes: [N.front],
    camera: { position: [2.55, 3.45, 10.85], target: [0, 2.15, 1.1] },
    hotspot: { anchor: N.frontScreen, offset: [0.62, -0.5, 0.12], normal: [0, 0, 1] },
    defaultChannels: ['frontOpen'],
    actions: [
      { channel: 'frontOpen', labelOpen: 'Abrir ventana y solapa', labelClose: 'Cerrar ventana y solapa' },
      { channel: 'frontCover', labelOpen: 'Desenrollar cortina', labelClose: 'Enrollar cortina' },
    ],
  },
  {
    id: 'ventana-superior',
    short: 'Ventana superior',
    title: 'Ventana superior con doble cierre',
    tagline: 'Una capa de tela impermeable y otra de red',
    icon: 'layers',
    description:
      'La parte superior se abre con doble cierre de cremallera. Primero se abate la capa de tela impermeable; debajo queda una segunda capa de red que mantiene a tu mascota segura mientras recibe aire y luz. Ideal para calmarla o darle un snack sin sacarla.',
    specs: [
      { label: 'Cierre', value: 'Doble cremallera con tiradores' },
      { label: 'Capas', value: 'Tela impermeable + red' },
      { label: 'Bisagra', value: 'Abre hacia atrás, queda apoyada' },
      { label: 'Acceso', value: 'Superior, sin sacar a la mascota' },
    ],
    nodes: [N.lid, N.topMesh, N.topFrame],
    camera: { position: [3.65, 9.05, 6.65], target: [0, 3.95, 0.2] },
    hotspot: { anchor: N.bodyTop, offset: [0.6, 0.16, 0.45], normal: [0, 1, 0.25] },
    defaultChannels: ['topLid'],
    actions: [
      { channel: 'topLid', labelOpen: 'Abrir capa de tela', labelClose: 'Cerrar capa de tela' },
      { channel: 'topMesh', labelOpen: 'Abrir capa de red', labelClose: 'Cerrar capa de red' },
    ],
  },
  {
    id: 'compartimento-inferior',
    short: 'Compartimento',
    title: 'Compartimento inferior con cierre',
    tagline: 'Espacio de almacenamiento para todo lo que necesites',
    icon: 'drawer',
    description:
      'La base funciona como un cajón con cierre perimetral doble. El frente se abate hacia abajo y la bandeja interna se desliza hacia afuera para que encuentres snacks, juguetes o bolsitas sin molestar a tu mascota. Su estructura rígida además le da estabilidad a toda la mochila.',
    specs: [
      { label: 'Cierre', value: 'Perimetral, doble tirador' },
      { label: 'Contenido sugerido', value: 'Snacks, juguetes, bolsitas' },
      { label: 'Base', value: 'Rígida, mayor estabilidad' },
      { label: 'Altura del módulo', value: '≈ 9,5 cm' },
    ],
    nodes: [N.drawer],
    camera: { position: [4.2, 3.45, 9.25], target: [0, 0.65, 1.3] },
    hotspot: { anchor: N.drawer, offset: [1.0, 0.5, 1.42], normal: [0, 0, 1] },
    defaultChannels: ['drawer'],
    actions: [{ channel: 'drawer', labelOpen: 'Abrir compartimento', labelClose: 'Cerrar compartimento' }],
  },
  {
    id: 'malla-lateral',
    short: 'Mallas laterales',
    title: 'Paneles laterales de malla',
    tagline: 'Ventilación cruzada constante',
    icon: 'wind',
    description:
      'Dos grandes paneles de malla reforzada, con borde curvo en gris claro, generan ventilación cruzada constante para el bienestar de tu mascota. La trama es resistente a rasguños y deja pasar la luz, así viaja tranquila y fresca.',
    specs: [
      { label: 'Malla', value: 'Reforzada, anti rasguños' },
      { label: 'Ventilación', value: 'Cruzada, ambos laterales' },
      { label: 'Borde', value: 'Ribete curvo gris claro' },
      { label: 'Beneficio', value: 'Aire y luz constantes' },
    ],
    nodes: [N.sideMeshLeft, N.sideMeshRight],
    camera: { position: [10.15, 3.9, 2.4], target: [1.3, 2.75, 0] },
    hotspot: { anchor: N.sideMeshRight, offset: [0.05, 1.95, 0.35], normal: [1, 0, 0] },
    defaultChannels: ['airflow'],
    actions: [{ channel: 'airflow', labelOpen: 'Ver flujo de aire', labelClose: 'Ocultar flujo de aire' }],
  },
  {
    id: 'tirantes',
    short: 'Tirantes',
    title: 'Tirantes acolchados y hebilla de pecho',
    tagline: 'Peso repartido, manos libres',
    icon: 'straps',
    description:
      'Los tirantes acolchados reparten el peso sobre los hombros y la hebilla de pecho evita que se abran mientras caminás. La espalda tiene un panel acolchado que suma comodidad en paseos largos.',
    specs: [
      { label: 'Tirantes', value: 'Acolchados y regulables' },
      { label: 'Cierre de pecho', value: 'Hebilla de enganche rápido' },
      { label: 'Espalda', value: 'Panel acolchado' },
      { label: 'Uso', value: 'Paseos, viajes y transporte' },
    ],
    nodes: [N.backStraps],
    camera: { position: [-3.5, 4.4, -10.75], target: [0, 2.45, -1.3] },
    hotspot: { anchor: N.backStraps, offset: [0.5, 2.05, -0.62], normal: [0, 0, -1] },
    defaultChannels: ['buckle'],
    actions: [{ channel: 'buckle', labelOpen: 'Soltar hebilla', labelClose: 'Abrochar hebilla' }],
  },
  {
    id: 'asa',
    short: 'Asa superior',
    title: 'Asa superior acolchada',
    tagline: 'Para llevarla en la mano',
    icon: 'handle',
    description:
      'Un asa acolchada en el centro superior para levantarla rápido o llevarla en la mano en trayectos cortos. En reposo se pliega hacia atrás para no molestar al abrir la ventana superior.',
    specs: [
      { label: 'Ubicación', value: 'Centro superior' },
      { label: 'Material', value: 'Tela acolchada' },
      { label: 'Reposo', value: 'Plegada hacia atrás' },
      { label: 'Uso', value: 'Transporte a mano' },
    ],
    nodes: [N.handle, N.handleBase],
    camera: { position: [5.4, 8.7, -6.6], target: [0, 4.15, -0.6] },
    hotspot: { anchor: N.bodyTop, offset: [0, 0.55, -0.75], normal: [0, 1, -0.3] },
    defaultChannels: ['handle'],
    actions: [{ channel: 'handle', labelOpen: 'Levantar asa', labelClose: 'Plegar asa' }],
  },
  {
    id: 'plegable',
    short: 'Plegable',
    title: 'Diseño plegable',
    tagline: 'Ocupa menos espacio cuando no la usás',
    icon: 'fold',
    description:
      'La estructura se pliega en acordeón y pasa de 42 cm a 32 cm de alto para guardarla en un placard o en el baúl del auto. Al desplegarla recupera su forma gracias a la base rígida.',
    specs: [
      { label: 'Alto desplegada', value: '42 cm' },
      { label: 'Alto plegada', value: '32 cm' },
      { label: 'Ancho × profundidad', value: '32 × 28 cm (aprox.)' },
      { label: 'Guardado', value: 'Placard, baúl, bajo asiento' },
    ],
    nodes: [N.bodyShell],
    clickable: false,
    camera: { position: [-10.9, 4.6, -4.75], target: [0, 1.85, 0] },
    hotspot: { anchor: N.bodyTop, offset: [-1.62, -0.6, -0.55], normal: [-1, 0, 0] },
    defaultChannels: ['fold'],
    actions: [{ channel: 'fold', labelOpen: 'Plegar mochila', labelClose: 'Desplegar mochila' }],
  },
  {
    id: 'bolsillo-lateral',
    short: 'Bolsillos',
    title: 'Bolsillos laterales',
    tagline: 'Para agua, plato plegable o snacks',
    icon: 'pocket',
    description:
      'Un bolsillo en cada lateral, en tela gris oscuro con ribete gris claro. Se abren hacia afuera para guardar una botella de agua, el plato plegable de silicona o accesorios de uso rápido.',
    specs: [
      { label: 'Cantidad', value: '2 (uno por lateral)' },
      { label: 'Terminación', value: 'Ribete elástico gris claro' },
      { label: 'Sugerido', value: 'Botella, plato plegable, snacks' },
      { label: 'Acceso', value: 'Exterior, sin abrir la mochila' },
    ],
    nodes: [N.pocketLeft, N.pocketRight, N.bottle, N.bowl],
    camera: { position: [-8.85, 3.5, 5.0], target: [-1.5, 1.4, 0.2] },
    hotspot: { anchor: N.pocketLeft, offset: [-0.38, 0.75, 0.35], normal: [-1, 0, 0.2] },
    defaultChannels: ['pockets'],
    actions: [{ channel: 'pockets', labelOpen: 'Abrir bolsillos', labelClose: 'Cerrar bolsillos' }],
  },
]

export const PART_MAP = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<PartId, PartDef>

/** nombre de nodo → parte (para el raycast del click/hover) */
export const NODE_TO_PART = new Map<string, PartId>()
for (const p of PARTS) {
  if (p.clickable === false) continue
  for (const n of p.nodes) NODE_TO_PART.set(n, p.id)
}

export const TOUR_STEP_MS = 6500
