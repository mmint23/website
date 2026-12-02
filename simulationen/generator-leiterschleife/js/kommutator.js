// ------------------------------------------------------------------
// Kommutator statt der Schleifringe (Knopf „Kommutator aufsetzen“, wie im Gleichstrommotor): ein geteilter Ring aus zwei
// Halbschalen (gold und türkis) auf der Isolierhülse, genau dort, wo sonst die beiden Schleifringe sitzen. Die Zuleitungen enden
// darunter (A an der Halbschale vorne, B an der hinteren), die Bürsten drücken waagrecht von links und rechts
// (modell.js). Die Spannung an den Klemmen rechnet physik.js (kommutatorPolung).
//
// Aufsetzen (animiert, über die Ablaufsteuerung von bauteile.js): Bürsten nach unten, der hintere Lagerbock rückt zur
// Seite, die Schleifringe gleiten über das Wellenende und kommen in die Ablage hinter dem Magneten, der Kommutator
// kommt von dort, gleitet auf die Welle, Lagerbock und Bürsten zurück. Abnehmen rückwärts. Solange steht die Welle, der
// Kreis ist offen (umbau.aktiv). Die Ablage ist nur zu sehen, solange der Kommutator aufgesetzt ist oder umgesetzt wird.
// Im Erklärmodus gibt es keine Ablage: Dort wechselt der Knopf „Kommutator statt Schleifringe“ über den An- und Abbau der
// Schleifringe (modell.js, kommutatorWechseln) – der Kommutator sitzt dafür in derselben Gruppe wie die Ringe.
// ------------------------------------------------------------------
import * as THREE from 'three';
import { KOMMUTATOR, RINGS, TABLE_TOP, LIEGEND, DREHUNG } from './config.js';
import { state } from './state.js';
import { rotor, umbau } from './physik.js';
import { ringsGroup, schleifringe, lagerboecke } from './modell.js';
import { schritt, sanft, buerstenBewegen, tauschLaeuft, nachTausch, schild } from './bauteile.js';
import { addMesh } from './hilfen.js';
import { mat } from './materialien.js';
import { aufbau } from './szene.js';

const umEins = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));   // Winkel auf −π … π
const KX = KOMMUTATOR.X;
const ABZIEHEN = 8;              // so weit gleiten die Teile auf der Welle nach hinten (über das Wellenende)
const LAGER_SEITE = 5;           // so weit rückt der hintere Lagerbock zur Seite (nach rechts)
const BOGEN = 6;                 // Höhe des Bogens auf dem Weg zur Ablage

// ---------------- Kommutator: zwei Halbschalen (Querschnitt: Kreisringstück von der Hülse bis R), Lücken quer zur
// Schleife. Gebaut mit der Mitte im Ursprung; Halbschale A (gold) um die Richtung von Längsseite A (+z der Drehgruppe),
// Halbschale B (türkis) gegenüber – zur Unterscheidung in zwei Farben wie im Motor (leiterschleife_magnetfeld).
export const kommutator = new THREE.Group();
{
  const innen = RINGS.SLEEVE_R, aussen = KOMMUTATOR.R, halb = Math.PI / 2 - KOMMUTATOR.LUECKE;
  for (const [mitte, material] of [[0, mat.halfA], [Math.PI, mat.halfB]]) {
    // Punkte (u, v) mit u = −r cos α, v = r sin α: nach rotateY(π/2) liegt α = 0 bei +z, α = 90° bei +y
    const shape = new THREE.Shape();
    const punkt = (r, a) => [-r * Math.cos(a), r * Math.sin(a)];
    shape.moveTo(...punkt(aussen, mitte - halb));
    shape.absarc(0, 0, aussen, Math.PI - (mitte - halb), Math.PI - (mitte + halb), true);
    shape.lineTo(...punkt(innen, mitte + halb));
    shape.absarc(0, 0, innen, Math.PI - (mitte + halb), Math.PI - (mitte - halb), false);
    shape.closePath();
    const geometrie = new THREE.ExtrudeGeometry(shape, { depth: KOMMUTATOR.BREITE, bevelEnabled: false, curveSegments: 24 });
    geometrie.rotateY(Math.PI / 2);
    geometrie.translate(-KOMMUTATOR.BREITE / 2, 0, 0);
    addMesh(geometrie, material, kommutator);
  }
}

// ---------------- Ablage hinter dem Magneten (links): ein Bock je Teil, Schild davor auf dem Tisch. Plätze in
// Weltkoordinaten (x, z), umgerechnet in die Koordinaten des Aufbaus (dort liegen die Teile auch auf der Welle).
const imAufbau = (x, y, z) => aufbau.worldToLocal(new THREE.Vector3(x, y, z));
const BOCK = 1.0;
const PLATZ = { ringe: [-8, -21], kommutator: [-15, -21] };
const ablageMitte = teil => imAufbau(PLATZ[teil][0], TABLE_TOP + BOCK + KOMMUTATOR.R, PLATZ[teil][1]);
const ablage = new THREE.Group();
aufbau.add(ablage);
for (const [teil, text] of [['ringe', 'Schleifringe'], ['kommutator', 'Kommutator']]) {
  const [x, z] = PLATZ[teil];
  const bock = addMesh(new THREE.BoxGeometry(1.6, BOCK, 2.6), mat.stand, ablage);
  bock.position.copy(imAufbau(x, TABLE_TOP + BOCK / 2, z));
  bock.rotation.y = -DREHUNG;
  const name = schild(text);
  name.position.copy(imAufbau(x, TABLE_TOP + 0.02, z + 3.2));
  name.rotation.set(-Math.PI / 2, 0, -DREHUNG);
  ablage.add(name);
}

// ---------------- Lage der Teile: auf der Welle (dreht mit) oder in der Ablage

function ringeAufWelle() {
  if (schleifringe.parent !== ringsGroup) ringsGroup.add(schleifringe);
  schleifringe.position.set(0, 0, 0);
  schleifringe.rotation.set(0, 0, 0);
}
function kommutatorAufWelle() {
  if (kommutator.parent !== ringsGroup) ringsGroup.add(kommutator);
  kommutator.position.set(KX, 0, 0);
  kommutator.rotation.set(0, 0, 0);
}
// in der Ablage: Mitte des Teils über seinem Bock (die Ringe sitzen in ihrer Gruppe bei RINGS.X, also um KX versetzt)
const ringeAblage = () => ablageMitte('ringe').sub(new THREE.Vector3(KX, 0, 0));
function ablegen(teil) {
  const g = teil === 'ringe' ? schleifringe : kommutator;
  if (g.parent !== aufbau) aufbau.add(g);
  g.position.copy(teil === 'ringe' ? ringeAblage() : ablageMitte('kommutator'));
  g.rotation.set(0, 0, 0);
}

// ---------------- Ablauf (Schritte in der Ablaufsteuerung von bauteile.js)

let laeuft = false, richtung = null;
// während des Umsetzens: 'auf' (Kommutator wird aufgesetzt) bzw. 'ab', sonst null
export const kommutatorLaeuft = () => (laeuft ? richtung : null);
const wellenWinkel = () => umEins(rotor.phi + LIEGEND);

// Teil g (in den Koordinaten des Aufbaus) zu ziel() bewegen: Position und Drehung um die Welle, mit Bogen nach oben
function bewegen(g, ziel, dauer, bogen = 0) {
  let von, nach;
  schritt(dauer, {
    anfang: () => { von = { p: g.position.clone(), r: g.rotation.x }; nach = ziel(); },
    verlauf: t => {
      const e = sanft(t);
      g.position.lerpVectors(von.p, nach.p, e);
      g.position.y += bogen * Math.sin(Math.PI * e);
      g.rotation.x = von.r + ((nach.r ?? von.r) - von.r) * e;
    },
  });
}
function lagerbockBewegen(weg) {
  schritt(0.45, { verlauf: t => { lagerboecke[1].position.z = LAGER_SEITE * (weg ? sanft(t) : 1 - sanft(t)); } });
}
function beginnen(an) {
  schritt(0, {
    anfang: () => {
      laeuft = true;
      richtung = an ? 'auf' : 'ab';
      umbau.aktiv = true;                  // Welle steht, Stromkreis offen
      aufbau.attach(schleifringe);         // beide Teile für die Animation in den Koordinaten des Aufbaus
      aufbau.attach(kommutator);
      kommutator.rotation.x = umEins(kommutator.rotation.x);
      nachTausch();
    },
  });
  buerstenBewegen(true);
  lagerbockBewegen(true);
}
function beenden() {
  lagerbockBewegen(false);
  buerstenBewegen(false);
  schritt(0, { ende: () => { laeuft = false; umbau.aktiv = false; nachTausch(); } });
}
const aufDerWelle = x => () => ({ p: new THREE.Vector3(x, 0, 0), r: wellenWinkel() });

// Kommutator aufsetzen (true) bzw. abnehmen und die Schleifringe wieder aufsetzen (false)
export function kommutatorSetzen(an) {
  if (tauschLaeuft() || state.explain || an === state.kommutator) return false;
  beginnen(an);
  if (an) {
    bewegen(schleifringe, aufDerWelle(ABZIEHEN), 0.8);
    bewegen(schleifringe, () => ({ p: ringeAblage(), r: 0 }), 1.2, BOGEN);
    bewegen(kommutator, aufDerWelle(KX + ABZIEHEN), 1.2, BOGEN);
    bewegen(kommutator, aufDerWelle(KX), 0.8);
    schritt(0, { ende: () => { state.kommutator = true; kommutatorAufWelle(); nachTausch(); } });
  } else {
    schritt(0, { ende: () => { state.kommutator = false; nachTausch(); } });   // Bürsten sind unten: jetzt tauschen
    bewegen(kommutator, aufDerWelle(KX + ABZIEHEN), 0.8);
    bewegen(kommutator, () => ({ p: ablageMitte('kommutator'), r: 0 }), 1.2, BOGEN);
    bewegen(schleifringe, aufDerWelle(ABZIEHEN), 1.2, BOGEN);
    bewegen(schleifringe, aufDerWelle(0), 0.8);
    schritt(0, { ende: () => { ringeAufWelle(); } });
  }
  beenden();
  return true;
}

// ---------------- Jedes Bild (nach syncBauteile): außerhalb des Ablaufs alles nach dem Zustand legen – so übernimmt
// auch ein zuschauendes Gerät bei der Live-Steuerung das Umsetzen, nur ohne Animation

export function syncKommutator() {
  const zeigen = !state.explain && (state.kommutator || laeuft);
  ablage.visible = zeigen;
  if (laeuft) {
    kommutator.visible = schleifringe.visible = true;
    return;
  }
  // auf der Welle das gewählte Teil, das andere in der Ablage (nur im Modell zu sehen)
  if (state.kommutator) {
    kommutatorAufWelle();
    ablegen('ringe');
  } else {
    ringeAufWelle();
    ablegen('kommutator');
  }
  kommutator.visible = state.kommutator || zeigen;
  schleifringe.visible = !state.kommutator || zeigen;
}
