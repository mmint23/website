// ------------------------------------------------------------------
// Generator-Modell auf dem Tisch: liegender Hufeisenmagnet mit Polblöcken hinten (N) und vorne (S), Welle mit
// rechteckiger Leiterschleife in zwei Lagerböcken, zwei Schleifringe mit Bürsten und eine Kurbel am linken Wellenende.
// Alles, was sich dreht, hängt in der Gruppe rotorGroup (Drehung um die x-Achse).
// ------------------------------------------------------------------
import * as THREE from 'three';
import { LOOP, MAGNET, SHAFT, RINGS, CRANK, EXPLAIN, RINGS_ANIM, TABLE_TOP, COIL, LIEGEND, KOMMUTATOR } from './config.js';
import { state } from './state.js';
import { rotor, spule, umbau, kommutatorWirksam } from './physik.js';
import { addMesh, makeLabel, textTexture } from './hilfen.js';
import { PATH } from './physik.js';
import { mat } from './materialien.js';
import { aufbau } from './szene.js';

const cylinderX = (radius, length, material, parent) => {
  const mesh = addMesh(new THREE.CylinderGeometry(radius, radius, length, 32), material, parent);
  mesh.rotation.z = Math.PI / 2;
  return mesh;
};

// Draht als Rohr durch die angegebenen Punkte (gerade Stücke mit sanften Ecken)
function wire(points, radius, material, parent) {
  const path = new THREE.CurvePath();
  for (let i = 1; i < points.length; i++) {
    path.add(new THREE.LineCurve3(new THREE.Vector3(...points[i - 1]), new THREE.Vector3(...points[i])));
  }
  return addMesh(new THREE.TubeGeometry(path, 32 * points.length, radius, 12, false), material, parent);
}

// ---------------- Hufeisenmagnet: stehend gebaut (Polblöcke oben und unten, hinten durch ein Joch verbunden) und um
// LIEGEND gedreht – Nordpol hinten, Südpol vorne, Joch unten auf dem Tisch

const magnet = new THREE.Group();
magnet.rotation.x = LIEGEND;
aufbau.add(magnet);
const poleY = MAGNET.GAP / 2 + MAGNET.THICK / 2;
const poleGeometry = new THREE.BoxGeometry(MAGNET.WIDTH, MAGNET.THICK, MAGNET.DEPTH);
const upperPole = addMesh(poleGeometry, mat.north, magnet);
upperPole.position.y = poleY;
const lowerPole = addMesh(poleGeometry, mat.south, magnet);
lowerPole.position.y = -poleY;
const YOKE_T = -TABLE_TOP - MAGNET.DEPTH / 2;   // liegend: vom Polblock bis auf den Tisch
const yokeHeight = MAGNET.GAP + 2 * MAGNET.THICK;
const yoke = addMesh(new THREE.BoxGeometry(MAGNET.WIDTH, yokeHeight, YOKE_T), mat.yoke, magnet);
yoke.position.z = -MAGNET.DEPTH / 2 - YOKE_T / 2;

// Polbeschriftungen vorne und oben bzw. unten
const upperLabels = [], lowerLabels = [];
for (const [list, sign] of [[upperLabels, 1], [lowerLabels, -1]]) {
  const front = makeLabel('N', 3.6);
  front.position.set(0, sign * poleY, MAGNET.DEPTH / 2 + 0.02);
  const outside = makeLabel('N', 5);
  outside.rotation.x = -sign * Math.PI / 2;
  outside.position.set(0, sign * (poleY + MAGNET.THICK / 2 + 0.02), 1);
  for (const label of [front, outside]) {
    magnet.add(label);
    list.push(label);
  }
}

export function applyMagnetPoles() {
  upperPole.material = state.northLeft ? mat.north : mat.south;
  lowerPole.material = state.northLeft ? mat.south : mat.north;
  for (const label of upperLabels) label.material.map = textTexture(state.northLeft ? 'N' : 'S');
  for (const label of lowerLabels) label.material.map = textTexture(state.northLeft ? 'S' : 'N');
}

// ---------------- Welle (fest) und drehende Teile

cylinderX(SHAFT.R, SHAFT.X_MAX - SHAFT.X_MIN, mat.steel, aufbau).position.x = (SHAFT.X_MIN + SHAFT.X_MAX) / 2;

// Lagerböcke: Fußplatte auf dem Tisch, Pfosten bis zur Welle, Lagerauge um die Welle (im Erklärmodus ausgeblendet).
// Jeder in einer eigenen Gruppe: Den hinteren schiebt kommutator.js zur Seite, damit Schleifringe und Kommutator
// über das Wellenende passen.
export const standGroup = new THREE.Group();
aufbau.add(standGroup);
export const lagerboecke = SHAFT.BEARINGS.map(x => {
  const bock = new THREE.Group();
  bock.position.x = x;
  standGroup.add(bock);
  const foot = addMesh(new THREE.BoxGeometry(3.2, 0.6, 5), mat.stand, bock);
  foot.position.y = TABLE_TOP + 0.3;
  const postH = -TABLE_TOP - 1.2;   // von der Fußplatte bis knapp unter die Welle (das Lagerauge deckt den Rest)
  const post = addMesh(new THREE.BoxGeometry(0.9, postH, 1.6), mat.stand, bock);
  post.position.y = TABLE_TOP + 0.6 + postH / 2;
  cylinderX(1.1, 1.0, mat.stand, bock);
  return bock;
});

export const rotorGroup = new THREE.Group();
aufbau.add(rotorGroup);

// Leiterschleife (in den Koordinaten der Drehgruppe, die zusätzlich um LIEGEND gedreht ist): Längsseite A bei z = +R,
// B bei z = −R – im Raum steht die Schleife bei φ = 0 senkrecht, A oben.
// Links verbindet eine Querseite A und B (an der Welle mit einem Isolierstück befestigt), rechts führen
// die Enden zur Welle und als Zuleitungen zu den Schleifringen (A → Ring 1, B → Ring 2).
// Im Erklärmodus wird die Schleife durch eine dicke, durchsichtige ersetzt (Elektronen darin sichtbar): zuerst
// mit offenen Enden (A vorne, B hinten); mit dem Knopf „Schleifringe“ kommen Zuleitungen zu den Ringen dazu.
const L2 = LOOP.LENGTH / 2, R = LOOP.RADIUS, OPEN = EXPLAIN.OPEN_END;

// Zuleitung vom Drahtende (Abstand fromZ von der Achse, vorne sign = +1 bzw. hinten −1, Höhe fromY bei der Spule) zum
// Schleifring: erst zur Welle, dann sichtbar auf der Isolierhülse entlang bis an die Stirnseite des Rings (Lötpunkt).
// Die Zuleitung zu Ring 2 läuft dabei unter Ring 1 hindurch.
function lead(sign, fromZ, ringIndex, radius, parent, fromY = 0) {
  const r = RINGS.LEAD_R, xEnd = RINGS.X[ringIndex] - RINGS.WIDTH / 2;
  const mesh = wire([[L2, fromY, sign * fromZ], [L2 + 0.4, 0, sign * r], [xEnd, 0, sign * r]], radius, mat.copper, parent);
  const solder = addMesh(new THREE.SphereGeometry(0.28, 14, 10), mat.brass, parent);
  solder.position.set(xEnd, 0, sign * r);
  return { mesh, solder };
}
function buildLoop(radius, material) {
  const group = new THREE.Group();
  rotorGroup.add(group);
  wire([[-L2, 0, R], [L2, 0, R]], radius, material, group);       // Längsseite A
  wire([[L2, 0, -R], [-L2, 0, -R]], radius, material, group);     // Längsseite B
  wire([[-L2, 0, -R], [-L2, 0, R]], radius, material, group);     // Querseite
  return group;
}
const loopNormal = buildLoop(LOOP.WIRE_R, mat.copper);
lead(1, R, 0, LOOP.WIRE_R * 0.6, loopNormal);                        // Seite A → Ring 1
const loopLeadB = lead(-1, R, 1, LOOP.WIRE_R * 0.6, loopNormal);     // Seite B → Ring 2 (beim Umbau zur Spule ab)
const glassCopper = new THREE.MeshStandardMaterial({
  color: 0xd9874a, metalness: 0.3, roughness: 0.3, transparent: true, opacity: EXPLAIN.OPACITY, depthWrite: false,
});
// Ein durchgehendes Rohr von Ende A bis Ende B mit gerundeten Ecken (derselbe Weg wie die Elektronen, PATH in
// physik.js) – keine überlappenden Stücke, die an den Ecken doppelt durchscheinen
const loopExplain = new THREE.Group();
rotorGroup.add(loopExplain);
loopExplain.visible = false;
{
  const path = new THREE.CurvePath();
  for (let i = 1; i < PATH.length; i++) {
    path.add(new THREE.LineCurve3(new THREE.Vector3(PATH[i - 1][0], 0, PATH[i - 1][1]), new THREE.Vector3(PATH[i][0], 0, PATH[i][1])));
  }
  addMesh(new THREE.TubeGeometry(path, 12 * PATH.length, EXPLAIN.WIRE_R, 24, false), glassCopper, loopExplain);
}
const loopExplainTube = loopExplain.children[0];
const loopExplainCaps = [1, -1].map(sign => {   // offene Enden: halbe Kugel als Kappe, nach innen (zur Welle) gewölbt
  const cap = addMesh(new THREE.SphereGeometry(EXPLAIN.WIRE_R, 24, 12, 0, 2 * Math.PI, 0, Math.PI / 2), glassCopper, loopExplain);
  cap.position.set(L2, 0, sign * OPEN);
  cap.rotation.x = -sign * Math.PI / 2;
  return cap;
});
// Zuleitungen von den offenen Enden zu den Schleifringen (Ende A → Ring 1, Ende B → Ring 2)
const explainLeads = new THREE.Group();
rotorGroup.add(explainLeads);
const explainLeadParts = [lead(1, OPEN, 0, LOOP.WIRE_R * 0.7, explainLeads), lead(-1, OPEN, 1, LOOP.WIRE_R * 0.7, explainLeads)];
// ---------------- Spule statt Leiterschleife (Knopf): Die Leiterschleife ist die erste Windung; weitere Windungen
// liegen im Abstand DY darüber (quer zur Ebene der Schleife) und sind hintereinander verbunden: Vom Ende der Seite B
// geht es rechts schräg hinauf zur nächsten Windung (Seite A → Querseite → Seite B) usw. Nur Ende A (erste Windung)
// und Ende B (letzte Windung) führen zu den Schleifringen. Umbau (spule.fortschritt 0 … 1, physik.js): zuerst wird
// die Zuleitung von Ende B der Schleife abgebaut, dann wickeln sich die weiteren Windungen, zuletzt wächst die
// Zuleitung vom Ende der letzten Windung zum Ring – beim Abbau rückwärts.
const OBEN = dy => (COIL.TURNS - 1) * dy;   // Höhe der letzten Windung über der Schleife
function weitereWindungen(dy, start, offen) {
  const punkte = [start];
  for (let i = 1; i < COIL.TURNS; i++) {
    const y = i * dy;
    punkte.push([L2, y, R], [-L2, y, R], [-L2, y, -R], [L2, y, -R]);
  }
  if (offen) punkte.push([L2, OBEN(dy), -OPEN]);
  return punkte;
}
const coilNormal = new THREE.Group();
coilNormal.visible = false;
rotorGroup.add(coilNormal);
const coilWire = wire(weitereWindungen(COIL.DY, [L2, 0, -R], false), LOOP.WIRE_R, mat.copper, coilNormal);
const coilLeadB = lead(-1, R, 1, LOOP.WIRE_R * 0.6, coilNormal, OBEN(COIL.DY));
const coilExplain = new THREE.Group();
coilExplain.visible = false;
rotorGroup.add(coilExplain);
// im Erklärmodus beginnt es am Ende des gerundeten Ecks der Schleife (dort endet das Rohr ohne seinen Endstummel)
const coilExplainWire = wire(weitereWindungen(COIL.EXPLAIN_DY, [L2, 0, -R + EXPLAIN.CORNER_R], true), COIL.EXPLAIN_WIRE_R, glassCopper, coilExplain);
const coilExplainCap = addMesh(new THREE.SphereGeometry(COIL.EXPLAIN_WIRE_R, 20, 10, 0, 2 * Math.PI, 0, Math.PI / 2), glassCopper, coilExplain);
coilExplainCap.position.set(L2, OBEN(COIL.EXPLAIN_DY), -OPEN);
coilExplainCap.rotation.x = Math.PI / 2;
const coilExplainLeads = new THREE.Group();
rotorGroup.add(coilExplainLeads);
const coilExplainLeadB = lead(-1, OPEN, 1, LOOP.WIRE_R * 0.7, coilExplainLeads, OBEN(COIL.EXPLAIN_DY));
// Endstummel der Schleife im Erklärmodus (letztes gerades Stück bis zum offenen Ende B) als Anteil des Rohrs
const STUMMEL = Math.hypot(PATH.at(-1)[0] - PATH.at(-2)[0], PATH.at(-1)[1] - PATH.at(-2)[1]);
const PATH_LAENGE = PATH.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - PATH[i][0], z - PATH[i][1]), 0);

// Rohr nur bis zum Anteil anteil (0 … 1) zeichnen
function zeichneBis(mesh, anteil) {
  const count = mesh.geometry.index.count;
  mesh.geometry.setDrawRange(0, Math.ceil(anteil * count / 6) * 6);
  mesh.visible = anteil > 0;
}

const hub = cylinderX(SHAFT.R + 0.5, 1.4, mat.insulator, rotorGroup);
hub.position.x = -L2;
// Schleifringe auf einer Isolierhülse, dazu das Isolierstück, an dem die Zuleitungen an der Welle anliegen
// (im Erklärmodus erst mit dem Knopf „Schleifringe“ sichtbar)
// Die beiden Ringe bilden eine eigene Gruppe: Mit dem Kommutator (kommutator.js) kommen sie in die Ablage.
export const ringsGroup = new THREE.Group();
rotorGroup.add(ringsGroup);
const leadHub = cylinderX(SHAFT.R + 0.5, 1.4, mat.insulator, ringsGroup);
leadHub.position.x = L2;
const sleeveStart = RINGS.X[0] - 1.4, sleeveEnd = RINGS.X[1] + 1.2;
cylinderX(RINGS.SLEEVE_R, sleeveEnd - sleeveStart, mat.insulator, ringsGroup).position.x = (sleeveStart + sleeveEnd) / 2;
export const schleifringe = new THREE.Group();
ringsGroup.add(schleifringe);
for (const x of RINGS.X) cylinderX(RINGS.R, RINGS.WIDTH, mat.brass, schleifringe).position.x = x;

// Kurbel am linken Wellenende: Arm nach vorne (bei φ = 0), Griff parallel zur Welle
const crank = new THREE.Group();
crank.position.x = CRANK.X;
rotorGroup.add(crank);
const arm = addMesh(new THREE.BoxGeometry(0.8, 0.8, CRANK.ARM + 0.8), mat.steel, crank);
arm.position.z = CRANK.ARM / 2;
const grip = cylinderX(0.6, CRANK.KNOB_LEN, mat.wood, crank);
grip.position.set(-CRANK.KNOB_LEN / 2 - 0.4, 0, CRANK.ARM);

// Kleiner Rotor mit drei Blättern am linken Wellenende (Antrieb „Wind“, statt der Kurbel): zeigt, dass die
// Schleife im Windrad vom Rotor angetrieben wird
const windRotor = new THREE.Group();
windRotor.position.x = CRANK.X - 0.5;
windRotor.visible = false;
rotorGroup.add(windRotor);
{
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.45 });
  const hubMesh = addMesh(new THREE.SphereGeometry(1.3, 20, 14), white, windRotor);
  hubMesh.scale.x = 1.4;
  const shape = new THREE.Shape();
  shape.moveTo(-0.6, 0);
  shape.lineTo(-1.4, 2.2);
  shape.quadraticCurveTo(-0.9, 6, -0.25, 9);
  shape.lineTo(0.3, 9);
  shape.quadraticCurveTo(0.9, 4.5, 1.0, 1.6);
  shape.lineTo(0.6, 0);
  shape.closePath();
  const bladeGeometry = new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false });
  bladeGeometry.translate(0, 0, -0.125);
  bladeGeometry.rotateY(Math.PI / 2);   // Blattfläche quer zur Welle (Drehebene y-z)
  for (let k = 0; k < 3; k++) {
    const arm = new THREE.Group();
    arm.rotation.x = k * 2 * Math.PI / 3;
    windRotor.add(arm);
    const blade = addMesh(bladeGeometry, white, arm);
    blade.rotation.y = 0.6;            // leicht angestellt, damit die Blätter von jeder Seite gut zu sehen sind
  }
}

// Unsichtbare, größere Grifffläche für Finger und Maus (Arm und Griff)
export const crankTargets = [];
{
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const target = new THREE.Mesh(new THREE.BoxGeometry(CRANK.KNOB_LEN + 3, 3.5, CRANK.ARM + 3), invisible);
  target.position.set(-CRANK.KNOB_LEN / 2, 0, CRANK.ARM / 2 + 0.5);
  crank.add(target);
  crankTargets.push(target);
}

// ---------------- Bürsten (fest): Kohleblöcke drücken von unten auf die Schleifringe. Mit Kommutator stattdessen zwei
// Bürsten, die waagrecht von links (rot) und rechts (blau) an den geteilten Ring drücken; ihre Halter führen zu
// denselben Anschlüssen (die Kabel bleiben, wie sie sind).

const BRUSH_H = 1.2;
export const brushTerminals = [];   // Anschlüsse der Bürsten in Weltkoordinaten (Kabel, messgeraet.js)
const brushGroup = new THREE.Group();
aufbau.add(brushGroup);
const ringBuersten = new THREE.Group(), kommBuersten = new THREE.Group();
brushGroup.add(ringBuersten, kommBuersten);
const ANSCHLUSS_Y = -RINGS.R - BRUSH_H - 2.6;
for (const x of RINGS.X) {
  const brush = addMesh(new THREE.BoxGeometry(0.8, BRUSH_H, 0.9), mat.carbon, ringBuersten);
  brush.position.set(x, -RINGS.R - BRUSH_H / 2, 0);
  const holder = addMesh(new THREE.BoxGeometry(0.5, 2.4, 0.5), mat.brass, ringBuersten);
  holder.position.set(x, -RINGS.R - BRUSH_H - 1.2, 0);
  const terminal = addMesh(new THREE.SphereGeometry(0.45, 16, 12), mat.brass, brushGroup);
  terminal.position.set(x, ANSCHLUSS_Y, 0);
  brushTerminals.push(aufbau.localToWorld(terminal.position.clone()));   // für die Kabel: in Weltkoordinaten
}
// Kommutator-Bürsten: links (−z, zum Anschluss von Ring 1, rotes Kabel) und rechts (+z, Ring 2, blaues Kabel);
// Halter waagrecht nach außen, dann hinunter und schräg zum Anschluss
RINGS.X.forEach((x, i) => {
  const seite = i === 0 ? -1 : 1, aussen = KOMMUTATOR.R + BRUSH_H;
  const brush = addMesh(new THREE.BoxGeometry(0.8, 2 * KOMMUTATOR.R * Math.tan(KOMMUTATOR.BUERSTE) + 0.15, BRUSH_H), mat.carbon, kommBuersten);
  brush.position.set(KOMMUTATOR.X, 0, seite * (KOMMUTATOR.R + BRUSH_H / 2));
  wire([[KOMMUTATOR.X, 0, seite * aussen], [KOMMUTATOR.X, 0, seite * (aussen + 1)], [KOMMUTATOR.X, ANSCHLUSS_Y + 1, seite * (aussen + 1)],
    [x, ANSCHLUSS_Y, 0]], 0.22, mat.brass, kommBuersten);
});

// ---------------- Enden des Stromkreises im Erklärmodus „Erklärung: Kommutator“: die beiden Messingknöpfe unten an den
// Bürstenhaltern (Anschluss von Ring 1 bzw. Ring 2, beim Kommutator die linke bzw. rechte Bürste). Unter ihnen zeigt
// erklaerung.js auf Wunsch „+“ und „−“ – jeweils seitlich daneben, auf der Seite der zugehörigen Kommutator-Bürste
// (Ring 1: links, −z; Ring 2: rechts, +z), damit sich die Zeichen nicht überdecken.
export const KLEMMEN = RINGS.X.map((x, i) => new THREE.Vector3(x, ANSCHLUSS_Y, (i === 0 ? -1 : 1) * 2.4));

// ---------------- Feldlinien zwischen den Polen (Erklärmodus, Knopf „B“): Pfeile vom Nord- zum Südpol, gebaut wie der
// Magnet stehend (vom oberen zum unteren Pol) und um LIEGEND gedreht – von hinten nach vorne; bei Südpol hinten wird die
// Gruppe gespiegelt (scale.y = −1), dann zeigen die Spitzen nach hinten.

const fieldLines = new THREE.Group();
fieldLines.rotation.x = LIEGEND;   // wie der Magnet: von hinten nach vorne
fieldLines.visible = false;
aufbau.add(fieldLines);
{
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x1565c0, transparent: true, opacity: 0.4, depthWrite: false });
  const half = MAGNET.GAP / 2, HEAD = 1;
  for (const x of [-4.5, -1.5, 1.5, 4.5]) {
    for (const z of [-(MAGNET.DEPTH / 2 - 1), 0, MAGNET.DEPTH / 2 - 1]) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2 * half - HEAD, 8), lineMat);
      shaft.position.set(x, HEAD / 2, z);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.32, HEAD, 12), lineMat);
      head.rotation.x = Math.PI;
      head.position.set(x, -half + HEAD / 2, z);
      fieldLines.add(shaft, head);
    }
  }
}

// ---------------- Abgleich mit dem Zustand

// Anbau der Schleifringe im Erklärmodus (0 = abgenommen, 1 = angebaut): Ringe gleiten von rechts auf die
// Welle, dann wachsen die Zuleitungen zu den Ringen, zuletzt kommen die Bürsten von unten. Rückwärts beim Abnehmen.
let ringsProgress = 1;
// Beim Tausch des Bauteils (bauteile.js) gehen die Bürsten nach unten: unten 0 … 1
export const buersten = { unten: 0 };
const BUERSTEN_TAUSCH = 2.5;
export const ringsAttached = () => ringsProgress >= 1;
// Erklärmodus: Schleifringe ↔ Kommutator wechseln. Sind sie angebaut, wird erst abgebaut, dann gewechselt und wieder
// angebaut (wie beim Knopf „Schleifringe“); sonst (oder in der Pause) sofort. nachher: z. B. Bedienfeld nachziehen
let wechsel = null;
export const kommutatorWechselLaeuft = () => wechsel !== null;
export function kommutatorWechseln(nachher = () => {}) {
  if (wechsel) return;
  if (!state.showRings || ringsProgress <= 0 || state.paused) {
    state.kommutator = !state.kommutator;
    nachher();
  } else wechsel = nachher;
}
const RING_SLIDE = 14, BRUSH_DROP = 7;
const smooth = t => t * t * (3 - 2 * t);
const part = (p, a, b) => smooth(Math.min(1, Math.max(0, (p - a) / (b - a))));

// Sofort an- bzw. abgebaut (z. B. beim Wechsel in den Erklärmodus, ohne Animation)
export function setRingsInstant() {
  ringsProgress = !state.explain || state.showRings ? 1 : 0;
}

// Magnet durchsichtig (nur im Erklärmodus): Polblöcke, Joch und Beschriftungen
let magnetGlass = null;
function syncMagnetGlass() {
  const on = state.explain && state.magnetGlass;
  if (on === magnetGlass) return;
  magnetGlass = on;
  for (const material of [mat.north, mat.south, mat.yoke]) {
    material.transparent = on;
    material.opacity = on ? EXPLAIN.MAGNET_OPACITY : 1;
    material.depthWrite = !on;
    material.needsUpdate = true;
  }
  for (const label of [...upperLabels, ...lowerLabels]) label.material.opacity = on ? EXPLAIN.MAGNET_OPACITY : 1;
}

export function syncModel(dt = 0) {
  rotorGroup.rotation.x = rotor.phi + LIEGEND;
  standGroup.visible = !state.explain;
  syncMagnetGlass();
  // In der Ansicht von vorne (entlang der Welle) lägen Kurbel bzw. Windrotor und vorderer Lagerbock genau vor der
  // Schleife: ausblenden
  const vonVorne = state.sideView;   // im Modell wie im Erklärmodus
  crank.visible = state.drive !== 'wind' && !vonVorne;
  windRotor.visible = state.drive === 'wind' && !vonVorne;
  lagerboecke[0].visible = !vonVorne;   // der vordere Lagerbock verdeckte dann die untere Hälfte der Schleife
  // Leiterschleife nur, solange sie eingebaut ist und nicht gerade getauscht wird (sonst: bauteile.js)
  const schleife = state.bauteil === 'schleife' && umbau.unterwegs !== 'schleife';
  loopNormal.visible = !state.explain && schleife;
  loopExplain.visible = state.explain;
  // Umbau Leiterschleife ↔ Spule: Zuleitung B ab (ab), Windungen wickeln (wickeln), Zuleitung B an (an)
  const f = spule.fortschritt, ab = part(f, 0, 0.15), wickeln = part(f, 0.15, 0.85), an = part(f, 0.85, 1);
  coilNormal.visible = !state.explain && f > 0 && schleife;
  coilExplain.visible = state.explain && f > 0;
  zeichneBis(loopLeadB.mesh, 1 - ab);
  loopLeadB.solder.visible = ab === 0;
  zeichneBis(loopExplainTube, 1 - ab * STUMMEL / PATH_LAENGE);
  loopExplainCaps[1].visible = ab === 0;
  zeichneBis(coilWire, wickeln);
  zeichneBis(coilExplainWire, wickeln);
  coilExplainCap.visible = wickeln >= 1;
  zeichneBis(coilLeadB.mesh, an);
  coilLeadB.solder.visible = an >= 1;
  // Schleifringe und Bürsten: im Modell immer, im Erklärmodus erst mit dem Knopf „Schleifringe“ (animiert)
  const target = !state.explain || (state.showRings && !wechsel) ? 1 : 0;
  if (!state.explain) ringsProgress = 1;
  else ringsProgress += Math.sign(target - ringsProgress) * Math.min(Math.abs(target - ringsProgress), dt / RINGS_ANIM);
  if (wechsel && (ringsProgress <= 0 || !state.explain)) {   // abgebaut: jetzt wechseln, danach wieder anbauen
    state.kommutator = !state.kommutator;
    const nachher = wechsel;
    wechsel = null;
    nachher();
  }
  const p = ringsProgress;
  const slide = part(p, 0, 0.45), grow = part(p, 0.45, 0.75), brushes = part(p, 0.75, 1);
  ringsGroup.visible = p > 0;
  ringsGroup.position.x = (1 - slide) * RING_SLIDE;
  explainLeads.visible = state.explain && grow > 0;
  coilExplainLeads.visible = state.explain && grow > 0 && f > 0;
  // Zuleitungen im Erklärmodus: wachsen mit den Schleifringen; die zu Ende B je nach Umbau an der Schleife bzw. Spule
  for (const [{ mesh, solder }, anteil] of [[explainLeadParts[0], grow], [explainLeadParts[1], grow * (1 - ab)],
    [coilExplainLeadB, grow * an]]) {
    zeichneBis(mesh, anteil);
    solder.visible = anteil >= 1;
  }
  brushGroup.visible = brushes > 0;
  ringBuersten.visible = !kommutatorWirksam();
  kommBuersten.visible = kommutatorWirksam();
  brushGroup.position.y = -(1 - brushes) * BRUSH_DROP - buersten.unten * BUERSTEN_TAUSCH;
  fieldLines.visible = state.explain && state.showB;
  fieldLines.scale.y = state.northLeft ? 1 : -1;
}
