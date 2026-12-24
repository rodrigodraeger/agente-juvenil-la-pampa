/* =====================================================================
 * gestion/ciclo.js — CICLO DE 30 DÍAS + MUDANZA (G5, CONFIG.cicloGestion)
 * ---------------------------------------------------------------------
 * BOLT-ON detrás de CONFIG.cicloGestion (requiere modoGestion). Integra el
 * motor (G1–G4) en el loop del GDD §2:
 *   - RECON (días 1–5): no gestionás; explorás, hablás y armás la Agencia
 *     (onboarding G2). Al completar los 5 días te ofrecen el rol según cómo te
 *     ganaste a la gente (Agencia o Referente solo).
 *   - GESTIÓN (días 6–30): 3 acciones por día. Cada acción es un DILEMA (G3) o
 *     una ACTIVIDAD de las 5 líneas (GDD §9), resuelta con el dado (G4).
 *   - CIERRE (día 30): perfil de gestor según los 5 medidores y los dilemas.
 *   - MUDANZA: te vas a otro pueblo; recon de nuevo, pero heredás experiencia
 *     (piso de Confianza, lectura más rápida).
 *
 * Las teclas temporales G/H (G2/G3) dejan de ser entradas sueltas: con el ciclo
 * activo, todo vive en el "menú del día" (AJ.Gestion.CicloUI).
 *
 * Si el flag está off o algo falla, no se inicializa y G1–G4 siguen como estaban.
 * ===================================================================== */

window.AJ = window.AJ || {};
AJ.Gestion = AJ.Gestion || {};

/* ----------------------- LÓGICA (pura, testeable) ------------------- */
AJ.Gestion.Ciclo = (function () {
  'use strict';

  const D = AJ.Gestion.Datos;
  const E = AJ.Gestion.Estado;

  const RECON_DIAS = 5, TOTAL_DIAS = 30, ACCIONES_DIA = 3;

  function activo() { return !!(AJ.CONFIG && AJ.CONFIG.modoGestion && AJ.CONFIG.cicloGestion); }

  // Completa los campos del ciclo en un EstadoPueblo (migración suave: no pisa nada).
  function asegurarCampos(ep) {
    if (!ep) return ep;
    if (typeof ep.fase !== 'string') ep.fase = 'recon';
    if (typeof ep.dia !== 'number') ep.dia = 1;
    if (typeof ep.accionesHoy !== 'number') ep.accionesHoy = 0;
    if (typeof ep.accionesRecon !== 'number') ep.accionesRecon = 0;
    if (!('perfil' in ep)) ep.perfil = null;
    return ep;
  }
  function ep(estado) { E.asegurar(estado, null); return asegurarCampos(E.actual(estado)); }

  // ---- RECON (días 1–5) ----
  function reconRestantes(e) { return Math.max(0, RECON_DIAS - (e.accionesRecon || 0)); }
  function reconCompleto(e) { return (e.accionesRecon || 0) >= RECON_DIAS; }
  function puedeOfrecerRol(e) { return e.fase === 'recon' && reconCompleto(e); }

  // Una acción de reconocimiento (explorar / hablar / armar agencia) gasta un día.
  function accionRecon(estado, tipo) {
    const e = ep(estado);
    if (e.fase !== 'recon' || reconCompleto(e)) return null;
    const imp = {};
    if (tipo === 'explorar') { imp.conocimiento = 6; }
    else if (tipo === 'hablar') { imp.vinculoEscolar = 5; imp.conocimiento = 2; }
    // 'agencia' no aplica impactos acá: los aplica el onboarding (G2); sólo cuenta el día.
    const reales = Object.keys(imp).length ? E.aplicarImpacto(e, imp) : {};
    e.accionesRecon = (e.accionesRecon || 0) + 1;
    e.dia = Math.min(RECON_DIAS, 1 + e.accionesRecon);
    // G6: explorar/hablar revela una comunidad oculta del pueblo (si está activo).
    let comunidadRevelada = null;
    if ((tipo === 'explorar' || tipo === 'hablar') && AJ.Gestion.Comunidades && AJ.Gestion.Comunidades.activo && AJ.Gestion.Comunidades.activo()) {
      try { comunidadRevelada = AJ.Gestion.Comunidades.revelarUna(estado); } catch (e2) {}
    }
    return { tipo: tipo, impactos: reales, dia: e.dia, accionesRecon: e.accionesRecon, comunidadRevelada: comunidadRevelada };
  }

  // Aceptar el rol al cierre del recon: pasa a gestión (día 6). Sin Agencia → Referente solo.
  function aceptarRol(estado) {
    const e = ep(estado);
    if (e.fase !== 'recon') return null;
    if (!e.onboarding.hecho) {
      e.onboarding.hecho = true;
      e.onboarding.referenteSolo = true;
      E.setMedidor(e, 'agencia', 0);
    }
    e.fase = 'gestion';
    e.dia = RECON_DIAS + 1;
    e.accionesHoy = 0;
    return { fase: e.fase, dia: e.dia, referenteSolo: !!e.onboarding.referenteSolo };
  }

  // ---- GESTIÓN (días 6–30) ----
  function accionesRestantes(e) { return Math.max(0, ACCIONES_DIA - (e.accionesHoy || 0)); }
  function consumirAccion(estado) {
    const e = ep(estado);
    if (e.fase !== 'gestion' || accionesRestantes(e) <= 0) return false;
    e.accionesHoy = (e.accionesHoy || 0) + 1;
    return true;
  }
  function cerrarDia(estado) {
    const e = ep(estado);
    if (e.fase !== 'gestion') return null;
    e.accionesHoy = 0;
    e.dia += 1;
    if (e.dia > TOTAL_DIAS) { e.fase = 'cerrado'; e.perfil = calcularPerfil(e); }
    return { dia: e.dia, fase: e.fase };
  }

  // ---- PERFIL (día 30) ----
  function calcularPerfil(e) {
    const m = e.medidores;
    const solo = !!(e.onboarding && e.onboarding.referenteSolo);
    const reglas = [
      { id: 'articulador', cond: m.agencia >= 10 && m.conocimiento >= 60,
        titulo: 'Quien articula la comunidad',
        desc: 'Armaste equipo y conocés a la juventud: la agencia te sobrevive.' },
      { id: 'idealista', cond: m.conviccion >= 70 && m.confianza < 50,
        titulo: 'Idealista de fierro',
        desc: 'No cediste la agenda joven, aunque te costó recursos y negociaciones.' },
      { id: 'operador', cond: m.confianza >= 70 && m.conviccion < 45,
        titulo: 'Oficio político',
        desc: 'Te ganaste al municipio y la caja; hay quien dice que de más.' },
      { id: 'cercano', cond: m.vinculoEscolar >= 65 && m.conocimiento >= 55,
        titulo: 'Referente del territorio',
        desc: 'La escuela y la juventud te abrieron la puerta; pisás fuerte abajo.' },
      { id: 'solitario', cond: solo,
        titulo: 'Referente sin equipo',
        desc: 'Hiciste todo a pulmón. Llegaste, pero te costó el doble.' },
    ];
    const r = reglas.find((x) => x.cond);
    if (r) return { id: r.id, titulo: r.titulo, desc: r.desc };
    const prom = (m.vinculoEscolar + m.conocimiento + m.confianza + m.conviccion) / 4;
    if (prom >= 60) return { id: 'completo', titulo: 'Gestión equilibrada', desc: 'Nadie quedó del todo conforme, pero dejaste la localidad mejor.' };
    return { id: 'aprendiz', titulo: 'Aprendiz de gestión', desc: 'Te llevás la experiencia; la próxima localidad te va a salir mejor.' };
  }

  // ---- MUDANZA ----
  function pueblosDisponibles(estado) {
    E.asegurar(estado, null);
    const g = estado.gestion;
    return D.PUEBLOS.filter((p) => p.id !== g.actual);
  }
  function mudarse(estado, puebloId) {
    E.asegurar(estado, null);
    const g = estado.gestion;
    if (!D.pueblo(puebloId) || puebloId === g.actual) return null;
    // La experiencia y su bonus se aplican SÓLO al pisar un pueblo por PRIMERA vez
    // (si no, rebotar A↔B re-pisaría la Confianza y ratchetearía el Conocimiento).
    const nuevo = !g.pueblos[puebloId];
    if (nuevo) {
      g.pueblos[puebloId] = E.crearPueblo(puebloId);
      g.experiencia.mudanzas = (g.experiencia.mudanzas || 0) + 1;
      const veces = g.experiencia.mudanzas;
      const e = asegurarCampos(g.pueblos[puebloId]);
      const piso = Math.min(70, 40 + 8 * veces);
      if (e.medidores.confianza < piso) e.medidores.confianza = piso;
      e.medidores.conocimiento = E.clampMedidor('conocimiento', e.medidores.conocimiento + 6 * veces);
    } else {
      asegurarCampos(g.pueblos[puebloId]);
    }
    g.actual = puebloId;
    return g.pueblos[puebloId];
  }

  return {
    RECON_DIAS, TOTAL_DIAS, ACCIONES_DIA, activo, asegurarCampos, ep,
    reconRestantes, reconCompleto, puedeOfrecerRol, accionRecon, aceptarRol,
    accionesRestantes, consumirAccion, cerrarDia, calcularPerfil,
    pueblosDisponibles, mudarse,
  };
})();

/* --------------------- ACTIVIDADES (las 5 líneas) ------------------- */
AJ.Gestion.Actividades = (function () {
  'use strict';

  const D = AJ.Gestion.Datos;
  const T = AJ.Gestion.Tiradas;

  // Impacto BASE de cada línea (en éxito; el dado lo modula). Las actividades
  // cuestan recursos (confianza−) y construyen otros medidores.
  const BASE = {
    culturaTurismo: { vinculoEscolar: 7, conocimiento: 3, confianza: -4 },
    feriaMercado: { confianza: 6, conocimiento: 3, conviccion: -3 },
    mediosComunicacion: { conocimiento: 7, vinculoEscolar: 3, confianza: -4 },
    capacitacionesPrevencion: { vinculoEscolar: 6, conviccion: 5, confianza: -5 },
    interesesAlternativos: { conocimiento: 6, agencia: 1, confianza: -4 },
  };

  // ¿El pueblo tiene la infraestructura que pide la actividad?
  function infraOk(estado, act) {
    const g = estado.gestion; const p = D.pueblo(g.actual);
    const tiene = (p && p.infra) || [];
    return (act.infra || []).every((i) => tiene.indexOf(i) >= 0);
  }

  // G6 lo sobrescribe para sumar bonus por comunidad conocida; en G5 es 0.
  function bonusComunidad(estado, act) { return 0; }

  // Resuelve una actividad con tirada. Sin la infra → cuesta más (dificultad +4),
  // salvo que pidas COOPERACIÓN REGIONAL (G6): te prestan la infra vecina pero
  // cuesta coordinar (−Confianza), a cambio de tirar en dificultad normal.
  function resolver(estado, actividadId, opts) {
    opts = opts || {};
    const act = D.actividad(actividadId);
    if (!act) return null;
    let base = BASE[actividadId] || {};
    const okInfra = infraOk(estado, act);
    let dificultad = okInfra ? 12 : 16;
    let cooperacion = false;
    if (!okInfra && opts.cooperacion) {
      dificultad = 12; cooperacion = true;
      base = Object.assign({}, base, { confianza: (base.confianza || 0) - 3 }); // costo de coordinar
    }
    const bonus = bonusComunidad(estado, act);
    const r = T.aplicar(estado, base, { dificultad: dificultad, medidores: ['conocimiento', 'confianza'], bonus: bonus });
    return { actividad: act, infraOk: okInfra, cooperacion: cooperacion, dificultad: dificultad, bonus: bonus, tirada: r.tirada, impactosReales: r.impactosReales };
  }

  return { BASE, infraOk, bonusComunidad, resolver };
})();

/* --------------------------- UI (menú del día) ---------------------- */
AJ.Gestion.CicloUI = (function () {
  'use strict';

  const C = AJ.Gestion.Ciclo;
  const D = AJ.Gestion.Datos;
  const A = AJ.Gestion.Actividades;
  const M = AJ.Gestion.Dilemas;

  let overlay = null, scene = null, estado = null, avisoPrep = '';

  function _el(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function abierta() { return !!overlay; }
  function cerrar() { if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay); overlay = null; }

  function abrir(sc, est) { scene = sc; estado = est; C.ep(estado); render(); }

  // GP2: panel de ayuda "¿cómo se juega?" (vuelve al menú del día al cerrar).
  function ayuda() {
    cerrar();
    const ov = _el('div', 'modal-dom'); ov.id = 'gestion-ayuda';
    const panel = _el('div', 'modal-panel gestion-panel'); ov.appendChild(panel);
    panel.appendChild(_el('h2', null, 'Cómo se juega'));
    const lineas = [
      ['Reconocimiento', 'En una temporada o en el año entero, primero tenés cinco días para conocer la localidad: explorar, hablar con la gente y armar la Agencia. Cada cosa gasta un día. Al final te ofrecen el rol.'],
      ['La semana de preparación', 'Antes de cada finde tenés gestiones para hacer: conseguir permisos, pasar por la escuela, juntar a la Agencia o gestionar recursos. Cada una sube un medidor y te ayuda con el dado. Leer la Encuesta Joven no gasta gestiones.'],
      ['El finde', 'Elegís una sola cosa: lo que pidieron en la encuesta, la misión de la zona, un problema que se cruzó o una actividad de la agenda. Se tira un dado de 20 y tu gestión suma o resta.'],
      ['Los medidores', 'Agencia, Vínculo escolar, Conocimiento juvenil, Confianza, Convicción y Carisma tiran para lados distintos: subir uno suele costar otro.'],
      ['El cierre', 'Cuando se terminan los findes sale tu perfil de gestión, con lo que hiciste y cómo quedó la localidad. En el año entero después podés mudarte a otra localidad y llevarte la experiencia.'],
    ];
    const cuerpo = _el('div', 'gestion-cuerpo'); panel.appendChild(cuerpo);
    lineas.forEach((l) => {
      cuerpo.appendChild(_el('p', 'gestion-paso-tit', l[0]));
      cuerpo.appendChild(_el('p', 'gestion-ayuda-txt', l[1]));
    });
    cuerpo.appendChild(_el('p', 'gestion-ayuda-cierre', '«Gobernar es elegir a quién dejás afuera»: nadie queda del todo conforme.'));
    const pie = _el('div', 'creador-fila acciones'); panel.appendChild(pie);
    const bVolver = _el('button', 'creador-btn primario', '« Volver'); bVolver.type = 'button';
    bVolver.addEventListener('click', () => { render(); });
    pie.appendChild(bVolver);
    document.body.appendChild(ov); overlay = ov;
  }

  // Lo que se hizo cada finde, para el cierre. finde = el número ANTES de avanzar.
  function _anotar(e, finde, titulo, resultado, impactos) {
    if (!Array.isArray(e.bitacora)) e.bitacora = [];
    e.bitacora.push({ finde: finde, titulo: titulo, resultado: resultado || null, impactos: impactos || {} });
  }
  // Lo que ya salió bien esta temporada no se vuelve a ofrecer.
  function _yaSalio(e, titulo) {
    return (e.bitacora || []).some((b) => b.titulo === titulo && (b.resultado === 'exito' || b.resultado === 'critico'));
  }
  const NOMBRE_RES = { critico: 'salió redondo', exito: 'salió bien', parcial: 'salió a medias', fracaso: 'no salió' };

  function _guardar() { if (scene && scene.guardar) { try { scene.guardar(); } catch (e) {} } }
  function _sonido(fn) { if (AJ.Sonido && AJ.Sonido[fn]) { try { AJ.Sonido[fn](); } catch (e) {} } }

  function medidoresHTML(e) {
    const cont = _el('div', 'gestion-medidores');
    D.MEDIDORES.forEach((m) => {
      const row = _el('div', 'gestion-med-row');
      row.appendChild(_el('span', 'gestion-med-nom', m.nombre));
      const bar = _el('div', 'gestion-med-bar');
      const fill = _el('div', 'gestion-med-fill');
      const v = e.medidores[m.id], pct = Math.round((v - m.min) / (m.max - m.min) * 100);
      fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
      bar.appendChild(fill);
      row.appendChild(bar);
      row.appendChild(_el('span', 'gestion-med-val', m.id === 'agencia' ? v + '/' + m.max : '' + v));
      row.title = m.nombre;
      cont.appendChild(row);
    });
    return cont;
  }

  // G6: panel de comunidades (descubiertas / total) — sólo si el flag está on.
  function comunidadesHTML(e) {
    const CM = AJ.Gestion.Comunidades;
    if (!CM || !CM.activo || !CM.activo()) return null;
    const total = CM.delPueblo(estado).length;
    const conoc = CM.delPueblo(estado).filter((id) => CM.conocida(estado, id));
    const cont = _el('div', 'gestion-comunidades');
    const tit = CM.esIntegracion(estado)
      ? 'Comunidades (integración): ' + conoc.length + '/' + total
      : 'Comunidades descubiertas: ' + conoc.length + '/' + total;
    cont.appendChild(_el('p', 'gestion-com-tit', tit));
    const chips = _el('div', 'gestion-com-chips');
    CM.delPueblo(estado).forEach((id) => {
      const c = D.comunidad(id); const vista = CM.conocida(estado, id);
      const chip = _el('span', 'gestion-com-chip' + (vista ? ' vista' : ''), vista ? c.nombre : 'sin descubrir');
      if (vista) chip.title = c.nota || '';
      chips.appendChild(chip);
    });
    cont.appendChild(chips);
    return cont;
  }

  function render() {
    cerrar();
    if (AJ.Gestion.Comunidades && AJ.Gestion.Comunidades.prepararPueblo) {
      try { AJ.Gestion.Comunidades.prepararPueblo(estado); } catch (e) {}
    }
    const e = C.ep(estado);
    if (!e.medInicio) e.medInicio = Object.assign({}, e.medidores);
    const pueblo = D.pueblo(estado.gestion.actual);
    const ov = _el('div', 'modal-dom'); ov.id = 'gestion-ciclo';
    const panel = _el('div', 'modal-panel gestion-panel'); ov.appendChild(panel);

    panel.appendChild(_el('h2', null, pueblo.nombre));
    // N3: con el reloj de findes activo, el cuerpo de la temporada se mide en findes.
    const T = AJ.Gestion.Temporadas;
    const findes = !!(T && T.activo && T.activo());
    const faseTxt = e.fase === 'recon' ? 'Reconocimiento' : (e.fase === 'gestion' ? 'Gestión' : 'Cierre');
    let sub;
    if (findes && e.fase === 'gestion') {
      T.asegurar(e);
      sub = 'Finde ' + e.finde + '/' + e.totalFindes + ', ' + (e.sub === 'ejecucion' ? 'El finde' : 'Semana de preparación');
      // N4: con el modo anual, el subtítulo lleva la temporada del año + el clímax.
      const An = AJ.Gestion.Anio;
      if (An && An.activo && An.activo(estado)) {
        const ta = An.temporadaActual(estado);
        sub = ta.nombre + (An.esClimax(estado) ? ' (temporada alta)' : '') + ', ' + sub;
        if (An.esFaro(estado, e)) sub += ', ' + ta.faro;
      }
    } else if (findes && e.fase === 'cerrado') {
      sub = 'Temporada cerrada';
    } else {
      sub = (findes && e.fase === 'recon') ? 'Reconocimiento, antes del primer finde' : 'Día ' + e.dia + '/' + C.TOTAL_DIAS + ', ' + faseTxt;
      if (e.fase === 'gestion') sub += ', ' + C.accionesRestantes(e) + ' acciones hoy';
    }
    panel.appendChild(_el('p', 'gestion-sub', sub));
    panel.appendChild(medidoresHTML(e));
    const comHTML = comunidadesHTML(e);
    if (comHTML) panel.appendChild(comHTML);

    const cuerpo = _el('div', 'gestion-cuerpo'); panel.appendChild(cuerpo);
    if (e.fase === 'recon') renderRecon(cuerpo, e);
    else if (e.fase === 'gestion') (findes ? renderFinde(cuerpo, e) : renderGestion(cuerpo, e));
    else (findes ? renderFindeCierre(cuerpo, e) : renderCierre(cuerpo, e));

    const pie = _el('div', 'creador-fila acciones'); panel.appendChild(pie);
    const bAyuda = _el('button', 'creador-btn', '¿Cómo se juega?'); bAyuda.type = 'button';
    bAyuda.addEventListener('click', () => { ayuda(); });
    pie.appendChild(bAyuda);
    // N2: la Mesa Provincial es visitable (el "mundo de arriba"). Aditivo, gated.
    if (AJ.Gestion.Mesa && AJ.Gestion.Mesa.activo && AJ.Gestion.Mesa.activo() && AJ.Gestion.MesaUI) {
      const bMesa = _el('button', 'creador-btn', 'Mesa Provincial'); bMesa.type = 'button';
      bMesa.addEventListener('click', () => { cerrar(); AJ.Gestion.MesaUI.abrirHub(null, estado, () => { render(); }); });
      pie.appendChild(bMesa);
    }
    const bSalir = _el('button', 'creador-btn', 'Cerrar'); bSalir.type = 'button';
    bSalir.addEventListener('click', () => { _guardar(); cerrar(); });
    pie.appendChild(bSalir);

    document.body.appendChild(ov); overlay = ov;
  }

  function _btn(cuerpo, txt, sub, onClick) {
    const b = _el('button', 'gestion-accion'); b.type = 'button';
    b.appendChild(_el('span', 'gestion-accion-tit', txt));
    if (sub) b.appendChild(_el('span', 'gestion-accion-sub', sub));
    b.addEventListener('click', onClick);
    cuerpo.appendChild(b);
    return b;
  }

  // ---- RECON ----
  function renderRecon(cuerpo, e) {
    cuerpo.appendChild(_el('p', 'gestion-paso-tit', 'Reconocimiento: conocé la localidad antes de gestionar'));
    if (C.puedeOfrecerRol(e)) {
      if (avisoPrep) { cuerpo.appendChild(_el('p', 'gestion-aviso', avisoPrep)); avisoPrep = ''; }
      const conAgencia = e.onboarding.hecho && !e.onboarding.referenteSolo;
      const standing = e.medidores.vinculoEscolar + e.medidores.conocimiento;
      const txt = conAgencia
        ? 'Cerraste el reconocimiento con una Agencia armada. La comunidad te reconoce: te ofrecen ser Agente Juvenil.'
        : (e.onboarding.hecho
          ? 'Cerraste el reconocimiento. Te ofrecen el rol, pero vas a estar sin equipo.'
          : 'Pasaron los 5 días sin armar Agencia. Te ofrecen el rol igual, pero todo va a costar el doble.');
      cuerpo.appendChild(_el('p', 'gestion-hint', txt + (standing >= 110 ? ' Te ganaste a la gente.' : '')));
      _btn(cuerpo, 'Aceptar el rol y empezar a gestionar', 'Empiezan los findes', () => {
        C.aceptarRol(estado); e.medInicio = Object.assign({}, e.medidores); _sonido('mision'); _guardar(); render();
      });
      return;
    }
    if (avisoPrep) { cuerpo.appendChild(_el('p', 'gestion-aviso', avisoPrep)); avisoPrep = ''; }
    const rr = C.reconRestantes(e);
    cuerpo.appendChild(_el('p', 'gestion-hint', rr === 1 ? 'Te queda 1 día de reconocimiento.' : 'Te quedan ' + rr + ' días de reconocimiento.'));
    const recon = (tipo, nombre) => {
      const r = C.accionRecon(estado, tipo);
      const c = r.comunidadRevelada;
      avisoPrep = nombre + ': ' + _fmtImpactos(r.impactos) + '.' + (c ? ' Conociste a un grupo: ' + c.nombre + '.' : '');
      _sonido('click'); _guardar(); render();
    };
    if (!e.onboarding.hecho && AJ.Gestion.OnboardingUI) {
      _btn(cuerpo, 'Armar la Agencia', 'Los 4 pasos de la Hoja de Ruta (gasta un día)', () => {
        cerrar();
        AJ.Gestion.OnboardingUI.abrir(scene, estado, (res) => {
          // Si canceló (res == null) NO gasta el día: sólo reabrir el menú.
          if (!res) { render(); return; }
          // El ciclo manda sobre la fase: el onboarding no debe saltar a "gestión".
          const e2 = C.ep(estado); e2.fase = 'recon';
          C.accionRecon(estado, 'agencia'); _guardar(); render();
        });
      });
    }
    _btn(cuerpo, 'Explorar la localidad', '+Conocimiento, revela una comunidad (gasta un día)', () => {
      recon('explorar', 'Explorar la localidad');
    });
    _btn(cuerpo, 'Hablar con la gente', '+Vínculo escolar, revela una comunidad (gasta un día)', () => {
      recon('hablar', 'Hablar con la gente');
    });
    // G6: activar una comunidad LATENTE (sembrar una movida nueva). No gasta día,
    // pero cuesta capital político (−Confianza).
    const CM = AJ.Gestion.Comunidades;
    if (CM && CM.activo && CM.activo()) {
      CM.latentes(estado).forEach((id) => {
        const c = D.comunidad(id);
        if (!c || CM.conocida(estado, id)) return;
        _btn(cuerpo, 'Sembrar: ' + c.nombre, 'Activás una comunidad latente (−2 Confianza)', () => {
          CM.activarLatente(estado, id);
          AJ.Gestion.Estado.aplicarImpacto(C.ep(estado), { confianza: -2 });
          _sonido('click'); _guardar(); render();
        });
      });
    }
  }

  // ---- GESTIÓN ----
  function renderGestion(cuerpo, e) {
    if (C.accionesRestantes(e) <= 0) {
      cuerpo.appendChild(_el('p', 'gestion-hint', 'Se te acabaron las acciones de hoy.'));
      _btn(cuerpo, 'Cerrar el día', 'Avanza al día siguiente', () => {
        C.cerrarDia(estado); _sonido('click'); _guardar(); render();
      });
      renderMudanza(cuerpo, 'Mudarte a otra localidad (abandona esta)');
      return;
    }
    cuerpo.appendChild(_el('p', 'gestion-paso-tit', 'Elegí una acción (te quedan ' + C.accionesRestantes(e) + ')'));
    // Dilemas elegibles (hasta 2).
    const dilemas = M ? M.elegibles(estado).slice(0, 2) : [];
    dilemas.forEach((d) => {
      _btn(cuerpo, 'Dilema: ' + _nombreDilema(d), _recorte(d.situacion, 120), () => {
        // Consumir la acción al ABRIR (como las actividades): así resolver y salir
        // con ESC no deja un dilema resuelto "gratis" (el efecto se materializa al elegir).
        if (!C.consumirAccion(estado)) return;
        cerrar();
        AJ.Gestion.DilemasUI.abrir(scene, estado, d, () => { _guardar(); render(); });
      });
    });
    // Actividades (las 5 líneas).
    const CM = AJ.Gestion.Comunidades;
    const conComunidades = !!(CM && CM.activo && CM.activo());
    D.ACTIVIDADES.forEach((act) => {
      const okInfra = A.infraOk(estado, act);
      const bonus = (A.bonusComunidad ? A.bonusComunidad(estado, act) : 0);
      const usarCoop = !okInfra && conComunidades; // sin infra: cooperación regional
      let sub = okInfra ? 'Tirada normal' : (usarCoop ? 'Con cooperación regional (−3 Confianza)' : 'Sin la infra: cuesta más');
      if (bonus > 0) sub += ', +' + bonus + ' por comunidad conocida';
      _btn(cuerpo, 'Actividad: ' + act.nombre, sub, () => {
        C.consumirAccion(estado);
        const res = A.resolver(estado, act.id, { cooperacion: usarCoop });
        _sonido('mision');
        renderResultadoActividad(res);
      });
    });
    // G6: actividad-puente (sólo en integración, nivel 4) — junta comunidades.
    if (conComunidades && CM.esIntegracion(estado) && A.resolverPuente) {
      const conoc = CM.delPueblo(estado).filter((id) => CM.conocida(estado, id));
      if (conoc.length >= 2) {
        _btn(cuerpo, 'Actividad-puente', 'Junta ' + conoc.length + ' comunidades; vale más, más difícil', () => {
          C.consumirAccion(estado);
          const res = A.resolverPuente(estado, conoc);
          _sonido('mision');
          renderResultadoActividad({ actividad: { nombre: 'Actividad-puente' }, infraOk: true, tirada: res.tirada, impactosReales: res.impactosReales });
        });
      }
    }
    // N5: misión de la REGIÓN también en el ciclo por días (consume una acción).
    _misionRegion(cuerpo, e, false);
  }

  function _chips(reales) {
    const cont = _el('div', 'gestion-chips');
    Object.keys(reales || {}).forEach((k) => {
      const m = D.medidor(k); if (!m || !reales[k]) return;
      const sube = reales[k] > 0;
      cont.appendChild(_el('span', 'gestion-chip ' + (sube ? 'sube' : 'baja'), (sube ? 'Sube ' : 'Baja ') + m.nombre + ' ' + (sube ? '+' : '') + reales[k]));
    });
    if (!cont.children.length) cont.appendChild(_el('span', 'gestion-chip', 'Los medidores quedaron igual'));
    return cont;
  }

  function _dadoHTML(t) {
    const fila = _el('div', 'gestion-tirada gestion-res-' + t.resultado);
    fila.appendChild(_el('span', 'gestion-dado-caja', '' + t.dado));
    const txt = _el('div', 'gestion-tirada-txt');
    txt.appendChild(_el('strong', null, t.info ? t.info.nombre : t.resultado));
    const mods = t.mods === 0 ? 'Tu gestión no suma ni resta' : (t.mods > 0 ? 'Tu gestión suma ' + t.mods : 'Tu gestión resta ' + Math.abs(t.mods));
    txt.appendChild(_el('span', null, 'Sacaste ' + t.dado + ' en el dado de 20. ' + mods + ': ' + t.total + '. Hacía falta ' + t.dificultad + '.'));
    fila.appendChild(txt);
    return fila;
  }

  // res: { actividad:{nombre}, relatoId?, situacion?, infraOk, tirada, impactosReales }
  function renderResultadoActividad(res) {
    cerrar();
    const ov = _el('div', 'modal-dom'); ov.id = 'gestion-ciclo';
    const panel = _el('div', 'modal-panel gestion-panel'); ov.appendChild(panel);
    panel.appendChild(_el('h2', null, res.actividad.nombre));
    const cuerpo = _el('div', 'gestion-resultado'); panel.appendChild(cuerpo);
    if (res.situacion) cuerpo.appendChild(_el('p', 'gestion-situacion', res.situacion));
    const t = res.tirada;
    if (t) {
      cuerpo.appendChild(_dadoHTML(t));
      cuerpo.appendChild(_el('p', 'gestion-reaccion', AJ.Gestion.Relatos.de(res.relatoId || res.actividad.id, t.resultado)));
    }
    if (!res.infraOk) cuerpo.appendChild(_el('p', 'gestion-hint', res.cooperacion
      ? 'Se hizo con lugar prestado por la localidad vecina.'
      : 'Sin el lugar que pedía, salió más difícil.'));
    cuerpo.appendChild(_chips(res.impactosReales));
    const pie = _el('div', 'creador-fila acciones'); panel.appendChild(pie);
    const seguir = _el('button', 'creador-btn primario', 'Seguir »'); seguir.type = 'button';
    seguir.addEventListener('click', () => { _guardar(); render(); });
    pie.appendChild(seguir);
    document.body.appendChild(ov); overlay = ov;
  }

  function renderEncuesta(res) {
    cerrar();
    const ov = _el('div', 'modal-dom'); ov.id = 'gestion-ciclo';
    const panel = _el('div', 'modal-panel gestion-panel'); ov.appendChild(panel);
    panel.appendChild(_el('h2', null, 'Encuesta Joven 2026'));
    panel.appendChild(_el('p', 'gestion-sub', 'Segunda edición. 2.956 respuestas de jóvenes de 14 a 30 años.'));
    const cuerpo = _el('div', 'gestion-cuerpo'); panel.appendChild(cuerpo);
    res.lineas.forEach((l) => cuerpo.appendChild(_el('p', 'gestion-ayuda-txt', l)));
    if (res.primera) panel.appendChild(_chips(res.impactosReales));
    const seguir = _el('button', 'creador-btn primario', 'Volver a la semana'); seguir.type = 'button';
    seguir.addEventListener('click', () => { _guardar(); render(); });
    panel.appendChild(seguir);
    document.body.appendChild(ov); overlay = ov;
  }

  function _fmtImpactos(reales) {
    const out = [];
    Object.keys(reales || {}).forEach((k) => {
      const m = D.medidor(k); if (!m || !reales[k]) return;
      out.push(m.nombre + ' ' + (reales[k] > 0 ? '+' : '') + reales[k]);
    });
    return out.join(', ') || 'sin cambios';
  }

  // ---- CIERRE (día 30) ----
  function renderCierre(cuerpo, e) {
    const p = e.perfil || C.calcularPerfil(e);
    cuerpo.appendChild(_el('p', 'gestion-paso-tit', 'Cierre de los 30 días'));
    const card = _el('div', 'gestion-perfil');
    card.appendChild(_el('div', 'gestion-perfil-tit', p.titulo));
    card.appendChild(_el('div', 'gestion-perfil-desc', p.desc));
    cuerpo.appendChild(card);
    renderMudanza(cuerpo, 'Mudarte a otra localidad y empezar de nuevo');
  }

  function renderMudanza(cuerpo, label) {
    const lista = C.pueblosDisponibles(estado);
    if (!lista.length) return;
    cuerpo.appendChild(_el('p', 'gestion-hint', label + ' (heredás experiencia: piso de Confianza + leés más rápido):'));
    lista.forEach((p) => {
      const nv = D.nivel(p.nivel);
      _btn(cuerpo, p.nombre, 'Nivel ' + p.nivel + (nv ? ', ' + nv.sensacion.slice(0, 40) + '…' : ''), () => {
        C.mudarse(estado, p.id); _sonido('viaje'); _guardar(); render();
      });
    });
  }

  // ---- FINDE (N3): cuerpo de la temporada medido en findes. Sólo se usa con
  //      CONFIG.relojTemporadas; reusa las MISMAS mecánicas (actividades/dilemas/
  //      dado) que la gestión por días, pero "un finde = una ejecución". ----
  function renderFinde(cuerpo, e) {
    const T = AJ.Gestion.Temporadas; T.asegurar(e);
    if (e.sub !== 'ejecucion') {
      // LA SEMANA: preparación (gratis, capada) + jugar el finde.
      const rest = T.prepRestantes(e);
      cuerpo.appendChild(_el('p', 'gestion-paso-tit', 'Semana de preparación, finde ' + e.finde + '/' + e.totalFindes));
      // N4: clima de la temporada del año (verano / laburo / invierno / segunda mitad).
      const An = AJ.Gestion.Anio;
      if (An && An.activo && An.activo(estado)) {
        const ta = An.temporadaActual(estado);
        cuerpo.appendChild(_el('p', 'gestion-hint', ta.nombre + ' (' + ta.meses + '): ' + ta.clima));
      }
      // N5: sabor de la región (zona productiva) — qué se juega acá.
      const Rg = AJ.Gestion.Regiones;
      if (Rg && Rg.activo && Rg.activo()) {
        const z = Rg.zona(estado);
        if (z) cuerpo.appendChild(_el('p', 'gestion-hint', z.nombre + ': ' + z.sabor));
      }
      const Enc = AJ.Gestion.Encuesta;
      if (Enc && Enc.activo()) {
        _btn(cuerpo, 'Leer la Encuesta Joven', Enc.leida(e)
          ? 'Ya la leíste: tirás con +' + Enc.BONUS_LEIDA + ' en lo que pidieron'
          : 'El diagnóstico de la localidad. Suma Conocimiento y no gasta gestiones', () => {
          renderEncuesta(Enc.leer(estado));
        });
      }
      if (rest > 0) {
        if (avisoPrep) { cuerpo.appendChild(_el('p', 'gestion-aviso', avisoPrep)); avisoPrep = ''; }
        cuerpo.appendChild(_el('p', 'gestion-hint', 'Armás el finde. Te ' + (rest === 1 ? 'queda 1 gestión' : 'quedan ' + rest + ' gestiones') + ' esta semana:'));
        T.PREP.forEach((p) => {
          _btn(cuerpo, p.nombre, p.sub, () => {
            const hecho = T.hacerPrep(estado, p.id);
            if (hecho) {
              avisoPrep = p.nombre + ': ' + _fmtImpactos(hecho.impactosReales) + '.';
              // Pasar por la escuela o juntar a la Agencia hace aparecer a un grupo que no conocías.
              const CMp = AJ.Gestion.Comunidades;
              if ((p.id === 'escuela' || p.id === 'agencia') && CMp && CMp.activo && CMp.activo() && !CMp.esIntegracion(estado)) {
                const c = CMp.revelarUna(estado);
                if (c) avisoPrep += ' Ahí conociste a un grupo: ' + c.nombre + '.';
              }
            }
            _sonido('click'); _guardar(); render();
          });
        });
      } else {
        if (avisoPrep) { cuerpo.appendChild(_el('p', 'gestion-aviso', avisoPrep)); avisoPrep = ''; }
        cuerpo.appendChild(_el('p', 'gestion-hint', 'Ya hiciste la previa. Es hora del finde.'));
      }
      _btn(cuerpo, 'Pasar al finde »', 'Elegís qué se hace y se tira el dado', () => {
        T.pasarAEjecucion(estado); _sonido('click'); _guardar(); render();
      });
      return;
    }
    // EL FINDE: ejecución. Resolver una actividad o un dilema AVANZA el finde.
    const An2 = AJ.Gestion.Anio;
    if (An2 && An2.activo && An2.activo(estado) && An2.esFaro(estado, e)) {
      const ta2 = An2.temporadaActual(estado);
      cuerpo.appendChild(_el('p', 'gestion-paso-tit', ta2.faro + ': el finde que define el año'));
      cuerpo.appendChild(_el('p', 'gestion-hint', 'Acá se cobran o se lucen las decisiones de toda la temporada. Jugátela.'));
    } else {
      cuerpo.appendChild(_el('p', 'gestion-paso-tit', 'El finde: elegí qué se hace'));
    }
    const nFinde = e.finde;
    const Enc = AJ.Gestion.Encuesta;
    if (Enc && Enc.activo()) {
      const ped = Enc.pedidoDelFinde(e);
      if (!_yaSalio(e, ped.titulo)) _btn(cuerpo, ped.titulo, 'Lo pidieron en la encuesta. ' + ped.dato + (Enc.leida(e) ? ' Leíste el diagnóstico: +' + Enc.BONUS_LEIDA + ' al dado.' : ''), () => {
        const res = Enc.resolver(estado, ped.id);
        _sonido('mision');
        _anotar(e, nFinde, ped.titulo, res.tirada.resultado, res.impactosReales);
        T.avanzarFinde(estado);
        renderResultadoActividad({ actividad: { nombre: ped.titulo }, relatoId: ped.id, infraOk: true, tirada: res.tirada, impactosReales: res.impactosReales });
      });
    }
    // N5: una misión de la REGIÓN (zona productiva) para este finde. Avanza el finde.
    _misionRegion(cuerpo, e, true);
    const dilemas = M ? M.elegibles(estado).slice(0, 2) : [];
    if (dilemas.length) cuerpo.appendChild(_el('p', 'gestion-paso-tit', 'O atendés un problema que se cruzó'));
    dilemas.forEach((d) => {
      _btn(cuerpo, 'Dilema: ' + _nombreDilema(d), _recorte(d.situacion, 120), () => {
        cerrar();
        AJ.Gestion.DilemasUI.abrir(scene, estado, d, (res) => {
          if (res) _anotar(e, nFinde, _nombreDilema(d) + '. Elegiste: "' + res.opcion.texto.replace(/\.$/, '') + '"', res.tirada ? res.tirada.resultado : null, res.impactosReales);
          T.avanzarFinde(estado); _guardar(); render();
        });
      });
    });
    const CM = AJ.Gestion.Comunidades;
    const conComunidades = !!(CM && CM.activo && CM.activo());
    // Las cinco líneas de la agenda quedan plegadas: son muchas para leerlas todas cada finde.
    const mas = _el('details', 'gestion-mas');
    mas.appendChild(_el('summary', null, 'Otras actividades de la agenda (' + D.ACTIVIDADES.length + ')'));
    const lista = _el('div', 'gestion-mas-lista'); mas.appendChild(lista);
    cuerpo.appendChild(mas);
    D.ACTIVIDADES.forEach((act) => {
      const okInfra = A.infraOk(estado, act);
      const bonus = (A.bonusComunidad ? A.bonusComunidad(estado, act) : 0);
      const usarCoop = !okInfra && conComunidades;
      let sub = okInfra ? 'Hay dónde hacerla' : (usarCoop ? 'Falta lugar: se pide prestado a la localidad vecina (−3 Confianza)' : 'Falta lugar: sale más difícil');
      if (bonus > 0) sub += '. +' + bonus + ' al dado por un grupo que ya conocés';
      _btn(lista, 'Actividad: ' + act.nombre, sub, () => {
        const res = A.resolver(estado, act.id, { cooperacion: usarCoop });
        _sonido('mision');
        _anotar(e, nFinde, act.nombre, res.tirada.resultado, res.impactosReales);
        T.avanzarFinde(estado);
        renderResultadoActividad(res);
      });
    });
    if (conComunidades && CM.esIntegracion(estado) && A.resolverPuente) {
      const conoc = CM.delPueblo(estado).filter((id) => CM.conocida(estado, id));
      if (conoc.length >= 2) {
        _btn(cuerpo, 'Actividad-puente', 'Junta ' + conoc.length + ' comunidades; vale más y es más difícil', () => {
          const res = A.resolverPuente(estado, conoc);
          _sonido('mision');
          _anotar(e, nFinde, 'Actividad-puente', res.tirada.resultado, res.impactosReales);
          T.avanzarFinde(estado);
          renderResultadoActividad({ actividad: { nombre: 'Actividad-puente' }, infraOk: true, tirada: res.tirada, impactosReales: res.impactosReales });
        });
      }
    }
  }

  function _nombreDilema(d) {
    const pro = D.problematica(d.problematica) || (D.MOTIVOS_PODER || []).filter((x) => x.id === d.problematica)[0];
    return pro ? pro.nombre : 'un problema de ' + d.problematica;
  }
  // Corta en el último espacio antes del tope, sin partir palabras.
  function _recorte(txt, tope) {
    if (txt.length <= tope) return txt;
    return txt.slice(0, txt.lastIndexOf(' ', tope)) + '...';
  }

  // Botón de misión de la región (N5). avanzaFinde=true → un finde; false → consume
  // una acción del día (modo G5). Reusa el dado (Regiones.resolverMision) y el panel.
  function _misionRegion(cuerpo, e, avanzaFinde) {
    const R = AJ.Gestion.Regiones;
    if (!(R && R.activo && R.activo())) return;
    const m = R.misionDelFinde(estado, e);
    if (!m || (avanzaFinde && _yaSalio(e, m.titulo))) return;
    const z = R.zona(estado);
    _btn(cuerpo, m.titulo, (z ? 'Propio de la zona (' + z.nombre + '). ' : '') + m.situacion, () => {
      if (!avanzaFinde && !C.consumirAccion(estado)) return;
      const nFinde = e.finde;
      const res = R.resolverMision(estado, m.id);
      _sonido('mision');
      if (avanzaFinde) {
        _anotar(e, nFinde, m.titulo, res.tirada ? res.tirada.resultado : null, res.impactosReales);
        AJ.Gestion.Temporadas.avanzarFinde(estado);
      }
      renderResultadoActividad({ actividad: { nombre: m.titulo }, relatoId: m.id, situacion: m.situacion, infraOk: true, tirada: res.tirada, impactosReales: res.impactosReales });
    });
  }

  function renderFindeCierre(cuerpo, e) {
    const p = (estado.modo === 'corta' && _perfilCorto(e)) || e.perfil || C.calcularPerfil(e);
    const An = AJ.Gestion.Anio;
    const anual = !!(An && An.activo && An.activo(estado));
    let titulo = 'Cierre de la temporada (' + (e.totalFindes || 12) + ' findes)';
    if (anual) {
      const ta = An.temporadaActual(estado);
      titulo = 'Cierre de ' + ta.nombre + (ta.climax ? ': balance del año' : '');
    }
    cuerpo.appendChild(_el('p', 'gestion-paso-tit', titulo));
    const card = _el('div', 'gestion-perfil');
    card.appendChild(_el('div', 'gestion-perfil-tit', p.titulo));
    card.appendChild(_el('div', 'gestion-perfil-desc', p.desc));
    cuerpo.appendChild(card);
    _balance(cuerpo, e);
    if (estado.modo === 'corta' || estado.modo === 'media') {
      if (estado.modo === 'media') {
        _btn(cuerpo, 'Seguir en el año entero', 'Esta misma partida sigue por temporadas, con mudanzas', () => {
          estado.modo = 'larga';
          An.estadoAnio(estado).idx = AJ.Modo.temporadaDeHoy(new Date());
          _sonido('click'); _guardar(); render();
        });
      }
      _btn(cuerpo, 'Volver al inicio', estado.modo === 'corta' ? 'Las otras dos duraciones siguen esta misma historia con más findes' : 'Se borra esta partida', () => {
        cerrar(); AJ.Guardado.borrar(); scene.scene.start('Titulo');
      });
      return;
    }
    if (anual) {
      // N4: avanzar a la temporada siguiente del año (verano→laburo→invierno→segunda→…).
      const sig = An.siguiente(estado);
      _btn(cuerpo, 'Seguir el año: ' + sig.nombre, sig.meses + ', ' + sig.clima.slice(0, 56) + '…', () => {
        An.avanzarTemporada(estado); _sonido('click'); _guardar(); render();
      });
    } else {
      _btn(cuerpo, 'Seguir otra temporada acá', 'Profundizás en la misma localidad (conservás medidores)', () => {
        AJ.Gestion.Temporadas.nuevaTemporada(estado); _sonido('click'); _guardar(); render();
      });
    }
    renderMudanza(cuerpo, 'Mudarte a otra localidad o región y empezar otra temporada');
  }

  // En tres findes los umbrales del perfil de temporada no se alcanzan: el perfil
  // corto sale de lo que más creció y nombra lo que más bajó.
  const PERFIL_CORTO = {
    agencia: ['Equipo en marcha', 'Lo que más creció fue la Agencia: sumaste integrantes en tres findes.'],
    vinculoEscolar: ['Puerta abierta en la escuela', 'Lo que más creció fue el vínculo con la escuela. Ahí ya te conocen por el nombre.'],
    conocimiento: ['Oído en la calle', 'Terminaste sabiendo qué quiere hacer la juventud de acá y con quién cuenta.'],
    confianza: ['Llegada al municipio', 'Conseguiste recursos y que te atiendan el teléfono.'],
    conviccion: ['Agenda propia', 'Sostuviste lo que pidió la juventud cuando convenía aflojar.'],
    carisma: ['Buena convocatoria', 'Cuando llamás, la gente va.'],
  };
  function _perfilCorto(e) {
    if (!e.medInicio) return null;
    let mejor = null, peor = null;
    D.MEDIDORES.forEach((m) => {
      // La Agencia va de 0 a 20 y el resto de 0 a 100: se compara en proporción.
      const dif = (e.medidores[m.id] - e.medInicio[m.id]) / (m.max - m.min);
      if (dif > 0 && (!mejor || dif > mejor.dif)) mejor = { m: m, dif: dif };
      if (dif < 0 && (!peor || dif < peor.dif)) peor = { m: m, dif: dif };
    });
    if (!mejor || !PERFIL_CORTO[mejor.m.id]) return null;
    const t = PERFIL_CORTO[mejor.m.id];
    return { id: 'corto_' + mejor.m.id, titulo: t[0], desc: t[1] + (peor ? ' Lo que quedó más flojo: ' + peor.m.nombre + '.' : '') };
  }

  // Qué se hizo cada finde y cómo quedó cada medidor contra el arranque.
  function _balance(cuerpo, e) {
    const bit = Array.isArray(e.bitacora) ? e.bitacora.slice(-(e.totalFindes || 12)) : [];
    if (bit.length) {
      cuerpo.appendChild(_el('p', 'gestion-paso-tit', 'Lo que hiciste'));
      const ol = _el('ol', 'gestion-bitacora');
      bit.forEach((b) => {
        const li = _el('li', b.resultado ? 'gestion-bit-' + b.resultado : null);
        li.appendChild(_el('strong', null, 'Finde ' + b.finde + '. '));
        li.appendChild(document.createTextNode(b.titulo + (b.resultado ? ': ' + NOMBRE_RES[b.resultado] : '') + '.'));
        ol.appendChild(li);
      });
      cuerpo.appendChild(ol);
    }
    if (e.medInicio) {
      cuerpo.appendChild(_el('p', 'gestion-paso-tit', 'Cómo quedó la localidad'));
      const ul = _el('ul', 'gestion-balance');
      D.MEDIDORES.forEach((m) => {
        const a = e.medInicio[m.id], b = e.medidores[m.id], dif = b - a;
        const txt = dif === 0 ? 'quedó en ' + b : 'pasó de ' + a + ' a ' + b + ' (' + (dif > 0 ? 'sube ' : 'baja ') + Math.abs(dif) + ')';
        const li = _el('li', dif > 0 ? 'sube' : (dif < 0 ? 'baja' : null));
        li.appendChild(_el('strong', null, m.nombre + ' '));
        li.appendChild(document.createTextNode(txt));
        ul.appendChild(li);
      });
      cuerpo.appendChild(ul);
    }
  }

  return { abrir, cerrar, abierta, render, ayuda, chips: _chips, dadoHTML: _dadoHTML };
})();

// modalAbierta() ahora cubre TODOS los modales de gestión (ciclo + onboarding +
// dilemas). Redefine las versiones previas (este script carga último).
AJ.Gestion.modalAbierta = function () {
  try {
    const ui = AJ.Gestion;
    return !!(
      (ui.CicloUI && ui.CicloUI.abierta && ui.CicloUI.abierta()) ||
      (ui.OnboardingUI && ui.OnboardingUI.abierta && ui.OnboardingUI.abierta()) ||
      (ui.DilemasUI && ui.DilemasUI.abierta && ui.DilemasUI.abierta())
    );
  } catch (e) { return false; }
};
