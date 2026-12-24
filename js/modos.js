/* =====================================================================
 * modos.js — Las tres duraciones del juego (CONFIG.modos)
 * ---------------------------------------------------------------------
 * El motor es uno solo; el modo recorta cuánto se juega. Vive en
 * `estado.modo`. Un guardado sin modo se trata como 'larga' (el juego
 * completo de antes), así los saves viejos y el smoke no cambian.
 *   corta  ~5 min   tres findes, sin apertura ni reconocimiento.
 *   media  ~15 min  una temporada de 12 findes, con apertura y recon.
 *   larga  sin tope el año por temporadas, mudanzas y el pueblo caminable.
 * ===================================================================== */

window.AJ = window.AJ || {};

AJ.MODOS = {
  corta: {
    id: 'corta', nombre: 'Tres findes', duracion: '5 minutos',
    desc: 'La Agencia ya está armada. Leés la encuesta y sacás tres findes.',
    findes: 3, apertura: false, anual: false,
  },
  media: {
    id: 'media', nombre: 'Una temporada', duracion: '15 minutos',
    desc: 'Llegás, armás la Agencia y jugás los 12 findes de una temporada.',
    findes: 12, apertura: true, anual: false,
  },
  larga: {
    id: 'larga', nombre: 'El año entero', duracion: 'por temporadas',
    desc: 'Las cuatro temporadas, mudanzas entre regiones y la localidad para caminar.',
    findes: 12, apertura: true, anual: true,
  },
};

AJ.Modo = {
  de(estado) { return AJ.MODOS[estado && estado.modo] || AJ.MODOS.larga; },

  // Deja lista una partida nueva en el modo pedido. Para 'corta' saltea el
  // reconocimiento: Agencia armada, origen neutro y directo al primer finde.
  iniciar(estado, id) {
    const m = AJ.MODOS[id];
    if (!m) throw new Error('Modo desconocido: ' + id);
    estado.modo = id;
    const G = AJ.Gestion;
    G.Estado.asegurar(estado, null);
    const ep = G.Ciclo.ep(estado);
    ep.findesBase = m.findes;
    if (id === 'corta') {
      G.Origen.elegir(estado, 'comodin');
      estado.gestion.mesaVista = true;
      ep.onboarding.hecho = true;
      ep.agencia.nombre = 'La Agencia';
      G.Estado.setMedidor(ep, 'agencia', 6);
      G.Ciclo.aceptarRol(estado);
    }
    if (id === 'larga') {
      // El año arranca en la temporada que corre en el calendario real, así
      // quienes juegan en la misma época comparten temporada.
      G.Anio.estadoAnio(estado).idx = AJ.Modo.temporadaDeHoy(new Date());
    }
    return estado;
  },

  // Índice de AJ.Gestion.Anio.TEMPORADAS según el mes real (0 = enero).
  temporadaDeHoy(fecha) {
    const mes = fecha.getMonth();
    if (mes === 11 || mes <= 1) return 0;  // dic–feb  verano
    if (mes <= 5) return 1;                // mar–jun  laburo fuerte
    if (mes === 6) return 2;               // jul      receso de invierno
    return 3;                              // ago–nov  segunda mitad
  },
};
