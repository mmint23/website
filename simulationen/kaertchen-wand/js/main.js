// ------------------------------------------------------------------
// Kärtchen-Wand: Schüler schreiben Kärtchen, legen sie zuerst nur auf ihrem eigenen Bildschirm ab (Entwurf) und geben
// sie dann frei – ab da sehen alle sie live. Die Lehrkraft kann jedes Kärtchen entfernen, verschieben und
// verbinden (Mindmap) und das Sortieren für alle freigeben.
//
// Rollen (gemeinsam/verbindung.js): Lehrerseite …/kaertchen-wand/?lehrer (über den Abgabe-Server, npm start),
// Schüler über den QR-Code (?raum=…). Ohne Server: Einzelgerät-Modus – alles nur auf diesem Gerät, mit denselben
// Regeln (gemeinsam/wand/wand.js), gespeichert im Browser.
//
// Zweiter Reiter: Argumentationswaage (waage.js), im selben Raum und über dieselbe Verbindung.
// ------------------------------------------------------------------
import { verbindungStarten, aufNachricht, aufStatus, senden, adresseFuer, raum, speicher } from '../../../gemeinsam/verbindung.js';
import { setLinkUrl, showLink } from '../../../gemeinsam/link.js';
import { initLaser } from '../../../gemeinsam/laser/laser.js';
import { neueWand, anwenden, stand, darfBewegen, darfVerbinden, GRENZEN } from '../../../gemeinsam/wand/wand.js';
import { Flaeche } from './flaeche.js';
import { waageStarten, waageZeigen, waageEinzel } from './waage.js';

const $ = id => document.getElementById(id);
const neueId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join('');
const ID_KARTE = 'kaertchen-wand';

// Spiegel des gemeinsamen Stands (für die Rechte) und eigene Entwürfe
const w = { ich: null, lehrer: false, sortieren: 'lehrer', karten: new Map() };
let entwuerfe = new Map();
let einzel = null;   // Einzelgerät-Modus: eigene Wand im Browser
let online = false;
let ersteAnsicht = true;   // beim ersten Stand alle Kärtchen ins Bild holen

initLaser();

const flaeche = new Flaeche($('flaeche'), {
  darfBewegen: k => k.entwurf || darfBewegen(w, akteur(), k.daten),
  darfVerbinden: () => darfVerbinden(w, akteur()),
  greifen: k => { if (!k.entwurf) schicke({ typ: 'wand-greifen', id: k.daten.id }); },
  bewegen: (k, x, y) => { if (!k.entwurf) schicke({ typ: 'wand-bewegen', id: k.daten.id, x, y }); },
  loslassen: (k, x, y) => {
    if (k.entwurf) { entwuerfe.get(k.daten.id).x = x; entwuerfe.get(k.daten.id).y = y; entwuerfeSpeichern(); }
    else {
      const karte = w.karten.get(k.daten.id);
      if (karte) Object.assign(karte, { x: Math.round(x), y: Math.round(y) });
      schicke({ typ: 'wand-loslassen', id: k.daten.id, x, y });
      sichern();
    }
  },
  knoepfe: k => knoepfeFuer(k),
  verbinden: (a, b) => schicke({ typ: 'wand-linie', von: a.daten.id, nach: b.daten.id }),
  linieWeg: l => schicke({ typ: 'wand-linie-weg', id: l.id }),
  hinweis: text => meldung(text),
});

const akteur = () => ({ kennung: w.ich, lehrer: w.lehrer, sitz: 'ich' });

// ---------- Senden: an den Server oder an die eigene Wand im Browser ----------
function schicke(nachricht) {
  if (einzel) {
    const r = anwenden(einzel, { kennung: 'lehrer', lehrer: true, sitz: 'ich' }, nachricht);
    if (r.fehler) return empfange({ typ: 'wand-fehler', text: r.fehler, zurueck: r.zurueck, id: nachricht.id });
    // (Meldungen nur „an die anderen“ gibt es auf einem einzelnen Gerät nicht)
    for (const m of r.meldungen) if (m.an !== 'andere') empfange(m.an === 'stand' ? stand(einzel, { kennung: 'lehrer', lehrer: true }) : m.nachricht);
    if (!['wand-bewegen', 'wand-greifen'].includes(nachricht.typ)) einzelSpeichern();
    return true;
  }
  if (!senden(nachricht)) { meldung('Keine Verbindung zum Lehrer-Laptop – bitte gleich noch einmal versuchen.'); return false; }
  return true;
}

// ---------- Empfangen ----------
function empfange(n) {
  switch (n.typ) {
    case 'wand-stand':
      Object.assign(w, { ich: n.ich, lehrer: n.lehrer, sortieren: n.sortieren });
      w.karten = new Map(n.karten.map(k => [k.id, k]));
      flaeche.leeren();
      for (const k of n.karten) flaeche.setzeKarte(k);
      for (const l of n.linien) flaeche.setzeLinie(l);
      for (const id of n.gesperrt ?? []) flaeche.fremdGesperrt(id, true);
      for (const e of entwuerfe.values()) flaeche.setzeKarte(e, { entwurf: true });
      ersteAnsichtZeigen();
      leisteAktualisieren();
      if (w.lehrer && !einzel) sicherungAnbieten(n);
      break;
    case 'wand-karte': {
      w.karten.set(n.karte.id, n.karte);
      if (entwuerfe.delete(n.karte.id)) entwuerfeSpeichern();
      // eigene Bewegungen nicht durch das Echo zurücksetzen (bei 'alle' kommt die Karte auch an den Absender)
      flaeche.setzeKarte(n.karte);
      leisteAktualisieren();
      break;
    }
    case 'wand-pos': {
      const k = w.karten.get(n.id);
      if (k) { k.x = n.x; k.y = n.y; }
      flaeche.zielPos(n.id, n.x, n.y, n.ende);
      if (n.ende) sichern();
      break;
    }
    case 'wand-gesperrt': flaeche.fremdGesperrt(n.id, n.an); break;
    case 'wand-weg': {
      const k = w.karten.get(n.id);
      w.karten.delete(n.id);
      flaeche.entferneKarte(n.id);
      if (k && k.von === w.ich && !w.lehrer) meldung('Ein Kärtchen von dir wurde entfernt.');
      leisteAktualisieren();
      break;
    }
    case 'wand-linie': flaeche.setzeLinie(n.linie); sichern(); break;
    case 'wand-linie-weg': flaeche.entferneLinie(n.id); sichern(); break;
    case 'wand-sortieren':
      w.sortieren = n.wert;
      if (!w.lehrer) meldung(n.wert === 'alle' ? 'Ihr dürft jetzt alle Kärtchen verschieben und verbinden.' : 'Verschieben dürft ihr jetzt nur noch eure eigenen Kärtchen.', true);
      leisteAktualisieren();
      break;
    case 'wand-leer':
      w.karten.clear();
      flaeche.leeren();
      leisteAktualisieren();
      break;
    case 'wand-fehler':
      if (n.zurueck) flaeche.springe(n.zurueck.id, n.zurueck.x, n.zurueck.y);
      meldung(n.text);
      break;
  }
}
for (const typ of ['wand-stand', 'wand-karte', 'wand-pos', 'wand-gesperrt', 'wand-weg', 'wand-linie', 'wand-linie-weg', 'wand-sortieren', 'wand-leer', 'wand-fehler']) {
  aufNachricht(typ, n => empfange(n));
}
aufNachricht('online', n => { $('online').textContent = `${n.anzahl} Schülergerät${n.anzahl === 1 ? '' : 'e'} verbunden`; });

// ---------- Knöpfe am ausgewählten Kärtchen ----------
function knoepfeFuer(k) {
  const d = k.daten, liste = [];
  if (k.entwurf) {
    liste.push({ text: 'Freigeben', titel: 'Für alle sichtbar machen', art: 'freigeben', aktion: () => freigeben([d.id]) });
    liste.push({ text: '✎', titel: 'Bearbeiten', aktion: () => bearbeiten(k) });
    liste.push({ text: '×', titel: 'Wegwerfen', art: 'weg', aktion: () => { entwuerfe.delete(d.id); entwuerfeSpeichern(); flaeche.entferneKarte(d.id); leisteAktualisieren(); } });
    return liste;
  }
  if (d.von === w.ich) liste.push({ text: '✎', titel: 'Bearbeiten', aktion: () => bearbeiten(k) });
  if (darfVerbinden(w, akteur())) liste.push({ text: '🔗', titel: 'Mit einem anderen Kärtchen verbinden', aktion: () => { verbindenModus(true); flaeche.tippeKarte(k); } });
  if (w.lehrer || d.von === w.ich) {
    liste.push({ text: '×', titel: w.lehrer && d.von !== w.ich ? 'Entfernen' : 'Zurückziehen', art: 'weg', aktion: () => schicke({ typ: 'wand-loeschen', id: d.id }) });
  }
  return liste;
}

// ---------- Schreiben ----------
let farbe = 'gelb';
function farbenZeigen() {
  const farben = ['gelb', 'gruen', 'blau', 'rosa', 'orange', 'weiss', ...(w.lehrer ? ['thema'] : [])];
  $('farben').innerHTML = farben.map(f => `<button type="button" class="farbe farbe-${f}" data-farbe="${f}" aria-pressed="${f === farbe}"
    title="${f === 'thema' ? 'Thema (groß, für die Mitte der Mindmap)' : f}">${f === 'thema' ? 'Thema' : ''}</button>`).join('');
}
$('farben').addEventListener('click', e => {
  const b = e.target.closest('[data-farbe]');
  if (!b) return;
  farbe = b.dataset.farbe;
  farbenZeigen();
});

let bearbeitet = null;   // Kärtchen, das gerade im Schreibfeld bearbeitet wird
$('schreiben').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('text').value.trim().slice(0, GRENZEN.TEXT);
  if (!text) return;
  const name = $('name').value.trim();
  speicher('wand-name', name);
  if (bearbeitet) {
    const k = bearbeitet;
    if (k.entwurf) { Object.assign(entwuerfe.get(k.daten.id), { text, farbe }); entwuerfeSpeichern(); flaeche.setzeKarte(entwuerfe.get(k.daten.id), { entwurf: true }); }
    else schicke({ typ: 'wand-text', id: k.daten.id, text, farbe });
    bearbeitungEnde();
    return;
  }
  const platz = farbe === 'thema' ? flaeche.freierPlatz(280, 110) : flaeche.freierPlatz();
  const karte = { id: neueId(), text, farbe, name, x: platz.x, y: platz.y };
  if (w.lehrer) schicke({ typ: 'wand-karte', karte });   // Lehrkraft heftet direkt an
  else {
    entwuerfe.set(karte.id, karte);
    entwuerfeSpeichern();
    flaeche.setzeKarte(karte, { entwurf: true });
  }
  $('text').value = '';
  $('text').focus();
  leisteAktualisieren();
});
$('text').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('schreiben').requestSubmit(); } });
$('abbrechen').addEventListener('click', bearbeitungEnde);

function bearbeiten(k) {
  bearbeitet = k;
  $('text').value = k.daten.text;
  farbe = k.daten.farbe;
  farbenZeigen();
  $('ablegen').textContent = 'Ändern';
  $('abbrechen').hidden = false;
  $('text').focus();
}
function bearbeitungEnde() {
  bearbeitet = null;
  $('text').value = '';
  $('abbrechen').hidden = true;
  leisteAktualisieren();
}

function freigeben(ids) {
  for (const id of ids) {
    const e = entwuerfe.get(id);
    if (e) schicke({ typ: 'wand-karte', karte: { ...e, name: $('name').value.trim() } });
  }
}
$('alleFreigeben').addEventListener('click', () => freigeben([...entwuerfe.keys()]));

// ---------- Entwürfe (nur dieses Gerät, auch nach Neuladen) ----------
const entwurfSchluessel = () => `wand-entwuerfe|${raum}`;
function entwuerfeLaden() {
  try { entwuerfe = new Map(JSON.parse(speicher(entwurfSchluessel()) ?? '[]').map(e => [e.id, e])); } catch { entwuerfe = new Map(); }
}
const entwuerfeSpeichern = () => speicher(entwurfSchluessel(), JSON.stringify([...entwuerfe.values()]));

// ---------- Werkzeuge der Lehrkraft ----------
function verbindenModus(an) {
  flaeche.setzeVerbinden(an);
  $('verbinden').setAttribute('aria-pressed', String(an));
  $('hinweisVerbinden').hidden = !an;
}
$('verbinden').addEventListener('click', () => verbindenModus($('verbinden').getAttribute('aria-pressed') !== 'true'));
$('allesZeigen').addEventListener('click', () => flaeche.allesZeigen());
$('zoomEin').addEventListener('click', () => flaeche.zoome(1.25));
$('zoomAus').addEventListener('click', () => flaeche.zoome(0.8));
$('sortieren').addEventListener('click', () => schicke({ typ: 'wand-sortieren', wert: w.sortieren === 'alle' ? 'lehrer' : 'alle' }));
$('qr').addEventListener('click', () => { if (!einzel) setLinkUrl(mitReiter(adresseFuer())); showLink(); });
$('lehrerQr').addEventListener('click', () => showLink(mitReiter(adresseFuer({ lehrer: '' })),
  'Lehrerseite – nur für die Lehrkraft. Mit einem eigenen Gerät (z. B. iPad) scannen; es kommt in denselben Raum.'));
$('leeren').addEventListener('click', () => { if (confirm('Wirklich alle Kärtchen und Verbindungen von der Wand entfernen?')) schicke({ typ: 'wand-leeren' }); });
$('speichern').addEventListener('click', () => {
  const daten = { art: 'kaertchen-wand', gespeichert: new Date().toISOString(), karten: [...flaeche.karten.values()].filter(k => !k.entwurf).map(k => k.daten),
    linien: [...flaeche.linien.values()].map(l => l.daten) };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(daten, null, 1)], { type: 'application/json' }));
  a.download = `kaertchen-wand-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});
$('laden').addEventListener('change', async e => {
  const datei = e.target.files[0];
  e.target.value = '';
  if (!datei) return;
  try {
    const d = JSON.parse(await datei.text());
    if (!Array.isArray(d.karten)) throw new Error();
    if (w.karten.size && !confirm('Die Wand wird durch die gespeicherte ersetzt. Fortfahren?')) return;
    ersteAnsicht = true;
    schicke({ typ: 'wand-laden', karten: d.karten, linien: d.linien ?? [] });
  } catch { meldung('Diese Datei ist keine gespeicherte Kärtchen-Wand.'); }
});

// Sicherung: Die Lehrerseite merkt sich den letzten Stand. Startet der Server neu (Wand leer), kann sie ihn zurückholen.
const sicherungSchluessel = () => `wand-sicherung|${raum}`;
let sicherungZeit = null;
function sicherungAnbieten(n) {
  const alt = (() => { try { return JSON.parse(speicher(sicherungSchluessel()) ?? 'null'); } catch { return null; } })();
  const b = $('wiederherstellen');
  b.hidden = !(n.karten.length === 0 && alt?.karten?.length);
  b.textContent = alt ? `Letzten Stand wiederherstellen (${alt.karten.length} Kärtchen)` : '';
  b.onclick = () => { schicke({ typ: 'wand-laden', karten: alt.karten, linien: alt.linien }); b.hidden = true; };
}
function sichern() {
  if (!w.lehrer || einzel) return;
  clearTimeout(sicherungZeit);
  sicherungZeit = setTimeout(() => {
    if (!w.karten.size) return;
    speicher(sicherungSchluessel(), JSON.stringify({ karten: [...w.karten.values()], linien: [...flaeche.linien.values()].map(l => l.daten) }));
  }, 1000);
}

// ---------- Einzelgerät-Modus ----------
function einzelLaden() {
  einzel = neueWand();
  try {
    const d = JSON.parse(speicher('wand-einzel') ?? 'null');
    if (d) anwenden(einzel, { kennung: 'lehrer', lehrer: true }, { typ: 'wand-laden', karten: d.karten, linien: d.linien });
  } catch { /* nichts gespeichert */ }
  empfange(stand(einzel, { kennung: 'lehrer', lehrer: true }));
}
const einzelSpeichern = () => speicher('wand-einzel', JSON.stringify({ karten: [...einzel.karten.values()], linien: [...einzel.linien.values()] }));

// ---------- Reiter: Kärtchen-Wand oder Argumentationswaage ----------
// Steht als #waage in der Adresse (auch im QR-Code), damit Neuladen und Scannen beim selben Werkzeug landen
const reiterAusAdresse = () => (location.hash === '#waage' ? 'waage' : 'wand');
function reiterZeigen(reiter) {
  document.body.dataset.reiter = reiter;
  for (const b of document.querySelectorAll('[data-reiter-knopf]')) {
    if (b.dataset.reiterKnopf === reiter) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  }
  if (reiter === 'waage') waageZeigen(); else ersteAnsichtZeigen();
}
for (const b of document.querySelectorAll('[data-reiter-knopf]')) {
  b.addEventListener('click', () => {
    history.replaceState(null, '', b.dataset.reiterKnopf === 'waage' ? '#waage' : location.pathname + location.search);
    reiterZeigen(b.dataset.reiterKnopf);
  });
}
window.addEventListener('hashchange', () => reiterZeigen(reiterAusAdresse()));
const mitReiter = adresse => adresse + (document.body.dataset.reiter === 'waage' ? '#waage' : '');

/** Beim ersten Stand alle Kärtchen ins Bild holen – erst wenn die Wand zu sehen ist (vorher hat sie keine Größe) */
function ersteAnsichtZeigen() {
  if (!ersteAnsicht || w.ich === null || document.body.dataset.reiter !== 'wand') return;
  ersteAnsicht = false;
  requestAnimationFrame(() => flaeche.allesZeigen());
}

// ---------- Anzeige ----------
let meldungZeit = null;
function meldung(text, ok = false) {
  const m = $('meldung');
  m.textContent = text;
  m.className = `meldung${ok ? ' ok' : ''}`;
  m.hidden = false;
  clearTimeout(meldungZeit);
  meldungZeit = setTimeout(() => { m.hidden = true; }, ok ? 3500 : 5000);
}

function leisteAktualisieren() {
  document.body.classList.toggle('ist-lehrer', w.lehrer);
  document.body.classList.toggle('ist-schueler', !w.lehrer && !einzel);
  const n = entwuerfe.size;
  $('alleFreigeben').hidden = w.lehrer || !n;
  $('alleFreigeben').textContent = `Alle freigeben (${n})`;
  if (!bearbeitet) $('ablegen').textContent = w.lehrer ? 'Anheften' : 'Ablegen';
  $('text').placeholder = w.lehrer ? 'Kärtchen schreiben und anheften …' : 'Kärtchen schreiben – zuerst siehst nur du es …';
  const alle = w.sortieren === 'alle';
  $('sortieren').setAttribute('aria-pressed', String(alle));
  $('sortieren').textContent = alle ? 'Sortieren: alle dürfen' : 'Sortieren: nur ich';
  $('verbinden').hidden = !darfVerbinden(w, akteur());
  if ($('verbinden').hidden) verbindenModus(false);
  $('anzahl').textContent = `${w.karten.size} Kärtchen auf der Wand`;
  $('status').textContent = einzel ? 'Einzelgerät (ohne Teilen)' : online ? `Raum ${raum}` : 'keine Verbindung …';
  $('status').classList.toggle('aus', !einzel && !online);
  farbenZeigen();
  sichern();
}

// ---------- Start ----------
$('name').value = speicher('wand-name') ?? '';
waageStarten({ meldung, neueId });
reiterZeigen(reiterAusAdresse());
const rolle = await verbindungStarten(ID_KARTE);
if (!rolle) {
  // Ohne Abgabe-Server: alles nur auf diesem Gerät
  $('einzelHinweis').hidden = false;
  w.ich = 'lehrer'; w.lehrer = true;
  einzelLaden();
  waageEinzel();
} else {
  entwuerfeLaden();
  w.lehrer = rolle === 'lehrer';
  aufStatus(offen => {
    online = offen;
    if (offen) { senden({ typ: 'wand-abo' }); senden({ typ: 'waage-abo' }); }
    leisteAktualisieren();
  });
}
leisteAktualisieren();
