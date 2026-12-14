// ------------------------------------------------------------------
// Bauanleitung im eigenen Fenster, gegliedert wie die Bauanleitung des Bausatzes (Vorbereitung, 1. Stator bis
// 5. Endmontage). Jeder Schritt ist einzeln anklickbar; jeder Absatz des Anleitungstexts (texte.js: ANLEITUNG) ist ein
// Arbeitsschritt mit eigener Animation (ABLAUF unten). Die Arbeitsschritte laufen nacheinander ab, der gerade gezeigte
// Absatz ist hervorgehoben; Antippen eines Absatzes springt dorthin.
//
// Gewickelt und vormontiert wird auf der Werkbank (Tisch vor der Grundplatte): zuerst die Statorspule, dann die
// Rotor-Baugruppe, die in der Endmontage mit den Stützen Q und R auf die Grundplatte kommt. Beim Schließen ist der
// Motor wieder fertig aufgebaut. Während die Anleitung offen ist, bleibt der Strom aus.
// ------------------------------------------------------------------
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { GEO } from './config.js';
import { state, sim } from './state.js';
import { mat } from './materialien.js';
import {
  motor, statorA, statorWicklung, shoes, traeger, achsStab, rotor, rotorKern, rotorPakete, rotorUebergang,
  stromwenderKoerper, pins, rad, stuetzen, kontakte, loetoesen, quelleGruppe, drahtMeshes, loseDraehte, STATOR_SPULE,
  stifteBiegen,
} from './modell.js';
import { setView, setBildVersatz } from './szene.js';
import { ANLEITUNG, TEILE, DRAHT_HINWEISE as HW, DRAHT_BESCHRIFTUNG as BS } from './texte.js';
import { zeigeTeil } from './beschriftung.js';

const $ = id => document.getElementById(id);
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const deg = d => d * Math.PI / 180;
export const FERTIG = ANLEITUNG.length - 1;

// Lagen auf der Werkbank, als Verschiebung gegenüber der fertigen Lage
const STATOR_WERKBANK = v(-25, GEO.tableY, 100);                                  // Statorspule A liegt auf dem Tisch
const ROTOR_WERKBANK = v(-10, GEO.tableY + GEO.rotor.r + 0.2 - GEO.axisY, 100);   // Rotor steht auf dem Tisch
const ROTOR_STEHEND = v(-10, GEO.tableY, 100);                                     // mit den Stützen Q und R

// Die beiden Drahthälften als Ringe auf dem Tisch (Schritt 1 und 2)
function drahtRing(x, z) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(21, 1.3, 10, 56), mat.coil);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, GEO.tableY + 1.3, z);
  ring.castShadow = true;
  ring.userData.teil = 'A';
  ring.visible = false;
  motor.add(ring);
  return ring;
}
const ringe = [drahtRing(30, 128), drahtRing(-44, 128)];

// Beschriftung der Drahtstücke auf dem Tisch (welches Stück wofür); verschwindet mit dem Stück
function drahtLabel(parent, x, y, z) {
  const el = document.createElement('div');
  el.className = 'draht-label';
  const obj = new CSS2DObject(el);
  obj.position.set(x, y, z);
  parent.add(obj);
  return el;
}
// (die Ringe liegen flach: lokal +y ist vorne, −z oben) – Beschriftung am vorderen Rand
const ringLabel = [drahtLabel(ringe[0], 0, 24, -3), drahtLabel(ringe[1], 0, 24, -3)];
const stueckLabel = drahtLabel(loseDraehte.Tb, -15, GEO.tableY + 5, 166);
stueckLabel.textContent = BS.stueckT;

// Zuführdraht beim Wickeln: vom Drahtring zu der Stelle, an der gerade gewickelt wird (zeigt: ein durchgehender Draht)
const zufuehrung = new THREE.Mesh(new THREE.BufferGeometry(), mat.coil);
zufuehrung.visible = false;
zufuehrung.frustumCulled = false;
motor.add(zufuehrung);
const R = GEO.rotor, SS = STATOR_SPULE;
// Stelle, an der gerade gewickelt wird (Fortschritt e von 0 bis 1), in Koordinaten des Motors
function wickelStelle(ziel, e) {
  const p = new THREE.Vector3();
  if (ziel === 'stator') {
    p.set(0, SS.y + SS.b + 0.4, -SS.halfZ + 2 * SS.halfZ * e);
    statorA.updateWorldMatrix(true, false);
    return statorA.localToWorld(p);
  }
  // Rotor: Paket bei +u von außen nach innen, Übergang über die Achse, Paket bei −u von innen nach außen
  const l1 = R.coilTo - R.coilFrom, lu = 2 * R.coilFrom, s = e * (2 * l1 + lu);
  const vorne = -R.coilHalfY - 0.4;   // Seite −y des Rotors (auf der Werkbank vorne)
  if (s < l1) p.set(0, vorne, R.coilTo - s);
  else if (s < l1 + lu) {
    const f = (s - l1) / lu;   // Übergang: schräg vor dem Kern über die Achse (wie in modell.js)
    p.set(6 - 12 * f, -R.coilHalfY - 0.3, R.coilFrom - f * lu);
  }
  else p.set(0, vorne, -R.coilFrom - (s - l1 - lu));
  rotor.updateWorldMatrix(true, false);
  return rotor.localToWorld(p);
}
function zufuehren(ring, ziel, e) {
  const von = ring.position.clone().add(new THREE.Vector3(14, 1.2, -16));
  const bis = motor.worldToLocal(wickelStelle(ziel, e));
  const mitte = von.clone().lerp(bis, 0.5).add(new THREE.Vector3(0, 18, 0));
  zufuehrung.geometry.dispose();
  zufuehrung.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([von, mitte, bis]), 30, 0.42, 6, false);
  zufuehrung.visible = true;
}

// Alle beweglichen Teile: ab welchem Schritt sichtbar, bis wann (lose Drahtenden), Lage auf der Werkbank
const OBJEKTE = {
  ring1: { obj: () => ringe[0], ab: 1, bis: 1 },
  ring2: { obj: () => ringe[1], ab: 1, bis: 2 },
  Tb: { obj: () => loseDraehte.Tb, ab: 1, bis: 4 },
  A: { obj: () => statorA, ab: 1 },
  wicklungA: { obj: () => statorWicklung, ab: 1 },
  uebergang: { obj: () => rotorUebergang, ab: 2 },
  Blose: { obj: () => loseDraehte.B, ab: 1, bis: 4 },
  Close: { obj: () => loseDraehte.C, ab: 1, bis: 5 },
  D: { obj: () => shoes.D, ab: 1 },
  E: { obj: () => shoes.E, ab: 1 },
  traeger: { obj: () => traeger, ab: 2, werkbank: { versatz: ROTOR_WERKBANK, bis: 5 } },
  G: { obj: () => achsStab, ab: 2 },
  kernOben: { obj: () => rotorKern[0], ab: 2 },
  kernUnten: { obj: () => rotorKern[1], ab: 2 },
  paket1: { obj: () => rotorPakete[0], ab: 2 },
  paket2: { obj: () => rotorPakete[1], ab: 2 },
  Hlose: { obj: () => loseDraehte.H, ab: 2, bis: 3 },
  Ilose: { obj: () => loseDraehte.I, ab: 2, bis: 3 },
  J: { obj: () => pins.J, ab: 3 },
  K: { obj: () => pins.K, ab: 3 },
  // blankes Drahtende als Schlaufe in der Öse – wird mit dem Draht neu erzeugt, darum nur hervorheben (Lage bleibt)
  schlaufeH: { obj: () => drahtMeshes.H.children[2], ab: 3, nurHervorheben: true },
  schlaufeI: { obj: () => drahtMeshes.I.children[2], ab: 3, nurHervorheben: true },
  L: { obj: () => stromwenderKoerper, ab: 3 },
  H: { obj: () => drahtMeshes.H, ab: 3 },
  I: { obj: () => drahtMeshes.I, ab: 3 },
  M: { obj: () => loetoesen.M, ab: 4 },
  O: { obj: () => kontakte.O, ab: 4 },
  B: { obj: () => drahtMeshes.B, ab: 4 },
  N: { obj: () => loetoesen.N, ab: 4 },
  P: { obj: () => kontakte.P, ab: 4 },
  Tlose: { obj: () => loseDraehte.T, ab: 4, bis: 5 },
  Q: { obj: () => stuetzen.Q, ab: 5 },
  R: { obj: () => stuetzen.R, ab: 5 },
  S: { obj: () => rad, ab: 5 },
  quelle: { obj: () => quelleGruppe, ab: 5 },
  C: { obj: () => drahtMeshes.C, ab: 5 },
  T: { obj: () => drahtMeshes.T, ab: 5 },
};

// Arbeitsschritte: je Absatz der Anleitung eine Liste von Animationen (verzug, dauer in s ab Beginn des Absatzes)
//   fallen (von oben), schieben (aus Richtung von), erscheinen, verschwinden, wachsen, schrumpfen,
//   wickeln (Wicklung wächst entlang z vom festen Ende fest aus), zufuehren (Zuführdraht vom Ring zur Wicklung),
//   bewegen (sichtbar von der Lage +von an ihren Platz), schrauben (Schrauben des Teils eindrehen),
//   blank (Drahtenden abisolieren), hervorheben (blinken), drehen (Stromwender auf der Achse ausrichten),
//   rotordrehen (eine Umdrehung von Hand), kamera (Ansicht wechseln)
const A = (name, art, verzug = 0, dauer = 1, extra = {}) => ({ name, art, verzug, dauer, ...extra });
const ABLAUF = [
  // Vorbereitung
  [[A('', 'kamera', 0, 0, { ansicht: 'start' })], []],
  // 1. Stator (Wickeln auf der Werkbank, dann auf die Grundplatte)
  [
    [A('ring1', 'erscheinen'), A('ring2', 'schieben', 0.9, 1.3, { von: v(74, 0, 0) }),
      A('', 'hinweis', 1.2, 6.5, { text: HW.teilen })],
    // 10 cm von Hälfte 1 abschneiden: der Ring wird sichtbar kleiner (kürzer als Hälfte 2)
    [A('ring1', 'kuerzen', 0, 1.2), A('Tb', 'schieben', 0, 1.2, { von: v(130, 0, 50) }),
      A('', 'hinweis', 0.4, 6.5, { text: HW.abschneiden })],
    [A('', 'hinweis', 0, 4.5, { text: HW.stator }), A('A', 'erscheinen', 0), A('wicklungA', 'wickeln', 0.6, 2.4, { fest: -SS.halfZ }), A('ring1', 'schrumpfen', 0.6, 2.4),
      A('', 'zufuehren', 0.6, 2.4, { ring: 0, ziel: 'stator' }),
      A('Blose', 'erscheinen', 3), A('Close', 'erscheinen', 3)],
    [A('Blose', 'blank', 0.2), A('Close', 'blank', 1.2)],
    [A('', 'kamera', 0, 0, { ansicht: 'stator' }),
      A('A', 'bewegen', 0, 1.8, { von: STATOR_WERKBANK }), A('Blose', 'bewegen', 0, 1.8, { von: STATOR_WERKBANK }),
      A('Close', 'bewegen', 0, 1.8, { von: STATOR_WERKBANK }),
      A('D', 'fallen', 2, 0.9), A('E', 'fallen', 2.6, 0.9), A('D', 'schrauben', 3.6, 0.9), A('E', 'schrauben', 4.1, 0.9)],
  ],
  // 2. Rotor (auf der Werkbank)
  [
    [A('G', 'schieben', 0, 1, { von: v(-120, 0, 0) }), A('kernOben', 'schieben', 1.1, 0.8, { von: v(0, 30, 0) }),
      A('kernUnten', 'schieben', 1.7, 0.8, { von: v(0, -30, 0) })],
    // ein Draht: erst die Seite bei +u (von außen nach innen), dann über die Achse, dann die Seite bei −u
    [A('', 'hinweis', 0, 4.5, { text: HW.rotor }), A('', 'zufuehren', 0, 5, { ring: 1, ziel: 'rotor' }), A('ring2', 'schrumpfen', 0, 5),
      A('paket1', 'wickeln', 0, 2, { fest: R.coilTo }), A('uebergang', 'erscheinen', 2.5), A('uebergang', 'hervorheben', 2.5, 2.5),
      A('paket2', 'wickeln', 3, 2, { fest: -R.coilFrom })],
    [A('Hlose', 'erscheinen'), A('Ilose', 'erscheinen'), A('Hlose', 'blank', 0.6), A('Ilose', 'blank', 1.4)],
  ],
  // 3. Stromwender (Stromwender sitzt zunächst verdreht auf der Achse, im letzten Arbeitsschritt wird er ausgerichtet)
  [
    // die geraden Stifte liegen zunächst neben dem Ende der Achse (Lage: „bewegen“ im nächsten Arbeitsschritt);
    // nur ihre Spitzen werden zu einer Öse gebogen
    [A('', 'kamera', 0, 0, { ansicht: 'stifteNah' }), A('J', 'erscheinen'), A('K', 'erscheinen'), A('', 'haken', 0.6, 1.8)],
    // Stifte zu den Drahtenden; das blanke Ende von H bzw. I wird als Schlaufe durch die Öse gezogen
    [A('', 'kamera', 0, 0, { ansicht: 'stromwenderNah' }),
      A('J', 'bewegen', 0, 1.4, { von: v(-38, 0, 0) }), A('K', 'bewegen', 0, 1.4, { von: v(-38, 0, 0) }),
      A('Hlose', 'verschwinden', 1.5), A('Ilose', 'verschwinden', 1.5), A('H', 'erscheinen', 1.5), A('I', 'erscheinen', 1.5),
      A('schlaufeH', 'hervorheben', 1.6, 1.8), A('schlaufeI', 'hervorheben', 1.6, 1.8)],
    // Stromwender über die Stifte schieben, danach die überstehenden Enden umbiegen, damit er hält
    [A('L', 'schieben', 0, 1.5, { von: v(-60, 0, 0) }), A('', 'enden', 1.9, 1.2)],
    [A('', 'kamera', 0, 0, { ansicht: 'rotorNah' }), A('H', 'hervorheben', 0, 2.2), A('I', 'hervorheben', 0, 2.2)],
    [A('', 'kamera', 0, 0, { ansicht: 'stromwenderNah' }), A('', 'drehen', 0.3, 1.8, { von: deg(70) })],
  ],
  // 4. Schleifkontakte
  [
    [A('M', 'fallen', 0, 0.8), A('Blose', 'verschwinden', 1), A('B', 'erscheinen', 1)],
    [A('O', 'fallen', 0, 0.9), A('O', 'schrauben', 1.1, 0.9)],
    [A('', 'kamera', 0, 0, { ansicht: 'tisch' }), A('', 'hinweis', 0, 4.5, { text: HW.drahtT }), A('Tb', 'blank', 0.8), A('', 'kamera', 2, 0, { ansicht: 'kontakte' }),
      A('N', 'fallen', 2.4, 0.8), A('Tb', 'verschwinden', 3.4), A('Tlose', 'erscheinen', 3.4)],
    [A('P', 'fallen', 0, 0.9), A('P', 'schrauben', 1.1, 0.9)],
  ],
  // 5. Endmontage
  [
    [A('traeger', 'bewegen', 0, 1, { von: ROTOR_WERKBANK.clone().sub(ROTOR_STEHEND) }),
      A('Q', 'schieben', 1.1, 0.9, { von: v(35, 0, 0) }), A('R', 'schieben', 1.1, 0.9, { von: v(-35, 0, 0) }),
      A('', 'kamera', 2.2, 0, { ansicht: 'endmontage' }),
      A('traeger', 'bewegen', 2.3, 1.8, { von: ROTOR_STEHEND }), A('Q', 'bewegen', 2.3, 1.8, { von: ROTOR_STEHEND }),
      A('R', 'bewegen', 2.3, 1.8, { von: ROTOR_STEHEND }),
      A('Q', 'schrauben', 4.3, 0.9), A('R', 'schrauben', 4.6, 0.9)],
    [A('S', 'schieben', 0, 1.1, { von: v(-40, 0, 0) })],
    [A('', 'kamera', 0, 0, { ansicht: 'start' })],
    [A('', 'kamera', 0, 0, { ansicht: 'stromwender' }), A('O', 'hervorheben', 0, 1.6), A('P', 'hervorheben', 0, 1.6),
      A('', 'rotordrehen', 1.4, 4)],
    [A('', 'kamera', 0, 0, { ansicht: 'endmontage' }), A('Q', 'hervorheben', 0.6, 2), A('R', 'hervorheben', 0.6, 2)],
    [A('', 'kamera', 0, 0, { ansicht: 'anschluss' }), A('quelle', 'fallen', 0.6, 0.9),
      A('Close', 'verschwinden', 1.7), A('C', 'erscheinen', 1.7), A('Tlose', 'verschwinden', 2.2), A('T', 'erscheinen', 2.2)],
    [],
  ],
];
const ERSCHEINEN = new Set(['fallen', 'schieben', 'erscheinen', 'wachsen', 'wickeln']);
const LAGE = new Set(['fallen', 'schieben', 'bewegen']);

// Beginn jedes Arbeitsschritts (Absatzes) im Schritt, in s
function zeitplan(k) {
  const starts = [];
  let t = 0;
  for (const teil of ABLAUF[k]) {
    starts.push(t);
    const ende = Math.max(0, ...teil.map(a => a.verzug + a.dauer));
    t += Math.max(3, ende + 1.2);
  }
  return { starts, ende: t };
}

// Grundstellung (fertig montiert) jedes Teils und seiner Schrauben
const basis = {};
const schrauben = new Map();   // Schraube → { position }
let zeit = 0, zeitVorher = -1, plan = { starts: [0], ende: 0 }, aktiverAbsatz = -1;
let onWechsel = () => {};

// Erklärtext oben über der Szene: erscheint mit kleinem Ploppen, verschwindet nach seiner Dauer
let hinweisJetzt = null;
function zeigeHinweis(text) {
  if (text === hinweisJetzt) return;
  hinweisJetzt = text;
  const el = $('anleitungHinweis');
  el.hidden = !text;
  if (!text) return;
  $('anleitungHinweisText').textContent = text;
  el.classList.remove('pop');
  void el.offsetWidth;   // Animation neu starten
  el.classList.add('pop');
}

// Hervorheben: Material vorübergehend tauschen, im nächsten Bild zurück
const leuchten = new THREE.MeshStandardMaterial({ color: 0xffb300, emissive: 0xff8f00, emissiveIntensity: 0.9 });
const getauscht = new Set();
function tausche(mesh, m) {
  if (!mesh.userData.eigenesMaterial) mesh.userData.eigenesMaterial = mesh.material;
  mesh.material = m;
  getauscht.add(mesh);
}

const glatt = p => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

/** In jedem Bild: Sichtbarkeit und Lage aller Teile nach Schritt, Arbeitsschritt und Animation */
export function syncAnleitung(dt) {
  if (!state.anleitung.offen) return;
  zeitVorher = zeit;
  zeit += dt;
  const schritt = state.anleitung.schritt;

  // zurücksetzen
  for (const m of getauscht) m.material = m.userData.eigenesMaterial;
  getauscht.clear();
  for (const [s, b] of schrauben) {
    s.visible = true;
    s.position.copy(b);
    s.rotation.y = 0;
  }
  state.montage.phiErr = 0;
  sim.theta = Math.PI / 2;   // Rotor senkrecht (so steht er auf der Werkbank)

  // Animationen dieses Schritts mit Fortschritt
  const anims = [];
  ABLAUF[schritt].forEach((teil, i) => {
    for (const a of teil) {
      const start = plan.starts[i] + a.verzug;
      const p = a.dauer > 0 ? Math.min(1, Math.max(0, (zeit - start) / a.dauer)) : (zeit >= start ? 1 : 0);
      anims.push({ ...a, start, begonnen: zeit >= start, e: glatt(p), absatz: i });
    }
  });

  for (const [name, o] of Object.entries(OBJEKTE)) {
    const obj = o.obj();
    const b = basis[name];
    const eigene = anims.filter(a => a.name === name);
    if (o.nurHervorheben) {
      for (const a of eigene) {
        if (a.art === 'hervorheben' && a.begonnen && zeit < a.start + a.dauer && Math.floor((zeit - a.start) * 4) % 2 === 0) tausche(obj, leuchten);
      }
      continue;
    }
    obj.position.copy(b.position);
    obj.scale.copy(b.scale);
    if (!eigene.some(a => LAGE.has(a.art)) && o.werkbank && schritt < o.werkbank.bis && schritt >= o.ab) {
      obj.position.add(o.werkbank.versatz);
    }
    let sichtbar = schritt >= o.ab && (o.bis === undefined || schritt <= o.bis);
    const erstes = eigene.find(a => ERSCHEINEN.has(a.art));
    if (erstes && !erstes.begonnen) sichtbar = false;
    for (const a of eigene) {
      switch (a.art) {
        case 'fallen': obj.position.y += 80 * (1 - a.e); break;
        case 'schieben':
        case 'bewegen': obj.position.addScaledVector(a.von, 1 - a.e); break;
        case 'wachsen': obj.scale.multiplyScalar(Math.max(0.02, a.e)); break;
        case 'kuerzen': obj.scale.multiplyScalar(1 - 0.18 * a.e); break;   // ein Stück abgeschnitten
        case 'wickeln': {
          // linear (gleichmäßiges Wickeln); das Ende bei z = fest bleibt stehen
          const k = Math.max(0.02, Math.min(1, (zeit - a.start) / a.dauer));
          obj.scale.z *= k;
          obj.position.z += a.fest * (1 - k);
          break;
        }
        case 'schrumpfen':
          obj.scale.multiplyScalar(Math.max(0.02, 1 - a.e));
          if (a.e >= 1) sichtbar = false;
          break;
        case 'verschwinden': if (a.begonnen) sichtbar = false; break;
        case 'schrauben':
          obj.traverse(s => {
            if (!s.userData.schraube) return;
            s.visible = a.begonnen;
            s.position.y += 5 * (1 - a.e);
            s.rotation.y = 12 * (1 - a.e);
          });
          break;
        case 'blank': {
          // Drahtenden: vor dem Abschaben isoliert (grün), danach blank; kurz aufleuchten
          const enden = obj.children[1];
          if (!a.begonnen) tausche(enden, mat.wire);
          else if (zeit - a.start < 1.2 && Math.floor((zeit - a.start) * 5) % 2 === 0) tausche(enden, leuchten);
          break;
        }
        case 'hervorheben':
          if (a.begonnen && zeit < a.start + a.dauer && Math.floor((zeit - a.start) * 4) % 2 === 0) {
            obj.traverse(m => { if (m.isMesh && !m.userData.schraube) tausche(m, leuchten); });
          }
          break;
      }
    }
    obj.visible = sichtbar;
  }

  // Beschriftung der Drahthälften: nach dem Abschneiden des 10-cm-Stücks ist Hälfte 1 kürzer als Hälfte 2
  const gekuerzt = schritt > 1 || anims.some(a => a.art === 'kuerzen' && a.begonnen);
  ringLabel[0].textContent = gekuerzt ? BS.haelfte1Kurz : BS.haelfte1;
  ringLabel[1].textContent = gekuerzt ? BS.haelfte2Lang : BS.haelfte2;

  // aufploppender Erklärtext
  let hinweis = null;
  for (const a of anims) if (a.art === 'hinweis' && a.begonnen && zeit < a.start + a.dauer) hinweis = a.text;
  zeigeHinweis(hinweis);

  // Animationen ohne eigenes Teil
  zufuehrung.visible = false;
  let haken = 1, enden = 1;   // Kupferstifte: Spitzen zur Öse gebogen, Enden umgebogen
  for (const a of anims) {
    if (a.art === 'haken') haken = a.e;
    if (a.art === 'enden') enden = a.e;
    if (a.art === 'zufuehren' && a.begonnen && zeit < a.start + a.dauer) {
      zufuehren(ringe[a.ring], a.ziel, (zeit - a.start) / a.dauer);
    }
    if (a.art === 'drehen') state.montage.phiErr = a.von * (1 - a.e);
    if (a.art === 'rotordrehen') sim.theta = Math.PI / 2 + 2 * Math.PI * a.e;
    if (a.art === 'kamera' && a.start <= zeit && a.start > zeitVorher) setView(a.ansicht);
  }

  stifteBiegen(haken, enden);

  // gerade gezeigten Absatz hervorheben
  let aktiv = 0;
  plan.starts.forEach((s, i) => { if (zeit >= s) aktiv = i; });
  if (aktiv !== aktiverAbsatz) {
    aktiverAbsatz = aktiv;
    for (const [i, p] of [...$('schrittText').children].entries()) p.classList.toggle('aktiv', i === aktiv);
    $('schrittText').children[aktiv]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

/** Nur zum Prüfen (?debug=1): Animationszeit des Schritts setzen */
export function anleitungZeit(t) {
  zeit = t;
  zeitVorher = t - 1e-6;
}

/** Ist ein Teil (Buchstabe) gerade zu sehen? Für die Beschriftung */
export function teilSichtbar(teil) {
  if (!state.anleitung.offen) return true;
  const o = OBJEKTE[teil === 'F' ? 'kernOben' : teil];
  return o ? o.obj().visible : true;
}

function schrittZeigen(k, absatz = 0) {
  const neu = state.anleitung.schritt !== k;
  state.anleitung.schritt = Math.max(0, Math.min(FERTIG, k));
  plan = zeitplan(state.anleitung.schritt);
  zeit = plan.starts[absatz] ?? 0;
  zeitVorher = zeit - 1e-6;
  aktiverAbsatz = -1;
  if (neu || absatz === 0) setView(ANLEITUNG[state.anleitung.schritt].ansicht);
  // Kamera des angesprungenen Absatzes (letzter Kamerawechsel bis dorthin)
  const kamera = ABLAUF[state.anleitung.schritt].slice(0, absatz + 1).flat().filter(a => a.art === 'kamera').pop();
  if (kamera && absatz > 0) setView(kamera.ansicht);
  if (neu || absatz === 0) zeichneFenster();
  versatzSetzen();   // im Hochformat hängt die Höhe des Fensters vom Text ab
}

function zeichneFenster() {
  const k = state.anleitung.schritt;
  const s = ANLEITUNG[k];
  for (const [i, b] of [...$('schrittListe').children].entries()) {
    const knopf = b.firstElementChild;
    knopf.classList.toggle('aktiv', i === k);
    knopf.classList.toggle('erledigt', i < k);
    knopf.setAttribute('aria-current', i === k ? 'step' : 'false');
  }
  $('schrittNummer').textContent = k === 0 ? 'Bevor es losgeht' : `Schritt ${k} von ${FERTIG}`;
  $('schrittTitel').textContent = s.titel;
  $('schrittTeile').replaceChildren(...s.teile.map(t => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'teil-chip';
    chip.innerHTML = `<b>${t}</b> ${TEILE[t].name}`;
    chip.addEventListener('click', () => zeigeTeil(t));
    return chip;
  }));
  $('schrittText').replaceChildren(...s.absaetze.map((t, i) => {
    const p = document.createElement('p');
    p.textContent = t;
    p.tabIndex = 0;
    p.setAttribute('role', 'button');
    p.title = 'Diesen Arbeitsschritt zeigen';
    if (t.startsWith('Warnhinweis')) p.classList.add('wichtig');
    p.addEventListener('click', () => schrittZeigen(k, i));
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); schrittZeigen(k, i); } });
    return p;
  }));
  $('schrittZurueckBtn').disabled = k === 0;
  $('schrittWeiterBtn').hidden = k === FERTIG;
  $('ausprobierenBtn').hidden = k !== FERTIG;
}

export function anleitungOeffnen() {
  state.anleitung.offen = true;
  state.quelle.an = false;
  state.detail = false;
  sim.omega = 0;
  $('anleitung').hidden = false;
  document.body.classList.add('anleitung-offen');
  const k = state.anleitung.schritt < FERTIG ? state.anleitung.schritt : 0;   // dort weiter, wo man aufgehört hat
  state.anleitung.schritt = -1;
  schrittZeigen(k);
  onWechsel();
}

export function anleitungSchliessen() {
  state.anleitung.offen = false;
  // fertig aufgebaut zurücklassen
  for (const m of getauscht) m.material = m.userData.eigenesMaterial;
  getauscht.clear();
  for (const [s, b] of schrauben) {
    s.visible = true;
    s.position.copy(b);
    s.rotation.y = 0;
  }
  for (const [name, o] of Object.entries(OBJEKTE)) {
    if (o.nurHervorheben) continue;
    const obj = o.obj();
    obj.position.copy(basis[name].position);
    obj.scale.copy(basis[name].scale);
    obj.visible = o.bis === undefined;   // lose Drahtenden, Drahtringe und das beiseitegelegte Stück weg
  }
  state.montage.phiErr = 0;
  zufuehrung.visible = false;
  zeigeHinweis(null);
  stifteBiegen(1, 1);
  $('anleitung').hidden = true;
  document.body.classList.remove('anleitung-offen');
  setBildVersatz(0);
  setView('start');
  onWechsel();
}

// Bild verschieben, damit der Motor neben (Querformat) bzw. unter dem Fenster (Hochformat) in der Mitte steht
function versatzSetzen() {
  if (!state.anleitung.offen) return setBildVersatz(0);
  const quer = window.matchMedia('(orientation: landscape) and (min-width: 701px)').matches;
  const fenster = $('anleitung');
  if (quer) setBildVersatz((fenster.offsetWidth + 16) / 2);
  else setBildVersatz(0, (fenster.offsetHeight + 8) / 2);
}
window.addEventListener('resize', versatzSetzen);

export function initAnleitung(wechsel) {
  onWechsel = wechsel;
  for (const [name, o] of Object.entries(OBJEKTE)) {
    const obj = o.obj();
    basis[name] = { position: obj.position.clone(), scale: obj.scale.clone() };
    obj.traverse(s => { if (s.userData.schraube) schrauben.set(s, s.position.clone()); });
  }
  const liste = $('schrittListe');
  ANLEITUNG.forEach((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span class="nr">${i}</span><span class="kurz">${s.kurz}</span>`;
    b.setAttribute('aria-label', `${s.titel}`);
    b.addEventListener('click', () => schrittZeigen(i));
    li.appendChild(b);
    liste.appendChild(li);
  });
  // derselbe Knopf im Bedienfeld öffnet die Anleitung bzw. führt zum fertigen Motor zurück (Beschriftung: bedienfeld.js)
  $('anleitungBtn').addEventListener('click', () => (state.anleitung.offen ? anleitungSchliessen() : anleitungOeffnen()));
  $('anleitungSchliessen').addEventListener('click', anleitungSchliessen);
  $('schrittZurueckBtn').addEventListener('click', () => schrittZeigen(state.anleitung.schritt - 1));
  $('schrittWeiterBtn').addEventListener('click', () => schrittZeigen(state.anleitung.schritt + 1));
  $('nochmalBtn').addEventListener('click', () => schrittZeigen(state.anleitung.schritt, 0));
  $('ausprobierenBtn').addEventListener('click', () => {
    anleitungSchliessen();
    state.quelle.an = true;
    state.zeitlupe = '50';
    onWechsel();
  });
}
