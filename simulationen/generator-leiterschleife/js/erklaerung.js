// ------------------------------------------------------------------
// Erklärmodus: Elektronen in der (durchsichtigen) Schleife und Pfeile an beiden Längsseiten: Geschwindigkeit v
// der Leiterseite (grün) und Lorentzkraft F_L auf die Elektronen (rot). Die Feldlinien B zeichnet modell.js.
// „viele e⁻“: Elektronen und ortsfeste Atomrümpfe über die ganze Schleife; an den Enden (bzw. an den
// Schleifringen) zeigen „−“ und „+“ Elektronenüberschuss und -mangel. Alles einzeln schaltbar, zu Beginn aus.
// ------------------------------------------------------------------
import * as THREE from 'three';
import { EXPLAIN, RINGS, LOOP, KOMMUTATOR, B_FIELD, LOOP_AREA } from './config.js';
import { state } from './state.js';
import {
  electrons, sidePosition, sideVelocity, electronForce, pathPoint, SINGLE_REST, SECOND_REST, manyRestPositions, manyPositions,
  manyShiftLimit, kommutatorPolung, klemmenSpannung, windungen, rotor,
} from './physik.js';
import { rotorGroup, ringsAttached, KLEMMEN } from './modell.js';
import { aufbau, camera } from './szene.js';

const COLOR_V = '#2e7d32', COLOR_F = '#c62828';

// ---------------- Beschriftung der Pfeile (Schild, das immer zur Kamera zeigt)

function makeTag(text, color, height = 1.4) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = 'bold 64px system-ui, sans-serif';
  ctx.font = font;
  canvas.width = Math.max(128, Math.ceil(ctx.measureText(text).width) + 56);
  canvas.height = 128;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(4, 4, canvas.width - 8, 120, 60);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
  sprite.scale.set(height * canvas.width / 128, height, 1);
  sprite.renderOrder = 12;
  return sprite;
}

// ---------------- Elektronen: Kugeln mit „−“ (wie bei der Leiterschaukel), in den Längsseiten

// ring: weißer Rand (hebt das einzelne, beobachtete Elektron hervor); sign '+' mit roten Farben (Atomrumpf, Pluspol)
function chargeTexture(ring = false, sign = '−') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(46, 42, 6, 64, 64, 62);
  gradient.addColorStop(0, sign === '+' ? '#ff8a80' : '#90caf9');
  gradient.addColorStop(1, sign === '+' ? '#b71c1c' : '#1565c0');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  if (ring) {
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(34, 57, 60, 14);
  if (sign === '+') ctx.fillRect(57, 34, 14, 60);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
// Das einzelne Elektron (Knopf „e⁻“) sitzt in der Mitte der vorderen Längsseite A.
const singleMaterial = new THREE.SpriteMaterial({ map: chargeTexture(true), depthTest: false });
const plainMaterial = new THREE.SpriteMaterial({ map: chargeTexture(), depthTest: false });
const ionMaterial = new THREE.SpriteMaterial({ map: chargeTexture(false, '+'), depthTest: false });
const sprite = (material, radius, order, parent = rotorGroup) => {
  const s = new THREE.Sprite(material);
  s.scale.setScalar(2 * radius);
  s.renderOrder = order;
  parent.add(s);
  return s;
};
const single = sprite(singleMaterial, EXPLAIN.ELECTRON_R * 1.25, 10);
const second = sprite(singleMaterial, EXPLAIN.ELECTRON_R * 1.25, 10);   // „2 e⁻“: in Längsseite B

// Viele Elektronen (etwas unterhalb der Drahtmitte) und Atomrümpfe (etwas oberhalb, fest an ihrem Platz);
// das Elektron nahe der Mitte von Seite A ist das hervorgehobene, wenn auch „e⁻“ an ist
const MANY_Y = 0.28;
const rest = manyRestPositions();
const naechstes = ziel => rest.reduce((best, s, i) => (Math.abs(s - ziel) < Math.abs(rest[best] - ziel) ? i : best), 0);
const highlighted = naechstes(SINGLE_REST);
const highlightedB = naechstes(SECOND_REST);   // bei „2 e⁻“ zusätzlich hervorgehoben (Seite B)
const manyElectrons = rest.map(() => sprite(plainMaterial, EXPLAIN.ELECTRON_R * 0.8, 9));
const ions = rest.map(s => {
  const ion = sprite(ionMaterial, EXPLAIN.ELECTRON_R * 0.65, 8);
  const p = pathPoint(s);
  ion.position.set(p.x, MANY_Y, p.z);
  return ion;
});

// Pole: „−“ am Ende mit Elektronenüberschuss, „+“ am Ende mit Elektronenmangel – an den offenen Enden
// (drehen mit) bzw. mit Schleifringen über den Ringen (fest, Ring 1 links, Ring 2 rechts)
const minusMaterial = new THREE.SpriteMaterial({ map: chargeTexture(false, '−'), depthTest: false });
const plusMaterial = new THREE.SpriteMaterial({ map: chargeTexture(false, '+'), depthTest: false });
const POLE_R = 1;
const endPoles = [0, 1].map(() => sprite(plusMaterial, POLE_R, 11));
endPoles[0].position.set(LOOP.LENGTH / 2 + 1.6, 0, EXPLAIN.OPEN_END + 0.6);    // Ende A
endPoles[1].position.set(LOOP.LENGTH / 2 + 1.6, 0, -EXPLAIN.OPEN_END - 0.6);   // Ende B
const ringPoles = RINGS.X.map(x => {
  const pole = sprite(plusMaterial, POLE_R, 11, aufbau);
  pole.position.set(x, RINGS.R + 1.6, 0);
  return pole;
});
// mit Kommutator: neben den Bürsten (fest, rote Bürste links, blaue rechts) – je nachdem, welche Halbschale sie berühren
const kommPoles = [-1, 1].map(seite => {
  const pole = sprite(plusMaterial, POLE_R, 11, aufbau);
  pole.position.set(KOMMUTATOR.X, KOMMUTATOR.R + 1.6, seite * (KOMMUTATOR.R + 1.4));
  return pole;
});
// „Erklärung: Kommutator“: unter den beiden Enden des Stromkreises (Messingknöpfe an den Bürstenhaltern), Knopf
// „Pole an den Enden“
const klemmenPoles = KLEMMEN.map(ort => {
  const pole = sprite(plusMaterial, POLE_R * 1.3, 11, aufbau);
  pole.position.copy(ort);
  return pole;
});
const POLE_SHIFT = 1;          // ab dieser Verschiebung der Elektronen (cm) erscheinen die Pole

// ---------------- Pfeile (Koordinaten des Aufbaus, wie die Physik), je Längsseite einer für v und einer für F_L

function makeArrow(color, label) {
  // transparent (bei voller Deckkraft): kommt so in denselben Durchgang wie die durchsichtige Schleife und wird
  // wegen renderOrder nach ihr gezeichnet – sonst legt sich die Schleife über die Pfeile
  const material = new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true });
  const group = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 10), material);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1, 16), material);
  for (const part of [shaft, head]) {
    part.renderOrder = 10;
    group.add(part);
  }
  const tag = makeTag(label, color);
  group.add(tag);
  group.visible = false;
  aufbau.add(group);   // Pfeile in den Koordinaten des Aufbaus (wie die Physik)
  return { group, shaft, head, tag };
}
const arrows = [0, 1].map(() => ({ v: makeArrow(COLOR_V, 'v'), F: makeArrow(COLOR_F, 'F_L') }));

const up = new THREE.Vector3(0, 1, 0);
const dir = new THREE.Vector3();
function setArrow({ group, shaft, head, tag }, origin, vector, length) {
  group.visible = length > 0.4;
  if (!group.visible) return;
  const headLength = Math.min(0.9, length * 0.45);
  group.position.copy(origin);
  group.quaternion.setFromUnitVectors(up, dir.set(vector.x, vector.y, vector.z).normalize());
  shaft.scale.y = length - headLength;
  shaft.position.y = (length - headLength) / 2;
  head.scale.y = headLength;
  head.position.y = length - headLength / 2;
  tag.position.y = length + 1;
}

// ---------------- Abgleich (jedes Bild)

const origin = new THREE.Vector3();
export function syncExplain() {
  const on = state.explain;
  // einzelnes Elektron: auf dem Weg entlang der Schleife um die Verschiebung versetzt
  const many = on && state.showManyElectrons;
  // „2 e⁻“ zeigt das Elektron in Seite A und dazu eines in Seite B (beide in derselben Umlaufrichtung verschoben)
  const two = state.showTwoElectrons, showA = state.showElectron || two;
  if (many) {
    const p = manyPositions();
    manyElectrons.forEach((e, i) => {
      const q = pathPoint(p[i]);
      e.position.set(q.x, -MANY_Y, q.z);
      e.visible = !((showA && i === highlighted) || (two && i === highlightedB));
    });
    const q = pathPoint(p[highlighted]), qB = pathPoint(p[highlightedB]);
    single.position.set(q.x, -MANY_Y, q.z);
    second.position.set(qB.x, -MANY_Y, qB.z);
  } else {
    for (const e of manyElectrons) e.visible = false;
    const q = pathPoint(SINGLE_REST + electrons.shift), qB = pathPoint(SECOND_REST + electrons.shift);
    single.position.set(q.x, 0, q.z);
    second.position.set(qB.x, 0, qB.z);
  }
  single.visible = on && showA;
  second.visible = on && two;
  for (const ion of ions) ion.visible = many;
  // Pole: Verschiebung in Laufrichtung (> 0) ⇒ Elektronen bei Ende B / Ring 2 ⇒ dort „−“, bei A / Ring 1 „+“
  const shown = many && Math.abs(electrons.shift) > POLE_SHIFT;
  const bMinus = electrons.shift > 0;
  const size = 2 * POLE_R * (0.75 + 0.25 * Math.min(1, Math.abs(electrons.shift) / manyShiftLimit()));
  const angebaut = state.showRings && ringsAttached();
  // Ende, an dem der jeweilige Pol liegt (0 = A, 1 = B): offene Enden und Ringe fest, Bürsten am Kommutator je nach
  // Stellung (rote Bürste an A bei Polung +1, an B bei −1; über einer Lücke kein Pol)
  const polung = kommutatorPolung();
  const [poles, ende] = !angebaut ? [endPoles, [0, 1]] : !state.kommutator ? [ringPoles, [0, 1]]
    : [kommPoles, polung > 0 ? [0, 1] : [1, 0]];
  for (const pole of [...endPoles, ...ringPoles, ...kommPoles]) pole.visible = false;
  poles.forEach((pole, i) => {
    pole.visible = shown && !(poles === kommPoles && polung === 0);
    pole.material = (ende[i] === 1) === bMinus ? minusMaterial : plusMaterial;
    pole.scale.setScalar(size);
  });
  // Pole an den Enden des Stromkreises: der erste Knopf ist der Anschluss von Ring 1 (klemmenSpannung > 0: dort „+“).
  // Nur bei angebauten Bürsten und merklicher Spannung (über einer Lücke des Kommutators: keine)
  const scheitel = Math.abs(windungen() * B_FIELD * LOOP_AREA * rotor.omega);
  const uKlemmen = klemmenSpannung();
  const klemmenAn = on && state.explainKomm && state.showKlemmenPole && angebaut && scheitel > 0
    && Math.abs(uKlemmen) > 0.12 * scheitel;
  klemmenPoles.forEach((pole, i) => {
    pole.visible = klemmenAn;
    pole.material = (i === 0) === (uKlemmen > 0) ? plusMaterial : minusMaterial;
  });
  for (const side of [0, 1]) {
    const p = sidePosition(side);
    origin.set(0, p.y, p.z);
    const v = sideVelocity(side), F = electronForce(side);
    const len = (vec, scale) => Math.min(EXPLAIN.ARROW_MAX, Math.hypot(vec.x, vec.y, vec.z) * scale);
    setArrow(arrows[side].v, origin, v, on && state.showV ? len(v, EXPLAIN.ARROW_V) : 0);
    setArrow(arrows[side].F, origin, F, on && state.showF ? len(F, EXPLAIN.ARROW_F) : 0);
  }
}

// Kamera für den Erklärmodus: näher an der Schleife, schräg von links vorne und etwas von oben – in den offenen Spalt
// des Magneten (die Welle läuft von vorne nach hinten)
export function explainView(controls) {
  camera.position.set(-20, 24, 40);
  controls.target.set(0, -1, 0);
}

// Ansicht von vorne: genau entlang der Welle (von der Seite der Kurbel). Die Schleife erscheint als Strich, der sich
// dreht; die Längsseiten laufen auf einem Kreis, B zeigt waagrecht (vom Nordpol links zum Südpol rechts), v tangential
// an diesen Kreis.
export function sideView(controls) {
  camera.position.set(0, -1, 56);
  controls.target.set(0, -1, 0);
}
