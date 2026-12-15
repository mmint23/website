// ------------------------------------------------------------------
// Abschlussaufgabe 1 (Klimadaten): Aufgabentext, Datensatz direkt in „Eigene Daten“ öffnen
// ------------------------------------------------------------------
import { mitFormeln } from './mathe.js';
import { AUFGABEN } from './texte.js';

export function baueAbschluss(seite, oeffneBeispiel) {
  seite.innerHTML = `
    <h2 class="seiten-titel">Abschlussaufgabe</h2>
    <div class="karte aufgaben-text">${mitFormeln(AUFGABEN.abschluss)}
      <p class="zeile"><button type="button" class="knopf-haupt oeffnen">Datensatz „CO2-temperatur.csv“ in „Eigene Daten“ öffnen</button></p>
    </div>`;
  seite.querySelector('.oeffnen').addEventListener('click', () => oeffneBeispiel(0));
  return { zeige() {} };
}
