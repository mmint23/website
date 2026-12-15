// ------------------------------------------------------------------
// Lektion 4: Newtonverfahren. Funktion eingeben (oder Beispiel wählen), Startwert x₀, dann Schritt für Schritt:
// Punkt P auf dem Graphen → Tangente → Nullstelle der Tangente → neuer Startwert. Mit Ablauf von selbst, Benennung
// der Schritte, Rechnung, Tabelle und Herleitung der Iterationsformel. Zoomen: Mausrad, zwei Finger, Knöpfe.
// ------------------------------------------------------------------
import { baueFunktion, newtonSchritte } from './funktion.js';
import { teilstriche, zahl, leseEingabe } from './statistik.js';
import { mitFormeln, formel } from './mathe.js';
import { AUFGABEN } from './texte.js';

const BEISPIELE = [
  ['x³ − x − 2', 'x^3 - x - 2', 2], ['x³ − 2x + 2', 'x^3 - 2x + 2', 1], ['cos(x) − x', 'cos(x) - x', 1],
  ['x² − 2', 'x^2 - 2', 2], ['sin(x)', 'sin(x)', 1], ['eˣ − 3', 'e^x - 3', 1], ['3 ln(x) − 5', '3ln(x) - 5', 0.2],
  ['5x · e⁻ˣ', '5x·e^(-x)', 2], ['⅓x³ − x² − ⅓', '1/3x^3 - x^2 - 1/3', 3],
];
const SCHRITTE = ['Tangente im Punkt P anlegen', 'Nullstelle der Tangente bestimmen', 'Nullstelle als neuen Startwert verwenden'];
const START = { x0: -6, x1: 6, y0: -8, y1: 8 };
const FARBE = { graph: '#1d4f91', punkt: '#e65100', tangente: '#e65100', neu: '#2e7d32', alt: '#b0bec5', gitter: '#e3e8ee', achse: '#8a96a3', text: '#4a5866' };
const tief = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');

const HERLEITUNG = [
  ['1. Schritt: Startwert wählen und Punkt P bestimmen',
    'Wähle einen Startwert $x_0$ auf der x-Achse und damit einen Punkt $P\\,(x_0 \\mid f(x_0))$ auf dem Graphen $G_f$.'],
  ['2. Schritt: Tangentengleichung durch diesen Punkt bestimmen',
    '$$T\\colon y = mx + t \\qquad m = f\'(x_0)$$ Punkt P liegt auf der Tangente, daher: $$\\begin{aligned} f(x_0) &= f\'(x_0)\\cdot x_0 + t \\\\ t &= f(x_0) - f\'(x_0)\\cdot x_0 \\end{aligned}$$ Die Tangentengleichung ist: $$\\begin{aligned} T\\colon y &= f\'(x_0)\\cdot x + f(x_0) - f\'(x_0)\\cdot x_0 \\\\ &= f\'(x_0)\\cdot(x - x_0) + f(x_0) \\end{aligned}$$'],
  ['3. Schritt: Schnittpunkt der Tangente mit der x-Achse bestimmen',
    'Setze $y = 0$: $$\\begin{aligned} 0 &= f\'(x_0)\\cdot(x - x_0) + f(x_0) \\\\ -f(x_0) &= f\'(x_0)\\cdot(x - x_0) \\\\ -\\frac{f(x_0)}{f\'(x_0)} &= x - x_0 \\\\ x &= x_0 - \\frac{f(x_0)}{f\'(x_0)} \\end{aligned}$$'],
  ['4. Schritt: Wiederholen', 'Wiederhole die Schritte mit dem nächsten Wert $x_1$, bis sich die Ergebnisse kaum noch ändern.'],
];

export function baueNewton(seite) {
  seite.innerHTML = `
    <h2 class="seiten-titel">Newtonverfahren</h2>
    <details class="aufgaben karte" open><summary>Lernaufgaben</summary><div class="aufgaben-text">${mitFormeln(AUFGABEN.newton)}</div></details>
    <div class="arbeitsflaeche newton">
      <div class="karte">
        <div class="newton-flaeche">
          <canvas aria-label="Graph der Funktion mit Tangenten des Newtonverfahrens"></canvas>
          <div class="ecke-links" hidden></div>
          <div class="ecke-rechts">
            <button type="button" class="zoom-aus" aria-label="Herauszoomen">−</button>
            <button type="button" class="zoom-ein" aria-label="Hineinzoomen">+</button>
            <button type="button" class="ansicht">Ansicht zurücksetzen</button>
          </div>
        </div>
        <p class="klein">Ziehen: verschieben · Mausrad oder zwei Finger: zoomen</p>
        <div class="tabelle-box" hidden></div>
      </div>
      <aside class="karte steuerung">
        <label class="feld">Funktion f(x) <input class="term" type="text" spellcheck="false" autocomplete="off" /></label>
        <p class="fehler" hidden></p>
        <div class="chips"></div>
        <label class="feld">1. Schritt: Startwert x₀ <input class="start" type="text" inputmode="decimal" /></label>
        <button type="button" class="neu">↺ Startwert verwenden / Zurücksetzen</button>
        <button type="button" class="knopf-haupt schritt">Nächster Schritt</button>
        <button type="button" class="ablauf">▶ Ablauf starten</button>
        <div class="schalter-platz"></div>
      </aside>
    </div>
    <div class="herleitung karte" hidden>
      <h3>Herleitung der Iterationsformel des Newtonverfahrens</h3>
      <div class="akkordeon"></div>
      <div class="merke"><strong>Iterationsformel des Newtonverfahrens:</strong>${formel("x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}", true)}</div>
    </div>`;
  const $ = s => seite.querySelector(s);
  const canvas = $('canvas'), ctx = canvas.getContext('2d');
  const z = {
    term: 'x^3 - x - 2', f: baueFunktion('x^3 - x - 2'), x0: 2, schritte: [], n: 0, teil: 0,
    sicht: { ...START }, ablauf: null, benennen: false, rechnung: false,
  };

  // ---------- Bedienelemente ----------
  $('.term').value = z.term;
  $('.start').value = zahl(z.x0, 4);
  for (const [text, term, x0] of BEISPIELE) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = text;
    b.addEventListener('click', () => { $('.term').value = term; $('.start').value = zahl(x0, 4); setzeTerm(term); neu(); });
    $('.chips').appendChild(b);
  }
  $('.term').addEventListener('input', e => setzeTerm(e.target.value));
  $('.start').addEventListener('keydown', e => { if (e.key === 'Enter') neu(); });
  $('.neu').addEventListener('click', neu);
  $('.schritt').addEventListener('click', weiter);
  $('.ablauf').addEventListener('click', () => (z.ablauf ? stopp() : starte()));
  const schalterKnopf = (text, onWechsel) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'schalter';
    b.textContent = text;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => { const an = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(an)); onWechsel(an); });
    $('.schalter-platz').appendChild(b);
  };
  schalterKnopf('Schritte benennen', an => { z.benennen = an; knoepfe(); });
  schalterKnopf('Rechnung anzeigen', an => { z.rechnung = an; zeichne(); });
  schalterKnopf('Herleitung der Iterationsformel', an => { $('.herleitung').hidden = !an; });
  $('.akkordeon').innerHTML = HERLEITUNG.map(([titel, text]) =>
    `<details><summary>${titel}</summary><div>${mitFormeln(text)}</div></details>`).join('');
  $('.zoom-ein').addEventListener('click', () => zoome(0.8));
  $('.zoom-aus').addEventListener('click', () => zoome(1.25));
  $('.ansicht').addEventListener('click', () => { z.sicht = { ...START }; zeichne(); });

  function setzeTerm(term) {
    try {
      z.f = baueFunktion(term);
      z.term = term;
      $('.fehler').hidden = true;
      $('.term').classList.remove('ungueltig');
    } catch (err) {
      $('.fehler').textContent = err.message;
      $('.fehler').hidden = false;
      $('.term').classList.add('ungueltig');
    }
    z.schritte = []; z.n = 0; z.teil = 0;
    stopp();
    zeichne(); knoepfe(); tabelle();
  }

  function neu() {
    const x0 = leseEingabe($('.start').value);
    if (!Number.isFinite(x0)) { $('.start').classList.add('ungueltig'); return; }
    $('.start').classList.remove('ungueltig');
    z.x0 = x0;
    z.schritte = newtonSchritte(z.f, x0);
    z.n = 0; z.teil = 0;
    stopp();
    zeichne(); knoepfe(); tabelle();
  }

  const fertig = () => z.schritte.length > 0 && z.n >= z.schritte.length - 1 && z.teil === 3;
  function weiter() {
    if (!z.schritte.length || fertig()) return;
    if (z.teil < 3) z.teil++;
    else { z.n++; z.teil = 0; }
    if (fertig()) stopp();
    zeichne(); knoepfe(); tabelle();
  }
  function starte() {
    if (!z.schritte.length) neu();
    if (!z.schritte.length || fertig()) return;
    z.ablauf = setInterval(weiter, 900);
    knoepfe();
  }
  function stopp() { clearInterval(z.ablauf); z.ablauf = null; knoepfe(); }

  function knoepfe() {
    const s = $('.schritt');
    s.disabled = !z.schritte.length || fertig();
    s.textContent = fertig() ? 'Fertig ✓'
      : !z.schritte.length ? 'Nächster Schritt (erst Startwert verwenden)'
        : z.benennen ? (z.teil < 3 ? SCHRITTE[z.teil] : 'Nächster Durchgang →') : 'Nächster Schritt';
    const a = $('.ablauf');
    a.textContent = z.ablauf ? '⏸ Anhalten' : '▶ Ablauf starten';
    a.classList.toggle('aktiv', !!z.ablauf);
    const ecke = $('.ecke-links');
    ecke.hidden = !z.schritte.length;
    ecke.textContent = `Durchgang ${z.n + 1} von ${z.schritte.length}`;
  }

  function tabelle() {
    const box = $('.tabelle-box');
    box.hidden = !z.schritte.length;
    if (!z.schritte.length) return;
    const letzter = z.schritte[z.schritte.length - 1];
    box.innerHTML = `<table class="iterationen"><thead><tr><th>n</th><th>xₙ</th><th>f(xₙ)</th><th>xₙ₊₁</th></tr></thead><tbody>
      ${z.schritte.map((s, i) => `<tr class="${i === z.n ? 'aktiv' : i < z.n ? 'erledigt' : ''}"><td>${i}</td><td>${zahl(s.x, 6)}</td><td>${zahl(s.fx, 6)}</td>
        <td>${i < z.n || (i === z.n && z.teil >= 2) ? zahl(s.xNeu, 6) : ''}</td></tr>`).join('')}</tbody></table>
      ${fertig() ? `<p class="erfolg">✓ Nullstelle bei x ≈ ${zahl(letzter.xNeu, 8)}</p>` : ''}`;
  }

  // ---------- Zeichnen ----------
  function groesse() {
    const w = canvas.parentElement.clientWidth;
    const h = Math.round(w * 0.68);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = `${h}px`;
    }
    return { w, h, dpr };
  }
  const px = (x, w) => (x - z.sicht.x0) / (z.sicht.x1 - z.sicht.x0) * w;
  const py = (y, h) => h - (y - z.sicht.y0) / (z.sicht.y1 - z.sicht.y0) * h;

  function zeichne() {
    const { w, h, dpr } = groesse();
    if (!w) return;
    const c = ctx, v = z.sicht;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const X = x => px(x, w), Y = y => py(y, h);
    const xs = teilstriche(v.x0, v.x1, 10), ys = teilstriche(v.y0, v.y1, 8);
    c.strokeStyle = FARBE.gitter;
    c.lineWidth = 1;
    c.beginPath();
    for (const x of xs) { c.moveTo(X(x), 0); c.lineTo(X(x), h); }
    for (const y of ys) { c.moveTo(0, Y(y)); c.lineTo(w, Y(y)); }
    c.stroke();
    const ax = Math.min(w - 1, Math.max(0, X(0))), ay = Math.min(h - 1, Math.max(0, Y(0)));
    c.strokeStyle = FARBE.achse;
    c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(ax, 0); c.lineTo(ax, h); c.moveTo(0, ay); c.lineTo(w, ay); c.stroke();
    c.fillStyle = FARBE.text;
    c.font = '11px system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'top';
    for (const x of xs) if (Math.abs(x) > 1e-12) c.fillText(zahl(x, 4), X(x), Math.min(h - 14, ay + 4));
    c.textAlign = 'right'; c.textBaseline = 'middle';
    for (const y of ys) if (Math.abs(y) > 1e-12) c.fillText(zahl(y, 4), Math.max(30, ax - 4), Y(y));

    // Graph
    c.strokeStyle = FARBE.graph;
    c.lineWidth = 2.5;
    c.beginPath();
    let an = false;
    const n = Math.round(w * 2);
    for (let i = 0; i <= n; i++) {
      const x = v.x0 + (i / n) * (v.x1 - v.x0);
      const y = z.f(x);
      const yy = Y(y);
      if (!Number.isFinite(y) || Math.abs(yy) > h * 20) { an = false; continue; }
      if (an) c.lineTo(X(x), yy); else { c.moveTo(X(x), yy); an = true; }
    }
    c.stroke();
    if (!z.schritte.length) return;

    const tangente = (s, farbe, breite) => {
      const weit = (v.x1 - v.x0) * 2;
      c.strokeStyle = farbe; c.lineWidth = breite;
      c.beginPath();
      c.moveTo(X(s.x - weit), Y(s.fx + s.fs * -weit));
      c.lineTo(X(s.x + weit), Y(s.fx + s.fs * weit));
      c.stroke();
    };
    const senkrecht = (x, y, farbe, strich = []) => {
      c.strokeStyle = farbe; c.lineWidth = 1.5; c.setLineDash(strich);
      c.beginPath(); c.moveTo(X(x), Y(0)); c.lineTo(X(x), Y(y)); c.stroke();
      c.setLineDash([]);
    };
    const punkt = (x, y, farbe, text) => {
      c.fillStyle = farbe;
      c.beginPath(); c.arc(X(x), Y(y), 6.5, 0, Math.PI * 2); c.fill();
      c.font = '600 14px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
      c.fillText(text, X(x), Y(y) - 10);
    };
    // frühere Durchgänge blass
    for (let i = 0; i < z.n; i++) {
      tangente(z.schritte[i], FARBE.alt, 1.2);
      senkrecht(z.schritte[i].xNeu, z.f(z.schritte[i].xNeu), FARBE.alt);
    }
    const s = z.schritte[z.n];
    if (z.teil === 0) punkt(s.x, s.fx, FARBE.punkt, `P${tief(z.n)}`);
    if (z.teil >= 1) { tangente(s, FARBE.tangente, 2.2); punkt(s.x, s.fx, FARBE.punkt, `P${tief(z.n)}`); }
    if (z.teil >= 2) { senkrecht(s.xNeu, 0, FARBE.neu, [5, 5]); punkt(s.xNeu, 0, FARBE.neu, `x${tief(z.n + 1)}`); }
    if (z.teil >= 3) {
      const yNeu = z.f(s.xNeu);
      if (Number.isFinite(yNeu)) {
        senkrecht(s.xNeu, yNeu, FARBE.neu);
        c.fillStyle = FARBE.neu; c.font = '600 13px system-ui, sans-serif'; c.textAlign = 'left';
        c.fillText(`f(x${tief(z.n + 1)})`, X(s.xNeu) + 8, Y(yNeu) + (yNeu >= 0 ? -6 : 16));
      }
    }
    if (z.rechnung && z.teil >= 2) {
      const zeilen = [
        `x${tief(z.n + 1)} = x${tief(z.n)} − f(x${tief(z.n)}) / f′(x${tief(z.n)})`,
        `x${tief(z.n + 1)} = ${zahl(s.x, 4)} − (${zahl(s.fx, 4)}) / (${zahl(s.fs, 4)})`,
        `x${tief(z.n + 1)} ≈ ${zahl(s.xNeu, 6)}`,
      ];
      c.font = '13px system-ui, sans-serif';
      const bw = Math.min(w - 24, Math.max(...zeilen.map(t => c.measureText(t).width)) + 28);
      c.fillStyle = 'rgba(255,255,255,0.94)'; c.strokeStyle = FARBE.graph; c.lineWidth = 1;
      c.beginPath(); c.roundRect(12, 40, bw, 78, 8); c.fill(); c.stroke();
      c.fillStyle = '#1d2733'; c.textAlign = 'left'; c.textBaseline = 'middle';
      zeilen.forEach((t, i) => c.fillText(t, 26, 60 + i * 20));
    }
  }

  // ---------- Zoomen und Verschieben ----------
  function zoome(faktor, cx, cy) {
    const r = canvas.getBoundingClientRect();
    const fx = cx ?? r.width / 2, fy = cy ?? r.height / 2;
    const v = z.sicht;
    const wx = v.x0 + fx / r.width * (v.x1 - v.x0), wy = v.y1 - fy / r.height * (v.y1 - v.y0);
    z.sicht = { x0: wx + (v.x0 - wx) * faktor, x1: wx + (v.x1 - wx) * faktor, y0: wy + (v.y0 - wy) * faktor, y1: wy + (v.y1 - wy) * faktor };
    zeichne();
  }
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    zoome(Math.exp((e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY) * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  const finger = new Map();
  let geste = null;
  const neueGeste = () => {
    const p = [...finger.values()];
    if (!p.length) { geste = null; return; }
    const zwei = p.length >= 2;
    geste = { sicht: { ...z.sicht }, mitte: zwei ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 } : p[0],
      abstand: zwei ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  };
  const lokal = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); finger.set(e.pointerId, lokal(e)); neueGeste(); canvas.classList.add('zieht'); });
  canvas.addEventListener('pointermove', e => {
    if (!geste || !finger.has(e.pointerId)) return;
    finger.set(e.pointerId, lokal(e));
    const p = [...finger.values()], g = geste, w = p[0].w, h = p[0].h;
    const zwei = p.length >= 2 && g.abstand > 0;
    const mitte = zwei ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 } : p[0];
    const faktor = zwei ? g.abstand / Math.max(1, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)) : 1;
    const v = g.sicht;
    const wx = v.x0 + g.mitte.x / w * (v.x1 - v.x0), wy = v.y1 - g.mitte.y / h * (v.y1 - v.y0);
    const bx = (v.x1 - v.x0) * faktor, by = (v.y1 - v.y0) * faktor;
    const x0 = wx - mitte.x / w * bx, y1 = wy + mitte.y / h * by;
    z.sicht = { x0, x1: x0 + bx, y0: y1 - by, y1 };
    zeichne();
  });
  const los = e => { finger.delete(e.pointerId); neueGeste(); if (!finger.size) canvas.classList.remove('zieht'); };
  canvas.addEventListener('pointerup', los);
  canvas.addEventListener('pointercancel', los);
  new ResizeObserver(zeichne).observe(canvas.parentElement);

  neu();   // gleich mit dem Startwert loslegen können
  return { zeige: zeichne };
}
