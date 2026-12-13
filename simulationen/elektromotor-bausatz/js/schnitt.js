// ------------------------------------------------------------------
// 2D-Schnittansicht (SVG): Blick entlang der Achse von der Seite des Rädchens S (von −x).
// Bildschirm rechts = +z (Polschuh D), links = −z (E), oben = +y. Der Rotor dreht sich bei wachsendem θ gegen den
// Uhrzeigersinn. Oben links klein der Stromwender mit J, K und den Schleifkontakten O (links) und P (rechts).
// ------------------------------------------------------------------
import { GEO, COLORS, PHYS } from './config.js';
import { normWinkel, kontaktInnen } from './physik.js';

const STIFT_R = 1.3;   // Kupferstifte im Ausschnitt etwas dicker gezeichnet

const NS = 'http://www.w3.org/2000/svg';
const hex = c => '#' + c.toString(16).padStart(6, '0');
const ROT = hex(COLORS.north), GRUEN = hex(COLORS.south), GRAU = '#9aa1a8';
const RI = GEO.rotor.r + GEO.gap;

function el(name, attrs = {}, parent) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent?.appendChild(e);
  return e;
}

// Ringsektor um den Mittelpunkt, Winkel in Bildschirm-Zählung (0 = rechts, gegen den Uhrzeigersinn)
function sektor(r1, r2, a1, a2) {
  const p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(-r * Math.sin(a)).toFixed(2)}`;
  const gross = a2 - a1 > Math.PI ? 1 : 0;
  return `M ${p(r2, a1)} A ${r2} ${r2} 0 ${gross} 0 ${p(r2, a2)} L ${p(r1, a2)} A ${r1} ${r1} 0 ${gross} 1 ${p(r1, a1)} Z`;
}

let svg, teile;
export function initSchnitt(container) {
  svg = el('svg', { viewBox: '-46 -44 92 88', role: 'img', 'aria-label': 'Schnittansicht des Motors entlang der Achse' }, container);
  const defs = el('defs', {}, svg);
  for (const [id, farbe] of [['pS', hex(COLORS.statorField)], ['pR', hex(COLORS.rotorField)], ['pT', hex(COLORS.force)]]) {
    const m = el('marker', { id, viewBox: '0 0 10 10', refX: 6, refY: 5, markerWidth: 4, markerHeight: 4, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: farbe }, m);
  }
  const S = GEO.stator, R = GEO.rotor;
  teile = {};
  // Statorfeld (waagrechte Linien von E nach D bzw. umgekehrt)
  teile.statorFeld = el('g', { stroke: hex(COLORS.statorField), 'stroke-width': 0.7, fill: 'none' }, svg);
  for (const dy of [-13, -6.5, 0, 6.5, 13]) {
    const x = Math.sqrt(RI * RI - dy * dy) - 0.5;
    el('line', { x1: -x, y1: -dy, x2: x, y2: -dy, 'marker-end': 'url(#pS)' }, teile.statorFeld);
  }
  // Polschuhe
  teile.D = el('path', { d: sektor(RI, RI + S.shoeThick + 0.6, -S.shoeArc / 2, S.shoeArc / 2), fill: GRAU }, svg);
  teile.E = el('path', { d: sektor(RI, RI + S.shoeThick + 0.6, Math.PI - S.shoeArc / 2, Math.PI + S.shoeArc / 2), fill: GRAU }, svg);
  teile.textD = el('text', { x: 31, y: 1.5, 'font-size': 5, 'text-anchor': 'middle', 'font-weight': 700 }, svg);
  teile.textE = el('text', { x: -31, y: 1.5, 'font-size': 5, 'text-anchor': 'middle', 'font-weight': 700 }, svg);

  // Rotor (dreht sich mit θ)
  teile.rotor = el('g', {}, svg);
  el('rect', { x: -R.r, y: -R.webThick / 2, width: 2 * R.r, height: R.webThick, fill: '#8f969d' }, teile.rotor);
  for (const s of [1, -1]) {
    el('rect', { x: s > 0 ? R.coilFrom : -R.coilTo, y: -R.coilHalfY, width: R.coilTo - R.coilFrom, height: 2 * R.coilHalfY, rx: 1.2, fill: '#2f9a3e' }, teile.rotor);
  }
  // Pole: die freien Enden des flachen Kerns
  teile.polPlus = el('rect', { x: R.r - R.poleLength, y: -R.webThick / 2 - 0.3, width: R.poleLength, height: R.webThick + 0.6, fill: GRAU }, teile.rotor);
  teile.polMinus = el('rect', { x: -R.r, y: -R.webThick / 2 - 0.3, width: R.poleLength, height: R.webThick + 0.6, fill: GRAU }, teile.rotor);
  teile.rotorFeld = el('line', { x1: 12, y1: 0, x2: -12, y2: 0, stroke: hex(COLORS.rotorField), 'stroke-width': 1.3, 'marker-end': 'url(#pR)' }, teile.rotor);
  teile.textPlus = el('text', { x: 13, y: 1.8, 'font-size': 4.5, 'text-anchor': 'middle', 'font-weight': 700, fill: '#fff' }, teile.rotor);
  teile.textMinus = el('text', { x: -13, y: 1.8, 'font-size': 4.5, 'text-anchor': 'middle', 'font-weight': 700, fill: '#fff' }, teile.rotor);
  el('circle', { r: 1.6, fill: '#c3c9cf', stroke: '#555', 'stroke-width': 0.3 }, svg);

  // Drehmoment: Bogen oben außerhalb des Stators
  teile.drehmoment = el('path', { d: '', stroke: hex(COLORS.force), 'stroke-width': 1.6, fill: 'none', 'marker-end': 'url(#pT)' }, svg);

  // Stromwender klein oben links (maßstäblich, vergrößert): Bahn der Stifte, Nabe, federnde Schleifkontakte O und P
  const k = el('g', { transform: 'translate(-34 -31) scale(1.35)' }, svg);
  el('circle', { r: GEO.comm.pinOffset, fill: 'none', stroke: '#b0a890', 'stroke-width': 0.3, 'stroke-dasharray': '0.8 0.8' }, k);
  el('circle', { r: GEO.comm.hubR, fill: '#f1ece0', stroke: '#b0a890', 'stroke-width': 0.3 }, k);
  teile.kontaktO = el('rect', { x: -7, y: -4.5, width: 1.1, height: 9, rx: 0.3, fill: '#d2ae55' }, k);
  teile.kontaktP = el('rect', { x: 6, y: -4.5, width: 1.1, height: 9, rx: 0.3, fill: '#d2ae55' }, k);
  el('text', { x: -6.5, y: 8, 'font-size': 2.6, 'text-anchor': 'middle' }, k).textContent = 'O';
  el('text', { x: 6.5, y: 8, 'font-size': 2.6, 'text-anchor': 'middle' }, k).textContent = 'P';
  teile.stiftJ = el('circle', { r: STIFT_R, fill: '#d07a3a' }, k);
  teile.stiftK = el('circle', { r: STIFT_R, fill: '#d07a3a' }, k);
  teile.textJ = el('text', { 'font-size': 1.9, 'text-anchor': 'middle', fill: '#fff', 'font-weight': 700 }, k);
  teile.textK = el('text', { 'font-size': 1.9, 'text-anchor': 'middle', fill: '#fff', 'font-weight': 700 }, k);
  teile.textJ.textContent = 'J';
  teile.textK.textContent = 'K';

  teile.winkel = el('text', { x: 44, y: 41, 'font-size': 4, 'text-anchor': 'end', fill: '#4a5866' }, svg);
}

const polFarbe = pol => (pol === 'N' ? ROT : pol === 'S' ? GRUEN : GRAU);

/** Ansicht nach dem aktuellen Zustand neu setzen (nur wenn eingeblendet) */
export function zeichneSchnitt(sim, live, montage) {
  if (!svg) return;
  const { I, c, T } = live;
  const fliesst = Math.abs(I) > 1e-3;
  const s = Math.sign(I);
  // Statorpole: bei I > 0 ist E Nordpol, D Südpol
  const poleD = fliesst ? (s > 0 ? 'S' : 'N') : '', poleE = fliesst ? (s > 0 ? 'N' : 'S') : '';
  teile.D.setAttribute('fill', polFarbe(poleD));
  teile.E.setAttribute('fill', polFarbe(poleE));
  teile.textD.textContent = `D ${poleD}`.trim();
  teile.textE.textContent = `E ${poleE}`.trim();
  teile.statorFeld.setAttribute('visibility', fliesst ? 'visible' : 'hidden');
  teile.statorFeld.setAttribute('transform', s < 0 ? 'scale(-1 1)' : '');

  // Rotor: Ende bei +u ist bei c·I > 0 ein Südpol
  const theta = normWinkel(sim.theta);
  teile.rotor.setAttribute('transform', `rotate(${(-theta * 180 / Math.PI).toFixed(2)})`);
  const cI = c * I;
  const plus = Math.abs(cI) > 1e-3 ? (cI > 0 ? 'S' : 'N') : '';
  const minus = plus === 'S' ? 'N' : plus === 'N' ? 'S' : '';
  teile.polPlus.setAttribute('fill', polFarbe(plus));
  teile.polMinus.setAttribute('fill', polFarbe(minus));
  teile.textPlus.textContent = plus;
  teile.textMinus.textContent = minus;
  teile.rotorFeld.setAttribute('visibility', plus ? 'visible' : 'hidden');
  teile.rotorFeld.setAttribute('transform', cI < 0 ? 'scale(-1 1)' : '');

  // Drehmoment: positiver Wert = gegen den Uhrzeigersinn
  const tRef = PHYS.kT * (PHYS.U0 / PHYS.R) ** 2;
  const k = Math.min(1, Math.abs(T) / tRef);
  if (k > 0.004) {
    const bogenHalb = (0.25 + 0.55 * Math.sqrt(k));
    const r = 36;
    const a1 = Math.PI / 2 - bogenHalb, a2 = Math.PI / 2 + bogenHalb;
    const [von, bis] = T > 0 ? [a1, a2] : [a2, a1];
    const p = a => `${(r * Math.cos(a)).toFixed(2)} ${(-r * Math.sin(a)).toFixed(2)}`;
    teile.drehmoment.setAttribute('d', `M ${p(von)} A ${r} ${r} 0 0 ${T > 0 ? 0 : 1} ${p(bis)}`);
    teile.drehmoment.setAttribute('visibility', 'visible');
  } else teile.drehmoment.setAttribute('visibility', 'hidden');

  // Stromwender: J zeigt (in Weltrichtung) nach (y, z) = (−cos θc, sin θc) – im Bild (x, y) = (sin θc, cos θc)
  const tc = sim.theta - montage.phiErr;
  const r = GEO.comm.pinOffset;
  const jx = r * Math.sin(tc), jy = r * Math.cos(tc);
  teile.stiftJ.setAttribute('cx', jx.toFixed(2));
  teile.stiftJ.setAttribute('cy', jy.toFixed(2));
  teile.stiftK.setAttribute('cx', (-jx).toFixed(2));
  teile.stiftK.setAttribute('cy', (-jy).toFixed(2));
  teile.textJ.setAttribute('x', jx.toFixed(2));
  teile.textJ.setAttribute('y', (jy + 0.65).toFixed(2));
  teile.textK.setAttribute('x', (-jx).toFixed(2));
  teile.textK.setAttribute('y', (-jy + 0.65).toFixed(2));
  // Federnde Kontakte: Ein Stift drückt sie nach außen, sobald er sie erreicht (wie im 3D-Modell)
  const innen = kontaktInnen(sim.theta, montage.phiErr, montage.p, r, STIFT_R);
  teile.kontaktP.setAttribute('x', innen.toFixed(2));
  teile.kontaktO.setAttribute('x', (-innen - 1.1).toFixed(2));
  const aktiv = c !== 0 && fliesst;
  teile.kontaktP.setAttribute('fill', aktiv ? '#ff9800' : '#d2ae55');
  teile.kontaktO.setAttribute('fill', aktiv ? '#00b8d4' : '#d2ae55');
  teile.stiftJ.setAttribute('fill', aktiv ? (c > 0 ? '#ff9800' : '#00b8d4') : '#d07a3a');
  teile.stiftK.setAttribute('fill', aktiv ? (c > 0 ? '#00b8d4' : '#ff9800') : '#d07a3a');

  teile.winkel.textContent = `θ = ${Math.round(theta * 180 / Math.PI) % 360}°`;
}
