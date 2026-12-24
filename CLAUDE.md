# CLAUDE.md — Guía para la próxima sesión de Claude Code

> Documento maestro del repo. Si abrís este proyecto, leé esto primero. Después,
> para detalle: `HANDOFF.md` (estado fase por fase), `DECISIONES.md` (por qué de
> cada cosa), `PLAYTEST.md` (lo único que necesita ojo humano), `ROADMAP.md`
> (pendientes).

## Qué es

**Agente Juvenil – La Pampa**: juego 2D top-down (estilo Pokémon / Stardew) en un
pueblo pampeano ficticio. El jugador es un "Agente Juvenil" que cumple misiones
cívicas. Tono cálido y costumbrista. Hecho para la Subsecretaría de Juventudes de
La Pampa, pero **genérico y reskinable** (sin marcas reales hard-codeadas).

## Stack y POR QUÉ (no cambiar sin entender esto)

- **Phaser 3 local** (`vendor/phaser.min.js`), JavaScript vanilla, **sin build, sin npm, sin bundler**.
- **NADA de ES modules** (`import`/`export`). Todo cuelga del **namespace global `AJ`**
  y se carga con `<script>` clásicos en `index.html`. **Por qué:** los módulos ES no
  cargan con `file://` (doble clic) por CORS; este enfoque abre con doble clic **y**
  anda en GitHub Pages igual.
- **Arte procedural con capa de PNG opcional** (`js/art.js`, `Phaser.Graphics` +
  `generateTexture`). Sonido también procedural (Web Audio, `js/sonido.js`). Hay una
  **capa de arte** (`CONFIG.capaArte`) que carga PNG reales si existen y cae al
  procedural si no. **Hoy 28/170 piezas son PNG** (arte Kenney CC0 recoloreado a DB32:
  terreno + 5 edificios + agua/plaza/vereda/moneda/mesa_crafteo); el resto (sobre todo los
  132 sprites de personajes — falta un pack de personajes) sigue por código. Pipeline Node:
  `recolorear.js`/`recortar.js` (`README_PIPELINE.md`). Auditoría de lo que necesita ojo
  humano: `node auditar_arte.js` → `AUDITORIA_ARTE.md`. Cobertura/estado: `ARTE.md`,
  `CREDITS.txt`, `PLAYTEST.md`, `AJ.VerificarAssets.correr()`.
- **Render 16-nativo ×2 (look GBA):** las texturas son **16×16** (tiles) y **16×24**
  (personajes), mostradas ×2 con `setDisplaySize` (nearest-neighbor, `pixelArt:true`) →
  32 px en pantalla. **La grilla/colisión/cámara siguen en 32 px de pantalla** (no se
  zoomea la cámara: eso duplicaría toda la UI Phaser). PNG CC0 16×16 (Kenney) entran directo.
- **Sin apuestas ni azar con plata** (pedido firme; la economía es determinística).
- **Guardado** en `localStorage` (`js/guardado.js`), con fallback a memoria.

## Arquitectura anti-rotura (clave)

- Cada sistema tiene un **flag en `js/config.js`** y se inicializa dentro de un
  `try/catch` (`Pueblo._iniciarSistema`). Si un sistema falla, **se apaga solo** y el
  juego sigue: nunca un sistema roto crashea todo.
- Regla de oro: **no reescribir lo que anda**. Lo nuevo va detrás de un flag nuevo,
  con hooks aditivos y guardados (`if (AJ.Sistema) { try {...} catch {} }`).
- Un flag pasa a `true` SÓLO cuando su smoke-test da PASS.

## Flags (`js/config.js`) — todos en `true` hoy

| Flag | Qué prende |
|------|-----------|
| `npcsDialogo` | NPCs + cuadro de diálogo (FASE 2) |
| `misiones` | 5 misiones cívicas + Cuaderno (FASE 2) |
| `diaNoche` | reloj + tinte horario (FASE 3) |
| `granja` | plantar/crecer/cosechar + monedas (FASE 4) |
| `rutinas` | NPCs caminan por hora (pathfinding BFS) + afinidad (FASE A) |
| `estaciones` | 4 estaciones: paleta + ritmo de cultivos (FASE B) |
| `crafteo` | mesa de oficios + 5 recetas (FASE C) |
| `viaje` | 2º pueblo "Colonia La Esperanza" + viaje (FASE D) |
| `juice` | tweens, fades, shake, feedback visual (P1) |
| `sonido` | efectos procedurales Web Audio + mute (P2) |
| `uiPulida` | diálogo/cuaderno + táctil afinado (P3) |
| `npcsColonia` | 5 vecinos propios de la Colonia (C1.1) |
| `misionesColonia` | 2 misiones propias de la Colonia (C1.2) |
| `joystickAnalogico` | joystick táctil analógico (reemplaza el d-pad) (C2.1) |
| `menu` | menú de pausa/opciones + reset con doble confirmación (C2.2) |
| `brujula` | flecha hacia la misión activa / la salida (C2.3) |
| `poblarMundo` | +6 vecinos (3 por pueblo), reusando texturas (D1) |
| `masMisiones` | +4 misiones (requiere poblarMundo) (D2) |
| `registro` | Registro del Agente (colección + %) (D3) |
| `tercerPueblo` | 3er pueblo "El Puesto del Monte" (D4) |
| `progreso` | pantalla de progreso/estadísticas (E1) |
| `accesibilidad` | vel. de texto / tamaño / contraste, elegibles (E2) |
| `creditos` | título pulido + créditos (E3) |
| `creadorAgente` | crear Agente (nombre/pronombre/variante visual) al empezar (F1) |
| `capaArte` | cargar PNG de `/assets` si existen, fallback procedural (F2) |
| `estadisticas` | estadísticas de sesión acumuladas entre partidas (F4) |
| `modoGestion` | **Modo Gestión**: capa de datos (medidores/comunidades/pueblos) (G1) |
| `onboarding` | armar la Agencia: 4 pasos de la Hoja de Ruta (G2) |
| `dilemas` | motor de dilemas (situación/opciones/impactos multi-medidor) (G3) |
| `tiradas` | dado 1–20 + modificadores, arco suerte→competencia (G4) |
| `cicloGestion` | ciclo de 30 días (recon/gestión) + mudanza + menú del día (G5) |
| `comunidades` | descubrimiento (pueblo chico) e integración (capital) de comunidades (G6) |
| `origenJugador` | **N1**: pantalla de origen que reparte los medidores (+6º medidor `carisma`) |
| `mesaProvincial` | **N2**: arranque narrativo en la Mesa Provincial (visitable) |
| `relojTemporadas` | **N3**: reloj de findes (1 temporada = 12 findes); envuelve G5 |
| `modoAnual` | **N4**: 4 temporadas + Mes de las Juventudes (septiembre = clímax) |
| `misionesPorRegion` | **N5**: cada zona productiva con su set de misiones/recursos |
| `aperturaCine` | **O1**: apertura cinematográfica (colectivo→Mesa→avatar→vida previa→pueblo) |
| `mundoInteractivo` | **O2**: entrar a edificios (interiores), objetos y gente interactiva |
| `camaraCercana` | **O-cam**: cámara cercana estilo Pokémon/Stardew (resolución lógica reducida = más zoom) |
| `modos` | tres duraciones desde el título: corta / media / larga (`js/modos.js`) |
| `encuestaJoven` | la Encuesta Joven 2026 como diagnóstico y fuente de actividades (`js/gestion/encuesta.js`) |

`dev: true` hace que el **smoke-test corra solo** al cargar la escena Pueblo.
Hoy: **Pueblo 1 155/155, Colonia 156/156, El Puesto 146/146 PASS**.
**Balance** (números de ritmo) centralizado en `AJ.CONFIG.BALANCE` — ver P5/PLAYTEST.
Joystick: `AJ.CONFIG.JOYSTICK` (radio + zona muerta).

### NPCs y misiones por pueblo (C1.2 + D1/D2) — datos reskinables
- **NPCs:** `AJ.ROSTER_BASE` (11) + `AJ.ROSTER_D1` (6, si `poblarMundo`). `AJ.roster()`
  devuelve la lista efectiva (la usa el Registro). `npc.js` `_defsPueblo1/_defsColonia`
  crean los de cada pueblo; en pueblos sin NPCs (`meta.conNPCs===false`) no se crean.
- **Misiones:** `AJ.MISIONES` (pueblo 1) + `AJ.MISIONES_COLONIA` (si `misionesColonia`) +
  `AJ.MISIONES_D2` (si `masMisiones` Y `poblarMundo`; las del pueblo 1 se insertan ANTES
  de `fiesta`). Cada misión tiene `pueblo` (1 por defecto). El Cuaderno muestra la cadena
  del pueblo actual (`AJ.Mapa.actual`); el estado vive en `estado.misiones[id]` → progreso
  por pueblo. El Final (felicitación) lo dispara sólo la cadena del pueblo 1.
- **Mundo:** `AJ.Mapa.cargar(id)` (1=El pueblo, 2=Colonia, 3=El Puesto si `tercerPueblo`).
  `meta.salidas` = tiles de viaje. `AJ.totalPueblos()` = 2 ó 3.
- **Contenido (D1/D2) generado por un workflow** de agentes (escritores + crítico). Todo
  genérico, sin marcas/programas/nombres reales.

## Apertura cinematográfica + Mundo interactivo (O1–O2) — aditivo

Dos capas nuevas, detrás de flags, que **reusan** lo existente (no duplican sistemas):

- **O1 `aperturaCine`** (`escenas/Apertura.js` + `js/vida_previa.js`): el botón "Jugar"
  arranca una SECUENCIA guionada en vez de ir directo al Pueblo: **colectivo** (parallax
  procedural) → **Mesa de Agentes** (diálogo de bienvenida, reusa `AJ.Dialogo`) → **creador
  de avatar** (reusa `AJ.Agente.abrirCreador` con `opts.conLocalidad`) → **vida previa**
  estilo Mount & Blade → **charla de cierre/tutorial** → tu localidad (Pueblo). Salteable en
  cualquier fase (botón DOM + tecla/tap). La vida previa (`AJ.VidaPrevia`) tiene 4 ejes:
  crianza / adolescencia / **cómo llegaste** / fortaleza. "Cómo llegaste" SON los **orígenes
  N1** (`AJ.Gestion.Origen.elegir`, absolutos); los otros 3 son deltas narrativos
  (`aplicarImpacto`, clamp). `aplicar()` es **idempotente** (resetea base antes de
  recomponer). Marca `estado.gestion.mesaVista` para no repetir la Mesa N2 después.
  Con el flag off, "Jugar" usa el flujo clásico (creador F1 → Pueblo).
- **O2 `mundoInteractivo`** (`escenas/Interior.js` + `js/interiores.js`): las puertas de los
  edificios son interactivas (interactuar de frente → escena **Interior** con fundido). Hay
  **plantillas reusables** (oficina/local/casa/iglesia) con arte procedural propio (16×16, NO
  toca el inventario de `art.js` → cobertura sigue 170). Adentro: NPCs (reusa `AJ.NPC`/
  `AJ.Dialogo`), **objetos interactivos** (descripción), y una **salida** (felpudo) que vuelve
  al pueblo en la puerta correcta. Se guarda `estado.interior` (recargar adentro = seguís
  adentro: el Pueblo redirige al Interior al bootear). El monumento y los carteles del pueblo
  también responden. **Colisión del jugador enchufable:** `AJ.Jugador` usa
  `this.scene.esColisionMapa` si la escena lo provee (el Interior sí; el Pueblo no → idéntico).
- **O-cam `camaraCercana`** (`js/config.js` + `js/main.js`): cámara cercana estilo Pokémon/
  Stardew. **No** se usa `camera.setZoom` (zoomearía toda la UI `scrollFactor(0)` → ver D48/D52);
  en su lugar se baja la **resolución lógica** del juego a `CONFIG.VISTA` (`448×336` ≈ **14×10.5
  tiles** visibles). Cada tile de 32px ocupa más pantalla = se ve una porción del mapa
  (descubrimiento), no el pueblo entero. Toda la UI lee `scale.width/height` → se reacomoda sola.
  Pixel art nítido (`pixelArt` + `roundPixels` + `image-rendering:pixelated`). El Pueblo
  sigue al jugador con clamp a bordes (sin vacío); los interiores chicos se centran. Mobile:
  la resolución lógica es fija (FIT adapta el canvas); los táctiles son DOM (no se afectan). Con
  el flag off → `800×600` (vista lejana de antes). El valor exacto es criterio humano (PLAYTEST).

## Las tres duraciones (diciembre 2026)

El motor es uno solo y el modo recorta cuánto se juega. Se elige en el título y vive en
`estado.modo`; un guardado sin modo se trata como `larga`.

| Modo | Dura | Qué incluye |
|------|------|-------------|
| `corta` "Tres findes" | 5 min | Sin apertura ni reconocimiento. Agencia armada, origen neutro, 3 findes y perfil. El menú del finde se abre solo. |
| `media` "Una temporada" | 15 min | Apertura salteable, reconocimiento, 12 findes y perfil. Sin año. |
| `larga` "El año entero" | sin tope | Todo lo anterior más las 4 temporadas, mudanzas y la localidad caminable. Arranca en la temporada del calendario real. |

Cómo recorta: `ep.findesBase` (lo lee `Temporadas.totalFindes`) y `Anio.activo(estado)`.
No hay nada en línea todavía: la versión larga comparte temporada por calendario y nada más.

## Encuesta Joven 2026

`js/gestion/encuesta.js` trae cifras del informe de resultados (2.956 respuestas, agregadas por
provincia y por tamaño de localidad, sin nombres reales). En la semana de preparación se puede
leer la encuesta (suma Conocimiento una vez por localidad y da +3 al dado) y cada finde ofrece una
de las actividades que pidieron en la pregunta abierta. Los temas sensibles aparecen como dato del
diagnóstico y nada más: los dilemas sensibles siguen siendo trabajo humano.

Phaser ya no viene por CDN: está en `vendor/phaser.min.js` (3.80.1) y el juego abre sin internet.

## Identidad visual: boleto de colectivo (diciembre 2026)

Papel celeste `#CBDBFC`, tinta azul `#3F3F74`, tinta oscura `#222034`, sello rojo `#AC3232`, blanco
`#FFFFFF`. Títulos en Saira Condensed ExtraBold y texto en Chivo, las dos en `assets/fuentes/` y
cargadas antes de crear el juego (`js/main.js`). Radio fijo de 4 px. Los paneles DOM son el boleto
(papel celeste, línea de troquel bajo el título); los paneles del canvas van en tinta oscura con
letra blanca. Nada se distingue solo por color: el resultado del dado cambia el tipo de borde.
Ya no queda nada en `monospace`: Vecindad usa tres columnas de texto.

## Arte del mapa y HUD (diciembre 2026)

- El mapa se dibuja con la hoja de Tiny Town sin recolorear (`assets/tinytown/tilemap.png`, 12 columnas
  de 16 px) en `Pueblo._dibujarMapa`: mira a los vecinos de cada celda para elegir borde de camino,
  cordón de plaza y pieza de techo o pared. El mapa lógico (`AJ.Mapa.tex`) no cambió. Sin la hoja
  cae al dibujo anterior. El recoloreo a DB32 aplastaba las baldosas, por eso no se usa acá.
- Los personajes salen del pack RPG Urban (`assets/urban/tilemap.png`, columnas 23 a 26): `desdeHoja` en
  `art.js` arma las 12 texturas de cada quien y repinta la ropa. Seis bases para jugador y diez vecinos.
  Sin la hoja cae al dibujo por código. El chequeo "F5: variante visual" del autotest lee la camisa en (8,19) con la hoja y en (8,13) sin ella.
- El HUD fijo (monedas, Vecindad, cuaderno, reloj, estación) es texto de página (`#hud`), copiado
  cada 250 ms desde los textos del lienzo, que quedan ocultos (`Pueblo._hudPagina`).
- `AJ.encajar` (`js/main.js`) achica los paneles del lienzo que no entran en la vista de 448x336.
- `AJ.nitidez` (`js/main.js`) agranda el buffer del lienzo K veces (hasta 4, según pantalla) y multiplica
  `gl.viewport` y `gl.scissor` cuando se dibuja a pantalla; los textos se crean con `setResolution(K)`.
  La lógica sigue en 448x336. `renderer.drawingBufferHeight` queda fijo en el alto lógico: Phaser lo usa
  para dar vuelta el eje Y del recorte y, si toma el alto agrandado, la escena siguiente sale en negro.
  Con el renderer Canvas no hace nada. Un cambio acá se prueba en TODAS las escenas, no solo en el título.

## El finde (diciembre 2026)

- Cada finde se elige una sola cosa: pedido de la encuesta, misión de la zona, un dilema o una de las cinco
  actividades (plegadas en "Otras actividades"). El resultado muestra el dado, un relato por actividad y
  tono (`js/gestion/relatos.js`) y qué medidor subió o bajó.
- `ep.bitacora` guarda lo hecho y `ep.medInicio` los medidores al aceptar el rol; el cierre arma con eso
  "Lo que hiciste" y "Cómo quedó la localidad". Lo que ya salió bien en la temporada no se vuelve a ofrecer.
- La versión media cierra a los 12 findes: volver al inicio o seguir la misma partida en el año entero.
- Reconocimiento y semana de preparación avisan qué sumó cada gestión y a qué grupo conociste.
- El autotest (`dev`) corre solo en localhost: en la página publicada jugaba solo y dejaba carteles sueltos.
- Los botones de dilema conservan el prefijo "Dilema:" porque el autotest (G7) lo busca.

## Estructura

```
index.html              Carga Phaser (vendor/) + todos los scripts EN ORDEN
css/estilo.css          Layout, controles táctiles, mute, UI pulida (body.ui-pulida)
js/config.js            CONFIG: flags + parámetros + BALANCE + AJ.bal()
js/art.js               Genera TODO el arte por código
js/mapa.js              Pueblos (AJ.Mapa.cargar(id) reconstruye in-place)
js/jugador.js           Movimiento, animación, colisiones
js/guardado.js          Persistencia (localStorage + fallback memoria)
js/modos.js             Las tres duraciones (AJ.MODOS / AJ.Modo)
js/dialogo.js           Cuadro de diálogo RPG
js/npc.js               NPCs + NPCManager
js/misiones.js          Cuaderno + 5 misiones (AJ.MISIONES = datos reskinables)
js/diaNoche.js          Reloj + tinte
js/granja.js            Parcela, cultivos, economía
js/rutinas.js           AJ.Rutinas (movimiento BFS) + AJ.Afinidad (amistad)
js/estaciones.js        4 estaciones
js/crafteo.js           Mesa + AJ.RECETAS (datos)
js/juice.js             AJ.Juice (tweens/fades/shake/celebrar)
js/sonido.js            AJ.Sonido (Web Audio procedural + mute)
js/joystick.js          AJ.Joystick (joystick táctil analógico, C2.1)
js/menu.js              AJ.Menu (pausa/opciones/reset, C2.2; sub-vista 'extras')
js/brujula.js           AJ.Brujula (guía hacia la misión, C2.3)
js/registro.js          AJ.Registro (colección estilo Pokédex, D3) + AJ.roster()
js/progreso.js          AJ.Progreso (stats: tiempo/afinidad/misiones, E1)
js/accesibilidad.js     AJ.Accesibilidad (vel. texto/tamaño/contraste, E2)
js/creditos.js          AJ.Creditos (overlay de créditos, E3)
js/agente.js            AJ.Agente (creador: nombre/pronombre/variante + recoloreo, F1)
assets/manifest.js      AJ.ASSET_MANIFEST (lista de PNG reales para la capa de arte, F2)
js/estadisticas.js      AJ.Stats (estadísticas de sesión acumuladas, F4)
js/gestion/datos.js     Modo Gestión: datos + estado (AJ.Gestion.Datos/Estado, G1)
js/gestion/onboarding.js Armar la Agencia: 4 pasos + UI (AJ.Gestion.Onboarding/UI, G2)
js/gestion/dilemas.js   Motor de dilemas + UI (AJ.Gestion.Dilemas/DilemasUI, G3)
js/gestion/dilemas_banco.js 20 dilemas genéricos validados (banco de contenido, G3)
js/gestion/tiradas.js   Dado con arco suerte→competencia (AJ.Gestion.Tiradas, G4)
js/gestion/ciclo.js     Ciclo 30 días + mudanza + actividades + menú del día (AJ.Gestion.Ciclo/Actividades/CicloUI, G5)
js/gestion/comunidades.js Descubrimiento/integración de comunidades (AJ.Gestion.Comunidades, G6)
js/gestion/origen.js     Capa narrativa-temporal N1: origen del jugador + 6º medidor carisma (AJ.Gestion.Origen/OrigenUI)
js/gestion/mesa.js       N2: Mesa Provincial (arranque narrativo + visitable) (AJ.Gestion.Mesa/MesaUI)
js/gestion/temporadas.js N3: reloj de findes (1 temporada = 12 findes) — lógica (AJ.Gestion.Temporadas)
js/gestion/anio.js       N4: 4 temporadas del año + Mes de las Juventudes (AJ.Gestion.Anio)
js/gestion/regiones.js   N5: misiones por zona productiva (AJ.Gestion.Regiones); contenido validado por workflow
js/gestion/encuesta.js   Encuesta Joven 2026: diagnóstico + actividades pedidas (AJ.Gestion.Encuesta)
js/vida_previa.js       Apertura O1: vida previa estilo Mount & Blade (reusa origen/medidores)
js/interiores.js        Mundo interactivo O2: plantillas de interiores + arte procedural propio
js/smoketest.js         Autotest de invariantes (corre en modo dev)
js/main.js              Input unificado + arranque
escenas/Titulo.js       Pantalla de título
escenas/Apertura.js     Apertura O1: secuencia colectivo→Mesa→avatar→vida previa→pueblo (salteable)
escenas/Pueblo.js       Escena principal (orquesta todos los sistemas)
escenas/Interior.js     Mundo interactivo O2: interior de un edificio (entrar/salir, NPCs, objetos)
escenas/Final.js        Pantalla de cierre
CONTENIDO_SENSIBLE.md   Dilemas sensibles: estructura + plantilla, REVISIÓN HUMANA
GDD_Agente_Juvenil_La_Pampa.md  Documento de diseño del Modo Gestión
*.md                    CLAUDE / HANDOFF / DECISIONES / ROADMAP / PLAYTEST / README
```

## Modo Gestión (GDD) — aditivo sobre el RPG

Sistema nuevo definido en `GDD_Agente_Juvenil_La_Pampa.md`, **detrás de flags**, que
**no toca el RPG**. Todo cuelga de `AJ.Gestion` (scripts clásicos en `js/gestion/`).
- **G1 `modoGestion`** (`datos.js`): 5 medidores (Agencia/Vínculo escolar/Conocimiento/
  Confianza/Convicción), 10 comunidades, 4 niveles + banco anonimizado del modelo real
  (`MODELO_NIVEL`, **sin nombres reales**), pueblos jugables **FICTICIOS**, 5 líneas de
  actividad, problemáticas con flag `sensible`. `AJ.Gestion.Estado` = estado por pueblo
  en `estado.gestion` (clamp de medidores, `asegurar/actual/aplicarImpacto`).
- **G2 `onboarding`** (`onboarding.js`): los 4 pasos de la Hoja de Ruta (convocatoria/
  diagnóstico/objetivos+bautizo/organización). Lógica pura + asistente DOM (tecla **G**).
  ≥3 miembros = Agencia; <3 = Referente solo.
- **G3 `dilemas`** (`dilemas.js` + `dilemas_banco.js`): motor situación/opciones/impactos;
  26 dilemas genéricos (6 a mano + 20 de un workflow validado). El contenido **sensible NO
  se autogenera** (`CONTENIDO_SENSIBLE.md`, banco sensible vacío). UI = tecla **H**.
- **G4 `tiradas`** (`tiradas.js`): dado 1–20 + modificadores por medidor (arco suerte→
  competencia), resultados graduados (crítico/éxito/parcial/fracaso); modula los impactos
  de las opciones `requiereTirada`. **El dado es mecánica, nunca plata real.**
- **G5 `cicloGestion`** (`ciclo.js`): loop del GDD §2. RECON días 1–5 (explorar/hablar/armar
  Agencia, cada acción gasta un día) → oferta de rol → GESTIÓN días 6–30 con **3 acciones/día**
  (cada una un dilema o una de las 5 actividades, resuelta con el dado) → **perfil de gestor** al
  día 30 → **MUDANZA** (recon de nuevo, heredás experiencia: piso de Confianza + lectura más
  rápida; cada pueblo guarda su estado por separado). Todo vive en el **menú del día** (tecla **G**).
  Con el ciclo activo, las teclas G/H sueltas de G2/G3 se reemplazan por el menú.
- **G6 `comunidades`** (`comunidades.js`): en pueblo chico las comunidades arrancan ocultas y se
  revelan explorando/hablando (la más común primero); hay **latentes** que el jugador siembra. En
  la capital (nivel 4) están las 10 y el modo se invierte: **integración** (actividad-puente que
  junta comunidades, vale más). Una actividad acierta más si apunta a una comunidad que existe **y
  conocés** (bonus de tirada). Sin la infra del pueblo → **cooperación regional** (−Confianza).
- **GP (pulido de gestión, sin flags nuevos):** GP1 = más dilemas genéricos (banco **38**, en
  `dilemas_banco2.js`); GP2 = entrada visible (botón **Modo Gestión** + tecla G) y ayuda
  "¿cómo se juega?" en el menú del día. Sin tocar balance.
- **Cierre G1–G7 + GP hecho.** Lo que sigue es bajada institucional + contenido a mano (ver abajo).
- **Pendiente humano:** los dilemas **sensibles** (`CONTENIDO_SENSIBLE.md`, salud mental/consumos/
  violencias/bullying) y los dilemas con **voz propia** los escribe y aprueba una persona.

## Cómo correr y testear

- **Jugar:** doble clic en `index.html` (no necesita internet).
  O server local: `node` con un static server (¡OJO! `python` en esta máquina es el
  stub de Windows Store, no Python real — usar Node).
- **Smoke-test:** abrí la consola del navegador (F12). Con `dev:true` corre solo al
  entrar al pueblo e imprime PASS/FAIL (solo en localhost). Programáticamente: `AJ.SmokeTest.correr(AJ.juego.scene.getScene('Pueblo'))`.

## Dónde retomar

1. **Lo más valioso ahora es el playtest humano** (ver `PLAYTEST.md`): el *feel*
   (velocidad, ritmo, balance, confort táctil) no se puede automatizar. Preguntale
   eso al humano antes de seguir tocando números.
2. **Pendientes técnicos** en `ROADMAP.md` (p. ej. NPCs propios de la Colonia,
   joystick analógico opcional, más recetas, arreglar el solape latente Muni/aguada
   en el mapa base).
3. **Git:** el remoto es `origin` (github.com/rodrigodraeger/agente-juvenil-la-pampa), rama `master`.

## Reglas que NO se negocian
Sin ES modules. Sin descargas de assets. Sin apuestas/azar con plata. No romper la
base: todo lo nuevo detrás de un flag, con try/catch que autoapaga. Commit por fase.
