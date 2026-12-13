// ------------------------------------------------------------------
// Zustand der Simulation (wird vom Bedienfeld geändert und von Physik und Darstellung gelesen)
// ------------------------------------------------------------------
import { PHYS, START_THETA } from './config.js';

export const state = {
  // Stromquelle: an/aus, Gleich- oder Wechselspannung, Spannung (bei Wechselspannung Effektivwert), Frequenz, Polung
  quelle: { an: false, art: 'dc', U0: PHYS.U0, f: 50, polung: 1 },
  // Montage: Anpressdruck der Schleifkontakte (0…1), Verdrehung des Stromwenders (rad), blanke Drahtenden, Schmutz
  montage: { p: PHYS.pStd, phiErr: 0, blank: { B: true, C: true, H: true, I: true, T: true }, schmutzig: false },
  zeitlupe: '50',            // Schlüssel aus ZEITLUPE (config.js); 'schritt' = Einzelschritt
  stromAnzeige: 'technisch', // Stromfluss als 'technisch' (+ → −) oder 'elektronen'
  anzeigen: {
    strom: true,
    stator: false,
    rotor: false,
    kraefte: false,
    labels: true,
    transparent: false,
    schnitt: true,
    diagramm: false,
  },
  detail: false,             // Nahansicht Stromwender
  anleitung: { offen: false, schritt: 0 },   // Fenster „Bauanleitung“ (anleitung.js)
};

// Bewegung des Rotors (physik.js): Winkel θ, Winkelgeschwindigkeit ω (echte Zeit), Simulationszeit t
export const sim = { theta: START_THETA, omega: 0, t: 0 };

// Werte des letzten Bilds für Anzeigen und Darstellung
export const live = {
  U: 0, I: 0, c: 0, T: 0,
  anzeigeI: 0,               // geglättet für die Anzeige (Wurzel aus dem Mittel von I²)
  anzeigeN: 0,               // geglättete Drehzahl in U/min
  blinken: 0,                // Rotor blinkt nach einem Wechsel des Stromwenders (s, zählt herunter)
  greifen: false,            // Rädchen S wird gerade mit dem Finger gedreht
};
