// ------------------------------------------------------------------
// Beschriftungen A–T (HTML über der Szene, folgen den Teilen) und Infokarte
// ------------------------------------------------------------------
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { anker } from './modell.js';
import { TEILE } from './texte.js';

const labels = [];
export function initBeschriftung() {
  for (const [teil, { parent, pos }] of Object.entries(anker)) {
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'teil-label';
    knopf.textContent = teil;
    knopf.title = TEILE[teil].name;
    knopf.setAttribute('aria-label', `${teil}: ${TEILE[teil].name}`);
    knopf.addEventListener('click', () => zeigeTeil(teil));
    const obj = new CSS2DObject(knopf);
    obj.position.copy(pos);
    obj.userData.teil = teil;
    parent.add(obj);
    labels.push(obj);
  }
}

/** Ein-/ausblenden; Position nachziehen (H und I wandern mit dem Stromwender) */
export function syncBeschriftung(sichtbar, teilSichtbar = () => true) {
  for (const l of labels) {
    l.visible = sichtbar && teilSichtbar(l.userData.teil);
    l.position.copy(anker[l.userData.teil].pos);
  }
}

// --- Infokarte ---
const $ = id => document.getElementById(id);
export function zeigeInfo(titel, absaetze, kennung = '') {
  const karte = $('infoKarte');
  $('infoKennung').textContent = kennung;
  $('infoKennung').hidden = !kennung;
  $('infoTitel').textContent = titel;
  const inhalt = $('infoText');
  inhalt.replaceChildren(...(Array.isArray(absaetze) ? absaetze : [absaetze]).map(t => {
    const p = document.createElement('p');
    p.textContent = t;
    return p;
  }));
  karte.hidden = false;
}
export function zeigeTeil(teil) {
  const t = TEILE[teil];
  if (!t) return;
  zeigeInfo(t.name, t.text, teil.length === 1 ? teil : '');
}
export function schliesseInfo() {
  $('infoKarte').hidden = true;
}
