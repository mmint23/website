// ------------------------------------------------------------------
// Stromfluss: leuchtende Punkte wandern entlang des Strompfads
//   Quelle (+) → T → Lötöse N → Schleifkontakt P → Kupferstift → H bzw. I → Rotorspule → I bzw. H
//   → anderer Kupferstift → Schleifkontakt O → Lötöse M → B → Statorspule A → C → Quelle (−)
// Der Pfad wird in jedem Bild aus Abschnitten zusammengesetzt; die drehenden Abschnitte (Stifte, H, I, Rotorspule)
// stehen in den Koordinaten der Achse bzw. des Stromwenders. Je nach Stromwender-Zustand c wird der Rotorteil
// vorwärts (J an P) oder rückwärts (K an P) durchlaufen.
// Die Wendel durch die Spulen hat den Wicklungssinn des Modells: Bei c·I > 0 ist das Rotorfeld entgegen u gerichtet,
// bei I > 0 zeigt das Statorfeld im Luftspalt in +z-Richtung (von E nach D).
// ------------------------------------------------------------------
import * as THREE from 'three';
import { GEO, COLORS } from './config.js';
import { ringPunkt } from './hilfen.js';
import {
  motor, achse, kommGruppe, KURVEN, PROFIL_P, KONTAKT_INDEX, LOETOESE_Z, FAHNE_X, BUCHSE, PIN_ENDE,
  STATOR_SPULE, ROTOR_SPULE, rotorDraehte, SCHLAUFE_ABSTAND,
} from './modell.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const { rotorX } = GEO;
const C = GEO.contacts;

// Wendel um die z-Achse (Superellipse wie die Wicklung), Winkel φ von phi0 bis phi1, z von z0 bis z1
function wendel(a, b, phi0, phi1, z0, z1, x0 = 0, y0 = 0, n = 120) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const [x, y] = ringPunkt(a, b, phi0 + (phi1 - phi0) * k);
    pts.push(v(x0 + x, y0 + y, z0 + (z1 - z0) * k));
  }
  return pts;
}

// --- feste Abschnitte (Weltkoordinaten des Motors) ---
const punkteVon = kurve => kurve.getSpacedPoints(60);
// durch die Batterie vom Minus- zum Pluspol (verdeckt)
const quelleInnen = [BUCHSE.minus.clone(), v(BUCHSE.minus.x, 30, BUCHSE.minus.z), v(BUCHSE.plus.x, 30, BUCHSE.plus.z), BUCHSE.plus.clone()];
const profilWelt = (profil, z) => profil.map(([pz, py]) => v(C.x, py, z * pz));
const fussIndex = PROFIL_P.findIndex(p => p[0] <= LOETOESE_Z);
const pHoch = [v(FAHNE_X, 1, LOETOESE_Z), v(C.x, 0.8, LOETOESE_Z), ...profilWelt(PROFIL_P.slice(fussIndex, KONTAKT_INDEX + 1), 1)];
const oRunter = [...profilWelt(PROFIL_P.slice(fussIndex, KONTAKT_INDEX + 1), -1).reverse(), v(C.x, 0.8, -LOETOESE_Z), v(FAHNE_X, 1, -LOETOESE_Z)];
const SS = STATOR_SPULE;
const statorWendel = wendel(SS.a + 0.7, SS.b + 0.7, Math.PI, -10 * Math.PI, -SS.halfZ + 0.4, SS.halfZ - 0.4, rotorX, SS.y, 260);

// --- drehende Abschnitte ---
const R = GEO.rotor, RS = ROTOR_SPULE;
const ra = RS.a + 0.7, rb = RS.b + 0.7;
// Rotorwicklung in Achsen-Koordinaten, ein durchgehender Draht (wie modell.js): von H am äußeren Ende des Pakets bei +u
// nach innen, oben über die Achse (Übergang), im Paket bei −u nach außen bis I – gleicher Wicklungssinn
const rotorWendel = [
  ...wendel(ra, rb, 0.88 * Math.PI, -4.5 * Math.PI, R.coilTo - 0.5, R.coilFrom + 0.5, rotorX, 0, 110),
  v(rotorX + 3, -RS.b - 0.7, 1.6), v(rotorX - 3, -RS.b - 0.7, -1.6),   // Übergang über die Achse (modell.js)
  ...wendel(ra, rb, 1.5 * Math.PI, -2.88 * Math.PI, -R.coilFrom - 0.5, -R.coilTo + 0.5, rotorX, 0, 110),
];
// Stifte in Koordinaten des Stromwenders: von der Berührstelle (Mitte) zur Öse
// (bis in die Öse an der Spitze, dort hängt die Schlaufe des Drahts)
const stiftPunkte = y => [v(0, y, 0), v(PIN_ENDE, y, 0), v(PIN_ENDE + 1.2, y + Math.sign(y) * SCHLAUFE_ABSTAND / 2, 0), v(PIN_ENDE, y + Math.sign(y) * SCHLAUFE_ABSTAND, 0)];
const STIFT = { J: stiftPunkte(-GEO.comm.pinOffset), K: stiftPunkte(GEO.comm.pinOffset) };

// Abschnitte zusammensetzen: [Punkte, Bezugsobjekt (null = Motor), rückwärts?]
const tmp = new THREE.Vector3();
let pfad = [];          // Weltpunkte des ganzen Umlaufs
let laengen = [0];      // kumulierte Längen
function zusammensetzen(c) {
  const vor = c >= 0;
  const teile = [
    [quelleInnen, null], [punkteVon(KURVEN.T), null], [pHoch, null],
    ...(vor
      ? [[STIFT.J, kommGruppe], [punkteVon(KURVEN.H), achse], [rotorWendel, achse], [punkteVon(KURVEN.I), achse], [STIFT.K, kommGruppe, true]]
      : [[STIFT.K, kommGruppe], [punkteVon(KURVEN.I), achse, true], [rotorWendel, achse, true], [punkteVon(KURVEN.H), achse, true], [STIFT.J, kommGruppe, true]]),
    [oRunter, null], [punkteVon(KURVEN.B), null], [statorWendel, null], [punkteVon(KURVEN.C), null],
  ];
  pfad.length = 0;
  for (const [punkte, bezug, rueck] of teile) {
    const n = punkte.length;
    for (let i = 0; i < n; i++) {
      const p = punkte[rueck ? n - 1 - i : i];
      tmp.copy(p);
      if (bezug) {
        bezug.localToWorld(tmp);
        motor.worldToLocal(tmp);
      }
      pfad.push(tmp.clone());
    }
  }
  laengen = [0];
  for (let i = 1; i < pfad.length; i++) laengen.push(laengen[i - 1] + pfad[i].distanceTo(pfad[i - 1]));
}

function punktBei(s, ziel) {
  const L = laengen[laengen.length - 1];
  s = ((s % L) + L) % L;
  let lo = 0, hi = laengen.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (laengen[mid] <= s) lo = mid; else hi = mid;
  }
  const k = (s - laengen[lo]) / Math.max(1e-6, laengen[hi] - laengen[lo]);
  return ziel.lerpVectors(pfad[lo], pfad[hi], k);
}

// --- Punkte ---
const ANZAHL = 110;
const material = new THREE.MeshBasicMaterial({ color: COLORS.current });
const punkte = new THREE.InstancedMesh(new THREE.SphereGeometry(0.95, 10, 8), material, ANZAHL);
punkte.visible = false;
punkte.frustumCulled = false;
motor.add(punkte);
const dummy = new THREE.Object3D();
let versatz = 0;
let letztesC = 1;

const MM_PRO_A = 45;   // Geschwindigkeit der Punkte in mm/s je Ampere (Bildschirmzeit)

/**
 * In jedem Bild: sichtbar?, Strom I (Vorzeichen: technische Richtung), Stromwender c, dt (Bildschirmzeit),
 * elektronen: Bewegung und Farbe der Elektronen statt der technischen Stromrichtung
 */
export function syncStrom(sichtbar, I, c, dt, elektronen, phiErr) {
  // Ohne Strom (z. B. Stifte zwischen den Schleifkontakten) keine Punkte: Es fließt nichts
  punkte.visible = sichtbar && Math.abs(I) > 1e-3;
  if (!punkte.visible) return;
  rotorDraehte(phiErr);
  if (c !== 0) letztesC = c;
  zusammensetzen(letztesC);
  material.color.setHex(elektronen ? COLORS.electron : COLORS.current);
  versatz += (elektronen ? -1 : 1) * I * MM_PRO_A * dt;
  const L = laengen[laengen.length - 1];
  for (let i = 0; i < ANZAHL; i++) {
    punktBei(versatz + i / ANZAHL * L, dummy.position);
    dummy.updateMatrix();
    punkte.setMatrixAt(i, dummy.matrix);
  }
  punkte.instanceMatrix.needsUpdate = true;
}

