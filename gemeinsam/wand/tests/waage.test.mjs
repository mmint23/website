// Tests ohne Browser: npm test (im Ordner website)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueWaage, anwenden, stand, summen, neigung, GRENZEN } from '../waage.js';

const lehrer = { kennung: 'lehrer', lehrer: true };
const anna = { kennung: 'anna1', lehrer: false };
const ben = { kennung: 'ben22', lehrer: false };
const neu = (id, extra = {}) => ({ typ: 'waage-karte', karte: { id, text: 'Weil …', gewicht: 2, ...extra } });
const winkel = w => neigung(summen(w.argumente.values()));

test('Neues Argument landet in der Ablage und bewegt die Waage nicht', () => {
  const w = neueWaage();
  const r = anwenden(w, anna, neu('argument1', { ort: 'pro' }));
  assert.equal(r.meldungen[0].nachricht.karte.ort, 'ablage');
  assert.equal(r.meldungen[0].nachricht.karte.von, 'anna1');
  assert.equal(winkel(w), 0);
  assert.equal(stand(w, ben).argumente.length, 1);
});

test('Auflegen darf nur die Lehrkraft; zuletzt Aufgelegtes steht am Ende', () => {
  const w = neueWaage();
  anwenden(w, anna, neu('argument1'));
  anwenden(w, anna, neu('argument2'));
  assert.ok(anwenden(w, anna, { typ: 'waage-legen', id: 'argument1', ort: 'pro' }).fehler);
  assert.ok(anwenden(w, lehrer, { typ: 'waage-legen', id: 'argument1', ort: 'dach' }).fehler);
  assert.equal(anwenden(w, lehrer, { typ: 'waage-legen', id: 'argument1', ort: 'pro' }).meldungen[0].nachricht.ansEnde, true);
  assert.deepEqual([...w.argumente.keys()], ['argument2', 'argument1']);
});

test('Neigung: schwerere Seite sinkt, gleich schwer ist waagrecht, nie über den Anschlag', () => {
  assert.equal(neigung({ pro: 4, contra: 4 }), 0);
  assert.ok(neigung({ pro: 5, contra: 2 }) < 0, 'Pro (links) sinkt');
  assert.ok(neigung({ pro: 2, contra: 5 }) > 0);
  assert.ok(neigung({ pro: 0, contra: 1 }) > 1, 'schon ein Punkt ist sichtbar');
  assert.ok(neigung({ pro: 0, contra: 3 }) > neigung({ pro: 0, contra: 2 }));
  assert.ok(neigung({ pro: 0, contra: 1000 }) <= 12);
});

test('Gewicht: Schreiber und Lehrkraft, andere nicht; nur ganze Zahlen von 1 bis 5', () => {
  const w = neueWaage();
  anwenden(w, anna, neu('argument1'));
  anwenden(w, lehrer, { typ: 'waage-legen', id: 'argument1', ort: 'contra' });
  const vorher = winkel(w);
  assert.ok(anwenden(w, ben, { typ: 'waage-gewicht', id: 'argument1', gewicht: 5 }).fehler);
  for (const gewicht of [0, 6, 2.5, '3', NaN]) assert.ok(anwenden(w, anna, { typ: 'waage-gewicht', id: 'argument1', gewicht }).fehler);
  assert.ok(!anwenden(w, anna, { typ: 'waage-gewicht', id: 'argument1', gewicht: 4 }).fehler);
  assert.ok(winkel(w) > vorher);
  assert.ok(!anwenden(w, lehrer, { typ: 'waage-gewicht', id: 'argument1', gewicht: 1 }).fehler);
  assert.deepEqual(summen(w.argumente.values()), { pro: 0, contra: 1 });
});

test('Text nur vom Schreiber, Entfernen von Schreiber oder Lehrkraft, Thema und Leeren nur Lehrkraft', () => {
  const w = neueWaage();
  anwenden(w, anna, neu('argument1'));
  assert.ok(anwenden(w, lehrer, { typ: 'waage-text', id: 'argument1', text: 'neu' }).fehler);
  anwenden(w, anna, { typ: 'waage-text', id: 'argument1', text: 'neu', gewicht: 5 });
  assert.equal(w.argumente.get('argument1').text, 'neu');
  assert.equal(w.argumente.get('argument1').gewicht, 5);
  assert.ok(anwenden(w, ben, { typ: 'waage-loeschen', id: 'argument1' }).fehler);
  assert.ok(anwenden(w, ben, { typ: 'waage-frage', frage: 'Unsinn' }).fehler);
  assert.ok(anwenden(w, ben, { typ: 'waage-leeren' }).fehler);
  anwenden(w, lehrer, { typ: 'waage-frage', frage: '  Handyverbot? ' });
  assert.equal(w.frage, 'Handyverbot?');
  assert.ok(!anwenden(w, anna, { typ: 'waage-loeschen', id: 'argument1' }).fehler);
  anwenden(w, lehrer, { typ: 'waage-leeren' });
  assert.equal(w.frage, '');
});

test('Eingaben werden geprüft; Grenze je Gerät', () => {
  const w = neueWaage();
  assert.ok(anwenden(w, anna, neu('../x')).fehler);
  assert.ok(anwenden(w, anna, neu('argument1', { text: ' ' })).fehler);
  anwenden(w, anna, neu('argument1', { text: 'x'.repeat(500), gewicht: 99 }));
  assert.equal(w.argumente.get('argument1').text.length, GRENZEN.TEXT);
  assert.equal(w.argumente.get('argument1').gewicht, 3);
  for (let i = 2; i <= GRENZEN.ARGUMENTE_JE_GERAET; i++) assert.ok(!anwenden(w, anna, neu(`argument${i}`)).fehler);
  assert.match(anwenden(w, anna, neu('argument99')).fehler, /viele/);
});

test('Speichern und Laden: Stand bleibt gleich, ungültige Einträge fallen weg', () => {
  const w = neueWaage();
  anwenden(w, lehrer, { typ: 'waage-frage', frage: 'Thema' });
  anwenden(w, anna, neu('argument1'));
  anwenden(w, lehrer, { typ: 'waage-legen', id: 'argument1', ort: 'pro' });
  const gespeichert = JSON.parse(JSON.stringify(stand(w, lehrer)));
  gespeichert.argumente.push({ id: 'böse!', text: 'C' }, { id: 'argument3', text: '' }, null);
  const b = neueWaage();
  assert.equal(anwenden(b, lehrer, { ...gespeichert, typ: 'waage-laden' }).meldungen[0].an, 'stand');
  assert.deepEqual(b, w);
  assert.ok(anwenden(b, anna, { typ: 'waage-laden', argumente: [] }).fehler);
});
