// ------------------------------------------------------------------
// Rechnen: Regressionsgerade, Loss, Achseneinteilung, Zahlen im deutschen Format.
// Reine Funktionen ohne Bildschirm – getestet in tests/statistik.test.mjs
// ------------------------------------------------------------------

/** Optimale Gerade y = m·x + t nach der Methode der kleinsten Quadrate. punkte: [{ x, y }] */
export function regression(punkte) {
  const n = punkte.length;
  if (n === 0) return { m: 0, t: 0 };
  let sx = 0, sy = 0;
  for (const p of punkte) { sx += p.x; sy += p.y; }
  const mx = sx / n, my = sy / n;
  let zaehler = 0, nenner = 0;
  for (const p of punkte) {
    zaehler += (p.x - mx) * (p.y - my);
    nenner += (p.x - mx) ** 2;
  }
  const m = nenner === 0 ? 0 : zaehler / nenner;
  return { m, t: my - m * mx };
}

/** Loss L: Summe der quadrierten Abweichungen (y − ŷ)² */
export function loss(punkte, m, t) {
  let s = 0;
  for (const p of punkte) s += (p.y - (m * p.x + t)) ** 2;
  return s;
}

/** Korrelationskoeffizient r nach Pearson (NaN, wenn eine Größe konstant ist) */
export function korrelation(punkte) {
  const n = punkte.length;
  if (n < 2) return NaN;
  let sx = 0, sy = 0;
  for (const p of punkte) { sx += p.x; sy += p.y; }
  const mx = sx / n, my = sy / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const p of punkte) {
    sxy += (p.x - mx) * (p.y - my);
    sxx += (p.x - mx) ** 2;
    syy += (p.y - my) ** 2;
  }
  return sxx === 0 || syy === 0 ? NaN : sxy / Math.sqrt(sxx * syy);
}

/** „Schöne“ Schrittweite (1, 2 oder 5 mal Zehnerpotenz) für etwa ziel Teilstriche */
export function schritt(spanne, ziel = 6) {
  if (!Number.isFinite(spanne) || spanne <= 0) return 1;
  const roh = spanne / ziel;
  const p = 10 ** Math.floor(Math.log10(roh));
  const f = roh / p;
  return (f <= 1.5 ? 1 : f <= 3.5 ? 2 : f <= 7.5 ? 5 : 10) * p;
}

/** Teilstriche zwischen min und max */
export function teilstriche(min, max, ziel = 6) {
  const s = schritt(max - min, ziel);
  const erster = Math.ceil(min / s - 1e-9) * s;
  const liste = [];
  for (let v = erster; v <= max + s * 1e-9; v += s) liste.push(Number(v.toPrecision(12)));
  return liste;
}

/**
 * Sichtbarer Bereich für Punkte: mit Rand; mitNull: Achse bei 0 beginnen lassen, wenn alle Werte positiv sind
 * (bzw. bei 0 enden, wenn alle negativ sind) – so ist der y-Achsenabschnitt sichtbar.
 */
export function bereich(werte, mitNull = false) {
  if (!werte.length) return [0, 1];
  let min = Infinity, max = -Infinity;
  for (const v of werte) { if (v < min) min = v; if (v > max) max = v; }
  if (mitNull) { min = Math.min(0, min); max = Math.max(0, max); }
  if (min === max) return [min - 1, max + 1];
  const rand = (max - min) * 0.06;
  const s = schritt(max - min + 2 * rand);
  let unten = Math.floor((min - rand) / s) * s, oben = Math.ceil((max + rand) / s) * s;
  // nicht unnötig über die Null hinaus (nur positive Werte: Achse beginnt höchstens bei 0)
  if (min >= 0 && unten < 0) unten = 0;
  if (max <= 0 && oben > 0) oben = 0;
  return [unten, oben];
}

/** Zahl im deutschen Format mit höchstens stellen Nachkommastellen (ohne überflüssige Nullen) */
export function zahl(v, stellen = 3) {
  if (!Number.isFinite(v)) return '–';
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e12 || a < 1e-9)) {
    // Zehnerpotenz mit hochgestellten Ziffern: −8,88 · 10⁻¹⁶
    const [basis, exp] = v.toExponential(2).split('e');
    const hoch = String(Number(exp)).replace(/[-\d]/g, z => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(z)]);
    return `${basis.replace('.', ',').replace(/^-/, '−')} · 10${hoch}`;
  }
  // kleine Zahlen: genug Nachkommastellen für drei geltende Ziffern (0,0000335 statt 0)
  if (a !== 0 && a < 1) stellen = Math.max(stellen, Math.ceil(-Math.log10(a)) + 2);
  // Tausender mit schmalem Leerzeichen (85 919) statt Punkt – der wird sonst leicht für ein Komma gehalten
  const text = v.toLocaleString('de-DE', { maximumFractionDigits: stellen, useGrouping: a >= 10000 });
  return text.replace(/\./g, '\u202f').replace(/^-/, '−');
}

/** Anzahl mit Tausendertrennung (7 537 Zeilen) */
export const anzahl = n => n.toLocaleString('de-DE').replace(/\./g, '\u202f');

/** Zahl mit fester Stellenzahl (für Regler-Anzeigen, die nicht springen sollen) */
export function zahlFest(v, stellen = 2) {
  if (!Number.isFinite(v)) return '–';
  return v.toFixed(stellen).replace('.', ',').replace(/^-/, '−');
}

/** Geradengleichung y = m·x + t als Text */
export function gleichung(m, t, stellen = 3) {
  const vz = t < 0 ? '−' : '+';
  return `y = ${zahl(m, stellen)}·x ${vz} ${zahl(Math.abs(t), stellen)}`;
}

/** Eingetippte Zahl: Komma oder Punkt als Dezimaltrennzeichen, Minuszeichen auch als „−“ */
export function leseEingabe(text) {
  const s = String(text).trim().replace(/−/g, '-').replace(/\s/g, '').replace(',', '.');
  if (s === '' || s === '-' || s === '.') return NaN;
  const v = Number(s);
  return Number.isFinite(v) ? v : NaN;
}
