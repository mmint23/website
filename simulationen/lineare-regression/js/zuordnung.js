// ------------------------------------------------------------------
// Abschlussaufgabe 2: Aussagen zum Ablauf von KI-Modellen in die richtige Reihenfolge bringen.
// Ziehen mit Finger, Stift oder Maus (Pointer Events – das alte HTML-Drag-and-drop ging auf dem iPad nicht),
// zusätzlich Pfeilknöpfe ↑ ↓.
// ------------------------------------------------------------------
import { ZUORDNUNG } from './texte.js';

const mische = liste => liste.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

export function baueZuordnung(seite) {
  seite.innerHTML = `
    <h2 class="seiten-titel">Abschlussaufgabe 2 – Zuordnung: Wie lernen KI-Modelle?</h2>
    <div class="karte zuordnung">
      <p>Bringe die Aussagen in die richtige Reihenfolge (1 → 6): ziehen oder mit den Pfeilen verschieben. Dann
        <strong>Prüfen</strong>.</p>
      <ol class="aussagen"></ol>
      <div class="zeile"><button type="button" class="knopf-haupt pruefen">Prüfen</button>
        <button type="button" class="mischen">Neu mischen</button><span class="ergebnis" role="status"></span></div>
    </div>`;
  const liste = seite.querySelector('.aussagen');
  let reihenfolge = mische(ZUORDNUNG.map((text, i) => ({ text, nr: i + 1 })));
  let geprueft = false;

  function zeichne() {
    liste.innerHTML = reihenfolge.map((a, i) => `
      <li class="aussage ${geprueft ? (a.nr === i + 1 ? 'richtig' : 'falsch') : ''}" data-i="${i}">
        <span class="griff" aria-hidden="true">⠿</span><span class="nummer">${i + 1}.</span><span class="text">${a.text}</span>
        <span class="pfeile"><button type="button" data-auf="${i}" aria-label="nach oben" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button type="button" data-ab="${i}" aria-label="nach unten" ${i === reihenfolge.length - 1 ? 'disabled' : ''}>↓</button></span></li>`).join('');
  }
  const verschiebe = (von, nach) => {
    if (nach < 0 || nach >= reihenfolge.length || von === nach) return;
    const [a] = reihenfolge.splice(von, 1);
    reihenfolge.splice(nach, 0, a);
    geprueft = false;
    seite.querySelector('.ergebnis').textContent = '';
    zeichne();
  };
  liste.addEventListener('click', e => {
    const auf = e.target.closest('[data-auf]'), ab = e.target.closest('[data-ab]');
    if (auf) verschiebe(+auf.dataset.auf, +auf.dataset.auf - 1);
    if (ab) verschiebe(+ab.dataset.ab, +ab.dataset.ab + 1);
  });
  // Ziehen: die Aussage folgt dem Finger; beim Loslassen wird sie an der Stelle eingeordnet
  let zug = null;
  liste.addEventListener('pointerdown', e => {
    const li = e.target.closest('.aussage');
    if (!li || e.target.closest('button')) return;
    zug = { li, von: +li.dataset.i, y0: e.clientY, id: e.pointerId };
    li.setPointerCapture(e.pointerId);
    li.classList.add('gezogen');
  });
  liste.addEventListener('pointermove', e => {
    if (!zug || e.pointerId !== zug.id) return;
    zug.li.style.transform = `translateY(${e.clientY - zug.y0}px)`;
  });
  const ende = e => {
    if (!zug || e.pointerId !== zug.id) return;
    const items = [...liste.children];
    const mitte = e.clientY;
    let nach = items.findIndex(li => li !== zug.li && mitte < li.getBoundingClientRect().top + li.offsetHeight / 2);
    if (nach < 0) nach = items.length;
    if (nach > zug.von) nach--;
    zug.li.style.transform = '';
    zug.li.classList.remove('gezogen');
    const von = zug.von;
    zug = null;
    verschiebe(von, nach);
  };
  liste.addEventListener('pointerup', ende);
  liste.addEventListener('pointercancel', ende);

  seite.querySelector('.pruefen').addEventListener('click', () => {
    geprueft = true;
    const richtig = reihenfolge.filter((a, i) => a.nr === i + 1).length;
    seite.querySelector('.ergebnis').textContent = richtig === reihenfolge.length
      ? '✓ Alle Aussagen richtig angeordnet.' : `${richtig} von ${reihenfolge.length} an der richtigen Stelle.`;
    zeichne();
  });
  seite.querySelector('.mischen').addEventListener('click', () => {
    reihenfolge = mische(reihenfolge);
    geprueft = false;
    seite.querySelector('.ergebnis').textContent = '';
    zeichne();
  });
  zeichne();
  return { zeige() {} };
}
