// ------------------------------------------------------------------
// Drehmoment-Diagramm (Canvas): T_el über θ von 0° bis 360° bei gleichbleibender Stromstärke, normiert.
// Berücksichtigt die Verdrehung des Stromwenders (φ_err) und die Kontaktlücke (α_gap). Totpunkte grau,
// senkrechter Strich bei der aktuellen Stellung.
// ------------------------------------------------------------------
import { PHYS, COLORS } from './config.js';
import { kommutator, normWinkel } from './physik.js';

let canvas, ctx;
export function initDiagramm(c) {
  canvas = c;
  ctx = canvas.getContext('2d');
}

const hex = c => '#' + c.toString(16).padStart(6, '0');

export function zeichneDiagramm(sim, montage) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const L = 34, Rr = 8, O = 10, U = 24;
  const bw = w - L - Rr, bh = h - O - U;
  const xA = grad => L + grad / 360 * bw;
  const yA = wert => O + bh / 2 - wert * (bh / 2 - 4);

  // Totpunkte (kein Kontakt)
  ctx.fillStyle = 'rgba(120, 130, 140, 0.18)';
  let start = null;
  for (let g = 0; g <= 360; g += 0.5) {
    const c = g < 360 ? kommutator(g * Math.PI / 180, montage.phiErr, PHYS.alphaGap) : 1;
    if (c === 0 && start === null) start = g;
    if (c !== 0 && start !== null) {
      ctx.fillRect(xA(start), O, xA(g) - xA(start), bh);
      start = null;
    }
  }

  // Achsen
  ctx.strokeStyle = '#7a8794';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(L, O); ctx.lineTo(L, O + bh);
  ctx.moveTo(L, yA(0)); ctx.lineTo(L + bw, yA(0));
  ctx.stroke();
  ctx.fillStyle = '#4a5866';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const g of [0, 90, 180, 270, 360]) {
    ctx.fillText(`${g}°`, xA(g), h - 8);
    ctx.beginPath(); ctx.moveTo(xA(g), yA(0) - 3); ctx.lineTo(xA(g), yA(0) + 3); ctx.stroke();
  }
  ctx.textAlign = 'right';
  ctx.fillText('+', L - 6, yA(1) + 4);
  ctx.fillText('0', L - 6, yA(0) + 4);
  ctx.fillText('−', L - 6, yA(-1) + 4);
  ctx.save();
  ctx.translate(10, O + bh / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.fillText('Drehmoment', 0, 0);
  ctx.restore();
  ctx.textAlign = 'right';
  ctx.fillText('θ', w - 2, yA(0) - 4);

  // Kurve: sin θ · c(θ)
  ctx.strokeStyle = hex(COLORS.force);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let g = 0; g <= 360; g += 1) {
    const t = g * Math.PI / 180;
    const wert = Math.sin(t) * kommutator(t, montage.phiErr, PHYS.alphaGap);
    if (g === 0) ctx.moveTo(xA(g), yA(wert)); else ctx.lineTo(xA(g), yA(wert));
  }
  ctx.stroke();

  // aktuelle Stellung
  const g = normWinkel(sim.theta) * 180 / Math.PI;
  ctx.strokeStyle = '#1d4f91';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(xA(g), O); ctx.lineTo(xA(g), O + bh); ctx.stroke();
}
