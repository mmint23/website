// ------------------------------------------------------------------
// 2D-Skizze: Blick von hinten entlang der Welle (von der Seite des Kommutators, wie die Schaltskizze im Motor
// leiterschleife_magnetfeld von vorne). Gegenüber der Ansicht von vorne gespiegelt: Der Nordpol liegt hier rechts.
// Pole und Feld, die Schleife als Strich mit den Enden A (gold) und B (türkis), mitdrehend der Kommutator (Halbschalen
// in denselben Farben) bzw. die Schleifringe, die festen Bürsten und das Messgerät. „+“ und „−“ stehen an den Enden
// der Schleife und an den Bürsten. Darunter ein kleines Diagramm mit der Spannung der Schleife (zwischen A und B) und
// der Spannung an den Bürsten – mit Kommutator wird aus der einen eine Gleichspannung. Rein beschreibend, ohne
// Erklärtext (README).
// ------------------------------------------------------------------
import { KOMMUTATOR, B_FIELD, LOOP_AREA, PLOT_SECONDS, PLOT_SECONDS_WIND } from './config.js';
import { state } from './state.js';
import { rotor, clock, ringVoltage, klemmenSpannung, kommutatorPolung, windungen } from './physik.js';

const $ = id => document.getElementById(id);
const INK = '#33404d', COPPER = '#c46a2b', GOLD = '#e0a526', TUERKIS = '#26a69a';
const ROT = '#c62828', BLAU = '#1565c0', PLUS = '#c62828', MINUS = '#1565c0', LUECKE = '#d32f2f';

function pfeilspitze(ctx, x, y, winkel, groesse = 8) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - groesse * Math.cos(winkel - 0.45), y - groesse * Math.sin(winkel - 0.45));
  ctx.lineTo(x - groesse * Math.cos(winkel + 0.45), y - groesse * Math.sin(winkel + 0.45));
  ctx.closePath();
  ctx.fill();
}

// Kreis mit „+“ bzw. „−“
function pol(ctx, x, y, plus, r) {
  ctx.fillStyle = plus ? PLUS : MINUS;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = Math.max(1.5, r * 0.28);
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y); ctx.lineTo(x + r * 0.55, y);
  if (plus) { ctx.moveTo(x, y - r * 0.55); ctx.lineTo(x, y + r * 0.55); }
  ctx.stroke();
}

// Verlauf für das kleine Diagramm: Spannung der Schleife und an den Bürsten über der Simulationszeit
const verlauf = [];
function aufzeichnen() {
  const t = clock.t;
  if (verlauf.length && t < verlauf.at(-1).t) verlauf.length = 0;   // neu gestartet (z. B. Live-Steuerung)
  if (!verlauf.length || t > verlauf.at(-1).t) verlauf.push({ t, schleife: ringVoltage(), buersten: klemmenSpannung() });
  const fenster = state.drive === 'wind' ? PLOT_SECONDS_WIND : PLOT_SECONDS;
  while (verlauf.length > 2 && verlauf[0].t < t - fenster) verlauf.shift();
  return fenster;
}

export function zeichneSkizze() {
  const fenster = aufzeichnen();
  if (!state.showSketch) return;
  const cv = $('sketchCanvas');
  const W = cv.clientWidth, H = cv.clientHeight;
  if (W === 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const u = W / 100;
  const cx = W / 2, cy = 34 * u;          // Welle
  const R = 21 * u;                       // Abstand der Längsseiten von der Welle
  const rc = 6.5 * u;                     // Kommutator
  const komm = state.kommutator;

  // Pole und Feld (von hinten gesehen: Nordpol rechts, wenn er von vorne links ist)
  const nordRechts = state.northLeft;
  for (const seite of [-1, 1]) {
    const nord = (seite > 0) === nordRechts;
    const x = seite < 0 ? 0 : W - 9 * u;
    ctx.fillStyle = nord ? '#d32f2f' : '#2e7d32';
    ctx.fillRect(x, cy - 24 * u, 9 * u, 48 * u);
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${7 * u}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nord ? 'N' : 'S', x + 4.5 * u, cy);
  }
  ctx.strokeStyle = ctx.fillStyle = 'rgba(30, 136, 229, 0.3)';
  ctx.lineWidth = 1.2;
  for (const dy of [-18, 18]) {
    const y = cy + dy * u;
    ctx.beginPath(); ctx.moveTo(11 * u, y); ctx.lineTo(W - 11 * u, y); ctx.stroke();
    pfeilspitze(ctx, nordRechts ? 14 * u : W - 14 * u, y, nordRechts ? Math.PI : 0, 7);
  }

  // Bahn der Längsseiten
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = '#9aa5b1';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke();
  ctx.setLineDash([]);

  // Schleife: Längsseite A in Richtung (oben, rechts von vorne) = (cos φ, sin φ); von hinten ist rechts und links
  // vertauscht. Winkel im Canvas (y nach unten).
  const phi = rotor.phi;
  const richtungA = { x: -Math.sin(phi), y: -Math.cos(phi) };
  const winkelA = Math.atan2(richtungA.y, richtungA.x);
  const pa = { x: cx + R * richtungA.x, y: cy + R * richtungA.y };
  const pb = { x: cx - R * richtungA.x, y: cy - R * richtungA.y };
  ctx.strokeStyle = COPPER;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();

  // Bürsten, Leitungen zum Messgerät: rote Bürste rechts (Plus-Buchse), blaue links
  const bw = 4 * u, bh = Math.max(2.5 * u, 2 * rc * Math.tan(KOMMUTATOR.BUERSTE));
  const linksEnde = komm ? cx - rc - 3.5 * u : cx - rc - 6.5 * u;
  const rechtsEnde = komm ? cx + rc + 3.5 * u : cx + rc + 1.75 * u;
  const yM = 64 * u, rM = 6 * u, xL = 17 * u, xR = W - 17 * u;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = BLAU;
  ctx.beginPath(); ctx.moveTo(linksEnde, cy); ctx.lineTo(xL, cy); ctx.lineTo(xL, yM); ctx.lineTo(cx - rM, yM); ctx.stroke();
  ctx.strokeStyle = ROT;
  ctx.beginPath(); ctx.moveTo(rechtsEnde, cy); ctx.lineTo(xR, cy); ctx.lineTo(xR, yM); ctx.lineTo(cx + rM, yM); ctx.stroke();
  // Messgerät
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, yM, rM, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `bold ${5.5 * u}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('V', cx, yM + 0.3 * u);
  ctx.font = `bold ${4.5 * u}px system-ui, sans-serif`;
  ctx.fillStyle = MINUS;
  ctx.fillText('−', cx - rM - 2.5 * u, yM - 3.5 * u);
  ctx.fillStyle = PLUS;
  ctx.fillText('+', cx + rM + 2.5 * u, yM - 3.5 * u);

  // Kommutator (Halbschalen drehen mit der Schleife) bzw. Schleifringe
  ctx.lineCap = 'butt';
  if (komm) {
    const halb = Math.PI / 2 - KOMMUTATOR.LUECKE;
    for (const [mitte, farbe] of [[winkelA, GOLD], [winkelA + Math.PI, TUERKIS]]) {
      ctx.strokeStyle = farbe;
      ctx.lineWidth = 4.5 * u;
      ctx.beginPath(); ctx.arc(cx, cy, rc - 2 * u, mitte - halb, mitte + halb); ctx.stroke();
    }
  } else {
    // innerer Ring A ganz, äußerer Ring B rechts mit Aussparung: Dort reicht die rechte Bürste an ihm vorbei zum
    // inneren Ring (in Wirklichkeit liegen die Ringe hintereinander auf der Welle)
    const rB = rc + 1.5 * u, kerbe = Math.asin((bh / 2 + 1.5 * u) / rB);
    ctx.lineWidth = 3.5 * u;
    ctx.strokeStyle = GOLD;
    ctx.beginPath(); ctx.arc(cx, cy, rc - 3.5 * u, 0, 2 * Math.PI); ctx.stroke();
    ctx.strokeStyle = TUERKIS;
    ctx.beginPath(); ctx.arc(cx, cy, rB, kerbe, 2 * Math.PI - kerbe); ctx.stroke();
  }
  ctx.lineCap = 'round';
  // Verbindung Ende der Schleife → Halbschale bzw. Ring
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  for (const [p, s, farbe] of [[pa, 1, GOLD], [pb, -1, TUERKIS]]) {
    ctx.strokeStyle = farbe;
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    ctx.lineTo(cx + s * (rc - 1 * u) * richtungA.x, cy + s * (rc - 1 * u) * richtungA.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = '#5b636c';
  ctx.beginPath(); ctx.arc(cx, cy, 1.5 * u, 0, 2 * Math.PI); ctx.fill();
  // Bürsten
  ctx.fillStyle = '#333';
  if (komm) {
    ctx.fillRect(cx - rc - bw + 0.5 * u, cy - bh / 2, bw, bh);
    ctx.fillRect(cx + rc - 0.5 * u, cy - bh / 2, bw, bh);
  } else {
    ctx.fillRect(linksEnde, cy - bh / 2, bw, bh);
    ctx.fillRect(rechtsEnde - bw, cy - bh / 2, bw, bh);
  }

  // Pole: an den Enden der Schleife und an den Bürsten (nur, solange eine merkliche Spannung anliegt)
  const scheitel = Math.abs(windungen() * B_FIELD * LOOP_AREA * rotor.omega);
  const deutlich = v => scheitel > 0 && Math.abs(v) > 0.12 * scheitel;
  const uSchleife = ringVoltage(), uBuersten = klemmenSpannung();
  if (deutlich(uSchleife)) {
    for (const [p, s] of [[pa, 1], [pb, -1]]) {
      const plusHier = (s > 0) === (uSchleife > 0);   // U > 0: A ist Pluspol
      pol(ctx, p.x + 9 * u * s * richtungA.x, p.y + 9 * u * s * richtungA.y, plusHier, 2.8 * u);
    }
  }
  if (komm && kommutatorPolung() === 0) {
    // Bürste über einer Lücke: Kreis offen
    ctx.strokeStyle = LUECKE;
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * (rc + 1.5 * u), cy, 4.5 * u, 0, 2 * Math.PI); ctx.stroke(); }
  } else if (deutlich(uBuersten)) {
    pol(ctx, xR - 6 * u, cy - 6 * u, uBuersten > 0, 2.8 * u);    // rote Bürste rechts
    pol(ctx, xL + 6 * u, cy - 6 * u, uBuersten < 0, 2.8 * u);    // blaue Bürste links
  }
  // Längsseiten A und B
  for (const [p, farbe, name] of [[pa, GOLD, 'A'], [pb, TUERKIS, 'B']]) {
    ctx.fillStyle = COPPER;
    ctx.strokeStyle = farbe;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.5 * u, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${4.5 * u}px system-ui, sans-serif`;
    ctx.fillText(name, p.x, p.y + 0.3 * u);
  }

  // ---------------- kleines Diagramm: Spannung der Schleife (gestrichelt) und an den Bürsten
  const x0 = 6 * u, x1 = W - 3 * u, oben = 79 * u, unten = H - 2 * u, null0 = (oben + unten) / 2 + 2 * u;
  const hoehe = (unten - oben) / 2 - 2 * u;
  ctx.strokeStyle = '#c7cfd8';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x0, null0); ctx.lineTo(x1, null0); ctx.moveTo(x0, null0 - hoehe - 1 * u); ctx.lineTo(x0, null0 + hoehe + 1 * u); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = `${3.6 * u}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('U', x0 - 4 * u, null0 - hoehe);
  ctx.fillText('t', x1 - 2 * u, null0 + 3 * u);
  // Legende
  const ly = oben - 1 * u;
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#7d8894';
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(x0 + 2 * u, ly); ctx.lineTo(x0 + 8 * u, ly); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = INK;
  ctx.fillText('zwischen A und B', x0 + 10 * u, ly);
  ctx.strokeStyle = ROT;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x0 + 50 * u, ly); ctx.lineTo(x0 + 56 * u, ly); ctx.stroke();
  ctx.fillText('an den Bürsten', x0 + 58 * u, ly);
  // Kurven, auf den größten Betrag im Fenster skaliert
  const groesste = Math.max(1e-12, ...verlauf.map(p => Math.abs(p.schleife)), ...verlauf.map(p => Math.abs(p.buersten)));
  const tEnde = clock.t;
  const xVon = t => x1 - (tEnde - t) / fenster * (x1 - x0);
  const yVon = v => null0 - v / groesste * hoehe;
  for (const [feld, farbe, strich, breite] of [['schleife', '#7d8894', [4, 3], 2], ['buersten', ROT, [], 2.5]]) {
    ctx.strokeStyle = farbe;
    ctx.lineWidth = breite;
    ctx.setLineDash(strich);
    ctx.beginPath();
    verlauf.forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, xVon(p.t), yVon(p[feld])));
    ctx.stroke();
  }
  ctx.setLineDash([]);
}
