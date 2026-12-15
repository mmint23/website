// Tests ohne Browser: npm test  bzw.  node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  START, tokenisiere, saetze, baueModell, verteilung, verteilungFuer, kontextText, kontextStatistik, bruchText,
  leseBruch, zufall, mitTemperatur, ziehe, erzeuge, kopiert, teste, baum,
} from '../js/sprache/modell.js';
import { TEXTE, MINI_TEXT } from '../js/sprache/texte-maerchen.js';

const nah = (a, b, eps = 1e-12) => Math.abs(a - b) < eps;
const p = (v, wort) => (v.eintraege.find(e => e.wort === wort)?.anzahl ?? 0) / v.summe;

test('Tokenisierung: Satzzeichen eigene Tokens, Anführungszeichen und Klammern weg, klein', () => {
  assert.deepEqual(tokenisiere('Der Hund bellt. „Komm, Rotkäppchen!“ (sagte sie)'),
    ['der', 'hund', 'bellt', '.', 'komm', ',', 'rotkäppchen', '!', 'sagte', 'sie']);
  assert.deepEqual(tokenisiere('Der Hund', true), ['Der', 'Hund']);
  assert.deepEqual(tokenisiere('Schnee-Weißchen – ja; nein: gut?'), ['schnee-weißchen', 'ja', ';', 'nein', ':', 'gut', '?']);
  assert.deepEqual(saetze(tokenisiere('A b. C! d')), [['a', 'b', '.'], ['c', '!'], ['d']]);
});

test('Lektion 1: Prüfwerte des Mini-Texts', () => {
  const m = baueModell(tokenisiere(MINI_TEXT));
  const vStart = verteilung(m, [], 1);
  assert.equal(vStart.kontext[0], START);
  assert.ok(nah(p(vStart, 'der'), 3 / 4));
  assert.ok(nah(p(verteilung(m, ['der'], 1), 'hund'), 1));
  const vHund = verteilung(m, ['der', 'hund'], 1);
  assert.ok(nah(p(vHund, 'bellt'), 1 / 3) && nah(p(vHund, 'schläft'), 1 / 3) && nah(p(vHund, 'frisst'), 1 / 3));
  // Pfad „Der Hund schläft.“ = 3/4 · 1 · 1/3 · 1
  const b = baum(m);
  const der = b.find(k => k.wort === 'der'), hund = der.kinder[0], schlaeft = hund.kinder.find(k => k.wort === 'schläft');
  const pfad = [der, hund, schlaeft, schlaeft.kinder[0]].map(k => k.zaehler / k.nenner);
  assert.deepEqual(pfad.map(x => Math.round(x * 1000) / 1000), [0.75, 1, 0.333, 1]);
  assert.equal(schlaeft.kinder[0].wort, '.');
});

test('Wahrscheinlichkeiten summieren sich in jedem Kontext zu 1 (alle Märchen, n = 0 … 3, auch mit Temperatur)', () => {
  const m = baueModell(tokenisiere(TEXTE.alle.text));
  let kontexte = 0;
  for (let k = 0; k <= 3; k++) {
    for (const tabelle of m.zaehlung[k].values()) {
      const eintraege = [...tabelle].map(([wort, anzahl]) => ({ wort, anzahl }));
      const summe = eintraege.reduce((s, e) => s + e.anzahl, 0);
      assert.ok(nah(eintraege.reduce((s, e) => s + e.anzahl / summe, 0), 1, 1e-9));
      for (const T of [0, 0.5, 1, 2]) assert.ok(nah(mitTemperatur(eintraege, T).reduce((s, e) => s + e.p, 0), 1, 1e-9));
      kontexte++;
    }
  }
  assert.ok(kontexte > 5000);
});

test('Vorbereitete Märchen haben jeweils mindestens 1000 Wörter', () => {
  for (const k of ['rotkaeppchen', 'haensel', 'frosch']) {
    assert.ok(tokenisiere(TEXTE[k].text).filter(t => /\p{L}/u.test(t)).length >= 1000, k);
  }
});

test('Rückfall auf kürzeren Kontext, wenn der Kontext nie vorkam', () => {
  const m = baueModell(tokenisiere(TEXTE.rotkaeppchen.text));
  const v = verteilungFuer(m, 'der alte wolf', 3);
  assert.ok(v.n < 3, 'Kontext der alten wolf gibt es nicht');
  assert.equal(kontextText(v.rueckfall[0]), 'der alte wolf');
  assert.ok(v.eintraege.length > 0);
  const nichts = verteilungFuer(m, 'quantencomputer', 1);
  assert.equal(nichts.n, 0, 'unbekanntes Wort: alle Wörter nach Häufigkeit');
  assert.equal(kontextText([START, START, 'der']), '▶ Satzanfang der');
});

test('Kontextstatistik: mehr Kontext, mehr Kontexte mit nur einem Folgewort', () => {
  const m = baueModell(tokenisiere(TEXTE.alle.text));
  const s = [1, 2, 3].map(n => kontextStatistik(m, n));
  assert.ok(s[0].anzahl < s[1].anzahl && s[1].anzahl < s[2].anzahl);
  assert.ok(s[0].anteilEindeutig < s[1].anteilEindeutig && s[1].anteilEindeutig < s[2].anteilEindeutig);
});

test('Brüche', () => {
  assert.equal(bruchText(1, 3), '1/3 ≈ 33,3 %');
  assert.equal(bruchText(6, 8), '3/4 = 75 %');
  assert.equal(bruchText(4, 4), '1 = 100 %');
  assert.ok(nah(leseBruch('1/3'), 1 / 3));
  assert.equal(leseBruch('0,25'), 0.25);
  assert.equal(leseBruch('25 %'), 0.25);
  assert.ok(Number.isNaN(leseBruch('drei')));
});

test('Temperatur: T = 0 nur das häufigste, T = 1 unverändert, T = 2 flacher', () => {
  const e = [{ wort: 'a', anzahl: 9 }, { wort: 'b', anzahl: 1 }];
  assert.deepEqual(mitTemperatur(e, 0).map(x => x.p), [1, 0]);
  assert.ok(nah(mitTemperatur(e, 1)[0].p, 0.9));
  assert.ok(nah(mitTemperatur(e, 2)[0].p, 3 / 4), '9^(1/2) = 3, 1^(1/2) = 1');
  assert.ok(nah(mitTemperatur(e, 0.5)[0].p, 81 / 82));
});

test('Würfeln: Zufallszahl r wählt den Abschnitt des Zahlenstrahls', () => {
  const v = [{ wort: 'a', p: 0.5 }, { wort: 'b', p: 0.25 }, { wort: 'c', p: 0.25 }];
  assert.equal(ziehe(v, 0.1).wort, 'a');
  assert.equal(ziehe(v, 0.5).wort, 'b');
  assert.equal(ziehe(v, 0.999).wort, 'c');
});

test('Mit festem Startwert immer derselbe Text', () => {
  const m = baueModell(tokenisiere(TEXTE.alle.text));
  const a = erzeuge(m, { n: 2, anzahl: 40, rand: zufall(42) }).map(s => s.wort);
  const b = erzeuge(m, { n: 2, anzahl: 40, rand: zufall(42) }).map(s => s.wort);
  const c = erzeuge(m, { n: 2, anzahl: 40, rand: zufall(43) }).map(s => s.wort);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.length, 40);
  assert.deepEqual(erzeuge(m, { n: 1, anzahl: 10, rand: zufall('wissenschaftswoche') }).map(s => s.wort),
    erzeuge(m, { n: 1, anzahl: 10, rand: zufall('wissenschaftswoche') }).map(s => s.wort));
});

test('Bei T = 0 dreht sich der Text im Kreis', () => {
  const m = baueModell(tokenisiere(TEXTE.rotkaeppchen.text));
  const w = erzeuge(m, { n: 1, anzahl: 60, T: 0, rand: zufall(1) }).map(s => s.wort);
  const sieben = new Set();
  let wiederholt = false;
  for (let i = 0; i + 7 <= w.length; i++) {
    const k = w.slice(i, i + 7).join(' ');
    if (sieben.has(k)) wiederholt = true;
    sieben.add(k);
  }
  assert.ok(wiederholt);
});

test('Kopiert: wörtliche 5-Wort-Folgen werden erkannt', () => {
  const original = tokenisiere('es war einmal eine kleine süße dirne . die hatte jedermann lieb .');
  const r = kopiert(original, tokenisiere('es war einmal eine kleine katze .'));
  assert.equal(r.treffer, 1);
  assert.deepEqual([...r.kopiert], [0, 1, 2, 3, 4]);
});

test('Testen: Aufteilung am Satzende, reproduzierbare Trefferquote, mehr Kontext → mehr unbekannt', () => {
  const tokens = tokenisiere(TEXTE.alle.text);
  const t1 = teste(tokens, 0.8, 1), t1b = teste(tokens, 0.8, 1), t3 = teste(tokens, 0.8, 3);
  assert.equal(t1.trefferquote, t1b.trefferquote);
  assert.ok(['.', '!', '?'].includes(tokens[t1.grenze - 1]));
  assert.equal(t1.stellen.length, tokens.length - t1.grenze);
  assert.ok(t1.trefferquote > 0.1 && t1.trefferquote < 0.6, `${t1.trefferquote}`);
  assert.ok(t3.anteilUnbekannt > t1.anteilUnbekannt);
});
