// ------------------------------------------------------------------
// Einblendungen: Statorfeld, Rotorfeld (mit Polfarben), Kräfte/Drehmoment, Durchsichtigkeit, Stromwender-Detail
// Vereinfacht dargestellt: Die Feldlinien zeigen die Richtung des Magnetfelds, nicht seinen genauen Verlauf.
// Bei I > 0 zeigt das Statorfeld im Luftspalt in +z-Richtung (aus E heraus, in D hinein): E Nordpol, D Südpol.
// Das Rotorfeld ist bei c·I > 0 entgegen u gerichtet: Das Ende bei +u ist dann ein Südpol.
// ------------------------------------------------------------------
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { GEO, COLORS, PHYS } from './config.js';
import { mat, matShoe, matPin, matContact } from './materialien.js';
import { motor, rotor, statorPole, rotorPole, PROFIL_A, PROFIL_D } from './modell.js';
import { resizeListeners } from './szene.js';

const { rotorX, axisY } = GEO;
const RI = GEO.rotor.r + GEO.gap;

// Feldlinien-Materialien (Breite in Pixeln); immer sichtbar, auch durch das Eisen hindurch
const linienMaterialien = [];
function linienMaterial(color, gestrichelt, breite = 3) {
  const m = new LineMaterial({
    color, linewidth: breite, dashed: true, dashSize: gestrichelt ? 2.2 : 5, gapSize: gestrichelt ? 2.2 : 2.5,
    transparent: true, depthTest: false, depthWrite: false,
  });
  linienMaterialien.push(m);
  return m;
}
resizeListeners.push((w, h) => { for (const m of linienMaterialien) m.resolution.set(w, h); });

function linie(punkte, material, parent) {
  const geo = new LineGeometry();
  geo.setPositions(punkte.flatMap(p => [p.x, p.y, p.z]));
  const l = new Line2(geo, material);
  l.computeLineDistances();
  l.renderOrder = 10;
  parent.add(l);
  return l;
}

const kegelGeo = new THREE.ConeGeometry(1.4, 3.8, 12);
function kegel(color, parent) {
  const m = new THREE.Mesh(kegelGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false }));
  m.renderOrder = 11;
  parent.add(m);
  return m;
}

// --- Statorfeld ---
const stator = new THREE.Group();
stator.visible = false;
motor.add(stator);
const matStator = linienMaterial(COLORS.statorField, false);
const matRueck = linienMaterial(COLORS.statorField, true, 2.5);
const statorKegel = [];
for (const dy of [-13, -6.5, 0, 6.5, 13]) {
  const zmax = Math.sqrt(RI * RI - dy * dy) - 0.2;
  const pts = [];
  for (let i = 0; i <= 20; i++) pts.push(new THREE.Vector3(rotorX, axisY + dy, -zmax + 2 * zmax * i / 20));
  linie(pts, matStator, stator);
  for (const z of [-zmax + 4, zmax - 4]) {
    const k = kegel(COLORS.statorField, stator);
    k.position.set(rotorX, axisY + dy, z);
    statorKegel.push(k);
  }
}
// Rückweg durch das Eisen: D (vom Bogen hinunter), A (von +z nach −z), E (hinauf zum Bogen); gestrichelt
{
  const xr = rotorX + GEO.stator.shoeWidth / 2 + 0.8;
  const mitte = PROFIL_D.length - 15;
  const d = PROFIL_D.slice(0, mitte + 1).reverse();
  const a = [...PROFIL_A].reverse();
  const e = PROFIL_D.slice(0, mitte + 1).map(([z, y]) => [-z, y]);
  const pts = [...d, ...a, ...e].map(([z, y]) => new THREE.Vector3(xr, y, z));
  linie(pts, matRueck, stator);
  // Pfeile auf dem Rückweg: in D nach unten, in A nach −z, in E nach oben
  for (const [z, y] of [[0, GEO.stator.humpHeight + 0.6]]) {
    const k = kegel(COLORS.statorField, stator);
    k.position.set(xr, y, z);
    statorKegel.push(k);
  }
}

// --- Rotorfeld (dreht sich mit dem Rotor) ---
const rotorFeld = new THREE.Group();
rotorFeld.visible = false;
rotor.add(rotorFeld);
const matRotor = linienMaterial(COLORS.rotorField, false);
const rotorKegel = [];
for (const dx of [-6, 0, 6]) {
  const r = GEO.rotor.r + 1;
  const pts = [];
  for (let i = 0; i <= 16; i++) pts.push(new THREE.Vector3(dx, 0, -r + 2 * r * i / 16));
  linie(pts, matRotor, rotorFeld);
  const k = kegel(COLORS.rotorField, rotorFeld);
  k.position.set(dx, 0, 0);
  rotorKegel.push(k);
}
// Polfarben des Rotors mit eigenen Materialien (blinken beim Umschalten)
const rotorNord = mat.north.clone(), rotorSued = mat.south.clone();

// --- Kräfte und Drehmoment ---
function pfeil(color) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false });
  const schaft = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1, 10), m);
  const spitze = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4.5, 14), m);
  schaft.renderOrder = spitze.renderOrder = 12;
  g.add(schaft, spitze);
  g.setzeLaenge = l => {
    const s = Math.max(0.1, l - 4.5);
    schaft.scale.y = s;
    schaft.position.y = s / 2;
    spitze.position.y = s + 2.25;
  };
  return g;
}
const kraefte = new THREE.Group();
kraefte.visible = false;
rotor.add(kraefte);
// am Ende +u zeigt der Pfeil (lokal) in +y, am Ende −u in −y – das ist Drehung in Richtung wachsender θ
const kraftPlus = pfeil(COLORS.force), kraftMinus = pfeil(COLORS.force);
kraftPlus.position.set(GEO.rotor.webWidth / 2 + 2.5, 0, GEO.rotor.r - 1);
kraftMinus.position.set(GEO.rotor.webWidth / 2 + 2.5, 0, -GEO.rotor.r + 1);
kraefte.add(kraftPlus, kraftMinus);

// gebogener Pfeil um die Achse (zwischen Rotor und Stütze Q)
const drehmomentPfeil = new THREE.Group();
drehmomentPfeil.position.set(40, axisY, 0);
drehmomentPfeil.visible = false;
motor.add(drehmomentPfeil);
{
  const R0 = 11, BOGEN = Math.PI * 1.4;
  const m = new THREE.MeshBasicMaterial({ color: COLORS.force, transparent: true, depthTest: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R0, 0.8, 8, 40, BOGEN), m);
  const spitze = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 14), m);
  spitze.position.set(R0 * Math.cos(BOGEN), R0 * Math.sin(BOGEN), 0);
  spitze.rotation.z = BOGEN;   // Kegel zeigt (lokal +y) tangential in Richtung wachsender Winkel
  ring.renderOrder = spitze.renderOrder = 12;
  const g = new THREE.Group();
  g.add(ring, spitze);
  g.rotation.y = Math.PI / 2;   // Bogen in der yz-Ebene; Umlauf um +x
  drehmomentPfeil.add(g);
}

// ------------------------------------------------------------------
let zeitStator = 0, zeitRotor = 0;
const T_REF = PHYS.kT * (PHYS.U0 / PHYS.R) ** 2;

/** In jedem Bild nach der Physik aufrufen */
export function syncFelder(state, live, dt) {
  const { I, c, T } = live;
  const an = state.anzeigen;
  const fliesst = Math.abs(I) > 1e-3;
  const staerke = Math.min(1, Math.abs(I) / 1.2);

  // Statorfeld und -pole
  stator.visible = an.stator && fliesst;
  statorPole.D.visible = statorPole.E.visible = an.stator && fliesst;
  if (stator.visible) {
    const s = Math.sign(I);
    zeitStator += dt * s * 12;
    matStator.dashOffset = -zeitStator;
    matRueck.dashOffset = -zeitStator * 0.6;
    matStator.opacity = matRueck.opacity = 0.35 + 0.65 * staerke;
    for (const k of statorKegel) k.rotation.x = s > 0 ? Math.PI / 2 : -Math.PI / 2;   // Kegel (+y) zeigt nach ±z
    // letzter Kegel sitzt im Eisenstreifen A: dort zeigt das Feld entgegengesetzt (Rückweg)
    statorKegel[statorKegel.length - 1].rotation.x = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    statorPole.D.material = s > 0 ? mat.south : mat.north;
    statorPole.E.material = s > 0 ? mat.north : mat.south;
  }

  // Rotorfeld und -pole
  const cI = c * I;
  const rotorAn = an.rotor && Math.abs(cI) > 1e-3;
  rotorFeld.visible = rotorAn;
  rotorPole.plus.visible = rotorPole.minus.visible = rotorAn;
  if (rotorAn) {
    const s = Math.sign(cI);
    zeitRotor += dt * s * 12;
    matRotor.dashOffset = zeitRotor;   // Feld entgegen u bei c·I > 0
    matRotor.opacity = 0.35 + 0.65 * staerke;
    for (const k of rotorKegel) k.rotation.x = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    rotorPole.plus.material = s > 0 ? rotorSued : rotorNord;
    rotorPole.minus.material = s > 0 ? rotorNord : rotorSued;
    const glanz = Math.max(0, live.blinken) / 0.4;
    for (const m of [rotorNord, rotorSued]) {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = 0.8 * glanz;
    }
  }

  // Kräfte und Drehmoment
  const k = Math.min(1.4, Math.abs(T) / T_REF);
  const kraftAn = an.kraefte && Math.abs(T) > T_REF * 0.004;
  kraefte.visible = drehmomentPfeil.visible = kraftAn;
  if (kraftAn) {
    const s = Math.sign(T);
    const l = 7 + 22 * Math.sqrt(k);
    kraftPlus.setzeLaenge(l);
    kraftMinus.setzeLaenge(l);
    kraftPlus.rotation.x = s > 0 ? 0 : Math.PI;
    kraftMinus.rotation.x = s > 0 ? Math.PI : 0;
    // positives Drehmoment: Drehung um −x ⇒ Bogen spiegeln
    drehmomentPfeil.scale.set(1, s > 0 ? -1 : 1, 1).multiplyScalar(0.55 + 0.45 * Math.sqrt(k));
  }

  // Polschuhe durchsichtig
  matShoe.opacity = an.transparent ? 0.28 : 1;
  matShoe.depthWrite = !an.transparent;

  // Stromwender-Detail: berührende Stifte und Kontakte leuchten
  const leuchten = state.detail && fliesst;
  const anP = c > 0 ? 'J' : 'K', anO = c > 0 ? 'K' : 'J';
  for (const teil of ['J', 'K']) {
    const aktiv = leuchten && c !== 0 && (teil === anP || teil === anO);
    matPin[teil].emissive.setHex(teil === anP ? 0xff9800 : 0x00b8d4);
    matPin[teil].emissiveIntensity = aktiv ? 0.9 : 0;
  }
  matContact.P.emissive.setHex(0xff9800);
  matContact.O.emissive.setHex(0x00b8d4);
  matContact.P.emissiveIntensity = matContact.O.emissiveIntensity = leuchten && c !== 0 ? 0.7 : 0;
}
