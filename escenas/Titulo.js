/* =====================================================================
 * Titulo.js — Pantalla de título
 * ---------------------------------------------------------------------
 * Muestra el nombre del juego y botones Jugar / Continuar (este último
 * sólo si hay guardado). Dibuja un fondo pampeano simple con código.
 * ===================================================================== */

window.AJ = window.AJ || {};

AJ.EscenaTitulo = class extends Phaser.Scene {
  constructor() { super('Titulo'); }

  create() {
    const W = this.scale.width, H = this.scale.height;
    if (AJ.Juice) AJ.Juice.fadeIn(this);

    // Fondo: un boleto de colectivo. Papel celeste #CBDBFC, tinta azul #3F3F74,
    // sello rojo #AC3232. La línea de rayas es el troquel por donde se corta.
    const g = this.add.graphics();
    g.fillStyle(0xCBDBFC, 1); g.fillRect(0, 0, W, H);
    g.lineStyle(2, 0x3F3F74, 1); g.strokeRect(8, 8, W - 16, H - 16);
    g.lineStyle(1, 0x3F3F74, 1); g.strokeRect(13, 13, W - 26, H - 26);
    for (let x = 22; x < W - 22; x += 12) g.fillStyle(0x3F3F74, 1).fillRect(x, H * 0.385, 7, 2);

    // Con la cámara cercana la resolución lógica es angosta (~448): los textos
    // grandes se escalan para que entren sin cortarse a los costados.
    const ajustar = (txt, maxFrac) => {
      const max = W * (maxFrac || 0.92);
      if (txt.width > max) txt.setScale(max / txt.width);
      return txt;
    };
    ajustar(this.add.text(W / 2, H * 0.17, 'AGENTE JUVENIL', {
      fontFamily: 'Saira Condensed', fontSize: '64px', color: '#3F3F74', fontStyle: 'bold',
    }).setOrigin(0.5), 0.86);
    ajustar(this.add.text(W / 2, H * 0.31, 'LA PAMPA', {
      fontFamily: 'Saira Condensed', fontSize: '26px', color: '#AC3232', fontStyle: 'bold',
    }).setOrigin(0.5));

    const hayGuardado = AJ.Guardado.existe();

    // Botón JUGAR (nueva partida).
    // O1: con la apertura cinematográfica, "Jugar" arranca la SECUENCIA guionada
    // (colectivo → Mesa → crear avatar → vida previa → tu localidad). El creador
    // y el reparto de medidores viven adentro de esa apertura.
    // Sin aperturaCine: flujo clásico (creador F1 → Pueblo).
    if (AJ.CONFIG.modos) {
      ['corta', 'media', 'larga'].forEach((id, i) => {
        const m = AJ.MODOS[id];
        this._boton(W / 2, H * (0.47 + i * 0.135), m.nombre, () => this._empezar(id), m.duracion);
      });
    } else this._boton(W / 2, H * 0.58, 'Jugar', () => {
      if (AJ.CONFIG.aperturaCine && AJ.EscenaApertura) {
        try { AJ.Guardado.borrar(); } catch (e) {}
        if (AJ.Juice) AJ.Juice.irA(this, 'Apertura', { nuevo: true });
        else this.scene.start('Apertura', { nuevo: true });
        return;
      }
      const empezar = () => {
        try { AJ.Guardado.borrar(); } catch (e) {}
        if (AJ.Juice) AJ.Juice.irA(this, 'Pueblo', { nuevo: true });
        else this.scene.start('Pueblo', { nuevo: true });
      };
      if (AJ.CONFIG.creadorAgente && AJ.Agente && AJ.Agente.abrirCreador) {
        AJ.Agente.abrirCreador(this, empezar);
      } else { empezar(); }
    });

    // Botón CONTINUAR (sólo si hay guardado)
    const continuar = () => {
      if (AJ.Juice) AJ.Juice.irA(this, 'Pueblo', { nuevo: false });
      else this.scene.start('Pueblo', { nuevo: false });
    };
    if (hayGuardado && !AJ.CONFIG.modos) this._boton(W / 2, H * 0.70, 'Continuar', continuar);

    // E3: accesos a Opciones (accesibilidad) y Créditos (chiquitos, abajo).
    const chicos = [];
    if (hayGuardado && AJ.CONFIG.modos) chicos.push({ t: 'Continuar', fn: continuar });
    if (AJ.Accesibilidad && AJ.Accesibilidad.activo()) chicos.push({ t: 'Opciones', fn: () => AJ.Accesibilidad.abrirPanel(this) });
    if (AJ.CONFIG.creditos && AJ.Creditos) chicos.push({ t: 'Créditos', fn: () => AJ.Creditos.abrir(this) });
    chicos.forEach((c, i) => {
      const x = W / 2 + (i - (chicos.length - 1) / 2) * 120;
      const b = this.add.text(x, H * 0.865, c.t, {
        fontFamily: 'Chivo', fontSize: '15px', color: '#3F3F74', fontStyle: 'bold',
        padding: { x: 10, y: 5 },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      b.on('pointerover', () => b.setColor('#AC3232'));
      b.on('pointerout', () => b.setColor('#3F3F74'));
      b.on('pointerdown', () => { if (AJ.Sonido) { try { AJ.Sonido.desbloquear(); AJ.Sonido.click(); } catch (e) {} } c.fn(); });
    });

    // Pie de página
    ajustar(this.add.text(W / 2, H - 26,
      'Flechas o WASD para moverte, Espacio o E para interactuar, P para pausa',
      { fontFamily: 'Chivo', fontSize: '12px', color: '#3F3F74' }
    ).setOrigin(0.5), 0.84);
  }

  // Arranca una partida nueva en la duración elegida (js/modos.js).
  _empezar(id) {
    AJ.Guardado.borrar();
    if (AJ.MODOS[id].apertura && AJ.CONFIG.aperturaCine) {
      if (AJ.Juice) AJ.Juice.irA(this, 'Apertura', { nuevo: true, modo: id });
      else this.scene.start('Apertura', { nuevo: true, modo: id });
      return;
    }
    AJ.Guardado.guardar(AJ.Modo.iniciar(AJ.Guardado.estadoNuevo(), id));
    if (AJ.Juice) AJ.Juice.irA(this, 'Pueblo', { nuevo: false });
    else this.scene.start('Pueblo', { nuevo: false });
  }

  _boton(x, y, texto, onClick, sub) {
    const ancho = sub ? 330 : 240, alto = sub ? 40 : 56;
    const cont = this.add.container(x, y);
    const fondo = this.add.graphics();
    const t = this.add.text(sub ? -ancho / 2 + 12 : 0, 0, texto, {
      fontFamily: 'Saira Condensed', fontSize: sub ? '22px' : '28px', fontStyle: 'bold',
    }).setOrigin(sub ? 0 : 0.5, 0.5);
    const d = sub ? this.add.text(ancho / 2 - 12, 0, sub, { fontFamily: 'Chivo', fontSize: '13px' }).setOrigin(1, 0.5) : null;
    // Al pasar el cursor el renglón se invierte: fondo de tinta y letra blanca.
    const dibujar = (hover) => {
      fondo.clear();
      fondo.fillStyle(hover ? 0x3F3F74 : 0xFFFFFF, 1);
      fondo.fillRoundedRect(-ancho / 2, -alto / 2, ancho, alto, 4);
      fondo.lineStyle(2, 0x3F3F74, 1);
      fondo.strokeRoundedRect(-ancho / 2, -alto / 2, ancho, alto, 4);
      t.setColor(hover ? '#FFFFFF' : '#222034');
      if (d) d.setColor(hover ? '#FFFFFF' : '#3F3F74');
    };
    dibujar(false);
    cont.add([fondo, t]);
    if (d) cont.add(d);
    cont.setSize(ancho, alto);
    cont.setInteractive(new Phaser.Geom.Rectangle(-ancho / 2, -alto / 2, ancho, alto),
      Phaser.Geom.Rectangle.Contains);
    cont.on('pointerover', () => dibujar(true));
    cont.on('pointerout', () => dibujar(false));
    cont.on('pointerdown', () => {
      if (AJ.Sonido) { try { AJ.Sonido.desbloquear(); AJ.Sonido.click(); } catch (e) {} }
      try { onClick(); } catch (e) { console.error(e); }
    });
    return cont;
  }
};
