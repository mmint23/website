// ------------------------------------------------------------------
// Reiter „Argumentationswaage“: Schüler schreiben Argumente und geben ihnen ein Gewicht (1–5); sie erscheinen in der
// Ablage. Die Lehrkraft zieht sie auf die Schale Pro oder Contra, und der Balken neigt sich zur schwereren Seite.
//
// Regeln und Zustand: gemeinsam/wand/waage.js. Dieselbe Verbindung und derselbe Raum wie die Kärtchen-Wand.
// ------------------------------------------------------------------
import { aufNachricht, senden, raum, speicher } from '../../../gemeinsam/verbindung.js';
import {
  neueWaage, anwenden, stand, summen, neigung, darfLegen, darfGewichten, darfSchreiben, GRENZEN, GEWICHT_NORMAL,
} from '../../../gemeinsam/wand/waage.js';

const $ = id => document.getElementById(id);
const TIPP_PX = 8;
const ORT_NAME = { ablage: 'in der Ablage', pro: 'auf Pro', contra: 'auf Contra' };
const LEHRER = { kennung: 'lehrer', lehrer: true };
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)');

const w = { ich: null, lehrer: false, frage: '', argumente: new Map() };   // Spiegel des gemeinsamen Stands
const elemente = new Map();   // id → Kärtchen auf dem Bildschirm
let einzel = null;            // Einzelgerät-Modus: eigene Waage im Browser
let meldung = () => {}, neueId = null;
let auswahl = null;           // id des angetippten Arguments
let bearbeitet = null;        // id des Arguments, das gerade im Schreibfeld steht
let gewicht = GEWICHT_NORMAL; // für das nächste Argument
let zug = null;

const akteur = () => ({ kennung: w.ich, lehrer: w.lehrer });
const sichtbar = () => document.body.dataset.reiter === 'waage';

// ---------- Senden und Empfangen ----------
function schicke(nachricht) {
  if (einzel) {
    const r = anwenden(einzel, LEHRER, nachricht);
    if (r.fehler) { meldung(r.fehler); return false; }
    for (const m of r.meldungen) empfange(m.an === 'stand' ? stand(einzel, LEHRER) : m.nachricht);
    speicher('waage-einzel', JSON.stringify({ frage: einzel.frage, argumente: [...einzel.argumente.values()] }));
    return true;
  }
  if (!senden(nachricht)) { meldung('Keine Verbindung zum Lehrer-Laptop – bitte gleich noch einmal versuchen.'); return false; }
  return true;
}

function empfange(n) {
  switch (n.typ) {
    case 'waage-stand':
      Object.assign(w, { ich: n.ich, lehrer: n.lehrer, frage: n.frage, argumente: new Map(n.argumente.map(a => [a.id, a])) });
      if (w.lehrer && !einzel) sicherungAnbieten();
      break;
    case 'waage-karte':
      if (n.ansEnde) w.argumente.delete(n.karte.id);
      w.argumente.set(n.karte.id, { ...n.karte });
      break;
    case 'waage-weg': {
      const a = w.argumente.get(n.id);
      w.argumente.delete(n.id);
      if (a && a.von === w.ich && !w.lehrer && !selbstEntfernt.delete(n.id)) meldung('Ein Argument von dir wurde entfernt.');
      break;
    }
    case 'waage-frage': w.frage = n.frage; break;
    case 'waage-fehler': meldung(n.text); return;
  }
  if (auswahl && !w.argumente.has(auswahl)) auswahl = null;
  if (bearbeitet && !w.argumente.has(bearbeitet)) bearbeitungEnde();
  const neu = n.typ === 'waage-karte' && (n.ansEnde || !elemente.has(n.karte.id));
  zeichnen();
  if (neu) {   // bei voller Schale bzw. Ablage dorthin blättern, wo das Kärtchen liegt
    const box = plaetze()[n.karte.ort];
    box.scrollTo(box.scrollWidth, box.scrollHeight);
  }
  sichern();
}
const selbstEntfernt = new Set();

// ---------- Kärtchen ----------
function element(a) {
  let el = elemente.get(a.id);
  if (!el) {
    el = document.createElement('div');
    el.className = 'argument';
    el.dataset.id = a.id;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.innerHTML = '<div class="argument-text"></div><div class="argument-fuss"><span class="argument-gewicht"></span><span class="argument-name"></span></div>';
    elemente.set(a.id, el);
  }
  el.querySelector('.argument-text').textContent = a.text;
  el.querySelector('.argument-name').textContent = a.name;
  el.querySelector('.argument-gewicht').textContent = '●'.repeat(a.gewicht) + '○'.repeat(GRENZEN.GEWICHT - a.gewicht);
  el.setAttribute('aria-label', `${a.text} – Gewicht ${a.gewicht} von ${GRENZEN.GEWICHT}, ${ORT_NAME[a.ort]}`);
  el.setAttribute('aria-pressed', String(auswahl === a.id));
  el.style.fontSize = `${0.82 + 0.09 * a.gewicht}em`;   // schwerere Argumente sind größer
  el.classList.toggle('beweglich', darfLegen(akteur()));
  return el;
}

const plaetze = () => ({ ablage: $('waageAblage'), pro: $('schalePro'), contra: $('schaleContra') });

function zeichnen() {
  const vorher = new Map();
  if (sichtbar()) for (const [id, el] of elemente) if (el.isConnected) vorher.set(id, el.getBoundingClientRect());

  for (const [id, el] of elemente) if (!w.argumente.has(id)) { if (zug?.id === id) zugEnde(); el.remove(); elemente.delete(id); }
  for (const [ort, box] of Object.entries(plaetze())) {
    [...w.argumente.values()].filter(a => a.ort === ort).forEach((a, i) => {
      const el = element(a);
      if (box.children[i] !== el) box.insertBefore(el, box.children[i] ?? null);
    });
  }

  const alle = [...w.argumente.values()], s = summen(alle);
  $('summePro').textContent = s.pro;
  $('summeContra').textContent = s.contra;
  $('waageErgebnis').textContent = !s.pro && !s.contra ? '' : s.pro === s.contra ? 'Gleich schwer' : s.pro > s.contra ? 'Pro wiegt schwerer' : 'Contra wiegt schwerer';
  $('ablageLeer').hidden = alle.some(a => a.ort === 'ablage');
  $('ablageLeer').textContent = w.lehrer ? 'Neue Argumente erscheinen hier. Dann auf eine Schale ziehen.' : 'Neue Argumente erscheinen hier. Die Lehrkraft legt sie auf die Waage.';
  $('frageText').textContent = w.frage || (w.lehrer ? 'Noch kein Thema' : 'Argumentationswaage');
  $('frageText').classList.toggle('leer', !w.frage);
  $('frageAendern').textContent = w.frage ? '✎ Thema ändern' : 'Thema festlegen';
  $('waageAblegen').textContent = bearbeitet ? 'Ändern' : w.lehrer ? 'Hinzufügen' : 'Freigeben';
  auswahlZeigen();
  gewichtWahlZeigen();

  if (!sichtbar()) return;
  // laufendes Gleiten beenden: verschobene Kärtchen würden beim Messen als Überlauf zählen (gleiten() setzt es fort)
  for (const el of elemente.values()) for (const lauf of el.getAnimations()) lauf.cancel();
  masse();
  balken.ziel = neigung(s);
  balkenAnstossen();
  gleiten(vorher);
}

/** Kärtchen, die den Platz gewechselt haben, gleiten vom alten zum neuen */
function gleiten(vorher) {
  if (RUHIG.matches) return;
  for (const [id, alt] of vorher) {
    const el = elemente.get(id);
    if (!el || !alt.width) continue;
    const neu = el.getBoundingClientRect();
    const dx = alt.left - neu.left, dy = alt.top - neu.top;
    if (Math.hypot(dx, dy) > 12) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 280, easing: 'ease-out' });
  }
}

// ---------- Waage: Maße und Bewegung ----------
const balken = { winkel: 0, tempo: 0, ziel: 0, zeit: null, laeuft: false };
const m = { mx: 0, oben: 48, arm: 100, seil: 200 };   // Drehpunkt (mx, oben), Armlänge, Länge der Seile

function masse() {
  const box = $('buehne'), breite = box.clientWidth, hoehe = box.clientHeight;
  if (!breite || !hoehe) return;
  m.mx = breite / 2;
  m.arm = breite / 4;
  const ausschlag = m.arm * Math.sin(12 * Math.PI / 180) * 1.25;   // mit Platz fürs Überschwingen
  m.seil = Math.max(90, hoehe - m.oben - ausschlag - 44);
  const schale = breite / 2 - 30;
  for (const id of ['haltPro', 'haltContra']) {
    $(id).style.width = `${schale}px`;
    $(id).style.height = `${m.seil}px`;
  }
  $('saeule').setAttribute('d', `M${m.mx} ${m.oben} V${hoehe - 8} M${m.mx - 46} ${hoehe - 6} H${m.mx + 46}`);
  $('drehpunkt').setAttribute('cx', m.mx);
  $('drehpunkt').setAttribute('cy', m.oben);
  einpassen($('schalePro'), m.seil - 34);
  einpassen($('schaleContra'), m.seil - 34);
  einpassen($('waageAblage'), null);
  stelle();
}

/** Schrift so weit verkleinern, dass alle Kärtchen Platz haben (danach lässt sich die Schale scrollen) */
function einpassen(box, hoehe) {
  if (hoehe !== null) box.style.maxHeight = `${hoehe}px`;
  for (const px of hoehe === null ? [16, 14, 12.5] : [22, 19, 17, 15, 13.5, 12, 10.5]) {
    box.style.fontSize = `${px}px`;
    if (box.scrollHeight <= box.clientHeight + 1) return box.classList.remove('voll');
  }
  box.classList.add('voll');
}

/** Balken, Seile und Schalen zum aktuellen Winkel zeichnen; die Schalen hängen immer senkrecht */
function stelle() {
  const r = balken.winkel * Math.PI / 180, dx = m.arm * Math.cos(r), dy = m.arm * Math.sin(r);
  const breite = parseFloat($('haltPro').style.width) || 0;
  $('balken').setAttribute('d', `M${m.mx - dx} ${m.oben - dy} L${m.mx + dx} ${m.oben + dy}`);
  let seile = '';
  for (const [id, x, y] of [['haltPro', m.mx - dx, m.oben - dy], ['haltContra', m.mx + dx, m.oben + dy]]) {
    $(id).style.transform = `translate(${x - breite / 2}px, ${y}px)`;
    seile += `M${x - breite / 2 + 6} ${y + m.seil} L${x} ${y} L${x + breite / 2 - 6} ${y + m.seil} `;
  }
  $('seile').setAttribute('d', seile);
}

/** Gedämpfte Schwingung zum Zielwinkel; läuft nur, solange sich etwas bewegt */
function balkenAnstossen() {
  if (RUHIG.matches) { Object.assign(balken, { winkel: balken.ziel, tempo: 0 }); return stelle(); }
  if (balken.laeuft) return;
  balken.laeuft = true;
  balken.zeit = null;
  const schritt = t => {
    let dt = Math.min(0.05, (t - (balken.zeit ?? t)) / 1000);
    balken.zeit = t;
    for (; dt > 0; dt -= 0.008) {
      const h = Math.min(dt, 0.008);
      balken.tempo += (28 * (balken.ziel - balken.winkel) - 3.4 * balken.tempo) * h;
      balken.winkel += balken.tempo * h;
    }
    if (!sichtbar() || (Math.abs(balken.ziel - balken.winkel) < 0.02 && Math.abs(balken.tempo) < 0.05)) {
      Object.assign(balken, { winkel: balken.ziel, tempo: 0, laeuft: false });
      return stelle();
    }
    stelle();
    requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
}

// ---------- Antippen und Ziehen ----------
function platzUnter(x, y) {
  const in_ = el => { const r = el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
  if (in_($('ablageBereich'))) return 'ablage';
  if (!in_($('buehne'))) return null;
  const r = $('buehne').getBoundingClientRect();
  return x < r.left + r.width / 2 ? 'pro' : 'contra';
}
function zielZeigen(ort) {
  $('haltPro').classList.toggle('ziel', ort === 'pro');
  $('haltContra').classList.toggle('ziel', ort === 'contra');
  $('ablageBereich').classList.toggle('ziel', ort === 'ablage');
}
function zugEnde() {
  zug?.geist?.remove();
  if (zug) elemente.get(zug.id)?.classList.remove('wird-gezogen');
  zug = null;
  zielZeigen(null);
}

function zeigerEinrichten() {
  $('waage').addEventListener('pointerdown', e => {
    const el = e.target.closest('.argument');
    if (!el || e.button > 0 || zug) return;
    const r = el.getBoundingClientRect();
    zug = { id: el.dataset.id, zeiger: e.pointerId, sx: e.clientX, sy: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, geist: null };
  });
  window.addEventListener('pointermove', e => {
    if (!zug || e.pointerId !== zug.zeiger) return;
    if (!zug.geist) {
      if (Math.hypot(e.clientX - zug.sx, e.clientY - zug.sy) <= TIPP_PX) return;
      if (!darfLegen(akteur())) return zugEnde();   // Schüler: Wischen scrollt
      const el = elemente.get(zug.id);
      zug.geist = el.cloneNode(true);
      zug.geist.classList.add('geist');
      Object.assign(zug.geist.style, { width: `${el.offsetWidth}px`, fontSize: getComputedStyle(el).fontSize });
      document.body.appendChild(zug.geist);
      el.classList.add('wird-gezogen');
    }
    zug.geist.style.transform = `translate(${e.clientX - zug.dx}px, ${e.clientY - zug.dy}px)`;
    zielZeigen(platzUnter(e.clientX, e.clientY));
  });
  window.addEventListener('pointerup', e => {
    if (!zug || e.pointerId !== zug.zeiger) return;
    const { id, geist } = zug;
    zugEnde();
    if (!geist) return waehle(auswahl === id ? null : id);
    const ort = platzUnter(e.clientX, e.clientY);
    if (ort && ort !== w.argumente.get(id)?.ort) schicke({ typ: 'waage-legen', id, ort });
  });
  window.addEventListener('pointercancel', e => { if (zug?.zeiger === e.pointerId) zugEnde(); });
  $('waage').addEventListener('keydown', e => {
    const el = e.target.closest('.argument');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); waehle(auswahl === el.dataset.id ? null : el.dataset.id); }
  });
}

// ---------- Leiste zum angetippten Argument ----------
function waehle(id) {
  auswahl = id;
  zeichnen();
}
function auswahlZeigen() {
  const a = w.argumente.get(auswahl);
  $('waageAuswahl').hidden = !a;
  if (!a) return;
  $('auswahlText').textContent = a.text;
  $('auswahlGewicht').textContent = `Gewicht ${a.gewicht}`;
  const wiegen = darfGewichten(akteur(), a);
  $('leichter').hidden = $('schwerer').hidden = !wiegen;
  $('leichter').disabled = a.gewicht <= 1;
  $('schwerer').disabled = a.gewicht >= GRENZEN.GEWICHT;
  for (const b of document.querySelectorAll('[data-ort]')) b.hidden = !darfLegen(akteur()) || b.dataset.ort === a.ort;
  $('argumentAendern').hidden = !darfSchreiben(akteur(), a);
  $('argumentWeg').hidden = !wiegen;
}

// ---------- Schreiben ----------
function gewichtWahlZeigen() {
  for (const b of $('gewichtWahl').querySelectorAll('button')) b.setAttribute('aria-pressed', String(Number(b.dataset.gewicht) === gewicht));
}
function bearbeitungEnde() {
  bearbeitet = null;
  gewicht = GEWICHT_NORMAL;
  $('waageText').value = '';
  $('waageAbbrechen').hidden = true;
}

function bedienungEinrichten() {
  $('gewichtWahl').insertAdjacentHTML('beforeend', Array.from({ length: GRENZEN.GEWICHT }, (_, i) =>
    `<button type="button" data-gewicht="${i + 1}" aria-label="Gewicht ${i + 1} von ${GRENZEN.GEWICHT}">${i + 1}</button>`).join(''));
  $('gewichtWahl').addEventListener('click', e => {
    const b = e.target.closest('[data-gewicht]');
    if (b) { gewicht = Number(b.dataset.gewicht); gewichtWahlZeigen(); }
  });
  $('waageName').value = speicher('wand-name') ?? '';
  $('waageSchreiben').addEventListener('submit', e => {
    e.preventDefault();
    const text = $('waageText').value.trim(), name = $('waageName').value.trim();
    if (!text) return;
    speicher('wand-name', name);
    const ok = bearbeitet ? schicke({ typ: 'waage-text', id: bearbeitet, text, gewicht })
      : schicke({ typ: 'waage-karte', karte: { id: neueId(), text, gewicht, name } });
    if (!ok) return;   // Text stehen lassen, damit nichts verloren geht
    bearbeitungEnde();
    zeichnen();
    $('waageText').focus();
  });
  $('waageText').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('waageSchreiben').requestSubmit(); } });
  $('waageAbbrechen').addEventListener('click', () => { bearbeitungEnde(); zeichnen(); });

  const wiegen = um => { const a = w.argumente.get(auswahl); if (a) schicke({ typ: 'waage-gewicht', id: a.id, gewicht: a.gewicht + um }); };
  $('leichter').addEventListener('click', () => wiegen(-1));
  $('schwerer').addEventListener('click', () => wiegen(1));
  for (const b of document.querySelectorAll('[data-ort]')) b.addEventListener('click', () => schicke({ typ: 'waage-legen', id: auswahl, ort: b.dataset.ort }));
  $('auswahlZu').addEventListener('click', () => waehle(null));
  $('argumentWeg').addEventListener('click', () => { selbstEntfernt.add(auswahl); schicke({ typ: 'waage-loeschen', id: auswahl }); });
  $('argumentAendern').addEventListener('click', () => {
    const a = w.argumente.get(auswahl);
    bearbeitet = a.id;
    gewicht = a.gewicht;
    $('waageText').value = a.text;
    $('waageAbbrechen').hidden = false;
    waehle(null);
    $('waageText').focus();
  });

  // Thema (nur Lehrkraft)
  const frageOffen = offen => { $('frageForm').hidden = !offen; $('frageAnzeige').hidden = offen; };
  $('frageAendern').addEventListener('click', () => { $('frageFeld').value = w.frage; frageOffen(true); $('frageFeld').focus(); });
  $('frageZu').addEventListener('click', () => frageOffen(false));
  $('frageForm').addEventListener('submit', e => {
    e.preventDefault();
    if (schicke({ typ: 'waage-frage', frage: $('frageFeld').value })) frageOffen(false);
  });

  // Datei und Leeren (nur Lehrkraft)
  $('waageLeeren').addEventListener('click', () => { if (confirm('Wirklich das Thema und alle Argumente entfernen?')) schicke({ typ: 'waage-leeren' }); });
  $('waageSpeichern').addEventListener('click', () => {
    const daten = { art: 'argumentationswaage', gespeichert: new Date().toISOString(), frage: w.frage, argumente: [...w.argumente.values()] };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(daten, null, 1)], { type: 'application/json' }));
    a.download = `argumentationswaage-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });
  $('waageLaden').addEventListener('change', async e => {
    const datei = e.target.files[0];
    e.target.value = '';
    if (!datei) return;
    try {
      const d = JSON.parse(await datei.text());
      if (!Array.isArray(d.argumente)) throw new Error();
      if (w.argumente.size && !confirm('Die Waage wird durch die gespeicherte ersetzt. Fortfahren?')) return;
      schicke({ typ: 'waage-laden', frage: d.frage, argumente: d.argumente });
    } catch { meldung('Diese Datei ist keine gespeicherte Argumentationswaage.'); }
  });
}

// ---------- Sicherung der Lehrerseite (falls der Server neu startet) ----------
const sicherungSchluessel = () => `waage-sicherung|${raum}`;
let sicherungZeit = null;
function sicherungAnbieten() {
  let alt = null;
  try { alt = JSON.parse(speicher(sicherungSchluessel()) ?? 'null'); } catch { /* unlesbar */ }
  const b = $('waageWiederherstellen');
  b.hidden = Boolean(w.argumente.size || w.frage) || !(alt?.argumente?.length || alt?.frage);
  b.textContent = b.hidden ? '' : `Letzten Stand wiederherstellen (${alt.argumente.length} Argumente)`;
  b.onclick = () => { schicke({ ...alt, typ: 'waage-laden' }); b.hidden = true; };
}
function sichern() {
  if (!w.lehrer || einzel) return;
  clearTimeout(sicherungZeit);
  sicherungZeit = setTimeout(() => {
    if (!w.argumente.size && !w.frage) return;
    speicher(sicherungSchluessel(), JSON.stringify({ frage: w.frage, argumente: [...w.argumente.values()] }));
  }, 1000);
}

// ---------- Start ----------
/** Einmal beim Laden, vor dem Verbinden. hilfen: { meldung(text), neueId() } */
export function waageStarten(hilfen) {
  ({ meldung, neueId } = hilfen);
  bedienungEinrichten();
  zeigerEinrichten();
  for (const typ of ['stand', 'karte', 'weg', 'frage', 'fehler']) aufNachricht(`waage-${typ}`, empfange);
  new ResizeObserver(() => { if (sichtbar()) masse(); }).observe($('buehne'));
}
/** Nach dem Wechsel auf den Reiter: erst jetzt hat die Waage eine Größe */
export const waageZeigen = () => zeichnen();
/** Ohne Server: Waage nur auf diesem Gerät */
export function waageEinzel() {
  einzel = neueWaage();
  try { anwenden(einzel, LEHRER, { ...JSON.parse(speicher('waage-einzel') ?? '{}'), typ: 'waage-laden' }); } catch { /* unlesbar */ }
  empfange(stand(einzel, LEHRER));
}
