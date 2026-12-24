/* =====================================================================
 * gestion/encuesta.js — La Encuesta Joven 2026 como diagnóstico (CONFIG.encuestaJoven)
 * ---------------------------------------------------------------------
 * Bajada institucional, aparte del motor: con el flag off el juego queda
 * genérico como antes. Todas las cifras salen del informe de resultados de
 * la segunda edición (Observatorio de Juventud, diciembre de 2026; 2.956
 * respuestas válidas de 78 localidades). Son agregados provinciales o por
 * tamaño de localidad: no se nombra ninguna localidad real.
 *
 * Qué hace en el juego: leer la encuesta es el diagnóstico (suma
 * Conocimiento una vez por localidad y da ventaja en el dado), y cada finde
 * ofrece una actividad de las que pidieron en la pregunta abierta.
 * Lo que da o cuesta cada actividad es balance del juego, no dato.
 * ===================================================================== */

window.AJ = window.AJ || {};
AJ.Gestion = AJ.Gestion || {};

AJ.Gestion.Encuesta = (function () {
  'use strict';

  const D = AJ.Gestion.Datos;
  const E = AJ.Gestion.Estado;
  const Tir = AJ.Gestion.Tiradas;

  const BONUS_LEIDA = 3;
  const CONOCIMIENTO_AL_LEER = 5;

  // Tabla "Diferencias según el tamaño de la localidad" del informe, llevada
  // a los 4 niveles del juego.
  const POR_NIVEL = {
    1: { tamano: 'menos de 1.000 habitantes', lugares: '39,1', reclamar: '44,1', wifiMal: '24,9', transporte: '28,7', cada100: '11,8' },
    2: { tamano: 'entre 1.000 y 3.000 habitantes', lugares: '31,1', reclamar: '37,4', wifiMal: '20,9', transporte: '23,9', cada100: '6,5' },
    3: { tamano: 'entre 5.000 y 10.000 habitantes', lugares: '26,7', reclamar: '25,8', wifiMal: '16,8', transporte: '26,1', cada100: '4,1' },
    4: { tamano: 'más de 50.000 habitantes', lugares: '19,9', reclamar: '17,8', wifiMal: '18,0', transporte: '17,2', cada100: '1,8' },
  };

  const PROVINCIA = [
    'Lo que más afecta a jóvenes de su edad: salud mental (75,7 %), consumos problemáticos (61,3 %), bullying o discriminación (52,1 %) y falta de trabajo (42,1 %).',
    'La mitad no participa de ningún grupo (49,2 %). El club o el deporte reúne a 31,0 %.',
    'Se enteran de lo que pasa en la localidad por Instagram (75,2 %) y por conocidos (56,1 %). De 14 a 17 años, la escuela trajo dos de cada tres respuestas.',
    'Donde más sienten que falta el Estado: trabajo (63,7 %) y participación juvenil (40,2 %).',
  ];

  const PEDIDOS = [
    { id: 'torneo', titulo: 'Torneo de vóley y fútbol',
      dato: 'Cuatro de cada diez actividades propuestas son de deporte (39,7 %).',
      impactos: { vinculoEscolar: 6, conocimiento: 4, confianza: -3 }, dificultad: 11 },
    { id: 'cine', titulo: 'Cine en la plaza',
      dato: 'Fue la propuesta más repetida de toda la encuesta.',
      impactos: { conocimiento: 6, carisma: 3, confianza: -3 }, dificultad: 11 },
    { id: 'lugar', titulo: 'Un lugar propio para juntarse',
      dato: 'De 14 a 17 años es el primer pedido al municipio (24,8 %).',
      impactos: { agencia: 2, conocimiento: 5, confianza: -6 }, dificultad: 15 },
    { id: 'oficios', titulo: 'Taller de oficios',
      dato: '384 jóvenes pidieron cursos u oficios.',
      impactos: { confianza: 4, conviccion: 4, vinculoEscolar: -2 }, dificultad: 13 },
    { id: 'feria', titulo: 'Feria de emprendimientos',
      dato: 'De 18 a 30 años, 12,9 % tiene un emprendimiento propio.',
      impactos: { confianza: 5, conocimiento: 3, conviccion: -2 }, dificultad: 12 },
    { id: 'contenido', titulo: 'Taller de foto, video y streaming',
      dato: '25,7 % hace o quiere hacer foto o video y 22,9 %, streaming.',
      impactos: { conocimiento: 6, agencia: 1, confianza: -4 }, dificultad: 12 },
  ];

  function activo() { return !!(AJ.CONFIG && AJ.CONFIG.modoGestion && AJ.CONFIG.encuestaJoven); }

  // Las líneas del diagnóstico para la localidad actual (por su nivel).
  function lineas(estado) {
    const p = D.pueblo(estado.gestion.actual);
    const n = POR_NIVEL[p.nivel];
    return [
      'En localidades de ' + n.tamano + ' respondieron ' + n.cada100 + ' de cada 100 jóvenes de 14 a 30 años.',
      n.lugares + ' % marcó la falta de lugares para juntarse o hacer cosas.',
      n.reclamar + ' % sabría cómo hacer llegar una propuesta o un reclamo al municipio.',
      'A ' + n.wifiMal + ' % el wifi de la casa le anda mal y ' + n.transporte + ' % siente que falta el Estado en transporte.',
    ].concat(PROVINCIA);
  }

  function leida(ep) { return !!(ep && ep.encuestaLeida); }

  // Leer la encuesta: el Conocimiento sube sólo la primera vez en cada localidad.
  function leer(estado) {
    const ep = E.actual(estado);
    const primera = !leida(ep);
    let reales = {};
    if (primera) {
      ep.encuestaLeida = true;
      reales = E.aplicarImpacto(ep, { conocimiento: CONOCIMIENTO_AL_LEER });
    }
    return { primera: primera, impactosReales: reales, lineas: lineas(estado) };
  }

  function pedidoDelFinde(ep) {
    const i = ((ep && ep.finde) || 1) - 1;
    return PEDIDOS[i % PEDIDOS.length];
  }

  function resolver(estado, pedidoId) {
    const p = PEDIDOS.find((x) => x.id === pedidoId);
    if (!p) throw new Error('Pedido de la encuesta desconocido: ' + pedidoId);
    const bonus = leida(E.actual(estado)) ? BONUS_LEIDA : 0;
    const r = Tir.aplicar(estado, p.impactos, { dificultad: p.dificultad, medidores: ['conocimiento', 'vinculoEscolar'], bonus: bonus });
    return { pedido: p, bonus: bonus, tirada: r.tirada, impactosReales: r.impactosReales };
  }

  return { BONUS_LEIDA, POR_NIVEL, PEDIDOS, activo, lineas, leida, leer, pedidoDelFinde, resolver };
})();
