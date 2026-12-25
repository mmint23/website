// Tests ohne Browser: npm test (im Ordner website)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neueWand, anwenden, stand, sitzWeg, GRENZEN } from '../wand.js';

const lehrer = { kennung: 'lehrer', lehrer: true, sitz: 'L1' };
const anna = { kennung: 'anna1', lehrer: false, sitz: 'A1' };
const ben = { kennung: 'ben22', lehrer: false, sitz: 'B1' };
const karte = (id, extra = {}) => ({ typ: 'wand-karte', karte: { id, text: 'Idee', farbe: 'gelb', x: 10, y: 20, ...extra } });

test('Schüler gibt ein Kärtchen frei: alle sehen es, es gehört ihm', () => {
  const w = neueWand();
  const r = anwenden(w, anna, karte('karte01'), 1000);
  assert.equal(r.meldungen[0].an, 'alle');
  assert.equal(r.meldungen[0].nachricht.karte.von, 'anna1');
  assert.equal(stand(w, ben).karten.length, 1);
});

test('Eingaben werden geprüft: leer, zu lang, ungültige Id, Thema-Farbe nur für die Lehrkraft', () => {
  const w = neueWand();
  assert.ok(anwenden(w, anna, karte('karte01', { text: '   ' })).fehler);
  assert.ok(anwenden(w, anna, karte('../x')).fehler);
  anwenden(w, anna, karte('karte02', { text: 'x'.repeat(500), farbe: 'thema', x: 1e9 }));
  const k = w.karten.get('karte02');
  assert.equal(k.text.length, GRENZEN.TEXT);
  assert.equal(k.farbe, 'gelb');
  assert.equal(k.x, GRENZEN.KOORDINATE);
  anwenden(w, lehrer, karte('karte03', { farbe: 'thema' }));
  assert.equal(w.karten.get('karte03').farbe, 'thema');
});

test('Verschieben: eigenes ja, fremdes nein – außer „alle sortieren“; Lehrkraft immer', () => {
  const w = neueWand();
  anwenden(w, anna, karte('karte01'));
  assert.ok(anwenden(w, ben, { typ: 'wand-greifen', id: 'karte01' }).fehler);
  assert.ok(!anwenden(w, anna, { typ: 'wand-greifen', id: 'karte01' }).fehler);
  anwenden(w, anna, { typ: 'wand-loslassen', id: 'karte01', x: 5, y: 6 });
  assert.ok(!anwenden(w, lehrer, { typ: 'wand-greifen', id: 'karte01' }).fehler);
  anwenden(w, lehrer, { typ: 'wand-loslassen', id: 'karte01', x: 7, y: 8 });
  assert.ok(anwenden(w, ben, { typ: 'wand-sortieren', wert: 'alle' }).fehler, 'nur die Lehrkraft');
  anwenden(w, lehrer, { typ: 'wand-sortieren', wert: 'alle' });
  assert.ok(!anwenden(w, ben, { typ: 'wand-greifen', id: 'karte01' }).fehler);
});

test('Festhalten: Wer greift, bewegt; die anderen bekommen die Position, ein Zweiter wird abgewiesen', () => {
  const w = neueWand();
  anwenden(w, lehrer, karte('karte01'));
  anwenden(w, lehrer, { typ: 'wand-greifen', id: 'karte01' }, 0);
  const zweiter = { ...lehrer, sitz: 'L2' };   // zweite Lehrerseite (z. B. iPad)
  const r = anwenden(w, zweiter, { typ: 'wand-greifen', id: 'karte01' }, 100);
  assert.match(r.fehler, /verschiebt/);
  assert.equal(r.zurueck.id, 'karte01');
  const b = anwenden(w, lehrer, { typ: 'wand-bewegen', id: 'karte01', x: 300, y: 400 }, 200);
  assert.deepEqual(b.meldungen[0], { an: 'andere', nachricht: { typ: 'wand-pos', id: 'karte01', x: 300, y: 400 } });
  assert.equal(anwenden(w, zweiter, { typ: 'wand-bewegen', id: 'karte01', x: 0, y: 0 }).fehler, null, 'ohne Sperre still verworfen');
  assert.equal(w.karten.get('karte01').x, 300);
  // Sperre läuft ab, wenn sich nichts bewegt
  assert.ok(!anwenden(w, zweiter, { typ: 'wand-greifen', id: 'karte01' }, 200 + GRENZEN.SPERRE + 1).fehler);
});

test('Gerät weg: seine Sperren werden gelöst', () => {
  const w = neueWand();
  anwenden(w, anna, karte('karte01'));
  anwenden(w, anna, { typ: 'wand-greifen', id: 'karte01' });
  const m = sitzWeg(w, 'A1');
  assert.equal(m.length, 1);
  assert.equal(w.sperren.size, 0);
});

test('Entfernen: Lehrkraft jedes, Schüler nur eigene; Linien verschwinden mit', () => {
  const w = neueWand();
  anwenden(w, anna, karte('karte01'));
  anwenden(w, ben, karte('karte02'));
  anwenden(w, lehrer, { typ: 'wand-linie', von: 'karte01', nach: 'karte02' });
  assert.equal(w.linien.size, 1);
  assert.ok(anwenden(w, ben, { typ: 'wand-loeschen', id: 'karte01' }).fehler);
  const r = anwenden(w, lehrer, { typ: 'wand-loeschen', id: 'karte01' });
  assert.deepEqual(r.meldungen[0].nachricht, { typ: 'wand-weg', id: 'karte01', linien: ['karte01-karte02'] });
  assert.equal(w.linien.size, 0);
  assert.ok(!anwenden(w, ben, { typ: 'wand-loeschen', id: 'karte02' }).fehler);
});

test('Linien: nur mit Erlaubnis, keine doppelten, nicht zu sich selbst', () => {
  const w = neueWand();
  anwenden(w, anna, karte('karte01'));
  anwenden(w, anna, karte('karte02'));
  assert.ok(anwenden(w, anna, { typ: 'wand-linie', von: 'karte01', nach: 'karte02' }).fehler);
  anwenden(w, lehrer, { typ: 'wand-linie', von: 'karte02', nach: 'karte01' });
  anwenden(w, lehrer, { typ: 'wand-linie', von: 'karte01', nach: 'karte02' });
  assert.equal(w.linien.size, 1);
  assert.ok(anwenden(w, lehrer, { typ: 'wand-linie', von: 'karte01', nach: 'karte01' }).fehler);
});

test('Text ändern nur am eigenen Kärtchen; Grenze je Gerät', () => {
  const w = neueWand();
  anwenden(w, anna, karte('karte01'));
  assert.ok(anwenden(w, lehrer, { typ: 'wand-text', id: 'karte01', text: 'neu' }).fehler);
  anwenden(w, anna, { typ: 'wand-text', id: 'karte01', text: 'neu', farbe: 'blau' });
  assert.equal(w.karten.get('karte01').text, 'neu');
  for (let i = 2; i <= GRENZEN.KARTEN_JE_GERAET; i++) anwenden(w, anna, karte(`karte${String(i).padStart(2, '0')}`));
  assert.match(anwenden(w, anna, karte('karte99')).fehler, /viele/);
});

test('Speichern und Laden: ungültige Einträge fallen weg', () => {
  const w = neueWand();
  const r = anwenden(w, lehrer, {
    typ: 'wand-laden',
    karten: [{ id: 'karte01', text: 'A', x: 1, y: 2 }, { id: 'karte02', text: 'B' }, { id: 'böse!', text: 'C' }, { id: 'karte03', text: '' }],
    linien: [{ von: 'karte01', nach: 'karte02' }, { von: 'karte01', nach: 'fehlt' }],
  });
  assert.equal(r.meldungen[0].an, 'stand');
  assert.equal(w.karten.size, 2);
  assert.equal(w.linien.size, 1);
  assert.ok(anwenden(w, anna, { typ: 'wand-laden', karten: [] }).fehler);
});
