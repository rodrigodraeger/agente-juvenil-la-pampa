/* =====================================================================
 * main.js — Arranque del juego, input unificado y registro de escenas
 * ---------------------------------------------------------------------
 * Crea el juego Phaser, define el estado de input (teclado + táctil) y
 * arranca en la pantalla de Título.
 * ===================================================================== */

window.AJ = window.AJ || {};

/* --------------------- Input unificado (AJ.Input) -------------------- */
AJ.Input = (function () {
  'use strict';

  // Estado leído por el jugador cada frame.
  const estado = { up: false, down: false, left: false, right: false };
  // Flag de "acción" (espacio/E/boton). Se consume con tomarAccion().
  let accionPendiente = false;

  function setDir(prop, val) { if (prop in estado) estado[prop] = val; }
  function disparAccion() { accionPendiente = true; }
  function tomarAccion() {
    if (accionPendiente) { accionPendiente = false; return true; }
    return false;
  }

  // --- Teclado ---
  // Si el foco está en un campo editable (input/textarea/select/contenteditable),
  // el teclado del juego NO intercepta: así se puede tipear el nombre del Agente
  // (letras w/a/s/d/e y espacio) sin que el juego se las "coma".
  function enCampoEditable(e) {
    const el = (e && e.target) || document.activeElement;
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    return false;
  }

  function conectarTeclado() {
    const map = {
      ArrowUp: 'up', KeyW: 'up',
      ArrowDown: 'down', KeyS: 'down',
      ArrowLeft: 'left', KeyA: 'left',
      ArrowRight: 'right', KeyD: 'right',
    };
    window.addEventListener('keydown', (e) => {
      if (enCampoEditable(e)) return;
      if (map[e.code]) { setDir(map[e.code], true); e.preventDefault(); }
      if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
        disparAccion(); e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (enCampoEditable(e)) return;
      if (map[e.code]) { setDir(map[e.code], false); e.preventDefault(); }
    });
    // Soltar todo si la ventana pierde foco (evita "quedarse caminando").
    window.addEventListener('blur', resetDirs);
  }

  function resetDirs() {
    estado.up = estado.down = estado.left = estado.right = false;
  }

  // --- Controles táctiles (botones HTML en el DOM) ---
  function conectarTactil() {
    const bind = (id, prop) => {
      const el = document.getElementById(id);
      if (!el) return;
      const on = (e) => { e.preventDefault(); setDir(prop, true); el.classList.add('presionado'); };
      const off = (e) => { e.preventDefault(); setDir(prop, false); el.classList.remove('presionado'); };
      el.addEventListener('touchstart', on, { passive: false });
      el.addEventListener('touchend', off, { passive: false });
      el.addEventListener('touchcancel', off, { passive: false });
      el.addEventListener('mousedown', on);
      el.addEventListener('mouseup', off);
      el.addEventListener('mouseleave', off);
    };
    bind('btn-arriba', 'up');
    bind('btn-abajo', 'down');
    bind('btn-izq', 'left');
    bind('btn-der', 'right');

    const acc = document.getElementById('btn-accion');
    if (acc) {
      const fire = (e) => { e.preventDefault(); disparAccion(); acc.classList.add('presionado'); };
      const rel = (e) => { e.preventDefault(); acc.classList.remove('presionado'); };
      acc.addEventListener('touchstart', fire, { passive: false });
      acc.addEventListener('touchend', rel, { passive: false });
      acc.addEventListener('mousedown', fire);
      acc.addEventListener('mouseup', rel);
    }
  }

  // Muestra los controles táctiles si el dispositivo tiene pantalla táctil.
  function mostrarTactilSiCorresponde() {
    const esTactil = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    const cont = document.getElementById('tactil');
    if (cont && esTactil) cont.classList.add('visible');
  }

  function init() {
    try { conectarTeclado(); } catch (e) { console.warn('[Input] teclado falló', e); }
    try { conectarTactil(); } catch (e) { console.warn('[Input] táctil falló', e); }
    try { mostrarTactilSiCorresponde(); } catch (e) {}
  }

  return { estado, init, tomarAccion, disparAccion, resetDirs };
})();

/* --------------------------- Arranque -------------------------------- */
AJ.iniciarJuego = function () {
  try {
    AJ.Input.init();
    if (AJ.Sonido) { try { AJ.Sonido.init(); } catch (e) { console.warn('[main] sonido off', e); } }
    if (AJ.Joystick) { try { AJ.Joystick.init(); } catch (e) { console.warn('[main] joystick off', e); } }
    if (AJ.Accesibilidad) { try { AJ.Accesibilidad.init(); } catch (e) { console.warn('[main] accesibilidad off', e); } }
    if (AJ.Agente) { try { AJ.Agente.init(); } catch (e) { console.warn('[main] agente off', e); } }
    if (AJ.Stats) { try { AJ.Stats.init(); } catch (e) { console.warn('[main] stats off', e); } }
    // P3: estilo de UI pulida (gateado por flag; el CSS lee la clase del body).
    try { if (AJ.CONFIG.uiPulida) document.body.classList.add('ui-pulida'); } catch (e) {}

    // Cámara cercana (O-cam): bajar la resolución LÓGICA hace que cada tile (32px)
    // ocupe más pantalla → se ve una porción del mapa (zoom estilo Pokémon). Toda la
    // UI lee scale.width/height, así que se reacomoda sola. Con el flag off → 800×600.
    const cercana = !!(AJ.CONFIG && AJ.CONFIG.camaraCercana);
    const vista = (cercana && AJ.CONFIG.VISTA) ? AJ.CONFIG.VISTA : { ancho: 800, alto: 600 };
    const config = {
      type: Phaser.AUTO,
      parent: 'juego',
      width: vista.ancho,
      height: vista.alto,
      pixelArt: true,       // nearest-neighbor, antialias off
      roundPixels: true,    // posiciones a píxel entero → pixel art nítido con la cámara cercana
      backgroundColor: '#222034',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [AJ.EscenaTitulo, AJ.EscenaApertura, AJ.EscenaPueblo, AJ.EscenaInterior, AJ.EscenaFinal]
        .filter(Boolean),
    };

    AJ.juego = new Phaser.Game(config);
    AJ.juego.events.once('ready', function () { AJ.nitidez(AJ.juego, vista.ancho, vista.alto); });
    return AJ.juego;
  } catch (e) {
    console.error('[main] No se pudo iniciar el juego:', e);
    const cont = document.getElementById('juego');
    if (cont) cont.innerHTML =
      '<p style="color:#fff;padding:20px;font-family:sans-serif">' +
      'Ups, no se pudo iniciar el juego. Revisá la consola.</p>';
  }
};

// Texto nítido con la cámara cercana. El juego sigue trabajando en su tamaño
// lógico (448x336), pero el lienzo se pinta K veces más grande: se agranda el
// buffer del canvas y se multiplican por K el viewport y el scissor de WebGL
// cuando se dibuja a pantalla. Así cámaras, coordenadas y paneles no cambian y
// los textos (creados con resolución K) salen a definición completa.
AJ.NITIDEZ = 1;
AJ.nitidez = function (game, W, H) {
  const gl = game.renderer && game.renderer.gl;
  if (!gl) return; // renderer Canvas: queda como estaba
  const K = Math.max(1, Math.min(4, Math.ceil(Math.min(window.innerWidth / W, window.innerHeight / H) * (window.devicePixelRatio || 1))));
  if (K === 1) return;
  let aPantalla = true;
  const bind = gl.bindFramebuffer.bind(gl), vp = gl.viewport.bind(gl), sc = gl.scissor.bind(gl);
  gl.bindFramebuffer = function (t, fb) { aPantalla = !fb; bind(t, fb); };
  gl.viewport = function (x, y, w, h) { return aPantalla ? vp(x * K, y * K, w * K, h * K) : vp(x, y, w, h); };
  gl.scissor = function (x, y, w, h) { return aPantalla ? sc(x * K, y * K, w * K, h * K) : sc(x, y, w, h); };
  game.canvas.width = W * K; game.canvas.height = H * K;
  // Phaser da vuelta el eje Y del recorte con este alto: tiene que seguir siendo el lógico.
  Object.defineProperty(game.renderer, 'drawingBufferHeight', { get: () => H, set: () => {} });
  gl.viewport(0, 0, W, H);
  gl.scissor(0, 0, W, H); // Phaser no lo repite si su recorte no cambió
  game.canvas.style.imageRendering = 'auto';
  AJ.NITIDEZ = K;
  // Los textos se rasterizan a la definición del lienzo.
  Phaser.GameObjects.GameObjectFactory.prototype.text = function (x, y, text, style) {
    const t = new Phaser.GameObjects.Text(this.scene, x, y, text, style);
    t.setResolution(K);
    return this.displayList.add(t);
  };
};

// Los paneles del lienzo se pensaron para 800x600 y con la cámara cercana no
// entran: si el panel (pw x ph) no cabe, se achica el contenedor entero. El
// fondo que oscurece, si hay, se agranda al revés para seguir tapando todo.
AJ.encajar = function (scene, cont, pw, ph, fondo) {
  const W = scene.scale.width, H = scene.scale.height;
  const k = Math.min(1, (W - 12) / pw, (H - 12) / ph);
  if (k === 1) return;
  const enOrigen = cont.x === 0 && cont.y === 0;
  cont.setScale(k);
  if (enOrigen) cont.setPosition(W * (1 - k) / 2, H * (1 - k) / 2);
  if (fondo) fondo.setScale(1 / k).setPosition(-W * (1 / k - 1) / 2, -H * (1 / k - 1) / 2);
};

// Esperar a que el DOM y Phaser estén listos.
window.addEventListener('load', function () {
  if (typeof Phaser === 'undefined') {
    console.error('[main] Phaser no cargó (falta vendor/phaser.min.js).');
    const cont = document.getElementById('juego');
    if (cont) cont.innerHTML =
      '<p style="color:#fff;padding:20px;font-family:sans-serif">' +
      'No se pudo cargar Phaser: falta el archivo vendor/phaser.min.js ' +
      'en la carpeta del juego.</p>';
    return;
  }
  // El canvas no espera a las fuentes: se cargan antes de crear el juego.
  Promise.all([document.fonts.load('bold 20px "Saira Condensed"'), document.fonts.load('16px Chivo'), document.fonts.load('bold 16px Chivo')])
    .then(AJ.iniciarJuego, AJ.iniciarJuego);
});
