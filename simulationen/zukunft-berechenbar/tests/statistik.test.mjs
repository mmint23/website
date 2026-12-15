// Tests ohne Browser (Kopie aus lineare-regression): npm test  bzw.  node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { regression, loss, korrelation, teilstriche, bereich, zahl, gleichung, leseEingabe } from '../js/regression/statistik.js';
import {
  zerlegeCsv, rateTrennzeichen, rateDezimal, leseZahl, leseDatum, hatKopfzeile, baueTabelle, filtere, punkteAus,
  werteListe, dekodiere,
} from '../js/regression/tabelle.js';

const nah = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

test('Regression: exakte Gerade wird gefunden, Loss dort 0', () => {
  const punkte = [1, 2, 3, 4].map(x => ({ x, y: 2 * x + 5 }));
  const { m, t } = regression(punkte);
  assert.ok(nah(m, 2) && nah(t, 5));
  assert.ok(nah(loss(punkte, m, t), 0));
});

test('Regression: Beispiel „Drei Punkte“ (1|2), (2|3), (3|5) aus Lektion 3', () => {
  const punkte = [{ x: 1, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 5 }];
  const { m, t } = regression(punkte);
  assert.ok(nah(m, 1.5) && nah(t, 1 / 3));
  // Lektion 2: y = 0,5x + 1 gegen y = 0,6x + 3
  assert.ok(nah(loss(punkte, 0.5, 1), 0.25 + 1 + 6.25));
  assert.ok(loss(punkte, m, t) < loss(punkte, 0.5, 1));
});

test('Regression ist das Minimum des Loss', () => {
  const punkte = [[1, 1], [2, 3], [4, 3], [5, 6], [7, 6]].map(([x, y]) => ({ x, y }));
  const { m, t } = regression(punkte);
  const l = loss(punkte, m, t);
  for (const [dm, dt] of [[0.01, 0], [-0.01, 0], [0, 0.05], [0, -0.05]]) assert.ok(loss(punkte, m + dm, t + dt) > l);
});

test('Korrelation', () => {
  assert.ok(nah(korrelation([1, 2, 3].map(x => ({ x, y: -x }))), -1));
  assert.ok(Number.isNaN(korrelation([{ x: 1, y: 1 }, { x: 2, y: 1 }])));
});

test('Achsen: schöne Teilstriche, Bereich mit und ohne Null', () => {
  assert.deepEqual(teilstriche(0, 10, 5), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(teilstriche(1850, 2020, 6).slice(0, 2), [1860, 1880]);
  const [a, b] = bereich([150, 190], true);
  assert.equal(a, 0);
  assert.ok(b >= 190);
  const [c] = bereich([150, 190]);
  assert.ok(c > 100 && c <= 150);
});

test('Zahlen im deutschen Format, Eingaben mit Komma', () => {
  assert.equal(zahl(1.5), '1,5');
  assert.equal(zahl(-0.25), '−0,25');
  assert.equal(zahl(12345.6, 1), '12\u202f345,6');
  assert.equal(gleichung(0.5, -1), 'y = 0,5·x − 1');
  assert.equal(zahl(0.0000335, 4), '0,0000335');
  assert.equal(leseEingabe('−0,6'), -0.6);
  assert.ok(Number.isNaN(leseEingabe('abc')));
});

test('CSV: Trennzeichen, Anführungszeichen, BOM, Zeilenumbruch in Zelle', () => {
  assert.equal(rateTrennzeichen('a;b;c\n1;2;3'), ';');
  assert.equal(rateTrennzeichen('a\tb\n1,5\t2'), '\t');
  assert.equal(rateTrennzeichen('x,y\n"1,5",2'), ',');
  const z = zerlegeCsv('﻿name,wert\n"Müller, Anna","1,5"\n"Zeile\nzwei",3\n', ',');
  assert.deepEqual(z, [['name', 'wert'], ['Müller, Anna', '1,5'], ['Zeile\nzwei', '3']]);
  assert.deepEqual(zerlegeCsv('a,"sagt ""hallo"""'), [['a', 'sagt "hallo"']]);
});

test('Zahlen: deutsches und englisches Format, Tausender, leere Werte', () => {
  assert.equal(rateDezimal(['1,5', '2,25', '3']), 'komma');
  assert.equal(rateDezimal(['1.5', '1,234.5']), 'punkt');
  assert.equal(rateDezimal(['1.234,5', '2,0']), 'komma');
  assert.equal(leseZahl('1.234,5', 'komma'), 1234.5);
  assert.equal(leseZahl('1,234.5', 'punkt'), 1234.5);
  assert.equal(leseZahl('12 345', 'punkt'), 12345);
  assert.equal(leseZahl('−3,5', 'komma'), -3.5);
  assert.equal(leseZahl('45%', 'punkt'), 45);
  assert.equal(leseZahl('1e3'), 1000);
  for (const leer of ['', 'NA', 'n/a', '-', '..']) assert.ok(Number.isNaN(leseZahl(leer)));
  assert.ok(Number.isNaN(leseZahl('AFG')));
});

test('Datum als Dezimaljahr', () => {
  assert.equal(leseDatum('2020-01-01'), 2020);
  assert.ok(nah(leseDatum('2021-07-02'), 2021.5, 0.01));
  assert.ok(nah(leseDatum('01.07.2021'), 2021.5, 0.01));
  assert.ok(nah(leseDatum('2000-01-01 12:00:00.000000'), 2000 + 0.5 / 366, 1e-6));
  assert.ok(Number.isNaN(leseDatum('2020')));
  assert.ok(Number.isNaN(leseDatum('hallo')));
});

test('Kopfzeile wird erkannt', () => {
  assert.equal(hatKopfzeile([['Jahr', 'Wert'], ['2000', '1,5']]), true);
  assert.equal(hatKopfzeile([['1', '2'], ['3', '4']]), false);
});

test('Echter Datensatz CO2-Temperatur: gemischte Zahlenformate je Spalte', () => {
  const text = fs.readFileSync(new URL('../daten/CO2-temperatur.csv', import.meta.url), 'utf8');
  const t = baueTabelle(zerlegeCsv(text));
  const sp = name => t.spalten.find(s => s.name.trim() === name);
  assert.equal(t.spalten.length, 8);
  assert.ok(t.anzahlZeilen > 100);
  assert.equal(sp('co2-concentration').typ, 'zahl');
  assert.equal(sp('co2-concentration').dezimal, 'komma');
  assert.ok(nah(sp('co2-concentration').werte[0], 284.00165));
  assert.equal(sp('change in temperature since 1850').dezimal, 'punkt');
  assert.ok(nah(sp('change in temperature since 1850').werte[0], -0.07787656));
  assert.equal(sp('c02-emission').werte[0], 1369598300);
  const x = t.spalten.findIndex(s => s.name === 'years since 1850');
  const y = t.spalten.findIndex(s => s.name.trim() === 'change in temperature since 1850');
  const { punkte, ohneWert } = punkteAus(t, x, y, filtere(t, []));
  assert.equal(ohneWert, 0);
  assert.equal(punkte.length, t.anzahlZeilen);
  assert.ok(regression(punkte).m > 0, 'Temperatur steigt');
});

test('Echter Datensatz BIP–Glück (OWID): Text-Spalten, leere Werte, Filter nach Land und Jahr', () => {
  const text = fs.readFileSync(new URL('../daten/bip-glueck.csv', import.meta.url), 'utf8');
  const t = baueTabelle(zerlegeCsv(text));
  const idx = name => t.spalten.findIndex(s => s.name === name);
  assert.equal(t.spalten[idx('Entity')].typ, 'text');
  assert.equal(t.spalten[idx('Year')].typ, 'zahl');
  assert.equal(t.spalten[idx('Life satisfaction')].typ, 'zahl');
  // nur Deutschland
  const de = filtere(t, [{ spalte: idx('Entity'), werte: new Set(['Germany']) }]);
  assert.ok(de.length > 10 && de.length < 100);
  // ein Jahr, alle Länder
  const jahr = filtere(t, [{ spalte: idx('Year'), werte: new Set([2019]) }]);
  const { punkte, ohneWert } = punkteAus(t, idx('GDP per capita'), idx('Life satisfaction'), jahr, idx('Entity'));
  assert.ok(punkte.length > 50, `${punkte.length} Länder`);
  assert.ok(ohneWert > 0, 'manche Länder ohne Wert');
  assert.ok(punkte.some(p => p.name === 'Germany'));
  assert.ok(korrelation(punkte) > 0.5, 'reiche Länder sind im Mittel zufriedener');
  assert.ok(werteListe(t.spalten[idx('Entity')]).length > 100);
});

test('Excel-CSV in Windows-1252: Umlaute bleiben erhalten', () => {
  const bytes = new Uint8Array([0x4c, 0xe4, 0x6e, 0x64, 0x65, 0x72]);   // „Länder“ in Windows-1252
  assert.equal(dekodiere(bytes), 'Länder');
  assert.equal(dekodiere(new TextEncoder().encode('Länder')), 'Länder');
});
