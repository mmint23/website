// Tests der Physik (ohne Browser): npm test  bzw.  node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PHYS } from '../js/config.js';
import { kommutator, spannung, strom, drehmoment, schritt, simuliere, uProMin } from '../js/physik.js';

const deg = d => d * Math.PI / 180;
const DC = (extra = {}) => ({ an: true, art: 'dc', U0: 4.5, f: 5, polung: 1, ...extra });
const MONTAGE = (extra = {}) => ({ p: PHYS.pStd, phiErr: 0, blank: {}, schmutzig: false, ...extra });

// T_el für Winkel θ bei Quellspannung U und stehendem Rotor
function tEl(theta, U, phiErr = 0) {
  const c = kommutator(theta, phiErr);
  return drehmoment(strom(U, 0, c), theta, c);
}

test('1. Richtiger Stromwender: T_el ≥ 0 für alle θ, bei positiver und negativer Spannung', () => {
  for (let d = 0; d < 360; d += 1) {
    assert.ok(tEl(deg(d), 4.5) >= 0, `${d}° bei +4,5 V`);
    assert.ok(tEl(deg(d), -4.5) >= 0, `${d}° bei −4,5 V`);
  }
});

test('2. Umpolen ändert das Vorzeichen von T_el nicht', () => {
  for (let d = 5; d < 360; d += 10) assert.equal(tEl(deg(d), 4.5), tEl(deg(d), -4.5), `${d}°`);
});

test('3. Wechselspannung: zeitlicher Mittelwert von T_el > 0', () => {
  const quelle = { an: true, art: 'ac', U0: 4.5, f: 50 };
  let summe = 0, n = 0;
  for (let t = 0; t < 0.1; t += 1e-4) {
    const U = spannung(t, quelle);
    assert.ok(Math.abs(U) <= 4.5 * Math.SQRT2 + 1e-9);
    summe += drehmoment(strom(U, 0, 1), deg(60), 1);
    n++;
  }
  assert.ok(summe / n > 0);
  // Mittelwert wie bei Gleichspannung mit derselben (effektiven) Spannung
  assert.ok(Math.abs(summe / n - tEl(deg(60), 4.5)) / tEl(deg(60), 4.5) < 0.01);
});

test('4. Stromwender um 90° verdreht: über θ gemitteltes T_el ≈ 0', () => {
  let summe = 0, betrag = 0;
  for (let d = 0; d < 360; d += 0.5) {
    const t = tEl(deg(d), 4.5, deg(90));
    summe += t;
    betrag += Math.abs(t);
  }
  assert.ok(Math.abs(summe) / betrag < 1e-6);
});

test('5. Der Strom sinkt mit steigendem ω (Gegenspannung)', () => {
  let vorher = Infinity;
  for (const omega of [0, 50, 100, 200, 300]) {
    const I = strom(4.5, omega, 1);
    assert.ok(I < vorher, `ω = ${omega}`);
    vorher = I;
  }
  assert.ok(Math.abs(strom(4.5, 0, 1) - 4.5 / PHYS.R) < 1e-12, 'Anlaufstrom U/R');
});

test('6. Totpunktbereich: c = 0 ⇒ I = 0', () => {
  for (const d of [0, 5, -5, 180, 175, 185]) {
    assert.equal(kommutator(deg(d)), 0, `${d}°`);
    assert.equal(strom(4.5, 0, kommutator(deg(d))), 0);
  }
  assert.equal(kommutator(deg(90)), 1, 'J an P');
  assert.equal(kommutator(deg(270)), -1, 'K an P');
});

test('7. Ohne Stromquelle kommt ein angeworfener Motor durch Reibung zum Stillstand', () => {
  const sim = { theta: deg(30), omega: 100, t: 0 };
  simuliere(sim, { an: false }, MONTAGE(), 10);
  assert.equal(sim.omega, 0);
});

test('Anlauf bei 4,5 V: läuft außerhalb des Totpunkts selbst an, 2000–3000 U/min, Anlaufstrom 2–3 A', () => {
  const sim = { theta: deg(60), omega: 0, t: 0 };
  const erster = schritt(sim, DC(), MONTAGE());
  assert.ok(erster.I >= 2 && erster.I <= 3, `Anlaufstrom ${erster.I} A`);
  let r;
  for (let i = 0; i < 40; i++) r = simuliere(sim, DC(), MONTAGE(), 0.05);   // 2 s
  const n = uProMin(sim.omega);
  assert.ok(n > 2000 && n < 3000, `${Math.round(n)} U/min`);
  assert.ok(Math.sqrt(r.mittelI2) < erster.I / 2, 'Leerlaufstrom deutlich kleiner');
});

test('Im Totpunkt läuft der Motor nicht von selbst an', () => {
  const sim = { theta: 0, omega: 0, t: 0 };
  simuliere(sim, DC(), MONTAGE(), 1);
  assert.equal(sim.omega, 0);
  assert.equal(sim.theta, 0);
});

test('Umpolen und Wechselstrom: gleiche Drehrichtung', () => {
  for (const quelle of [DC({ polung: -1 }), DC({ art: 'ac', f: 50 })]) {
    const sim = { theta: deg(60), omega: 0, t: 0 };
    simuliere(sim, quelle, MONTAGE(), 0.5);
    simuliere(sim, quelle, MONTAGE(), 0.5);
    assert.ok(sim.omega > 50, quelle.art);
  }
});

test('Anpressdruck: zu gering ⇒ kein Strom, zu hoch ⇒ Motor bleibt stehen', () => {
  const lose = { theta: deg(60), omega: 0, t: 0 };
  assert.equal(schritt(lose, DC(), MONTAGE({ p: 0.1 })).I, 0);
  const fest = { theta: deg(60), omega: 0, t: 0 };
  for (let i = 0; i < 20; i++) simuliere(fest, DC(), MONTAGE({ p: 1 }), 0.05);
  assert.equal(fest.omega, 0);
});

test('Drahtende nicht blank ⇒ kein Strom', () => {
  const sim = { theta: deg(60), omega: 0, t: 0 };
  assert.equal(schritt(sim, DC(), MONTAGE({ blank: { H: false } })).I, 0);
});

test('Schleifkontakte: Ein Stift erreicht die Feder genau dann, wenn der Stromwender Kontakt gibt', async () => {
  const { kontaktInnen } = await import('../js/physik.js');
  const r = 4.5, pinR = 0.75;
  const ruhe = kontaktInnen(0, 0, PHYS.pStd, r, pinR);   // Totpunkt: kein Stift an der Feder
  for (const phiErr of [0, deg(30)]) {
    for (let d = 0; d < 360; d += 0.5) {
      const theta = deg(d);
      if (Math.abs(Math.abs(Math.sin(theta - phiErr)) - Math.sin(PHYS.alphaGap / 2)) < 1e-9) continue;   // genau auf der Grenze
      const beruehrt = kontaktInnen(theta, phiErr, PHYS.pStd, r, pinR) > ruhe + 1e-9;
      const c = kommutator(theta, phiErr);
      assert.equal(beruehrt, c !== 0, `${d}°, φ_err = ${Math.round(phiErr * 180 / Math.PI)}°`);
    }
  }
  // zu wenig Anpressdruck: Feder steht weiter außen, als ein Stift reicht
  assert.ok(kontaktInnen(deg(90), 0, 0.05, r, pinR) > r + pinR);
});

test('Nach dem Ausschalten läuft der Motor in etwa einer Sekunde aus', () => {
  const sim = { theta: deg(60), omega: 0, t: 0 };
  for (let i = 0; i < 40; i++) simuliere(sim, DC(), MONTAGE(), 0.05);
  let t = 0;
  while (sim.omega > 0 && t < 10) { simuliere(sim, { an: false }, MONTAGE(), 0.05); t += 0.05; }
  assert.ok(t <= 1.5, `Auslauf ${t.toFixed(2)} s`);
});
