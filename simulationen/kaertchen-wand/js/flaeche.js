// ------------------------------------------------------------------
// Die Wand auf dem Bildschirm: Kärtchen und Verbindungslinien auf einer unendlichen Fläche.
// - Verschieben: Das Kärtchen folgt dem Finger sofort (ohne auf den Server zu warten); an die anderen geht die
//   Position höchstens alle 40 ms. Kommt eine Position von einem anderen Gerät, gleitet das Kärtchen weich dorthin.
// - Fläche: ein Finger bzw. Maus auf freiem Platz verschiebt die Ansicht, zwei Finger zoomen, Mausrad zoomt.
// - Antippen eines Kärtchens wählt es aus (Knöpfe erscheinen); im Verbinden-Modus verbinden zwei Taps zwei Kärtchen.
// Die Fläche kennt kein Netz – was passieren soll, entscheidet main.js über die Rückrufe in `aktionen`.
// ------------------------------------------------------------------

const TIPP_PX = 8, TIPP_MS = 350, SENDE_ABSTAND = 40;
const html = s => String(s).replace(/[<&"]/g, z => ({ '<': '&lt;', '&': '&amp;', '"': '&quot;' }[z]));

export class Flaeche {
  /**
   * aktionen: { darfBewegen(karte), darfVerbinden(), greifen(karte), bewegen(karte, x, y), loslassen(karte, x, y),
   *             knoepfe(karte) → [{ text, titel, aktion, art }], verbinden(a, b), linieWeg(linie), ausgewaehlt(karte) }
   */
  constructor(box, aktionen) {
    this.box = box;
    this.aktionen = aktionen;
    this.welt = document.createElement('div');
    this.welt.className = 'welt';
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.classList.add('linien');
    this.welt.appendChild(this.svg);
    box.appendChild(this.welt);
    this.karten = new Map();   // id → { daten, el, x, y (angezeigt), zx, zy (Ziel), entwurf, fremdBewegt }
    this.linien = new Map();   // id → { daten, el, treffer }
    this.sicht = { x: box.clientWidth / 2, y: box.clientHeight / 2, s: 1 };
    this.auswahl = null;
    this.verbindenAn = false;
    this.verbindenStart = null;
    this.zeiger = new Map();
    this.geste = null;
    this.zug = null;
    this.zeigerEinrichten();
    this.schleife();
    this.anwendenSicht();
  }

  // ---------- Kärtchen ----------
  setzeKarte(daten, { entwurf = false } = {}) {
    let k = this.karten.get(daten.id);
    if (!k) {
      const el = document.createElement('div');
      el.className = 'karte';
      el.dataset.id = daten.id;
      el.innerHTML = '<div class="karte-text"></div><div class="karte-name"></div><div class="karte-knoepfe"></div>';
      this.welt.appendChild(el);
      k = { daten, el, x: daten.x, y: daten.y, zx: daten.x, zy: daten.y };
      this.karten.set(daten.id, k);
    }
    // gerade selbst gezogen: Position vom Server nicht übernehmen (sie ist älter als die unter dem Finger)
    const selbst = this.zug?.karte === k;
    k.daten = { ...daten, x: selbst ? k.daten.x : daten.x, y: selbst ? k.daten.y : daten.y };
    if (!selbst) { k.zx = daten.x; k.zy = daten.y; }
    if (k.entwurf && !entwurf) { k.x = k.zx; k.y = k.zy; }   // Entwurf wurde freigegeben: an Ort und Stelle bleiben
    k.entwurf = entwurf;
    k.el.className = `karte farbe-${daten.farbe}${entwurf ? ' entwurf' : ''}${this.auswahl === k ? ' ausgewaehlt' : ''}`;
    k.el.querySelector('.karte-text').textContent = daten.text;
    const name = k.el.querySelector('.karte-name');
    name.textContent = entwurf ? 'nur für dich sichtbar' : daten.name ?? '';
    name.hidden = !name.textContent;
    this.knoepfe(k);
    this.setzePos(k);
    return k;
  }

  entferneKarte(id) {
    const k = this.karten.get(id);
    if (!k) return;
    if (this.zug?.karte === k) this.zug = null;
    if (this.auswahl === k) this.waehle(null);
    k.el.remove();
    this.karten.delete(id);
    for (const [lid, l] of this.linien) if (l.daten.von === id || l.daten.nach === id) this.entferneLinie(lid);
  }

  leeren({ entwuerfeBehalten = true } = {}) {
    for (const [id, k] of this.karten) if (!(entwuerfeBehalten && k.entwurf)) this.entferneKarte(id);
    for (const id of [...this.linien.keys()]) this.entferneLinie(id);
  }

  /** Position von einem anderen Gerät: weich hingleiten */
  zielPos(id, x, y, ende) {
    const k = this.karten.get(id);
    if (!k || this.zug?.karte === k) return;
    k.zx = x; k.zy = y;
    k.daten.x = x; k.daten.y = y;
    k.fremdBewegt = !ende;
    k.el.classList.toggle('fremd-bewegt', !ende);
  }
  /** Sofort an eine Position (Ablehnung durch den Server) */
  springe(id, x, y) {
    const k = this.karten.get(id);
    if (!k) return;
    if (this.zug?.karte === k) this.zug = null;
    Object.assign(k, { x, y, zx: x, zy: y });
    k.daten.x = x; k.daten.y = y;
    k.el.classList.remove('wird-gezogen');
    this.setzePos(k);
  }
  fremdGesperrt(id, an) {
    const k = this.karten.get(id);
    if (k) { k.fremdBewegt = an; k.el.classList.toggle('fremd-bewegt', an); }
  }

  setzePos(k) {
    k.el.style.transform = `translate3d(${k.x}px, ${k.y}px, 0) translate(-50%, -50%)`;
  }

  knoepfe(k) {
    const box = k.el.querySelector('.karte-knoepfe');
    const liste = this.auswahl === k || k.entwurf ? this.aktionen.knoepfe(k) : [];
    box.innerHTML = liste.map((b, i) => `<button type="button" data-k="${i}" class="${b.art ?? ''}" title="${html(b.titel ?? b.text)}">${html(b.text)}</button>`).join('');
    box.hidden = !liste.length;
    box.querySelectorAll('button').forEach(b => {
      b.addEventListener('pointerdown', e => e.stopPropagation());
      b.addEventListener('click', e => { e.stopPropagation(); liste[+b.dataset.k].aktion(); });
    });
  }

  waehle(k) {
    const vorher = this.auswahl;
    this.auswahl = k;
    if (vorher && this.karten.has(vorher.daten.id)) { vorher.el.classList.remove('ausgewaehlt'); this.knoepfe(vorher); }
    if (k) { k.el.classList.add('ausgewaehlt'); this.knoepfe(k); }
    this.aktionen.ausgewaehlt?.(k);
  }

  // ---------- Linien ----------
  setzeLinie(daten) {
    if (this.linien.has(daten.id)) return;
    const ns = 'http://www.w3.org/2000/svg';
    const treffer = document.createElementNS(ns, 'line');
    treffer.classList.add('linie-treffer');
    const el = document.createElementNS(ns, 'line');
    el.classList.add('linie');
    this.svg.append(el, treffer);
    const l = { daten, el, treffer };
    treffer.addEventListener('pointerdown', e => e.stopPropagation());
    treffer.addEventListener('click', () => {
      if (!this.aktionen.darfVerbinden()) return;
      if (confirm('Diese Verbindung entfernen?')) this.aktionen.linieWeg(daten);
    });
    this.linien.set(daten.id, l);
  }
  entferneLinie(id) {
    const l = this.linien.get(id);
    if (!l) return;
    l.el.remove(); l.treffer.remove();
    this.linien.delete(id);
  }
  zeichneLinien() {
    for (const l of this.linien.values()) {
      const a = this.karten.get(l.daten.von), b = this.karten.get(l.daten.nach);
      if (!a || !b) continue;
      for (const el of [l.el, l.treffer]) {
        el.setAttribute('x1', a.x); el.setAttribute('y1', a.y);
        el.setAttribute('x2', b.x); el.setAttribute('y2', b.y);
      }
    }
  }

  // ---------- Verbinden ----------
  setzeVerbinden(an) {
    this.verbindenAn = an;
    this.box.classList.toggle('verbinden', an);
    this.verbindenStart?.el.classList.remove('verbinden-start');
    this.verbindenStart = null;
  }

  // ---------- Ansicht ----------
  anwendenSicht() {
    const { x, y, s } = this.sicht;
    this.welt.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    this.box.style.setProperty('--zoom', s);
  }
  zuWelt(cx, cy) {
    const r = this.box.getBoundingClientRect();
    return { x: (cx - r.left - this.sicht.x) / this.sicht.s, y: (cy - r.top - this.sicht.y) / this.sicht.s };
  }
  /** Mitte der Ansicht in Weltkoordinaten (dort erscheinen neue Kärtchen) */
  mitte() {
    return { x: (this.box.clientWidth / 2 - this.sicht.x) / this.sicht.s, y: (this.box.clientHeight / 2 - this.sicht.y) / this.sicht.s };
  }
  zoome(faktor, cx, cy) {
    const r = this.box.getBoundingClientRect();
    const px = (cx ?? r.left + r.width / 2) - r.left, py = (cy ?? r.top + r.height / 2) - r.top;
    const s = Math.min(3, Math.max(0.15, this.sicht.s * faktor));
    const f = s / this.sicht.s;
    this.sicht = { x: px - (px - this.sicht.x) * f, y: py - (py - this.sicht.y) * f, s };
    this.anwendenSicht();
  }
  /** Freier Platz für ein neues Kärtchen nahe der Mitte der Ansicht (in einer Spirale nach außen gesucht) */
  freierPlatz(breite = 200, hoehe = 100) {
    const m = this.mitte();
    const belegt = [...this.karten.values()].map(k => ({ x: k.x, y: k.y, w: k.el.offsetWidth / 2 + breite / 2 + 12, h: k.el.offsetHeight / 2 + hoehe / 2 + 12 }));
    const frei = (x, y) => belegt.every(b => Math.abs(b.x - x) > b.w || Math.abs(b.y - y) > b.h);
    for (let i = 0; i < 400; i++) {
      const winkel = i * 0.7, r = i * 9;
      const x = m.x + Math.cos(winkel) * r, y = m.y + Math.sin(winkel) * r * 0.7;
      if (frei(x, y)) return { x: Math.round(x), y: Math.round(y) };
    }
    return { x: Math.round(m.x), y: Math.round(m.y) };
  }

  /** Alle Kärtchen ins Bild */
  allesZeigen() {
    const liste = [...this.karten.values()];
    const w = this.box.clientWidth, h = this.box.clientHeight;
    if (!liste.length) { this.sicht = { x: w / 2, y: h / 2, s: 1 }; return this.anwendenSicht(); }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const k of liste) {
      const bw = k.el.offsetWidth / 2, bh = k.el.offsetHeight / 2;
      x0 = Math.min(x0, k.x - bw); x1 = Math.max(x1, k.x + bw);
      y0 = Math.min(y0, k.y - bh); y1 = Math.max(y1, k.y + bh);
    }
    const s = Math.min(1.5, Math.max(0.15, Math.min((w - 60) / (x1 - x0), (h - 60) / (y1 - y0))));
    this.sicht = { s, x: w / 2 - ((x0 + x1) / 2) * s, y: h / 2 - ((y0 + y1) / 2) * s };
    this.anwendenSicht();
  }

  // ---------- Zeiger ----------
  zeigerEinrichten() {
    const box = this.box;
    box.addEventListener('wheel', e => {
      e.preventDefault();
      if (e.ctrlKey || !e.deltaX) this.zoome(Math.exp(-(e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
      else { this.sicht.x -= e.deltaX; this.sicht.y -= e.deltaY; this.anwendenSicht(); }
    }, { passive: false });

    box.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      const kEl = e.target.closest('.karte');
      const k = kEl && this.karten.get(kEl.dataset.id);
      // Kärtchen anfassen (nur mit dem ersten Finger, nicht während einer Zwei-Finger-Geste)
      if (k && !this.zeiger.size && !this.zug) {
        e.preventDefault();
        const w = this.zuWelt(e.clientX, e.clientY);
        const darf = !this.verbindenAn && this.aktionen.darfBewegen(k);
        this.zug = { karte: k, id: e.pointerId, dx: k.x - w.x, dy: k.y - w.y, sx: e.clientX, sy: e.clientY, t: performance.now(), bewegt: false, darf, gesendet: 0 };
        box.setPointerCapture(e.pointerId);
        return;
      }
      // Fläche: verschieben bzw. zoomen
      box.setPointerCapture(e.pointerId);
      this.zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.neueGeste();
      this.geste.tipp = this.zeiger.size === 1 ? { sx: e.clientX, sy: e.clientY, t: performance.now() } : null;
    });

    box.addEventListener('pointermove', e => {
      const z = this.zug;
      if (z && e.pointerId === z.id) {
        const weit = Math.hypot(e.clientX - z.sx, e.clientY - z.sy) > TIPP_PX;
        if (!z.bewegt && weit && z.darf) {
          z.bewegt = true;
          z.karte.el.classList.add('wird-gezogen');
          this.welt.appendChild(z.karte.el);   // nach oben
          this.aktionen.greifen(z.karte);
        }
        if (!z.bewegt) return;
        const w = this.zuWelt(e.clientX, e.clientY);
        const k = z.karte;
        k.x = k.zx = w.x + z.dx; k.y = k.zy = w.y + z.dy;
        k.daten.x = k.x; k.daten.y = k.y;
        this.setzePos(k);
        const jetzt = performance.now();
        if (jetzt - z.gesendet >= SENDE_ABSTAND) { z.gesendet = jetzt; this.aktionen.bewegen(k, k.x, k.y); }
        return;
      }
      if (!this.zeiger.has(e.pointerId)) return;
      this.zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const g = this.geste, p = [...this.zeiger.values()];
      if (!g) return;
      if (g.tipp && Math.hypot(e.clientX - g.tipp.sx, e.clientY - g.tipp.sy) > TIPP_PX) g.tipp = null;
      const mitte = p.length >= 2 ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 } : p[0];
      const faktor = p.length >= 2 && g.abstand ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / g.abstand : 1;
      const s = Math.min(3, Math.max(0.15, g.sicht.s * faktor));
      const r = this.box.getBoundingClientRect();
      const wx = (g.mitte.x - r.left - g.sicht.x) / g.sicht.s, wy = (g.mitte.y - r.top - g.sicht.y) / g.sicht.s;
      this.sicht = { s, x: mitte.x - r.left - wx * s, y: mitte.y - r.top - wy * s };
      this.anwendenSicht();
    });

    const ende = e => {
      const z = this.zug;
      if (z && e.pointerId === z.id) {
        this.zug = null;
        const k = z.karte;
        if (z.bewegt) {
          k.el.classList.remove('wird-gezogen');
          this.aktionen.loslassen(k, k.x, k.y);
        } else if (e.type === 'pointerup' && performance.now() - z.t < TIPP_MS * 3) {
          this.tippeKarte(k, z.darf);
        }
        return;
      }
      if (!this.zeiger.has(e.pointerId)) return;
      const tipp = this.geste?.tipp;
      this.zeiger.delete(e.pointerId);
      this.neueGeste();
      // Tipp auf freie Fläche: Auswahl aufheben
      if (tipp && e.type === 'pointerup' && performance.now() - tipp.t < TIPP_MS) {
        this.waehle(null);
        if (this.verbindenStart) { this.verbindenStart.el.classList.remove('verbinden-start'); this.verbindenStart = null; }
      }
    };
    box.addEventListener('pointerup', ende);
    box.addEventListener('pointercancel', ende);
  }

  neueGeste() {
    const p = [...this.zeiger.values()];
    if (!p.length) { this.geste = null; return; }
    const zwei = p.length >= 2;
    this.geste = {
      sicht: { ...this.sicht },
      mitte: zwei ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 } : p[0],
      abstand: zwei ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0,
      tipp: null,
    };
  }

  tippeKarte(k, darfBewegen) {
    if (this.verbindenAn) {
      if (k.entwurf) return;
      if (!this.verbindenStart) { this.verbindenStart = k; k.el.classList.add('verbinden-start'); return; }
      if (this.verbindenStart !== k) this.aktionen.verbinden(this.verbindenStart, k);
      this.verbindenStart.el.classList.remove('verbinden-start');
      this.verbindenStart = null;
      return;
    }
    this.waehle(this.auswahl === k ? null : k);
    if (!darfBewegen && !this.aktionen.knoepfe(k).length) this.aktionen.hinweis?.('Dieses Kärtchen kannst du nicht verschieben.');
  }

  // ---------- Bildschleife: weiches Gleiten fremd bewegter Kärtchen, Linien nachziehen ----------
  schleife() {
    const schritt = () => {
      for (const k of this.karten.values()) {
        if (this.zug?.karte === k) continue;
        const dx = k.zx - k.x, dy = k.zy - k.y;
        if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) {
          if (dx || dy) { k.x = k.zx; k.y = k.zy; this.setzePos(k); }
          continue;
        }
        k.x += dx * 0.35; k.y += dy * 0.35;
        this.setzePos(k);
      }
      this.zeichneLinien();
      requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }
}
