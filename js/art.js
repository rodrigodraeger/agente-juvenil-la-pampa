/* =====================================================================
 * art.js — Generación de TODO el arte por código (cero descargas)
 * ---------------------------------------------------------------------
 * Usa Phaser.Graphics + generateTexture() para crear texturas en memoria.
 * Render NATIVO 16×16 (tiles) y 16×24 (personaje/NPCs), estilo GBA. Se
 * muestra escalado ×2 (nearest-neighbor, pixelArt:true) → 32×32 / 32×48 en
 * pantalla. La grilla/colisión/cámara siguen en 32 px de pantalla: sólo las
 * TEXTURAS son 16-nativas y cada objeto del mundo usa setDisplaySize al
 * dibujarse. Así un PNG real (Kenney 16×16 CC0) entra directo.
 *
 * CÓMO REEMPLAZAR POR PNG REALES: ver ARTE.md / assets/README.md. Las claves
 * de textura son las de acá; un PNG 16×16 (tile) o 16×24 (personaje) se levanta
 * solo vía assets/manifest.js y se escala ×2 igual que el procedural.
 * ===================================================================== */

window.AJ = window.AJ || {};

AJ.Art = (function () {
  'use strict';

  // Paleta costumbrista pampeana (tonos tierra, verde seco, cielo).
  const PAL = {
    pastoA: 0x7ba349, pastoB: 0x6b9540, pastoDetalle: 0x8cb858,
    tierraA: 0xc7a06a, tierraB: 0xbb9258, tierraDetalle: 0xa9824a,
    veredaA: 0xcfcabd, veredaB: 0xbdb8a8, veredaLinea: 0x9a9486,
    aguaA: 0x4a90c4, aguaB: 0x3d7fb0, aguaBrillo: 0x7bb8e0,
    caldenTronco: 0x6b4a2f, caldenHoja: 0x4f6b34, caldenHojaB: 0x5f7d3f,
    paredA: 0xd8c9a8, paredB: 0xc7b690, techoA: 0xa8453a, techoB: 0x933a30,
    puerta: 0x5b3a26, ventana: 0x8fc7e0, marco: 0x6b4a2f,
    plazaA: 0xd2c9b0, plazaB: 0xc2b89e,
    monumento: 0x8a8f99, monumentoBase: 0x6f747e,
    iglesiaPared: 0xe8e0d0, iglesiaTecho: 0x7a6a55,
    municipalidad: 0xcdb98f, casaJuventud: 0xd9b08a,
    almacenPared: 0xb8a878, almacenToldo: 0xb84a3a,
    // Personaje (Agente Juvenil): camisa celeste, pantalón marrón.
    piel: 0xe8b88f, pelo: 0x4a3525, camisa: 0x4a8fc4, camisaB: 0x3d7aa8,
    pantalon: 0x55504a, zapato: 0x33302c, gorra: 0x2f6aa0,
  };
  AJ.PAL = PAL;

  // Tamaños NATIVOS (se muestran ×2 en pantalla).
  const TW = 16, TH = 16;      // tile
  const PW = 16, PH = 24;      // personaje / NPC

  function darken(c, n) { return Phaser.Display.Color.IntegerToColor(c).darken(n).color; }
  function lighten(c, n) { return Phaser.Display.Color.IntegerToColor(c).lighten(n).color; }

  // Ruido pseudo-aleatorio determinístico (sin Math.random: arte idéntico siempre).
  function picotear(g, color, x, y, ancho, alto, cantidad, semilla) {
    let s = semilla || 7;
    g.fillStyle(color, 1);
    for (let i = 0; i < cantidad; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      const px = x + (s % ancho);
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      const py = y + (s % alto);
      g.fillRect(px, py, 1, 1);
    }
  }

  // Crea una textura de tile 16×16 con una función de dibujo.
  function tile(scene, clave, dibujar) {
    if (scene.textures.exists(clave)) return;
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    dibujar(g);
    g.generateTexture(clave, TW, TH);
    g.destroy();
  }

  // --- Tiles de terreno y edificios -----------------------------------

  function pasto(scene) {
    tile(scene, 'pasto', (g) => {
      g.fillStyle(PAL.pastoA, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(PAL.pastoB, 1);
      for (let y = 0; y < 16; y += 4) g.fillRect(0, y, 16, 2);
      picotear(g, PAL.pastoDetalle, 0, 0, 15, 15, 10, 11);
    });
  }

  function tierra(scene) {
    tile(scene, 'tierra', (g) => {
      g.fillStyle(PAL.tierraA, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(PAL.tierraB, 1); g.fillRect(0, 3, 16, 2); g.fillRect(0, 10, 16, 2);
      picotear(g, PAL.tierraDetalle, 0, 0, 15, 15, 12, 23);
    });
  }

  function vereda(scene) {
    tile(scene, 'vereda', (g) => {
      g.fillStyle(PAL.veredaA, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(PAL.veredaB, 1); g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16);
      g.lineStyle(1, PAL.veredaLinea, 1); g.strokeRect(0.5, 0.5, 15, 15);
      g.beginPath(); g.moveTo(8, 0); g.lineTo(8, 16); g.strokePath();
    });
  }

  function agua(scene) {
    tile(scene, 'agua', (g) => {
      g.fillStyle(PAL.aguaA, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(PAL.aguaB, 1); g.fillRect(0, 2, 16, 2); g.fillRect(0, 9, 16, 2);
      g.fillStyle(PAL.aguaBrillo, 1); g.fillRect(2, 4, 4, 1); g.fillRect(9, 9, 4, 1); g.fillRect(5, 13, 3, 1);
    });
  }

  function calden(scene) {
    // Monte de caldén (árbol). Colisiona.
    tile(scene, 'calden', (g) => {
      g.fillStyle(PAL.pastoA, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(PAL.caldenTronco, 1); g.fillRect(7, 9, 2, 6);
      g.fillStyle(PAL.caldenHoja, 1); g.fillCircle(8, 7, 6);
      g.fillStyle(PAL.caldenHojaB, 1); g.fillCircle(6, 6, 3); g.fillCircle(11, 7, 3);
      picotear(g, 0x415a2b, 2, 1, 12, 9, 8, 31);
    });
  }

  function plaza(scene) {
    tile(scene, 'plaza', (g) => {
      g.fillStyle(PAL.plazaA, 1); g.fillRect(0, 0, 16, 16);
      g.lineStyle(1, PAL.plazaB, 1); g.strokeRect(0.5, 0.5, 15, 15);
      g.beginPath(); g.moveTo(0, 8); g.lineTo(16, 8); g.moveTo(8, 0); g.lineTo(8, 16); g.strokePath();
    });
  }

  // Genera un tile de edificio parametrizado (pared con ventana/puerta).
  function edificioTiles(scene, prefijo, colPared, colTecho) {
    tile(scene, prefijo + '_pared', (g) => {
      g.fillStyle(colPared, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(darken(colPared, 12), 1); g.fillRect(0, 14, 16, 2);
    });
    tile(scene, prefijo + '_techo', (g) => {
      g.fillStyle(colTecho, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(darken(colTecho, 15), 1); for (let x = 0; x < 16; x += 4) g.fillRect(x, 0, 2, 16);
    });
    tile(scene, prefijo + '_ventana', (g) => {
      g.fillStyle(colPared, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(PAL.marco, 1); g.fillRect(4, 4, 8, 8);
      g.fillStyle(PAL.ventana, 1); g.fillRect(5, 5, 6, 6);
      g.fillStyle(0xffffff, 0.4); g.fillRect(6, 5, 2, 5);
    });
    tile(scene, prefijo + '_puerta', (g) => {
      g.fillStyle(colPared, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(PAL.marco, 1); g.fillRect(4, 2, 8, 14);
      g.fillStyle(PAL.puerta, 1); g.fillRect(5, 3, 6, 13);
      g.fillStyle(0xd4af37, 1); g.fillRect(9, 9, 1, 1);
    });
  }

  function monumento(scene) {
    // Monumento de plaza (busto sobre pedestal). Colisiona.
    tile(scene, 'monumento', (g) => {
      g.fillStyle(PAL.plazaA, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(PAL.monumentoBase, 1); g.fillRect(4, 11, 8, 4);
      g.fillStyle(PAL.monumento, 1); g.fillRect(6, 4, 4, 8);
      g.fillStyle(lighten(PAL.monumento, 20), 1); g.fillCircle(8, 4, 2);
    });
  }

  function aguada(scene) {
    // Borde de aguada (junco/barro). Decorativo, no colisiona.
    tile(scene, 'junco', (g) => {
      g.fillStyle(PAL.pastoA, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(0x5a7a3a, 1);
      for (let x = 2; x < 15; x += 3) { g.fillRect(x, 7, 1, 7); g.fillRect(x + 1, 9, 1, 5); }
    });
  }

  // --- Tiles de granja (FASE 4) ---------------------------------------

  function granjaTiles(scene) {
    const aradoBase = (g) => {
      g.fillStyle(0x7a5a38, 1); g.fillRect(0, 0, 16, 16);
      g.fillStyle(0x6a4c2e, 1);
      for (let y = 1; y < 16; y += 4) g.fillRect(0, y, 16, 1);
    };
    tile(scene, 'arado', (g) => { aradoBase(g); });
    // 4 etapas de cultivo (semilla -> maduro), sobre tierra arada
    const etapas = [
      (g) => { g.fillStyle(0x6a4c2e, 1); g.fillRect(7, 10, 1, 3); }, // semilla
      (g) => { g.fillStyle(0x4f8f3a, 1); g.fillRect(7, 7, 1, 6); g.fillRect(5, 9, 3, 1); }, // brote
      (g) => { g.fillStyle(0x4f8f3a, 1); g.fillRect(7, 4, 1, 9); g.fillStyle(0x66b84d, 1); g.fillCircle(7, 5, 2); }, // crece
      (g) => { g.fillStyle(0x4f8f3a, 1); g.fillRect(7, 4, 1, 9); g.fillStyle(0xe0b53a, 1); g.fillCircle(7, 4, 3); g.fillCircle(5, 6, 1); g.fillCircle(10, 6, 1); }, // maduro
    ];
    etapas.forEach((dib, i) => {
      tile(scene, 'cultivo_' + i, (g) => { aradoBase(g); dib(g); });
    });
  }

  // --- Personaje: Agente Juvenil 16×24, 4 dir x 3 frames --------------

  // Dibuja al agente mirando una dirección con un frame de paso.
  // dir: 'abajo'|'arriba'|'izq'|'der'  paso: 0 (quieto) | 1 | 2
  // Personaje de 16x24 con contorno oscuro, para que pegue con las baldosas de
  // Tiny Town. Cada pieza es [x, y, ancho, alto, color]: primero se pintan todas
  // corridas un píxel hacia los cuatro lados en el color del contorno y después
  // encima con su color. El agente usa gorra con visera; el resto lleva pelo.
  const CONTORNO = 0x3f2832;
  function dibujarAgente(g, dir, paso) {
    g.clear();
    const lado = dir === 'izq' || dir === 'der';
    const conGorra = PAL.gorra !== PAL.pelo;
    const pelo = conGorra ? PAL.gorra : PAL.pelo;
    const sombra = darken(PAL.piel, 12);
    const P = [];
    // Piernas: en cada paso una se levanta un píxel.
    const izqAlta = paso === 1 ? 1 : 0, derAlta = paso === 2 ? 1 : 0;
    if (lado) {
      // De costado las piernas se abren al caminar.
      const ab = paso === 0 ? 0 : 1;
      P.push([6 - ab, 17, 2, 4 - izqAlta, PAL.pantalon], [8 + ab, 17, 2, 4 - derAlta, PAL.pantalon]);
      P.push([6 - ab, 21 - izqAlta, 2, 2, PAL.zapato], [8 + ab, 21 - derAlta, 2, 2, PAL.zapato]);
    } else {
      P.push([5, 17, 3, 4 - izqAlta, PAL.pantalon], [8, 17, 3, 4 - derAlta, PAL.pantalon]);
      P.push([5, 21 - izqAlta, 3, 2, PAL.zapato], [8, 21 - derAlta, 3, 2, PAL.zapato]);
    }
    // Torso y brazos (manga y mano).
    if (lado) {
      P.push([6, 11, 4, 6, PAL.camisa], [6, 16, 4, 1, PAL.camisaB]);
      const bx = 7 + (paso === 1 ? -1 : paso === 2 ? 1 : 0);
      P.push([bx, 12, 2, 3, PAL.camisaB], [bx, 15, 2, 1, PAL.piel]);
    } else {
      P.push([5, 11, 6, 6, PAL.camisa], [5, 16, 6, 1, PAL.camisaB]);
      P.push([4, 12, 1, 3, PAL.camisa], [11, 12, 1, 3, PAL.camisa]);
      P.push([4, 15 - derAlta, 1, 1, PAL.piel], [11, 15 - izqAlta, 1, 1, PAL.piel]);
    }
    // Cabeza redondeada: un bloque angosto y otro ancho encima.
    P.push([5, 4, 6, 7, PAL.piel], [4, 5, 8, 5, PAL.piel]);
    P.push([5, 10, 6, 1, sombra]);
    // Pelo o gorra.
    if (dir === 'arriba') {
      P.push([5, 3, 6, 2, pelo], [4, 4, 8, 6, pelo]);
      if (conGorra) P.push([4, 8, 8, 2, PAL.pelo]);
    } else {
      P.push([5, 3, 6, 2, pelo], [4, 4, 8, 2, pelo]);
      if (conGorra) {
        const vis = darken(PAL.gorra, 18);
        if (dir === 'abajo') P.push([4, 6, 8, 1, vis]);
        else if (dir === 'izq') P.push([3, 6, 6, 1, vis], [10, 6, 2, 3, PAL.pelo]);
        else P.push([7, 6, 6, 1, vis], [4, 6, 2, 3, PAL.pelo]);
      } else if (dir === 'abajo') P.push([4, 6, 1, 2, pelo], [11, 6, 1, 2, pelo]);
      else if (dir === 'izq') P.push([9, 6, 3, 3, pelo]);
      else P.push([4, 6, 3, 3, pelo]);
    }
    g.fillStyle(0x000000, 0.2); g.fillEllipse(8, 23, 10, 2);
    g.fillStyle(CONTORNO, 1);
    P.forEach((r) => g.fillRect(r[0] - 1, r[1] - 1, r[2] + 2, r[3] + 2));
    P.forEach((r) => { g.fillStyle(r[4], 1); g.fillRect(r[0], r[1], r[2], r[3]); });
    // Ojos.
    g.fillStyle(CONTORNO, 1);
    if (dir === 'abajo') { g.fillRect(6, 8, 1, 2); g.fillRect(9, 8, 1, 2); }
    else if (dir === 'izq') g.fillRect(5, 8, 1, 2);
    else if (dir === 'der') g.fillRect(10, 8, 1, 2);
  }

  // Personajes del pack RPG Urban (Kenney, CC0): 16x16, cuatro direcciones y tres
  // cuadros de caminata. fila0 es la fila del personaje base en la hoja de 27
  // columnas. La ropa y el pelo se repintan con el color pedido, conservando las
  // sombras, para sacar muchos vecinos distintos de seis bases. Devuelve false si
  // la hoja no está cargada y entonces se dibuja por código.
  const HOJA_COL = { der: 23, abajo: 24, arriba: 25, izq: 26 };
  const HOJA_FILA = {
    jugador: 0, npc_intendenta: 3, npc_maestra: 3, npc_maestrarural: 3, npc_abuela: 6, npc_partera: 6,
    npc_chacarero: 9, npc_puestero: 9, npc_cura: 12, npc_pulpero: 12, npc_almacenero: 15,
  };
  function desdeHoja(scene, clave, colCamisa, colPelo) {
    const fila0 = HOJA_FILA[clave];
    if (fila0 == null || !scene.textures.exists('urban')) return false;
    const src = scene.textures.get('urban').getSourceImage();
    const tmp = document.createElement('canvas'); tmp.width = 16; tmp.height = 16;
    const ctx = tmp.getContext('2d', { willReadFrequently: true });
    const leer = (dir, paso) => {
      ctx.clearRect(0, 0, 16, 16);
      ctx.drawImage(src, HOJA_COL[dir] * 16, (fila0 + paso) * 16, 16, 16, 0, 0, 16, 16);
      return ctx.getImageData(0, 0, 16, 16);
    };
    const en = (img, x, y) => { const i = (y * 16 + x) * 4; return [img.data[i], img.data[i + 1], img.data[i + 2]]; };
    // Muestras del color original: la camisa en el pecho de frente, el pelo en la nuca.
    const camisa0 = en(leer('abajo', 0), 8, 11), pelo0 = en(leer('arriba', 0), 8, 3);
    const cambios = [];
    if (colCamisa != null) cambios.push([camisa0, colCamisa]);
    if (colPelo != null) cambios.push([pelo0, colPelo]);
    const luz = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
    ['abajo', 'arriba', 'izq', 'der'].forEach((dir) => {
      for (let paso = 0; paso < 3; paso++) {
        const k = clave + '_' + dir + '_' + paso;
        if (scene.textures.exists(k)) continue;
        const img = leer(dir, paso), d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          for (const [de, a] of cambios) {
            const dist = Math.abs(d[i] - de[0]) + Math.abs(d[i + 1] - de[1]) + Math.abs(d[i + 2] - de[2]);
            if (dist > 30) continue;
            const f = luz([d[i], d[i + 1], d[i + 2]]) / luz(de);
            d[i] = Math.min(255, ((a >> 16) & 255) * f); d[i + 1] = Math.min(255, ((a >> 8) & 255) * f); d[i + 2] = Math.min(255, (a & 255) * f);
            break;
          }
        }
        ctx.putImageData(img, 0, 0);
        // El lienzo del juego es de 16x24 con los pies abajo.
        const t = scene.textures.createCanvas(k, PW, PH);
        t.context.drawImage(tmp, 0, PH - 16);
        t.refresh();
      }
    });
    return true;
  }

  function personaje(scene) {
    const dirs = ['abajo', 'arriba', 'izq', 'der'];
    // F1: si hay creador de agente, recolorear con la variante elegida. La
    // variante 0 usa los mismos colores que siempre -> sprite idéntico.
    let usar = null;
    if (AJ.CONFIG && AJ.CONFIG.creadorAgente && AJ.Agente && AJ.Agente.colores) {
      try { usar = AJ.Agente.colores(); } catch (e) { usar = null; }
    }
    const camOld = PAL.camisa, camBOld = PAL.camisaB, gorraOld = PAL.gorra;
    if (desdeHoja(scene, 'jugador', usar ? usar.camisa : PAL.camisa, null)) return;
    if (usar) { PAL.camisa = usar.camisa; PAL.camisaB = usar.camisaB; PAL.gorra = usar.gorra; }
    dirs.forEach((dir) => {
      for (let paso = 0; paso < 3; paso++) {
        const clave = 'jugador_' + dir + '_' + paso;
        if (scene.textures.exists(clave)) continue;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        dibujarAgente(g, dir, paso);
        g.generateTexture(clave, PW, PH);
        g.destroy();
      }
    });
    PAL.camisa = camOld; PAL.camisaB = camBOld; PAL.gorra = gorraOld;
  }

  // --- NPCs: variaciones simples de color sobre la base del agente -----

  function npc(scene, clave, colCamisa, colPelo) {
    // Solo se repinta la ropa: repintar el pelo ensuciaba la cara y el contorno.
    if (desdeHoja(scene, clave, colCamisa, null)) return;
    const dirs = ['abajo', 'arriba', 'izq', 'der'];
    const camOld = PAL.camisa, camBOld = PAL.camisaB, peloOld = PAL.pelo, gorraOld = PAL.gorra;
    PAL.camisa = colCamisa;
    PAL.camisaB = Phaser.Display.Color.IntegerToColor(colCamisa).darken(15).color;
    PAL.pelo = colPelo;
    PAL.gorra = colPelo; // los NPC no usan gorra de agente; usan pelo
    dirs.forEach((dir) => {
      for (let paso = 0; paso < 3; paso++) {
        const k = clave + '_' + dir + '_' + paso;
        if (scene.textures.exists(k)) continue;
        const g = scene.make.graphics({ x: 0, y: 0, add: false });
        dibujarAgente(g, dir, paso);
        g.generateTexture(k, PW, PH);
        g.destroy();
      }
    });
    PAL.camisa = camOld; PAL.camisaB = camBOld; PAL.pelo = peloOld; PAL.gorra = gorraOld;
  }

  // --- Iconos de UI ----------------------------------------------------

  function iconos(scene) {
    tile(scene, 'moneda', (g) => {
      g.fillStyle(0xd4af37, 1); g.fillCircle(8, 8, 6);
      g.fillStyle(0xf0d060, 1); g.fillCircle(8, 8, 4);
      g.fillStyle(0xb8941f, 1); g.fillRect(7, 4, 2, 8);
    });
    tile(scene, 'exclamacion', (g) => {
      g.fillStyle(0xf5d020, 1); g.fillCircle(8, 8, 6);
      g.fillStyle(0x3a2c10, 1); g.fillRect(7, 3, 2, 6); g.fillRect(7, 11, 2, 2);
    });
    tile(scene, 'check', (g) => {
      g.fillStyle(0x4caf50, 1); g.fillCircle(8, 8, 6);
      g.lineStyle(2, 0xffffff, 1);
      g.beginPath(); g.moveTo(5, 8); g.lineTo(7, 11); g.lineTo(12, 5); g.strokePath();
    });
  }

  // --- F2: Capa de arte (PNG de /assets con fallback procedural) -------
  //
  // preparar(scene) es el punto de entrada (lo llama Pueblo.preload):
  //   - Sin CONFIG.capaArte (o manifiesto vacío): genera todo procedural
  //     (16-nativo), sincrónico, idéntico a siempre.
  //   - Con capaArte y PNGs listados en AJ.ASSET_MANIFEST: encola la carga de
  //     esos PNG (esperados 16×16 tile / 16×24 personaje); al terminar,
  //     generarTodo() rellena procedural lo que falte. PNG faltante (404) -> procedural.
  function preparar(scene) {
    const usarCapa = !!(AJ.CONFIG && AJ.CONFIG.capaArte);
    const man = (window.AJ && AJ.ASSET_MANIFEST) || { tiles: [], sprites: [] };
    const tiles = man.tiles || [], sprites = man.sprites || [];
    if (!usarCapa || (tiles.length === 0 && sprites.length === 0)) {
      generarTodo(scene); // camino clásico, idéntico
      return;
    }
    try {
      tiles.forEach((k) => { if (!scene.textures.exists(k)) scene.load.image(k, 'assets/tiles/' + k + '.png'); });
      sprites.forEach((k) => { if (!scene.textures.exists(k)) scene.load.image(k, 'assets/sprites/' + k + '.png'); });
      if (!scene.textures.exists('urban')) scene.load.image('urban', 'assets/urban/tilemap.png');
      scene.load.on('loaderror', function () {});
      scene.load.once('complete', function () {
        try { generarTodo(scene); } catch (e) { console.warn('[Art] generarTodo (capa)', e); }
      });
    } catch (e) {
      console.warn('[Art] capa de arte falló; uso procedural', e);
      generarTodo(scene);
    }
  }

  // --- Genera TODO lo procedural (saltea claves ya cargadas como PNG) --

  function generarTodo(scene) {
    pasto(scene); tierra(scene); vereda(scene); agua(scene);
    calden(scene); plaza(scene); monumento(scene); aguada(scene);
    edificioTiles(scene, 'casa', PAL.paredA, PAL.techoA);
    edificioTiles(scene, 'iglesia', PAL.iglesiaPared, PAL.iglesiaTecho);
    edificioTiles(scene, 'muni', PAL.municipalidad, PAL.techoB);
    edificioTiles(scene, 'juventud', PAL.casaJuventud, PAL.techoA);
    edificioTiles(scene, 'almacen', PAL.almacenPared, PAL.almacenToldo);
    granjaTiles(scene);
    personaje(scene);
    // NPCs con paletas distintas
    npc(scene, 'npc_intendenta', 0xb84a8f, 0x5a3a28);
    npc(scene, 'npc_cura', 0x3a3a3a, 0x888888);
    npc(scene, 'npc_almacenero', 0x8f7a3a, 0x4a3525);
    npc(scene, 'npc_maestra', 0x4aa86a, 0x6a4a30);
    npc(scene, 'npc_abuela', 0x9a6aa8, 0xcccccc);
    npc(scene, 'npc_chacarero', 0xa85a3a, 0x3a2a1a);
    // C1.1: NPCs propios de la Colonia (texturas nuevas, no tocan las de arriba).
    npc(scene, 'npc_puestero', 0x6a8a4a, 0x4a3525);
    npc(scene, 'npc_pulpero', 0xc4b86a, 0x888888);
    npc(scene, 'npc_maestrarural', 0x4a7ab8, 0x5a3a28);
    npc(scene, 'npc_partera', 0xb86a8f, 0xdddddd);
    iconos(scene);
  }

  return { preparar, generarTodo, dibujarAgente, PAL, TW: TW, TH: TH, PW: PW, PH: PH };
})();
