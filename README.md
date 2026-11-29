# FUFY · Mochila transportadora — Tour 3D interactivo

Configurador / product tour 3D de la mochila transportadora FUFY: rotación libre con
amortiguación, hotspots numerados, zoom de cámara suave a cada zona, ficha técnica,
animaciones de apertura por parte y recorrido guiado automático.

Funciona **sin ningún archivo 3D**: incluye un modelo procedural modular que respeta
exactamente la jerarquía y los nombres que después tiene que tener tu `.glb` de Blender.

```bash
cd fufy-3d
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/ (estático, se sube a Netlify / Vercel / cualquier hosting)
```

Atajos: `←` `→` cambian de zona · `Espacio` reproduce/pausa el recorrido · `Esc` o `R` reinician la vista.

---

## 1. Stack y por qué

| Pieza | Uso |
| --- | --- |
| **Vite 6 + React 19 + TypeScript** | Dev server instantáneo, build estático, tipos para el contrato de nodos. |
| **three r180** | Motor 3D. |
| **@react-three/fiber 9** | three.js declarativo en React: cada pieza de la mochila es un `<group>` con nombre. |
| **@react-three/drei 10** | `OrbitControls` (damping), `Html` (hotspots/cotas), `ContactShadows`, `Environment` + `Lightformer`, `useGLTF`, `Line`. |
| **three-bvh-csg** | Resta de volúmenes para crear **cavidades reales** (ventana frontal, abertura superior, hueco del cajón) en el modelo procedural. |
| **zustand 5** | Store global compartido entre la UI (DOM) y la escena (Canvas) sin re-renderizar cada frame. |

---

## 2. Estructura de carpetas

```
fufy-3d/
├─ index.html
├─ package.json · tsconfig.json · vite.config.ts
├─ public/
│  └─ models/                 ← poné acá tu mochila.glb
├─ docs/referencia/           ← fotos/infografías de referencia del producto
└─ src/
   ├─ main.tsx                 punto de entrada
   ├─ App.tsx                  Canvas + capas de UI + loader
   ├─ styles.css               estética crema / oliva de la infografía, responsive
   ├─ config/
   │  ├─ nodeNames.ts          ★ CONTRATO de nombres de nodos (modelo ⇄ app)
   │  ├─ channels.ts           canales de animación, duraciones, exclusiones y dependencias
   │  ├─ rig.ts                ★ ángulos / distancias de cada movimiento (afinar para tu .glb)
   │  └─ dimensions.ts         medidas reales y escala (1 u = 10 cm)
   ├─ data/
   │  └─ parts.ts              ★ partes: textos, specs, nodos, pose de cámara, hotspot, acciones
   ├─ store/
   │  └─ useViewerStore.ts     estado global (parte activa, canales, cámara, tour, toggles)
   ├─ three/
   │  ├─ Experience.tsx        escena: luces, modelo, raycast click/hover, rig, hotspots, sombras
   │  ├─ Hotspots.tsx          puntos HTML anclados a nodos, con ocultamiento por normal
   │  ├─ Airflow.tsx           partículas de flujo de aire (canal airflow)
   │  ├─ Measures.tsx          cotas 42/32/28 cm, la altura se anima con el plegado
   │  ├─ modelHandle.ts        puente escena → UI + exportador GLB base
   │  ├─ camera/
   │  │  ├─ CameraRig.tsx      OrbitControls + tweens + view offset responsive
   │  │  └─ cameraTween.ts     ★ interpolación esférica de cámara
   │  ├─ rig/
   │  │  ├─ NodeRegistry.ts    busca nodos por nombre, guarda pose de reposo, helpers relativos
   │  │  ├─ progress.ts        progreso lineal por canal, easing, sub-tramos seg()
   │  │  ├─ applyRig.ts        ★ canal → rotaciones / traslaciones / escalas
   │  │  ├─ RigDriver.tsx      useFrame único que avanza canales y aplica el rig
   │  │  └─ HighlightController.tsx  resaltado emissive de la parte activa / hover
   │  └─ model/
   │     ├─ BackpackProcedural.tsx   modelo modular en código (misma jerarquía que el .glb)
   │     ├─ BackpackGLB.tsx          carga del .glb + ErrorBoundary de respaldo
   │     ├─ geometry.ts              CSG, tubos de ribetes, arcos, solapas
   │     └─ materials.ts             tela, malla, ribetes (texturas canvas procedurales)
   └─ ui/
      ├─ Header.tsx · Toolbar.tsx · InfoPanel.tsx · ZoneBar.tsx · Icon.tsx
      └─ hooks.ts             recorrido automático + atajos de teclado
```

### Flujo de datos

```
 UI (DOM)                         store (zustand)                    Escena (Canvas)
 ─────────                        ───────────────                    ───────────────
 ZoneBar / Hotspot ──selectPart──▶ activePartId                  ┌─▶ CameraRig: tween esférico
 click en malla 3D ─────────────▶ cameraRequest {id, pose} ─────┘
                                   channels {frontOpen: true…} ───▶ RigDriver (useFrame)
 InfoPanel toggles ─toggleChannel▶                                    anim.raw[ch] += dt/duración
                                                                      applyRig(registry, anim.raw)
 Toolbar ──────────────────────▶ autoRotate / showMeasures …        HighlightController (emissive)
```

- **La UI nunca toca three.js.** Sólo escribe intención en el store.
- **La escena nunca re-renderiza React por frame.** Lee el store con `useViewerStore.getState()` dentro de `useFrame`.

---

## 3. Organización del modelo: grupos independientes

Cada pieza animable es un **grupo con nombre** cuyo origen es su **eje de giro**
(los nodos `*_Pivot`). Así una rotación de la bisagra mueve toda la pieza de forma
correcta, y la cámara/resaltado pueden apuntar a cada grupo por separado.

```
Mochila_Root
├─ Compartimento_Inferior                (Y=0 en el piso)
│  ├─ Cajon_Carcasa                      carcasa con hueco frontal
│  ├─ Cajon_Frente_Pivot                 bisagra: borde inferior del frente
│  └─ Cajon_Bandeja                      bandeja + snacks/pelota/hueso
└─ Cuerpo_Elevador                       sube al abrir el cajón
   ├─ Cuerpo_Plegable                    origen en la base del cuerpo, escala Y al plegar
   │  ├─ Cuerpo_Carcasa                  cuerpo con cavidad frontal + superior
   │  ├─ Interior                        colchoneta + bolsillos de malla internos
   │  ├─ Panel_Frontal
   │  │  ├─ Panel_Frontal_Marco          bandas gris claro, ribete, etiqueta FUFY
   │  │  ├─ Ventana_Malla_Pivot          pivot ARRIBA, la malla cuelga hacia -Y
   │  │  ├─ Solapa_Malla_Pivot           pivot ABAJO, la solapa sube hacia +Y
   │  │  ├─ Panel_Frontal_Rollo          origen en el eje del cilindro (eje X)
   │  │  ├─ Panel_Frontal_Tela_Pivot     pivot arriba, tela DESENROLLADA hacia -Y
   │  │  ├─ Tira_Izq_Pivot
   │  │  └─ Tira_Der_Pivot
   │  ├─ Malla_Lateral_L / Malla_Lateral_R
   │  ├─ Bolsillo_Lateral_L_Pivot / Bolsillo_Lateral_R_Pivot   bisagra en la base
   │  ├─ Botella / Plato_Plegable
   │  └─ Tirantes
   │     ├─ Tirante_L_Pivot / Tirante_R_Pivot                  pivot arriba
   │     └─ Hebilla_Pecho_L / Hebilla_Pecho_R
   └─ Cuerpo_Superior                    origen sobre la cara superior del cuerpo
      ├─ Asa_Base
      ├─ Asa_Superior_Pivot              modelada PLEGADA hacia atrás (reposo)
      ├─ Marco_Superior
      ├─ Red_Superior_Pivot              bisagra en el borde trasero
      └─ Tapa_Superior_Pivot             bisagra en el borde trasero
```

**Ejes:** Y arriba, **+Z = frente** de la mochila, +X = lateral derecho (visto de frente).
**Escala:** 1 unidad = 10 cm → alto total ≈ 4.2 u (42 cm), ancho 3.2 u, profundidad 2.8 u.

---

## 4. Partes, canales y estados de animación

Una **parte** (lo que el usuario elige) tiene uno o más **canales** (lo que se anima).
Cada canal es un valor `0 → 1`. La UI sólo cambia el objetivo (`true/false`); el
`RigDriver` lo avanza a **velocidad constante** (`dt / duración`) y `applyRig` le
aplica easing y sub-tramos. Resultado: animaciones interrumpibles (si cerrás a mitad
de camino vuelven desde ahí) y secuencias que se invierten solas al cerrar.

| # | Parte (`PartId`) | Canal(es) | Nodos y movimiento | Secuencia interna |
|---|---|---|---|---|
| 1 | `panel-frontal` | `frontOpen` | `Ventana_Malla_Pivot.scale.y` 1→0.04 · `Solapa_Malla_Pivot.rotation.x` +1.9 · rollo engorda | malla 0–0.6, solapa 0.35–1 |
|   |   | `frontCover` | `Tira_*_Pivot.rotation.x` −1.35 · `Panel_Frontal_Rollo` baja 1.95 y gira (distancia/radio) · `Panel_Frontal_Tela_Pivot.scale.y` 0→1 | tiras 0–0.35, cortina 0.3–1 |
| 2 | `ventana-superior` | `topLid` | `Tapa_Superior_Pivot.rotation.x` −1.7 | — |
|   |   | `topMesh` (requiere `topLid`) | `Red_Superior_Pivot.rotation.x` −1.5, nunca más que la tapa | — |
| 3 | `compartimento-inferior` | `drawer` | `Cajon_Frente_Pivot.rotation.x` +1.45 · `Cuerpo_Elevador.y` +0.22 · `Cajon_Bandeja.z` +1.05 | frente 0–0.55, elevación 0–0.5, bandeja 0.4–1 |
| 4 | `malla-lateral` | `airflow` | partículas cruzando el cuerpo (`Airflow.tsx`) | — |
| 5 | `tirantes` | `buckle` | `Hebilla_Pecho_L/R.x` ∓0.22 · `Tirante_*_Pivot.rotation.x` +0.08 | — |
| 6 | `asa` | `handle` | `Asa_Superior_Pivot.rotation.x` +1.2 (de plegada a vertical) | — |
| 7 | `plegable` | `fold` (excluye a todos) | `Cuerpo_Plegable.scale.y` 1→0.677 · `Cuerpo_Superior.y` acompaña | cota 42→32 cm en vivo |
| 8 | `bolsillo-lateral` | `pockets` | `Bolsillo_*_Pivot.rotation.z` ±0.38 · `Botella.y` +0.55 · `Plato_Plegable.y` +0.42 | bolsillos 0–0.7, objetos 0.3–1 |

Reglas de convivencia (`config/channels.ts`):
- `frontOpen` ⟂ `frontCover` (la cortina chocaría con la solapa abierta).
- `fold` cierra todo lo demás al activarse.
- `topMesh` abre `topLid` automáticamente y se cierra si cerrás la tapa.

Al **seleccionar** una parte se abren sus `defaultChannels` y se cierra el resto;
re-seleccionar la misma parte sólo vuelve a encuadrar.

---

## 5. Lógica de cámara (zoom suave a cada zona)

`src/three/camera/cameraTween.ts` + `CameraRig.tsx`.

1. Cada parte define `camera: { position, target }` en `data/parts.ts`.
2. `selectPart()` incrementa `cameraRequest.id` → `CameraRig` crea un **tween**.
3. Antes de arrancar, vacía la inercia del damping (`enableDamping=false; update(); enableDamping=true`) para que OrbitControls no "pelee" con el tween.
4. Interpola en **coordenadas esféricas alrededor del target**, no en línea recta:

```
k        = easeInOutCubic(t / duración)
target   = lerp(targetA, targetB, k)
radio    = lerp(rA, rB, k) · (1 + arco · sin(π·k))     // se aleja un poco a mitad de camino
phi      = lerp(phiA, phiB, k)                         // ángulo polar
theta    = lerp(thetaA, thetaA + Δθ_más_corto, k)      // azimut por el lado más corto
cámara   = target + esféricas(radio, phi, theta);  camera.lookAt(target)
```

   - `Δθ` se normaliza a `[-π, π]` → nunca da la vuelta larga.
   - La **duración** depende del giro y del desplazamiento (0.9 s a 2.4 s).
   - El **arco** (hasta +22 % de radio) evita que la cámara roce la mochila al rodearla.
5. Si el usuario arrastra/zoomea durante el tween (`'start'` de OrbitControls) el tween se cancela y el recorrido se pausa.
6. **Responsive:** en pantallas verticales el radio se multiplica (hasta ×2.3) y se usa `camera.setViewOffset()` para correr el encuadre: a la izquierda en escritorio (panel a la derecha) y hacia arriba en celular (hoja inferior). Todo amortiguado por frame.
7. `prefers-reduced-motion` → saltos instantáneos.

---

## 6. Hotspots, resaltado y selección

- **Hotspots** (`Hotspots.tsx`): `<Html>` de drei anclado a un nodo (`hotspot.anchor`) + offset. Se recalcula la posición cada frame, así acompaña al plegado o a la elevación del cuerpo. Se ocultan cuando su `normal` mira en contra de la cámara (producto punto), mucho más barato que un raycast de oclusión.
- **Click / hover en la malla 3D** (`Experience.tsx`): el raycast de R3F devuelve el mesh tocado; se sube por `parent` hasta encontrar un nombre registrado en `NODE_TO_PART`. Se ignoran clicks que fueron arrastres (`e.delta > 6`).
- **Resaltado** (`HighlightController.tsx`): clona una vez los materiales de cada parte y anima `emissive` con damping exponencial; la parte activa además "respira" con un pulso suave.

---

## 7. Guía práctica: del procedural a tu modelo de Blender

### 7.1 Punto de partida

1. Abrí la app y tocá **Exportar GLB base** (ícono ⬇ de la barra superior). Descarga `mochila-fufy-base.glb` en **pose de reposo** con toda la jerarquía y los nombres correctos.
2. En Blender: `File → Import → glTF 2.0` y elegí ese archivo. Vas a ver los empties/grupos con nombres y los pivots en su lugar. Usalo como plantilla y referencia de escala.

### 7.2 Modelado (recomendaciones)

- **Escala real**: 1 unidad Blender = 1 m. La app usa 1 u = 10 cm, así que **o bien** modelás en metros y en el export aplicás escala ×10, **o** (más simple) modelás directamente con las medidas de la plantilla (alto ≈ 4.2 u).
- **Frente hacia -Y en Blender** (que el exportador glTF convierte en **+Z** en three.js, con "+Y Up" activado).
- **Cuerpo**: cubo con *Bevel* (≈ 0.36 u, 5 segmentos) + *Subdivision* opcional. Cavidades con *Boolean* (Difference) o modeladas a mano; aplicá los modificadores antes de exportar.
- **Mallas transpirables**: un plano con textura de malla con canal alfa (`Alpha Clip`, umbral 0.5, *Backface Culling* off). Detrás, un plano oscuro.
- **Ribetes y cierres**: curvas Bézier con *Geometry → Depth* ≈ 0.02 convertidas a malla.
- **Tela**: Principled BSDF, Roughness 0.9, mapa de color + normal/bump de tejido. Gris carbón `#5b5e62`, gris claro `#c7c9ca`.
- **Polígonos**: apuntá a < 150 k triángulos totales y texturas de 2K (1K para detalles).

### 7.3 Pivots: la regla más importante

Cada objeto `*_Pivot` debe tener su **origen exactamente en el eje de giro**:

| Objeto | Dónde va el origen | Cómo debe estar modelado en reposo |
|---|---|---|
| `Cajon_Frente_Pivot` | borde inferior del frente del cajón | cerrado |
| `Solapa_Malla_Pivot` | borde inferior de la solapa | cerrada, sube hacia +Z de Blender (arriba) |
| `Ventana_Malla_Pivot` | borde **superior** de la malla | extendida, colgando hacia abajo |
| `Panel_Frontal_Rollo` | eje del cilindro (eje X) | arriba de la ventana |
| `Panel_Frontal_Tela_Pivot` | borde superior de la tela, a la altura del rollo | **desenrollada a largo completo** (el rig la escala de 0 a 1) |
| `Tapa_Superior_Pivot` / `Red_Superior_Pivot` | borde trasero de la tapa / red | cerradas |
| `Asa_Superior_Pivot` | base del asa | **plegada hacia atrás** |
| `Bolsillo_Lateral_*_Pivot` | arista inferior donde el bolsillo se une al cuerpo | cerrados |
| `Tirante_*_Pivot` | punto donde el tirante nace arriba | colgando |
| `Cuerpo_Plegable` | base del cuerpo (arriba del cajón) | desplegado |
| `Cuerpo_Superior` | cara superior del cuerpo | — |

Para mover el origen sin mover la malla: seleccioná el objeto → `Object → Set Origin → Origin to 3D Cursor` (poné antes el cursor 3D sobre la bisagra con `Shift+S → Cursor to Selected` en un vértice del borde).

**Usá objetos Empty como pivots** y emparentá las mallas debajo (`Ctrl+P → Object (Keep Transform)`); es lo más limpio y es exactamente lo que genera la plantilla.

### 7.4 Nombres

- Usá el **nombre del objeto** (panel *Outliner*), no el nombre del *Mesh data*.
- Exactamente como en `src/config/nodeNames.ts` (mayúsculas, guiones bajos, sin acentos ni espacios). El loader de three sanitiza espacios y puntos, por eso el contrato no los usa.
- Evitá sufijos automáticos `.001`: si Blender duplicó un nombre, renombralo.
- Podés tener **cualquier cantidad de mallas hijas** dentro de cada grupo: el resaltado, el click y el rig trabajan sobre el grupo.

### 7.5 Exportar

`File → Export → glTF 2.0 (.glb)`:

- Format: **glTF Binary (.glb)**
- Include: *Selected Objects* (seleccioná `Mochila_Root` con sus hijos) o todo
- Transform: **+Y Up** ✅
- Data → Mesh: *Apply Modifiers* ✅, UVs ✅, Normals ✅
- Data → Material: Export
- Animation: no hace falta (las animaciones las hace el rig en código)
- Compresión (opcional): *Draco* reduce mucho el peso; drei `useGLTF` lo decodifica solo (descarga el decoder desde CDN). Para máxima compatibilidad sin CDN, dejalo desactivado o usá Meshopt con `gltf-transform`.

### 7.6 Conectarlo a la app

1. Copiá el archivo a `public/models/mochila.glb`.
2. Abrí `http://localhost:5173/?model=/models/mochila.glb`, **o** creá `.env` con:
   ```
   VITE_MODEL_URL=/models/mochila.glb
   ```
3. Abrí la consola del navegador: si falta algún nodo animable verás
   `[FUFY] Faltan nodos animables en el modelo: [...]`. Si el archivo no carga, la app
   vuelve automáticamente al modelo procedural y lo informa en consola.

### 7.7 Afinar sin tocar código del rig

Si una pieza abre al revés o demasiado, cambiá el valor en `src/config/rig.ts`
(por ejemplo `lidAngle: -1.7` → `1.7` si tu bisagra quedó orientada al revés).
Si una pose de cámara no encuadra bien tu modelo, ajustá `camera` de esa parte en
`src/data/parts.ts`. Truco: abrí la consola en desarrollo y usá
`__fufy.camera.position` / `__fufy.controls.target` después de encuadrar a mano para
copiar los números.

---

## 8. Agregar una parte nueva (ej. "Correa de seguridad interna")

1. **Nombre de nodo**: agregalo en `config/nodeNames.ts` (y a `RIGGED_NODES` si se anima).
2. **Canal**: agregá `'safetyLeash'` a `CHANNELS` y su duración en `CHANNEL_DURATION`.
3. **Rig**: en `applyRig.ts`, por ejemplo `reg.rotate(N.leash, 'x', e(raw.safetyLeash) * RIG.leashAngle)` y el valor en `config/rig.ts`.
4. **Parte**: agregá un objeto en `PARTS` (`data/parts.ts`) con textos, `nodes`, `camera`, `hotspot`, `defaultChannels` y `actions`. El orden del array es el orden del recorrido.
5. **Modelo**: creá el grupo con ese nombre en el procedural o en Blender.

No hay que tocar la UI: la barra de zonas, el hotspot, la ficha y el recorrido se generan solos.

---

## 9. Rendimiento y producción

- Un único `useFrame` para el rig y otro para el resaltado; los hotspots no usan raycast.
- `dpr={[1, 2]}`, sombra direccional de 2048 y `ContactShadows` para el piso.
- Entorno con `Lightformer` locales: no descarga HDRIs.
- El exportador GLTF se carga bajo demanda (chunk separado).
- `three` y `@react-three/*` van en chunks propios para mejor caché entre deploys.
- Para un `.glb` pesado: `npx @gltf-transform/cli optimize in.glb out.glb --texture-compress webp` (o KTX2 + Meshopt).
- Deploy: `npm run build` y subí `dist/` (Netlify, Vercel, GitHub Pages, S3…).

---

## 10. Problemas comunes

| Síntoma | Causa probable | Solución |
|---|---|---|
| La pieza rota alrededor del centro | origen mal ubicado | §7.3, mover el origen a la bisagra |
| La pieza rota hacia el lado contrario | eje invertido al exportar | invertir el signo en `config/rig.ts` |
| Nada se anima con el .glb | nombres distintos / sufijo `.001` | revisar la advertencia de consola, §7.4 |
| La mochila aparece acostada | export sin "+Y Up" | reexportar con +Y Up |
| La mochila es gigante o diminuta | escala | §7.2, alto total ≈ 4.2 u |
| La malla se ve sólida | material sin Alpha Clip | §7.2 |
| Hotspot flotando lejos | offset pensado para otra geometría | ajustar `hotspot.offset` en `data/parts.ts` |
