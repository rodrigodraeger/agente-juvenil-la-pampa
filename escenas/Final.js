/* =====================================================================
 * Final.js — Pantalla de cierre al completar todas las misiones
 * ---------------------------------------------------------------------
 * Felicita al jugador. Se llega acá desde el sistema de misiones cuando
 * se completan todas. Botón para volver al título.
 * ===================================================================== */

window.AJ = window.AJ || {};

AJ.EscenaFinal = class extends Phaser.Scene {
  constructor() { super('Final'); }

  init(data) { this.resumen = (data && data.resumen) || {}; }

  create() {
    const W = this.scale.width, H = this.scale.height;
    if (AJ.Juice) AJ.Juice.fadeIn(this);

    // Mismo boleto que el título: papel celeste, doble marco y línea de troquel.
    const g = this.add.graphics();
    g.fillStyle(0xCBDBFC, 1); g.fillRect(0, 0, W, H);
    g.lineStyle(2, 0x3F3F74, 1); g.strokeRect(8, 8, W - 16, H - 16);
    g.lineStyle(1, 0x3F3F74, 1); g.strokeRect(13, 13, W - 26, H - 26);
    for (let x = 24; x < W - 24; x += 10) g.fillStyle(0x3F3F74, 1).fillRect(x, H * 0.42, 6, 1.5);

    this.add.text(W / 2, H * 0.20, 'MISIONES CUMPLIDAS', {
      fontFamily: 'Saira Condensed', fontSize: '44px', color: '#3F3F74', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(W / 2, H * 0.34, 'LA LOCALIDAD TE CONOCE POR EL NOMBRE', {
      fontFamily: 'Saira Condensed', fontSize: '18px', color: '#AC3232', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(W / 2, H * 0.53,
      'Hiciste todas las misiones cívicas del cuaderno.\nLa Agencia queda andando y la gestión sigue en el Modo Gestión.',
      { fontFamily: 'Chivo', fontSize: '13px', color: '#222034', align: 'center', lineSpacing: 5, wordWrap: { width: W * 0.8 } }
    ).setOrigin(0.5);

    if (this.resumen.monedas != null) {
      this.add.text(W / 2, H * 0.66, 'Monedas reunidas: ' + this.resumen.monedas,
        { fontFamily: 'Chivo', fontSize: '13px', color: '#222034', fontStyle: 'bold' }
      ).setOrigin(0.5);
    }

    // Botón volver al título.
    const cont = this.add.container(W / 2, H * 0.79);
    const fondo = this.add.graphics();
    fondo.fillStyle(0xFFFFFF, 1); fondo.fillRoundedRect(-100, -19, 200, 38, 4);
    fondo.lineStyle(2, 0x3F3F74, 1); fondo.strokeRoundedRect(-100, -19, 200, 38, 4);
    const t = this.add.text(0, 0, 'Volver al inicio', {
      fontFamily: 'Saira Condensed', fontSize: '22px', color: '#222034', fontStyle: 'bold',
    }).setOrigin(0.5);
    cont.add([fondo, t]);
    cont.setSize(200, 38);
    cont.setInteractive(new Phaser.Geom.Rectangle(-100, -19, 200, 38),
      Phaser.Geom.Rectangle.Contains);
    cont.on('pointerdown', () => {
      if (AJ.Juice) AJ.Juice.irA(this, 'Titulo');
      else this.scene.start('Titulo');
    });

    // E3: acceso a créditos desde el final.
    if (AJ.CONFIG.creditos && AJ.Creditos) {
      const cr = this.add.text(W / 2, H * 0.91, 'Ver créditos', {
        fontFamily: 'Chivo', fontSize: '13px', color: '#3F3F74', fontStyle: 'bold',
        padding: { x: 12, y: 6 },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      cr.on('pointerover', () => cr.setColor('#AC3232'));
      cr.on('pointerout', () => cr.setColor('#3F3F74'));
      cr.on('pointerdown', () => { if (AJ.Sonido) { try { AJ.Sonido.click(); } catch (e) {} } AJ.Creditos.abrir(this); });
    }
  }
};
