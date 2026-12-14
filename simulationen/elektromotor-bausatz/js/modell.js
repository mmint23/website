// ------------------------------------------------------------------
// 3D-Modell des Bausatzes: Grundplatte, Bauteile A–T, Flachbatterie. Alles prozedural erzeugt (keine Bilder der Anleitung).
// Jedes Mesh trägt in userData.teil seinen Buchstaben (Infokarte beim Antippen, Beschriftung).
//
// Drehende Teile hängen an der Gruppe „achse“ (Drehung um x um −θ): Achse G, Rotor F mit den Drähten H und I,
// Stromwender L mit den Stiften J und K (zusätzlich um die Montage-Verdrehung φ_err gedreht) und Rädchen S.
// ------------------------------------------------------------------
import * as THREE from 'three';
import { GEO, PHYS } from './config.js';
import { kontaktInnen } from './physik.js';
import { mat, matShoe, matPin, matContact } from './materialien.js';
import { addMesh, bandGeometry, bogen, glatt, wicklungGeometrien, drahtGeometrien, tween } from './hilfen.js';
import { scene } from './szene.js';

const { rotorX, axisY } = GEO;
const RI = GEO.rotor.r + GEO.gap;   // Innenradius der Stator-Polschuhe
const spiegel = profil => profil.map(([z, y]) => [-z, y]);   // an der Ebene z = 0 gespiegelt

export const motor = new THREE.Group();
scene.add(motor);

// Anker für die Beschriftungen: Buchstabe → { parent, pos }
export const anker = {};
// Alle antippbaren Meshes
export const antippbar = [];

function markiere(obj, teil) {
  obj.traverse(o => {
    if (!o.isMesh) return;
    o.userData.teil = teil;
    antippbar.push(o);
  });
  return obj;
}
const setzeAnker = (teil, parent, x, y, z) => { anker[teil] = { parent, pos: new THREE.Vector3(x, y, z) }; };

// Kreuzschlitzschraube (vereinfacht), Kopf auf der Höhe y
const schraubeKopf = new THREE.CylinderGeometry(1.9, 1.9, 1.1, 16);
const schraubeSchlitz = new THREE.BoxGeometry(2.6, 0.3, 0.45);
function schraube(parent, x, y, z, teil) {
  const g = new THREE.Group();
  g.position.set(x, y + 0.55, z);
  addMesh(schraubeKopf, mat.screw, g);
  const s1 = addMesh(schraubeSchlitz, mat.slot, g);
  s1.position.y = 0.45;
  const s2 = addMesh(schraubeSchlitz, mat.slot, g);
  s2.position.y = 0.45;
  s2.rotation.y = Math.PI / 2;
  g.userData.schraube = true;   // Bauanleitung: wird einzeln eingeschraubt
  parent.add(g);
  markiere(g, teil);
  return g;
}

// ------------------------------------------------------------------
// Grundplatte mit aufgedruckten Positionen
// ------------------------------------------------------------------
const P = GEO.plate;
const x0 = P.x - P.w / 2;
{
  const form = new THREE.Shape();
  const w = P.w / 2, d = P.d / 2, r = P.radius;
  form.moveTo(-w + r, -d);
  form.lineTo(w - r, -d); form.quadraticCurveTo(w, -d, w, -d + r);
  form.lineTo(w, d - r); form.quadraticCurveTo(w, d, w - r, d);
  form.lineTo(-w + r, d); form.quadraticCurveTo(-w, d, -w, d - r);
  form.lineTo(-w, -d + r); form.quadraticCurveTo(-w, -d, -w + r, -d);
  const geo = new THREE.ExtrudeGeometry(form, { depth: P.h, bevelEnabled: true, bevelSize: 0.6, bevelThickness: 0.6, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(P.x, -P.h, 0);
  markiere(addMesh(geo, mat.plate, motor), 'platte');
  aufdruck();
}

function aufdruck() {
  const PX = 8;   // Pixel pro mm
  const canvas = document.createElement('canvas');
  canvas.width = P.w * PX;
  canvas.height = P.d * PX;
  const ctx = canvas.getContext('2d');
  const cx = x => (x - x0) * PX, cz = z => (z + P.d / 2) * PX;
  ctx.strokeStyle = 'rgba(60, 90, 140, 0.55)';
  ctx.fillStyle = 'rgba(60, 90, 140, 0.6)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 8]);
  const rechteck = (xa, xb, za, zb) => ctx.strokeRect(cx(xa), cz(za), (xb - xa) * PX, (zb - za) * PX);
  const S = GEO.stator, C = GEO.contacts, SU = GEO.support;
  rechteck(rotorX - S.width / 2, rotorX + S.width / 2, -S.length / 2, S.length / 2);          // A
  for (const s of [GEO.supportQ, GEO.supportR]) {
    const xa = s.foot > 0 ? s.x : s.x - SU.footLength, xb = s.foot > 0 ? s.x + SU.footLength : s.x;
    rechteck(xa, xb, -SU.width / 2, SU.width / 2);
  }
  for (const z of [1, -1]) {
    rechteck(C.x - C.width / 2 - 1, C.x + C.width / 2 + 1, z > 0 ? C.footFrom : -C.footTo, z > 0 ? C.footTo : -C.footFrom);
  }
  ctx.setLineDash([]);
  ctx.font = `bold ${7 * PX}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text = (t, x, z) => ctx.fillText(t, cx(x), cz(z));
  text('A', rotorX + 15, 40);
  text('Q', GEO.supportQ.x + 7, 15);
  text('R', GEO.supportR.x - 7, 15);
  text('P', C.x - 9, 31);
  text('N', C.x + 9, 37);
  text('O', C.x - 9, -31);
  text('M', C.x + 9, -37);
  ctx.font = `${4 * PX}px system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(60, 90, 140, 0.45)';
  ctx.textAlign = 'left';
  ctx.fillText('Elektromotor – Grundplatte', 4 * PX, 6 * PX);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(P.w, P.d);
  geo.rotateX(-Math.PI / 2);
  const druck = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  druck.position.set(P.x, 0.02, 0);
  druck.receiveShadow = true;
  motor.add(druck);
}

// ------------------------------------------------------------------
// Stator: Eisenstreifen A mit Wicklung, Polschuhe D (vorne, +z) und E (hinten, −z)
// ------------------------------------------------------------------
const S = GEO.stator;
export const statorA = new THREE.Group();
statorA.position.x = rotorX;
motor.add(statorA);
// Mittellinie von A [z, y]: flache Enden, Buckel in der Mitte (darauf die Wicklung)
const hy = S.humpHeight + S.thick / 2;
export const PROFIL_A = [
  [-S.length / 2, S.thick / 2], [-S.humpHalf - 2, S.thick / 2], [-S.humpHalf - 0.8, 1.6], [-S.humpHalf - 0.2, hy - 1.2],
  [-S.humpHalf + 0.8, hy], [S.humpHalf - 0.8, hy], [S.humpHalf + 0.2, hy - 1.2], [S.humpHalf + 0.8, 1.6],
  [S.humpHalf + 2, S.thick / 2], [S.length / 2, S.thick / 2],
];
markiere(addMesh(bandGeometry(PROFIL_A, S.thick, S.width), mat.iron, statorA), 'A');
export const statorWicklung = new THREE.Group();   // eigene Gruppe: wird in der Bauanleitung „aufgewickelt“
export const STATOR_SPULE = { y: hy, a: S.coilHalfX, b: S.coilHalfY, halfZ: S.coilHalfZ };
{
  const w = wicklungGeometrien(S.coilHalfX, S.coilHalfY, -S.coilHalfZ, S.coilHalfZ);
  statorWicklung.position.y = hy;
  statorA.add(statorWicklung);
  for (const [geo, m] of [[w.kern, mat.coilCore], [w.windungen, mat.coil]]) markiere(addMesh(geo, m, statorWicklung), 'A');
}
setzeAnker('A', statorA, 0, hy + S.coilHalfY + 3, 10);

// Polschuh D: Fuß auf dem Ende von A, S-förmig hinauf, Kreisbogen um den Rotor
const fussY = S.thick + S.shoeThick / 2;
const RC = RI + S.shoeThick / 2;
const bogenD = bogen(RC, -S.shoeArc / 2, S.shoeArc / 2, 28, 0, axisY);
export const PROFIL_D = [
  ...glatt([[S.footTo, fussY], [S.footFrom, fussY], [27, 3.2], [20, 9.5], [14.8, 18], [bogenD[0][0] - 0.4, bogenD[0][1] - 3.5], bogenD[0]], 30),
  ...bogenD.slice(1),
];
export const shoes = {};
for (const [teil, profil] of [['D', PROFIL_D], ['E', spiegel(PROFIL_D)]]) {
  const g = new THREE.Group();
  g.position.x = rotorX;
  const mesh = addMesh(bandGeometry(profil, S.shoeThick, S.shoeWidth), matShoe, g);
  mesh.renderOrder = 2;
  markiere(g, teil);
  const z = teil === 'D' ? 1 : -1;
  for (const dx of [-4.5, 4.5]) schraube(g, dx, S.thick + S.shoeThick, z * 41, teil);
  motor.add(g);
  shoes[teil] = g;
  const psi = Math.PI / 6;
  setzeAnker(teil, g, 0, axisY + (RC + 4) * Math.sin(psi), z * (RC + 4) * Math.cos(psi));
}

// Polflächen der Polschuhe (eingefärbt im Overlay „Statorfeld“): dünne Schicht auf der Innenseite
const polBogen = bogen(RI - 0.2, -S.shoeArc / 2 + 0.03, S.shoeArc / 2 - 0.03, 28, 0, axisY);
export const statorPole = {
  D: new THREE.Mesh(bandGeometry(polBogen, 0.3, S.shoeWidth - 0.4), mat.south),
  E: new THREE.Mesh(bandGeometry(spiegel(polBogen), 0.3, S.shoeWidth - 0.4), mat.north),
};
for (const k of ['D', 'E']) {
  statorPole[k].position.x = rotorX;
  statorPole[k].visible = false;
  statorPole[k].userData.teil = k;
  motor.add(statorPole[k]);
}

// ------------------------------------------------------------------
// Drehende Teile an der Achse
// ------------------------------------------------------------------
// Träger der Rotor-Baugruppe (dreht sich nicht): sitzt im fertigen Motor auf der Höhe der Achse, in der Bauanleitung
// vorher auf der Werkbank vor der Grundplatte. Darin die Gruppe „achse“, die sich mit θ dreht.
export const traeger = new THREE.Group();
traeger.position.y = axisY;
motor.add(traeger);
export const achse = new THREE.Group();
traeger.add(achse);
export let achsStab;

{
  const A = GEO.axle;
  const geo = new THREE.CylinderGeometry(A.r, A.r, A.to - A.from, 16);
  geo.rotateZ(Math.PI / 2);
  achsStab = addMesh(geo, mat.steel, achse);
  achsStab.position.x = (A.from + A.to) / 2;
  markiere(achsStab, 'G');
  setzeAnker('G', traeger, 46, 3, 0);
}

// Rotor F: flacher Kern entlang u (lokal z), Wicklung beiderseits der Achse; die Kernenden sind die Pole
const R = GEO.rotor;
export const rotor = new THREE.Group();
rotor.position.x = rotorX;
achse.add(rotor);
export const rotorKern = [];                        // die beiden Kernhälften (oben, unten)
export const rotorWicklung = new THREE.Group();
export const rotorPakete = [];
export const rotorUebergang = new THREE.Group();   // Drahtstück über die Achse zwischen den beiden Paketen                      // Wicklung beiderseits der Achse (Bauanleitung: nacheinander gewickelt)
{
  // Kern aus zwei flachen Blechhälften, über die Achse gelegt (kein runder Kern): je eine Hälfte über und unter der Achse
  // (in der Bauanleitung kommen die Hälften von oben und unten)
  const blech = R.webThick / 2 - GEO.axle.r;
  const haelfte = new THREE.BoxGeometry(R.webWidth, blech, 2 * R.r);
  for (const s of [1, -1]) {
    const g = new THREE.Group();
    const steg = addMesh(haelfte, mat.iron, g);
    steg.position.y = s * (GEO.axle.r + blech / 2);
    markiere(g, 'F');
    rotor.add(g);
    rotorKern.push(g);
  }
  rotor.add(rotorWicklung);
  for (const [von, bis] of [[R.coilFrom, R.coilTo], [-R.coilTo, -R.coilFrom]]) {
    const w = wicklungGeometrien(R.coilHalfX, R.coilHalfY, von, bis);
    const paket = new THREE.Group();
    markiere(addMesh(w.kern, mat.coilCore, paket), 'F');
    markiere(addMesh(w.windungen, mat.coil, paket), 'F');
    rotorWicklung.add(paket);
    rotorPakete.push(paket);
  }
  // Übergang: derselbe Draht läuft vom inneren Ende des einen Pakets über die Achse (auf dem Kern) zum anderen Paket
  // (auf der Seite −y des Kerns: Steht der Rotor auf der Werkbank, ist das die Vorderseite)
  // schräg vor dem Kern entlang, damit man ihn gut sieht
  const vor = -R.coilHalfY + 0.2;
  const kurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(6, vor, R.coilFrom + 0.4), new THREE.Vector3(3, vor - 0.3, 1.6),
    new THREE.Vector3(-3, vor - 0.3, -1.6), new THREE.Vector3(-6, vor, -R.coilFrom - 0.4),
  ]);
  markiere(addMesh(new THREE.TubeGeometry(kurve, 24, 0.42, 6, false), mat.coil, rotorUebergang), 'F');
  rotorWicklung.add(rotorUebergang);
}
setzeAnker('F', traeger, rotorX + 14, R.r + 4, 0);

// Pole des Rotors (Overlay „Rotorfeld“): die freien Kernenden eingefärbt; plus = Ende bei +u, minus = Ende bei −u
const polGeoRotor = new THREE.BoxGeometry(R.webWidth + 0.3, R.webThick + 0.3, R.poleLength + 0.3);
polGeoRotor.translate(0, 0, R.r - R.poleLength / 2);
export const rotorPole = {
  plus: new THREE.Mesh(polGeoRotor, mat.south),
  minus: new THREE.Mesh(polGeoRotor.clone().rotateX(Math.PI), mat.north),
};
for (const m of Object.values(rotorPole)) {
  m.visible = false;
  m.userData.teil = 'F';
  rotor.add(m);
}

// Stromwender L mit den Kupferstiften J (lokal bei −y) und K (+y); zusätzlich um φ_err gedreht
const CM = GEO.comm;
export const kommGruppe = new THREE.Group();
kommGruppe.position.x = CM.x;
achse.add(kommGruppe);
export const pins = {};
export const stromwenderKoerper = new THREE.Group();   // Nabe und Scheiben (ohne die Stifte)
kommGruppe.add(stromwenderKoerper);
export const PIN_ENDE = CM.length / 2 + 1.5;   // Ende auf der Seite des Rotors (lokal +x); dort der Haken
const PIN_INNEN = CM.length / 2 + 0.6;          // gerades Stück auf der anderen Seite, knapp über die Scheibe hinaus
// Kupferstifte: gerader Stift, an der Spitze zum Rotor ein Haken (Öse), am anderen Ende ein kurzes Stück, das nach
// dem Aufstecken des Stromwenders umgebogen wird. Beides wird nach außen (von der Achse weg) gebogen.
const HAKEN = { r: 1.35, winkel: 1.5 * Math.PI, dicke: CM.pinR };
const UMBIEGEN = { laenge: 2.6, winkel: Math.PI * 0.3 };
export const SCHLAUFE_ABSTAND = 2 * HAKEN.r;     // Mitte der Drahtschlaufe: oben in der Öse (radial nach außen)
// Rohr entlang eines Kreisbogens: Anfang start, Richtung ±x (richtung), gebogen zur Seite n (±y), Bogenwinkel winkel
function bogenRohr(start, richtung, n, laenge, winkel, dicke) {
  const pts = [];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const s = laenge * i / N;
    let dx = s, dy = 0;
    if (winkel > 1e-3) {
      const r = laenge / winkel, phi = winkel * i / N;
      dx = r * Math.sin(phi);
      dy = r * (1 - Math.cos(phi));
    }
    pts.push(new THREE.Vector3(start + richtung * dx, n * dy, 0));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, dicke, 8, false);
}
const stiftBiegung = {};   // Buchstabe → { haken, ende } (Meshes)
{
  const nabe = new THREE.CylinderGeometry(CM.hubR, CM.hubR, CM.length, 20);
  nabe.rotateZ(Math.PI / 2);
  markiere(addMesh(nabe, mat.insulator, stromwenderKoerper), 'L');
  const scheibe = new THREE.CylinderGeometry(CM.discR, CM.discR, CM.discThick, 28);
  scheibe.rotateZ(Math.PI / 2);
  for (const s of [-1, 1]) {
    const m = addMesh(scheibe, mat.insulator, stromwenderKoerper);
    m.position.x = s * (CM.length / 2 - CM.discThick / 2);
    markiere(m, 'L');
  }
  const stift = new THREE.CylinderGeometry(CM.pinR, CM.pinR, PIN_ENDE + PIN_INNEN, 10);
  stift.rotateZ(Math.PI / 2);
  stift.translate((PIN_ENDE - PIN_INNEN) / 2, 0, 0);
  for (const [teil, y] of [['J', -CM.pinOffset], ['K', CM.pinOffset]]) {
    const g = new THREE.Group();
    g.position.y = y;
    addMesh(stift, matPin[teil], g);
    stiftBiegung[teil] = {
      haken: addMesh(new THREE.BufferGeometry(), matPin[teil], g),
      ende: addMesh(new THREE.BufferGeometry(), matPin[teil], g),
      n: Math.sign(y),
    };
    markiere(g, teil);
    kommGruppe.add(g);
    pins[teil] = g;
    setzeAnker(teil, g, -PIN_INNEN - 4, 0, 0);
  }
}
setzeAnker('L', traeger, CM.x, CM.discR + 4, 0);

/** Kupferstifte biegen: haken und ende von 0 (gerade) bis 1 (fertig gebogen); die Bauanleitung animiert das */
let biegungJetzt = null;
export function stifteBiegen(haken = 1, ende = 1) {
  const schluessel = `${haken.toFixed(3)}/${ende.toFixed(3)}`;
  if (schluessel === biegungJetzt) return;
  biegungJetzt = schluessel;
  for (const b of Object.values(stiftBiegung)) {
    b.haken.geometry.dispose();
    b.haken.geometry = bogenRohr(PIN_ENDE, 1, b.n, HAKEN.r * HAKEN.winkel, haken * HAKEN.winkel, HAKEN.dicke);
    b.ende.geometry.dispose();
    b.ende.geometry = bogenRohr(-PIN_INNEN, -1, b.n, UMBIEGEN.laenge, ende * UMBIEGEN.winkel, CM.pinR);
  }
}
stifteBiegen();

// Antriebsrädchen S (mit Markierung, damit man die Drehung sieht)
export const rad = new THREE.Group();
rad.position.x = GEO.pulley.x;
achse.add(rad);
{
  const r = GEO.pulley.r, w = GEO.pulley.width / 2;
  const profil = [[1.5, -w], [r, -w], [r, -w + 1], [r - 1.6, 0], [r, w - 1], [r, w], [1.5, w]].map(([a, b]) => new THREE.Vector2(a, b));
  const geo = new THREE.LatheGeometry(profil, 32);
  geo.rotateZ(-Math.PI / 2);
  markiere(addMesh(geo, mat.insulator, rad), 'S');
  const punkt = addMesh(new THREE.CylinderGeometry(1.3, 1.3, 0.4, 12), mat.socketPlus, rad);
  punkt.rotation.z = Math.PI / 2;
  punkt.position.set(-w - 0.1, r - 3, 0);
  markiere(punkt, 'S');
}
setzeAnker('S', traeger, GEO.pulley.x, GEO.pulley.r + 4, 0);

// ------------------------------------------------------------------
// Stützen Q und R (L-förmige Lagerböcke)
// ------------------------------------------------------------------
export const stuetzen = {};
{
  const SU = GEO.support;
  for (const [teil, s] of [['Q', GEO.supportQ], ['R', GEO.supportR]]) {
    const g = new THREE.Group();
    g.position.x = s.x;
    const wand = addMesh(new THREE.BoxGeometry(SU.thick, SU.height, SU.width), mat.iron, g);
    wand.position.y = SU.height / 2;
    const fuss = addMesh(new THREE.BoxGeometry(SU.footLength, SU.thick, SU.width), mat.iron, g);
    fuss.position.set(s.foot * SU.footLength / 2, SU.thick / 2, 0);
    const lager = new THREE.CylinderGeometry(2.6, 2.6, SU.thick + 1.4, 16);
    lager.rotateZ(Math.PI / 2);
    addMesh(lager, mat.brass, g).position.y = axisY;
    for (const z of [-3.5, 3.5]) schraube(g, s.foot * (SU.footLength - 4.5), SU.thick, z, teil);
    markiere(g, teil);
    motor.add(g);
    stuetzen[teil] = g;
    setzeAnker(teil, g, 0, SU.height + 5, 0);
  }
}

// ------------------------------------------------------------------
// Schleifkontakte O (hinten) und P (vorne) mit den Lötösen M und N
// ------------------------------------------------------------------
const C = GEO.contacts;
// Mittellinie des Kontakts an der Berührstelle in Ruhe (ohne Stift): so weit innen, dass ein Stift ihn nur im
// Kontaktbereich des Stromwenders erreicht (physik.js: kontaktInnen)
const KONTAKT_Z = CM.pinOffset * Math.sin(PHYS.alphaGap / 2) + CM.pinR + C.thick / 2;
const kontaktFussY = 0.7 + C.thick / 2;
// Profil von P [z, y] vom Fuß zur Spitze; KONTAKT_INDEX: Berührstelle mit dem Stift
export const PROFIL_P = glatt([
  [C.footTo, kontaktFussY], [C.footFrom, kontaktFussY], [21, 3.5], [15, 15], [9, 28], [KONTAKT_Z + 0.5, axisY - 8],
  // senkrechter Federbereich: dort laufen die Stifte im ganzen Kontaktbereich (±4 mm um die Achshöhe) entlang
  [KONTAKT_Z, axisY - 5], [KONTAKT_Z, axisY], [KONTAKT_Z, axisY + 5], [KONTAKT_Z + 1.6, axisY + 8.5],
], 60);
export const KONTAKT_INDEX = PROFIL_P.reduce((best, p, i) => (Math.abs(p[1] - axisY) < Math.abs(PROFIL_P[best][1] - axisY) ? i : best), 0);
export const kontakte = {};
const kontaktArme = {};
export const loetoesen = {};
export const LOETOESE_Z = (C.footFrom + C.footTo) / 2;
export const FAHNE_X = C.x + 5.5;   // Ende der Fahne der Lötösen (dort sind B bzw. T angeschlossen)
{
  const ring = new THREE.TorusGeometry(2.2, 0.45, 8, 20);
  ring.rotateX(Math.PI / 2);
  const fahne = new THREE.BoxGeometry(4.5, 0.4, 2.4);
  for (const [teil, oese, z] of [['P', 'N', 1], ['O', 'M', -1]]) {
    const g = new THREE.Group();
    g.position.x = C.x;
    // Fuß fest verschraubt; der aufsteigende Arm federt (Drehung um die Biegestelle am Ende des Fußes)
    const profil = z > 0 ? PROFIL_P : spiegel(PROFIL_P);
    const knick = PROFIL_P.findIndex(p => p[0] < C.footFrom);
    addMesh(bandGeometry(profil.slice(0, knick + 1), C.thick, C.width), matContact[teil], g);
    const arm = new THREE.Group();
    arm.position.set(0, kontaktFussY, z * C.footFrom);
    arm.userData.richtung = z;
    g.add(arm);
    const armGeo = bandGeometry(profil.slice(knick - 1), C.thick, C.width);
    armGeo.translate(0, -kontaktFussY, -z * C.footFrom);
    addMesh(armGeo, matContact[teil], arm);
    kontaktArme[teil] = arm;
    schraube(g, 0, kontaktFussY + C.thick / 2, z * LOETOESE_Z, teil);
    markiere(g, teil);
    motor.add(g);
    kontakte[teil] = g;
    const [pz, py] = profil[Math.round(KONTAKT_INDEX * 0.55)];
    setzeAnker(teil, g, 0, py, pz + z * 4);

    const l = new THREE.Group();
    l.position.set(C.x, 0.45, z * LOETOESE_Z);
    addMesh(ring, mat.brass, l);
    addMesh(fahne, mat.brass, l).position.x = 4;
    markiere(l, oese);
    motor.add(l);
    loetoesen[oese] = l;
    setzeAnker(oese, l, 5.5, 2, z * 4);
  }
}

const v = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------
// Stromquelle: 4,5-V-Flachbatterie rechts neben der Platte. Oben zwei Messingstreifen: der kurze ist der Pluspol, der
// lange der Minuspol. Die Drähte C und T sind an den Streifen angeklemmt (BUCHSE: Anschlusspunkte). „Umpolen“ dreht
// die Batterie um die Senkrechte – die Streifen tauschen ihre Plätze, die Drähte bleiben.
// ------------------------------------------------------------------
const Q = GEO.battery;
const QY = GEO.tableY + Q.h;   // Oberseite der Batterie
export const BUCHSE = {
  minus: new THREE.Vector3(Q.x - Q.pol, QY + 5, Q.z),   // in Grundstellung: langer Streifen (−) links
  plus: new THREE.Vector3(Q.x + Q.pol, QY + 5, Q.z),    // kurzer Streifen (+) rechts
};
export const quelleGruppe = new THREE.Group();   // für die Bauanleitung (enthält die Batterie)
const batterie = new THREE.Group();
batterie.position.set(Q.x, 0, Q.z);
quelleGruppe.add(batterie);
{
  // Aufdruck vorne und hinten: „+“ jeweils unter dem kurzen Streifen (von hinten gesehen liegt er links)
  const aufdruck = plusRechts => {
    const c = document.createElement('canvas');
    c.width = 620;
    c.height = 650;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c62828';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#263238';
    ctx.fillRect(0, 0, c.width, 70);
    ctx.fillStyle = '#ffca28';
    ctx.fillRect(0, 430, c.width, 90);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '800 150px system-ui, sans-serif';
    ctx.fillText('4,5 V', c.width / 2, 330);
    ctx.fillStyle = '#263238';
    ctx.font = '700 52px system-ui, sans-serif';
    ctx.fillText('Flachbatterie', c.width / 2, 492);
    const px = c.width / 2 + (plusRechts ? 1 : -1) * Q.pol / Q.w * c.width;
    const mx = c.width - px;
    ctx.font = '800 110px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('+', px, 180);
    ctx.fillText('−', mx, 180);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  };
  const seite = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.6 });
  const oben = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.8 });
  // Reihenfolge der Seiten: +x, −x, +y, −y, +z (vorne), −z (hinten)
  const koerper = new THREE.Mesh(new THREE.BoxGeometry(Q.w, Q.h, Q.d), [seite, seite, oben, oben, aufdruck(true), aufdruck(false)]);
  koerper.castShadow = koerper.receiveShadow = true;
  koerper.position.y = GEO.tableY + Q.h / 2;
  batterie.add(koerper);
  // Messingstreifen (Pole): kurz (+) rechts, lang (−) links, oben aus der Batterie
  for (const [x, hoehe] of [[Q.pol, 13], [-Q.pol, 30]]) {
    const streifen = addMesh(new THREE.BoxGeometry(6, hoehe, 0.5), mat.brass, batterie);
    streifen.position.set(x, QY + hoehe / 2, 0);
  }
  markiere(quelleGruppe, 'quelle');
  motor.add(quelleGruppe);
}

/** Polung: Batterie herumdrehen, wenn sich die Polung geändert hat */
let batterieGedreht = false;
export function quelleZeichnen(quelle) {
  const gedreht = quelle.polung < 0;
  if (gedreht === batterieGedreht) return;
  batterieGedreht = gedreht;
  const start = batterie.rotation.y, ziel = gedreht ? Math.PI : 0;
  tween(0.7, k => { batterie.rotation.y = start + (ziel - start) * k; });
}

// Anschluss eines Drahts an einen Streifen: vom Tisch an der Vorderseite der Batterie hinauf und von vorne an den Pol
const anschluss = p => [v(p.x - 4, GEO.tableY + 1, 34), v(p.x, GEO.tableY + 12, Q.z + Q.d / 2 + 4),
  v(p.x, QY - 6, Q.z + Q.d / 2 + 3), v(p.x, QY + 8, Q.z + 6), v(p.x, p.y + 0.5, Q.z + 1.6)];

// ------------------------------------------------------------------
// Drähte: B (Lötöse M → Statorspule), C (Statorspule → Stromquelle), T (Stromquelle → Lötöse N),
// H (Stift J → Rotorspule) und I (Rotorspule → Stift K). Kurven in Richtung des Stroms bei c = +1 und U > 0.
// ------------------------------------------------------------------
const sa = S.coilHalfX + 0.6;   // Wicklung von A: Drahtenden außen an der Wicklung
export const KURVEN = {
  B: new THREE.CatmullRomCurve3([v(FAHNE_X + 1, 1.2, -LOETOESE_Z), v(-3, 4, -28), v(3, 10, -21), v(rotorX - sa, hy + 0.5, -S.coilHalfZ - 0.6)]),
  C: new THREE.CatmullRomCurve3([v(rotorX + sa, hy + 0.5, S.coilHalfZ + 0.6), v(rotorX + 18, 6.5, 24), v(60, 1.3, 40), v(98, 1.3, 46),
    v(112, -1.8, 44), ...anschluss(BUCHSE.minus)]),
  T: new THREE.CatmullRomCurve3([...anschluss(BUCHSE.plus).reverse(), v(BUCHSE.plus.x - 14, GEO.tableY + 1, 48), v(110, -1.8, 52), v(98, 1.1, 52), v(40, 1.2, 49), v(5, 1.3, 42), v(FAHNE_X + 1, 1.2, LOETOESE_Z)]),
};
export const drahtMeshes = {};
// abisolierte Enden: B an der Lötöse M (Kurvenanfang), C an der Batterie (Kurvenende), T an beiden Enden
const BLANK = { B: 'anfang', C: 'ende', T: 'beide', H: 'anfang', I: 'ende' };
for (const k of ['B', 'C', 'T']) {
  const g = new THREE.Group();
  const geo = drahtGeometrien(KURVEN[k], 0.6, 0.05, BLANK[k]);
  addMesh(geo.isoliert, mat.wire, g);
  addMesh(geo.enden, mat.copper, g);
  markiere(g, k);
  motor.add(g);
  drahtMeshes[k] = g;
}
// Lose Drahtenden während des Aufbaus (Bauanleitung): B und C hängen an der Statorspule, T an der Lötöse N
const LOSE = {
  // das beiseitegelegte 10-cm-Stück (später T), auf dem Tisch vor der Werkbank
  Tb: [v(-62, GEO.tableY + 0.6, 156), v(-35, GEO.tableY + 0.6, 151), v(-10, GEO.tableY + 0.6, 158), v(15, GEO.tableY + 0.6, 152), v(36, GEO.tableY + 0.6, 157)],
  B: [v(rotorX - sa, hy + 0.5, -S.coilHalfZ - 0.6), v(rotorX - 14, 6, -21), v(rotorX - 20, 1.3, -27), v(rotorX - 23, 1.2, -36)],
  C: [v(rotorX + sa, hy + 0.5, S.coilHalfZ + 0.6), v(rotorX + 18, 6.5, 24), v(rotorX + 30, 1.3, 34), v(rotorX + 50, 1.3, 40), v(rotorX + 66, 1.3, 36)],
  T: [v(FAHNE_X + 1, 1.2, LOETOESE_Z), v(5, 1.3, 42), v(22, 1.3, 47), v(42, 1.3, 46), v(56, 1.3, 50)],
};
export const loseDraehte = {};
for (const k of ['B', 'C', 'T', 'Tb']) {
  const g = new THREE.Group();
  // B und C beginnen an der Statorspule: nur das freie Ende ist abisoliert; T (und das beiseitegelegte Stück) an beiden
  const geo = drahtGeometrien(new THREE.CatmullRomCurve3(LOSE[k]), 0.6, k === 'Tb' ? 0.2 : 0.12, k === 'B' || k === 'C' ? 'ende' : 'beide');
  addMesh(geo.isoliert, mat.wire, g);
  addMesh(geo.enden, mat.copper, g);
  markiere(g, k === 'Tb' ? 'T' : k);
  g.visible = false;
  motor.add(g);
  loseDraehte[k] = g;
}
setzeAnker('B', drahtMeshes.B, ...KURVEN.B.getPointAt(0.45).toArray());
setzeAnker('C', drahtMeshes.C, ...KURVEN.C.getPointAt(0.2).toArray());
setzeAnker('T', drahtMeshes.T, ...KURVEN.T.getPointAt(0.62).toArray());

// H und I hängen an der Achse; ihr Ende am Stift folgt der Verdrehung des Stromwenders (φ_err)
export const ROTOR_SPULE = { a: R.coilHalfX, b: R.coilHalfY };
// Ein durchgehender Draht: H am äußeren Ende des Pakets bei +u, gewickelt nach innen, über die Achse, im Paket bei −u
// nach außen bis I (beide Pakete mit gleichem Wicklungssinn)
const hStart = v(rotorX - R.coilHalfX - 0.3, 2.6, R.coilTo - 0.8);
const iStart = v(rotorX - R.coilHalfX - 0.3, -2.6, -R.coilTo + 0.8);
// Bauanleitung: H und I stehen nach dem Wickeln zunächst lose etwa 3 cm über
for (const [k, st] of [['H', hStart], ['I', iStart]]) {
  const s = Math.sign(st.y);
  const g = new THREE.Group();
  const kurve = new THREE.CatmullRomCurve3([st, v(st.x - 6, st.y + s * 2, st.z + s * 2.5), v(st.x - 16, st.y + s * 4.5, st.z + s * 4), v(st.x - 27, st.y + s * 5, st.z + s * 3)]);
  const geo = drahtGeometrien(kurve, 0.5, 0.1, 'ende');   // an der Spule isoliert, freies Ende blank
  addMesh(geo.isoliert, mat.wire, g);
  addMesh(geo.enden, mat.copper, g);
  markiere(g, k);
  g.visible = false;
  achse.add(g);
  loseDraehte[k] = g;
}
let drahtPhi = null;
// Mitte der Drahtschlaufe in der Öse des Stifts (Koordinaten der Achse; der Stromwender ist um φ_err verdreht)
export function stiftEnde(teil, phiErr) {
  const y = teil === 'J' ? -(CM.pinOffset + SCHLAUFE_ABSTAND) : CM.pinOffset + SCHLAUFE_ABSTAND;
  return v(CM.x + PIN_ENDE, y * Math.cos(phiErr), y * Math.sin(phiErr));
}
const schlaufeGeo = new THREE.TorusGeometry(HAKEN.dicke + 0.55, 0.3, 8, 20).rotateY(Math.PI / 2);   // um den Hakendraht
function rotorDraht(von, bis) {
  const yz = new THREE.Vector2(von.y + bis.y, von.z + bis.z);
  if (yz.length() < 1) yz.set(-von.z, von.y);
  yz.setLength(7);
  return new THREE.CatmullRomCurve3([von, v(von.x - 3, von.y * 1.15, von.z * 1.15), v((von.x + bis.x) / 2, yz.x, yz.y),
    v(bis.x + 2.5, bis.y * 1.2, bis.z * 1.2), bis]);
}
export function rotorDraehte(phiErr) {
  if (phiErr === drahtPhi) return;
  drahtPhi = phiErr;
  KURVEN.H = rotorDraht(stiftEnde('J', phiErr), hStart);
  KURVEN.I = rotorDraht(iStart, stiftEnde('K', phiErr));
  for (const k of ['H', 'I']) {
    const warSichtbar = drahtMeshes[k]?.visible ?? true;
    if (drahtMeshes[k]) {
      achse.remove(drahtMeshes[k]);
      drahtMeshes[k].traverse(o => o.isMesh && o.geometry.dispose());
      for (let i = antippbar.length - 1; i >= 0; i--) if (antippbar[i].userData.teil === k) antippbar.splice(i, 1);
    }
    const g = new THREE.Group();
    const geo = drahtGeometrien(KURVEN[k], 0.5, 0.12, BLANK[k]);   // H: Kurve beginnt am Stift, I endet am Stift
    addMesh(geo.isoliert, mat.wire, g);
    addMesh(geo.enden, mat.copper, g);
    // blankes Drahtende als Schlaufe durch die Öse des Stifts
    const schlaufe = addMesh(schlaufeGeo, mat.copper, g);
    schlaufe.position.copy(stiftEnde(k === 'H' ? 'J' : 'K', phiErr));
    schlaufe.rotation.x = phiErr;
    markiere(g, k);
    g.visible = warSichtbar;
    achse.add(g);
    drahtMeshes[k] = g;
    if (!anker[k]) setzeAnker(k, achse, 0, 0, 0);
    anker[k].pos.copy(KURVEN[k].getPointAt(0.5));
  }
}
rotorDraehte(0);

/**
 * Schleifkontakte federn: Drückt ein Kupferstift gegen einen Kontakt, biegt er dessen Arm nach außen (in jedem Bild).
 * Deckungsgleich mit der Physik: Berührt der Stift den Arm, fließt Strom; sonst bleibt ein Spalt.
 */
export function kontakteBiegen(theta, phiErr, p) {
  const innen = kontaktInnen(theta, phiErr, p, CM.pinOffset, CM.pinR);
  const auslenkung = innen + C.thick / 2 - KONTAKT_Z;   // Weg der Berührstelle nach außen (mm)
  const hebel = axisY - kontaktFussY;                    // Abstand Biegestelle – Berührstelle
  for (const arm of Object.values(kontaktArme)) arm.rotation.x = arm.userData.richtung * Math.atan2(auslenkung, hebel);
}
