// Tests ohne Browser: node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baueFunktion, normalisiere, newtonSchritte } from '../js/funktion.js';

const nah = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('Terme in Schulschreibweise', () => {
  assert.ok(nah(baueFunktion('x^3 - x - 2')(2), 4));
  assert.ok(nah(baueFunktion('x³ − 2x + 2')(1), 1));
  assert.ok(nah(baueFunktion('3ln(x)-5')(Math.E), -2));
  assert.ok(nah(baueFunktion('5x·e^(-x)')(1), 5 / Math.E));
  assert.ok(nah(baueFunktion('cos(x) − x')(0), 1));
  assert.ok(nah(baueFunktion('1/3x^3 - x^2 - 1/3')(3), 9 - 9 - 1 / 3));
  assert.ok(nah(baueFunktion('0,000004x^3 - 0,00155x^2 + 0,2146x - 12,375')(100), 4 - 15.5 + 21.46 - 12.375));
  assert.ok(nah(baueFunktion('2(x+1)')(1), 4));
  assert.ok(nah(baueFunktion('x**2 - 2')(2), 2), 'auch die alte Schreibweise mit **');
  assert.equal(normalisiere('2pi x'), '2*pi*x');
});

test('Ungültige Terme werden abgelehnt (kein beliebiger Code)', () => {
  assert.throws(() => baueFunktion('alert(1)'), /Unbekannt/);
  assert.throws(() => baueFunktion('x; fetch("y")'), /Unbekannt/);
  assert.throws(() => baueFunktion('constructor'), /Unbekannt/);
  assert.throws(() => baueFunktion('(x+'), /unvollständig/);
  assert.throws(() => baueFunktion(''), /Term/);
});

test('Newtonverfahren findet Nullstellen', () => {
  const s = newtonSchritte(baueFunktion('x^2 - 2'), 2);
  assert.ok(nah(s[s.length - 1].xNeu, Math.SQRT2, 1e-9));
  const t = newtonSchritte(baueFunktion('3ln(x) - 5'), 0.2);
  assert.ok(nah(t[t.length - 1].xNeu, Math.exp(5 / 3), 1e-6));
  // Abschlussaufgabe: T(x) = 2
  const k = newtonSchritte(baueFunktion('0,000004x^3 - 0,00155x^2 + 0,2146x - 12,375 - 2'), 200);
  assert.ok(Math.abs(k[k.length - 1].xNeu - 200) < 60);
});

test('x³ − 2x + 2 ab x₀ = 0 springt hin und her (Lernaufgabe 6)', () => {
  const s = newtonSchritte(baueFunktion('x^3 - 2x + 2'), 0, 6);
  assert.ok(nah(s[0].xNeu, 1) && nah(s[1].xNeu, 0), 'Zyklus 0 → 1 → 0');
});
