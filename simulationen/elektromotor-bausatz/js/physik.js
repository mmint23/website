// ------------------------------------------------------------------
// Physik des Hauptschlussmotors (vereinfacht) – reine Funktionen ohne three.js, getestet in tests/physik.test.mjs
//
// θ: Winkel zwischen der magnetischen Achse des Rotors (Längsrichtung des „I“) und der Statorfeldachse (z).
// ω: Winkelgeschwindigkeit, positiv in Antriebsrichtung bei richtig montiertem Stromwender.
// c: Stromwender-Zustand +1 (Stift J am Schleifkontakt P), −1 (K an P) oder 0 (Stifte zwischen den Kontakten).
//
// Statorfeld ∝ I, Rotorfeld ∝ c · I  ⇒  Drehmoment ∝ I² · sin θ · c. Weil I quadratisch eingeht, ändern Umpolen
// und Wechselspannung die Drehrichtung nicht (Allstrommotor).
// ------------------------------------------------------------------
import { PHYS } from './config.js';

/** Stromwender: Welcher Stift berührt den Kontakt P? phiErr = Montagefehler (Stromwender auf der Achse verdreht) */
export function kommutator(theta, phiErr = 0, alphaGap = PHYS.alphaGap) {
  const s = Math.sin(theta - phiErr);
  const grenze = Math.sin(alphaGap / 2);
  if (s > grenze) return 1;
  if (s < -grenze) return -1;
  return 0;
}

/**
 * Lage der Schleifkontakte (Federn): Abstand ihrer Innenseite von der Achse in mm, für beide Kontakte gleich.
 * In Ruhe liegt die Feder so weit innen, dass ein Stift (Abstand r von der Achse, Radius pinR) sie genau dann
 * erreicht, wenn der Stromwender Kontakt gibt (|sin θc| > sin(α_gap/2)); dann drückt der Stift sie nach außen.
 * Bei zu geringem Anpressdruck steht die Feder so weit außen, dass kein Stift sie erreicht.
 */
export function kontaktInnen(theta, phiErr, p, r, pinR, params = PHYS) {
  const ruhe = p < params.pMin ? r + pinR + 0.8 : r * Math.sin(params.alphaGap / 2) + pinR;
  return Math.max(ruhe, r * Math.abs(Math.sin(theta - phiErr)) + pinR);
}

/** Quellspannung zur Simulationszeit t. quelle: { an, art: 'dc' | 'ac', U0, f, polung: ±1 } */
export function spannung(t, quelle) {
  if (!quelle.an) return 0;
  if (quelle.art === 'ac') return quelle.U0 * Math.SQRT2 * Math.sin(2 * Math.PI * quelle.f * t);
  return quelle.U0 * (quelle.polung ?? 1);
}

/**
 * Ist der Stromkreis (abgesehen vom Stromwender) geschlossen?
 * montage: { p (Anpressdruck 0…1), blank: { Drahtende: true/false } }
 */
export function kreisGeschlossen(montage, params = PHYS) {
  if (montage.p < params.pMin) return false;
  return Object.values(montage.blank ?? {}).every(Boolean);
}

/** Strom in A: Reihenschluss mit Gegenspannung kE · ω · I ⇒ I = U / (R + kE · ω) */
export function strom(U, omega, c, geschlossen = true, params = PHYS) {
  if (!geschlossen || c === 0) return 0;
  return U / (params.R + params.kE * Math.max(0, omega));
}

/** Elektrisches Drehmoment in N·m (bei richtigem Stromwender immer ≥ 0) */
export function drehmoment(I, theta, c, params = PHYS) {
  return params.kT * I * I * Math.sin(theta) * c;
}

/** Betrag der Haft-/Gleitreibung in N·m: Lager, Anpressdruck der Schleifkontakte, Schmutz */
export function reibungCoulomb(montage, params = PHYS) {
  return params.Tc0 + params.kP * Math.pow(montage.p, 6) + (montage.schmutzig ? params.dirt : 0);
}

/**
 * Ein Zeitschritt (semi-implizites Euler-Verfahren mit Haftreibung). sim: { theta, omega, t } wird verändert;
 * gibt { U, I, c, T } des Schritts zurück.
 */
export function schritt(sim, quelle, montage, dt = PHYS.dt, params = PHYS, last = 0) {
  const U = spannung(sim.t, quelle);
  const c = kommutator(sim.theta, montage.phiErr, params.alphaGap);
  const I = strom(U, sim.omega, c, kreisGeschlossen(montage, params), params);
  const T = drehmoment(I, sim.theta, c, params);
  const Tc = reibungCoulomb(montage, params);
  const antrieb = T - last - params.b * sim.omega;

  if (sim.omega === 0) {
    // Haftreibung: erst wenn das Drehmoment sie übersteigt, setzt sich der Rotor in Bewegung
    if (Math.abs(antrieb) > Tc) sim.omega = (antrieb - Math.sign(antrieb) * Tc) / params.J * dt;
  } else {
    const vorher = Math.sign(sim.omega);
    sim.omega += (antrieb - vorher * Tc) / params.J * dt;
    if (Math.sign(sim.omega) !== vorher && Math.abs(antrieb) <= Tc) sim.omega = 0;   // Reibung hält ihn an
  }
  sim.theta += sim.omega * dt;
  sim.t += dt;
  return { U, I, c, T };
}

/**
 * Simulationszeit dauer (s) in festen Schritten rechnen. Gibt den Zustand des letzten Schritts zurück, dazu
 * Mittelwerte von I und I² über die Dauer (für die Anzeige) und ob der Stromwender dabei umgeschaltet hat.
 */
export function simuliere(sim, quelle, montage, dauer, params = PHYS) {
  const n = Math.min(params.maxSteps, Math.max(1, Math.round(dauer / params.dt)));
  const dt = dauer / n;
  let letzter = null, summeI = 0, summeI2 = 0, gewechselt = false;
  const cVorher = kommutator(sim.theta, montage.phiErr, params.alphaGap);
  for (let i = 0; i < n; i++) {
    letzter = schritt(sim, quelle, montage, dt, params);
    summeI += letzter.I;
    summeI2 += letzter.I * letzter.I;
    if (letzter.c !== 0 && letzter.c !== cVorher) gewechselt = true;
  }
  return { ...letzter, mittelI: summeI / n, mittelI2: summeI2 / n, gewechselt };
}

/** Augenblicklicher Zustand ohne Zeitschritt (Einzelschritt-Modus, Anzeigen) */
export function zustand(sim, quelle, montage, params = PHYS) {
  const U = spannung(sim.t, quelle);
  const c = kommutator(sim.theta, montage.phiErr, params.alphaGap);
  const I = strom(U, sim.omega, c, kreisGeschlossen(montage, params), params);
  return { U, I, c, T: drehmoment(I, sim.theta, c, params) };
}

/** Drehzahl in Umdrehungen pro Minute */
export const uProMin = omega => omega * 60 / (2 * Math.PI);

/** Winkel auf 0 … 2π */
export const normWinkel = a => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
