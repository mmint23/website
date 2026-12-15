// ------------------------------------------------------------------
// Streudiagramm mit Gerade (Canvas): Punkte, deine Gerade, optimale Gerade, Abweichungen (Residuen), Beschriftung
// y₁, ŷ₁ …, Punkte ziehen (Datensatz „Manuell“), Antippen/Überfahren zeigt einen Punkt mit Namen und Koordinaten.
// Auf Canvas statt SVG, damit auch Dateien mit zehntausenden Punkten flüssig bleiben.
// ------------------------------------------------------------------
import { teilstriche, zahl } from './statistik.js';

const RAND = { oben: 16, rechts: 18, unten: 46, links: 62 };
const FARBE = {
  gitter: '#e3e8ee', achse: '#8a96a3', text: '#4a5866', punkt: '#1d2733', gerade: '#1d4f91',
  optimal: '#2e7d32', residuum: '#d84315', vorhersage: '#2e7d32', hervor: '#f9a825',
};
const tief = (s, i) => s + String(i).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');

export class Diagramm {
  /**
   * container: Element, in das die Zeichenfläche kommt. optionen: { verhaeltnis (Breite/Höhe), onZiehen(punkt, x, y),
   * raster (Einrasten beim Ziehen) }
   */
  constructor(container, optionen = {}) {
    this.opt = { verhaeltnis: 760 / 470, raster: 0.5, ...optionen };
    this.box = document.createElement('div');
    this.box.className = 'diagramm';
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('role', 'img');
    this.tip = document.createElement('div');
    this.tip.className = 'diagramm-tip';
    this.tip.hidden = true;
    this.box.append(this.canvas, this.tip);
    container.appendChild(this.box);
    this.ctx = this.canvas.getContext('2d');
    this.daten = { punkte: [], xName: 'x', yName: 'y' };
    this.anzeige = {};
    this.bereich = { x0: 0, x1: 1, y0: 0, y1: 1 };
    this.ziehen = null;
    this.markiert = null;
    new ResizeObserver(() => this.zeichne()).observe(this.box);
    this.zeigerEinrichten();
  }

  /** daten: { punkte, xName, yName, ziehbar }, bereich: { x0, x1, y0, y1 } */
  setze(daten, bereich) {
    this.daten = daten;
    if (!this.ziehen) this.bereich = bereich;   // beim Ziehen bleibt der Ausschnitt stehen
    this.canvas.style.touchAction = daten.ziehbar ? 'none' : 'manipulation';   // sonst darf die Seite scrollen
    this.canvas.setAttribute('aria-label', `Streudiagramm: ${daten.punkte.length} Punkte, x: ${daten.xName}, y: ${daten.yName}`);
    this.zeichne();
  }

  /** anzeige: { gerade: { m, t } | null, optimal: { m, t } | null, residuen, labels } */
  setzeAnzeige(anzeige) {
    this.anzeige = anzeige;
    this.zeichne();
  }

  // ---------- Umrechnung ----------
  get breite() { return this.canvas.width / this.dpr; }
  get hoehe() { return this.canvas.height / this.dpr; }
  px(x) { const b = this.bereich; return RAND.links + (x - b.x0) / (b.x1 - b.x0) * (this.breite - RAND.links - RAND.rechts); }
  py(y) { const b = this.bereich; return this.hoehe - RAND.unten - (y - b.y0) / (b.y1 - b.y0) * (this.hoehe - RAND.oben - RAND.unten); }
  wx(px) { const b = this.bereich; return b.x0 + (px - RAND.links) / (this.breite - RAND.links - RAND.rechts) * (b.x1 - b.x0); }
  wy(py) { const b = this.bereich; return b.y0 + (this.hoehe - RAND.unten - py) / (this.hoehe - RAND.oben - RAND.unten) * (b.y1 - b.y0); }

  // ---------- Zeichnen ----------
  zeichne() {
    const w = this.box.clientWidth;
    if (!w) return;
    const h = Math.round(w / this.opt.verhaeltnis);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.round(w * this.dpr) || this.canvas.height !== Math.round(h * this.dpr)) {
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.canvas.style.height = `${h}px`;
    }
    const c = this.ctx, b = this.bereich;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const L = RAND.links, R = w - RAND.rechts, O = RAND.oben, U = h - RAND.unten;

    // Gitter und Achsen
    const xs = teilstriche(b.x0, b.x1, Math.max(3, Math.round(w / 110)));
    const ys = teilstriche(b.y0, b.y1, Math.max(3, Math.round(h / 70)));
    c.lineWidth = 1;
    c.strokeStyle = FARBE.gitter;
    c.beginPath();
    for (const x of xs) { const X = Math.round(this.px(x)) + 0.5; c.moveTo(X, O); c.lineTo(X, U); }
    for (const y of ys) { const Y = Math.round(this.py(y)) + 0.5; c.moveTo(L, Y); c.lineTo(R, Y); }
    c.stroke();
    c.strokeStyle = FARBE.achse;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(L, O); c.lineTo(L, U); c.lineTo(R, U);
    // Nulllinien, wenn sie im Bild liegen
    if (b.x0 < 0 && b.x1 > 0) { c.moveTo(this.px(0), O); c.lineTo(this.px(0), U); }
    if (b.y0 < 0 && b.y1 > 0) { c.moveTo(L, this.py(0)); c.lineTo(R, this.py(0)); }
    c.stroke();
    c.fillStyle = FARBE.text;
    c.font = '12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'top';
    for (const x of xs) c.fillText(zahl(x, 4), this.px(x), U + 6);
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    for (const y of ys) c.fillText(zahl(y, 4), L - 6, this.py(y));
    c.font = '600 13px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'bottom';
    c.fillText(this.daten.xName, (L + R) / 2, h - 4);
    c.save();
    c.translate(14, (O + U) / 2);
    c.rotate(-Math.PI / 2);
    c.textBaseline = 'middle';
    c.fillText(this.daten.yName, 0, 0);
    c.restore();

    c.save();
    c.beginPath();
    c.rect(L, O, R - L, U - O);
    c.clip();
    const a = this.anzeige, punkte = this.daten.punkte;
    const wenige = punkte.length <= 60;

    // Abweichungen zur eigenen Gerade
    if (a.residuen && a.gerade) {
      c.strokeStyle = FARBE.residuum;
      c.lineWidth = wenige ? 2.5 : 1;
      c.globalAlpha = wenige ? 1 : 0.4;
      c.setLineDash(wenige ? [6, 4] : []);
      c.beginPath();
      for (const p of punkte) {
        c.moveTo(this.px(p.x), this.py(p.y));
        c.lineTo(this.px(p.x), this.py(a.gerade.m * p.x + a.gerade.t));
      }
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
    }
    // Geraden
    const linie = (g, farbe, breite, strich) => {
      c.strokeStyle = farbe;
      c.lineWidth = breite;
      c.setLineDash(strich);
      c.beginPath();
      c.moveTo(this.px(b.x0), this.py(g.m * b.x0 + g.t));
      c.lineTo(this.px(b.x1), this.py(g.m * b.x1 + g.t));
      c.stroke();
      c.setLineDash([]);
    };
    if (a.optimal) linie(a.optimal, FARBE.optimal, 3, [10, 7]);
    if (a.gerade) linie(a.gerade, FARBE.gerade, 3.5, []);

    // Punkte
    const r = punkte.length > 5000 ? 1.8 : punkte.length > 1000 ? 2.6 : punkte.length > 200 ? 3.5 : 6.5;
    c.fillStyle = FARBE.punkt;
    c.globalAlpha = punkte.length > 1000 ? 0.55 : 0.9;
    c.beginPath();
    for (const p of punkte) {
      const X = this.px(p.x), Y = this.py(p.y);
      c.moveTo(X + r, Y);
      c.arc(X, Y, r, 0, Math.PI * 2);
    }
    c.fill();
    c.globalAlpha = 1;
    if (this.daten.ziehbar) {
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.stroke();
    }

    // Beschriftung yᵢ und ŷᵢ (Lossfunktion)
    if (a.labels && a.gerade && wenige) {
      c.font = '600 13px system-ui, sans-serif';
      c.textBaseline = 'bottom';
      punkte.forEach((p, i) => {
        const X = this.px(p.x), Y = this.py(p.y), Yd = this.py(a.gerade.m * p.x + a.gerade.t);
        c.fillStyle = FARBE.punkt;
        c.textAlign = 'left';
        c.fillText(tief('y', i + 1), X + 9, Y - 6);
        c.strokeStyle = FARBE.vorhersage;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(X, Yd, 5, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = FARBE.vorhersage;
        c.textAlign = 'right';
        c.fillText(tief('ŷ', i + 1), X - 9, Yd - 4);
      });
    }

    // markierter Punkt (Antippen/Überfahren)
    if (this.markiert) {
      const p = this.markiert;
      c.strokeStyle = FARBE.hervor;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(this.px(p.x), this.py(p.y), r + 4, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }

  // ---------- Zeiger: Punkte ziehen, Punkte zeigen ----------
  naechster(e, maxAbstand = 22) {
    const rect = this.canvas.getBoundingClientRect();
    const X = e.clientX - rect.left, Y = e.clientY - rect.top;
    let bester = null, d2 = maxAbstand * maxAbstand;
    for (const p of this.daten.punkte) {
      const dx = this.px(p.x) - X, dy = this.py(p.y) - Y;
      const d = dx * dx + dy * dy;
      if (d < d2) { d2 = d; bester = p; }
    }
    return { punkt: bester, X, Y };
  }

  zeigeTip(p) {
    if (this.markiert === p) return;
    this.markiert = p;
    if (!p) {
      this.tip.hidden = true;
    } else {
      this.tip.hidden = false;
      const name = p.name ? `<strong>${p.name.replace(/[<&]/g, z => (z === '<' ? '&lt;' : '&amp;'))}</strong><br>` : '';
      this.tip.innerHTML = `${name}${this.daten.xName}: ${zahl(p.x, 4)}<br>${this.daten.yName}: ${zahl(p.y, 4)}`;
      const X = this.px(p.x), Y = this.py(p.y);
      this.tip.style.left = `${Math.min(X + 12, this.breite - 190)}px`;
      this.tip.style.top = `${Math.max(Y - 70, 4)}px`;
    }
    this.zeichne();
  }

  zeigerEinrichten() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', e => {
      const { punkt } = this.naechster(e, e.pointerType === 'mouse' ? 14 : 24);
      if (this.daten.ziehbar && punkt) {
        this.ziehen = { punkt, id: e.pointerId };
        cv.setPointerCapture(e.pointerId);
        this.zeigeTip(null);
        e.preventDefault();
        return;
      }
      this.zeigeTip(punkt);   // Antippen: Punkt zeigen (nochmal daneben tippen: weg)
    });
    cv.addEventListener('pointermove', e => {
      if (this.ziehen && e.pointerId === this.ziehen.id) {
        const rect = cv.getBoundingClientRect();
        const b = this.bereich, r = this.opt.raster;
        const x = Math.min(b.x1, Math.max(b.x0, this.wx(e.clientX - rect.left)));
        const y = Math.min(b.y1, Math.max(b.y0, this.wy(e.clientY - rect.top)));
        this.opt.onZiehen?.(this.ziehen.punkt, Math.round(x / r) * r, Math.round(y / r) * r);
        return;
      }
      if (e.pointerType === 'mouse') {
        const { punkt } = this.naechster(e, 12);
        cv.style.cursor = punkt && this.daten.ziehbar ? 'grab' : '';
        this.zeigeTip(punkt);
      }
    });
    const ende = e => {
      if (this.ziehen && e.pointerId === this.ziehen.id) {
        this.ziehen = null;
        this.opt.onZiehenEnde?.();
      }
    };
    cv.addEventListener('pointerup', ende);
    cv.addEventListener('pointercancel', ende);
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !this.ziehen) this.zeigeTip(null); });
  }
}
