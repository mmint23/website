// ------------------------------------------------------------------
// Funktionsterme lesen (Newtonverfahren): „x^3 - 2x + 2“, „3ln(x)-5“, „cos(x) − x“, „5x·e^(-x)“ …
// Nur erlaubte Namen (x, pi, e und mathematische Funktionen) – alles andere wird abgelehnt, es wird also kein
// beliebiger Code ausgeführt. Getestet in tests/funktion.test.mjs
// ------------------------------------------------------------------
const FUNKTIONEN = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan,
  sqrt: Math.sqrt, wurzel: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10, lg: Math.log10, exp: Math.exp,
  floor: Math.floor, ceil: Math.ceil, round: Math.round,
};
const NAMEN = Object.keys(FUNKTIONEN);

/** Term vereinheitlichen: Potenzen, Komma, Sonderzeichen, Malpunkte, weggelassene Malzeichen */
export function normalisiere(term) {
  let s = String(term)
    .replace(/−/g, '-').replace(/[·⋅×]/g, '*').replace(/÷/g, '/').replace(/,/g, '.')
    .replace(/π/g, 'pi').replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, 'sqrt')
    .replace(/\s+/g, '')
    .replace(/\^/g, '**');
  // Buchstabenfolgen in bekannte Namen zerlegen: „pix“ → pi·x, „xx“ → x·x, „ex“ → e·x („exp“ bleibt exp)
  s = s.replace(/[a-z]+/gi, folge => zerlege(folge.toLowerCase()).join('*'));
  // weggelassene Malzeichen: 2x, 3ln(x), 2(x+1), )(, )x, x(, 2pi …
  s = s.replace(/(\d|\))(?=[a-z(])/g, '$1*');
  s = s.replace(/(?<![a-z])(x|pi|e)(?=[(\d])/g, '$1*');
  s = s.replace(/\)(?=\d)/g, ')*');
  return s;
}

const TOKEN = [...NAMEN, 'pi', 'x', 'e'].sort((a, b) => b.length - a.length);
function zerlege(folge) {
  const teile = [];
  let i = 0;
  while (i < folge.length) {
    const name = TOKEN.find(t => folge.startsWith(t, i));
    if (!name) return [folge];   // unbekannt: ganz lassen, die Prüfung meldet es
    teile.push(name);
    i += name.length;
  }
  return teile;
}

/** Term in eine Funktion x ↦ f(x) übersetzen. Wirft einen Fehler mit deutschem Text, wenn der Term ungültig ist. */
export function baueFunktion(term) {
  const s = normalisiere(term);
  if (!s) throw new Error('Bitte einen Term eingeben.');
  const rest = s.replace(new RegExp(`\\b(${NAMEN.join('|')}|x|pi|e)\\b`, 'g'), '');
  const fremd = rest.match(/[^0-9.+\-*/()]/);
  if (fremd) throw new Error(`Unbekanntes Zeichen oder Name: „${rest.match(/[a-z_]+/i)?.[0] ?? fremd[0]}“`);
  let f;
  try {
    f = new Function('x', 'pi', 'e', ...NAMEN, `"use strict"; return (${s});`);
  } catch {
    throw new Error('Der Term ist unvollständig (Klammern oder Rechenzeichen prüfen).');
  }
  const werte = Object.values(FUNKTIONEN);
  const g = x => { try { const y = f(x, Math.PI, Math.E, ...werte); return typeof y === 'number' ? y : NaN; } catch { return NaN; } };
  if (![0.5, 1, 2, 3, -1, Math.E].some(x => Number.isFinite(g(x)))) throw new Error('Der Term liefert keine Werte.');
  return g;
}

/** Ableitung numerisch (zentraler Differenzenquotient) */
export function ableitung(f, x) {
  const h = 1e-6 * Math.max(1, Math.abs(x));
  return (f(x + h) - f(x - h)) / (2 * h);
}

/** Newtonverfahren ab x0: Liste der Schritte { x, fx, fs (Ableitung), xNeu } */
export function newtonSchritte(f, x0, maxSchritte = 12) {
  const liste = [];
  let x = x0;
  for (let i = 0; i < maxSchritte; i++) {
    const fx = f(x), fs = ableitung(f, x);
    if (!Number.isFinite(fx) || !Number.isFinite(fs) || Math.abs(fs) < 1e-12) break;
    const xNeu = x - fx / fs;
    liste.push({ x, fx, fs, xNeu });
    if (!Number.isFinite(xNeu) || Math.abs(xNeu - x) < 1e-10) break;
    x = xNeu;
  }
  return liste;
}
