// ------------------------------------------------------------------
// Regler mit Eingabefeld: ziehen oder genauen Wert eintippen (Komma oder Punkt). Der eingetippte Wert wird erst bei
// Enter bzw. beim Verlassen des Feldes übernommen – so kann man in Ruhe „-0,“ tippen.
// ------------------------------------------------------------------
import { leseEingabe, zahl } from './statistik.js';

let zaehler = 0;
// alsText/ausText: wenn im Feld eine andere Größe stehen soll als die des Schiebers (z. B. Schieber verschiebt die
// Gerade um die Bildmitte, das Feld zeigt den y-Achsenabschnitt t)
export function regler(parent, { name, min, max, schritt = 0.01, wert, stellen = 3, onWert, alsText = v => v, ausText = v => v }) {
  const id = `regler${++zaehler}`;
  const box = document.createElement('div');
  box.className = 'regler';
  box.innerHTML = `
    <div class="regler-kopf"><label for="${id}">${name}</label>
      <input class="regler-zahl" type="text" inputmode="decimal" aria-label="${name} eingeben" /></div>
    <input id="${id}" type="range" />`;
  parent.appendChild(box);
  const feld = box.querySelector('.regler-zahl');
  const schieber = box.querySelector('input[type=range]');
  let aktuell = wert, bearbeitet = false;
  const zeige = () => {
    schieber.value = String(aktuell);
    if (!bearbeitet) feld.value = zahl(alsText(aktuell), stellen);
  };
  const api = {
    get wert() { return aktuell; },
    setze(v, still = false) { aktuell = v; zeige(); if (!still) onWert?.(v); },
    auffrischen: zeige,
    bereich(neuMin, neuMax, neuSchritt = schritt) {
      schieber.min = String(neuMin); schieber.max = String(neuMax); schieber.step = String(neuSchritt);
      zeige();
    },
  };
  api.bereich(min, max, schritt);
  schieber.addEventListener('input', () => api.setze(Number(schieber.value)));
  feld.addEventListener('focus', () => { bearbeitet = true; feld.select(); });
  const uebernimm = () => {
    bearbeitet = false;
    const eingabe = leseEingabe(feld.value);
    const v = Number.isFinite(eingabe) ? ausText(eingabe) : NaN;
    if (Number.isFinite(v)) {
      // Regler bei Bedarf erweitern, damit der eingetippte Wert darauf passt
      if (v < Number(schieber.min)) schieber.min = String(v);
      if (v > Number(schieber.max)) schieber.max = String(v);
      api.setze(v);
    } else zeige();
  };
  feld.addEventListener('blur', uebernimm);
  feld.addEventListener('keydown', e => {
    if (e.key === 'Enter') feld.blur();
    if (e.key === 'Escape') { bearbeitet = false; zeige(); feld.blur(); }
  });
  return api;
}

/** Schalter (Knopf mit aria-pressed) */
export function schalter(parent, text, an, onWechsel) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'schalter';
  b.textContent = text;
  const setze = v => { an = v; b.setAttribute('aria-pressed', String(v)); };
  setze(an);
  b.addEventListener('click', () => { setze(!an); onWechsel(an); });
  parent.appendChild(b);
  return { get an() { return an; }, setze };
}
