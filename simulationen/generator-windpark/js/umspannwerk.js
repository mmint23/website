// ------------------------------------------------------------------
// Umspannwerke an der Hochspannungsleitung (per Knopf einzeln einblendbar): eins am Windpark vor dem ersten Mast, eins
// am Dorfrand hinter dem letzten. Je ein Transformator auf einem eingezäunten Schotterplatz, davor ein Portal, an dem
// die Seile vom Mast ankommen; Schild „Transformator“ (bleibt auf dem Bildschirm gleich groß).
// ------------------------------------------------------------------
import * as THREE from 'three';
import { state } from './state.js';
import { parkScene, terrainHeight, makeTag, seil, LEITUNG } from './landschaft.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
const schotter = mat(0xb9b2a3, { roughness: 1 });
const kessel = mat(0x5f6b63, { metalness: 0.3, roughness: 0.55 });
const beton = mat(0xc9c6bd);
const stahl = mat(0x8d969e, { metalness: 0.5, roughness: 0.5 });
const porzellan = mat(0x7a4a32, { roughness: 0.35 });
const zaunNetz = new THREE.MeshStandardMaterial({ color: 0x6b7278, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });

const add = (geometry, material, parent, x = 0, y = 0, z = 0) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
};

// Platz 24 m × 22 m; die lokale +z-Achse zeigt zum Mast, das Portal steht an dieser Seite
const BREITE = 24, TIEFE = 22, PORTAL_Z = 8, PORTAL_H = 13;
const PORTAL_X = [-6, -2, 2, 6];      // Aufhängepunkte am Querträger des Portals
const DURCHFUEHRUNG_X = [-2.1, -0.7, 0.7, 2.1];

function umspannwerk(x, z, mast) {
  const gruppe = new THREE.Group();
  // Boden: Schotterplatz auf mittlerer Geländehöhe, bis unter das Gelände, damit er am Hang nicht schwebt
  const hoehen = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]
    .map(([sx, sz]) => terrainHeight(x + sx * BREITE / 2, z + sz * TIEFE / 2));
  const oben = hoehen.reduce((a, b) => a + b) / hoehen.length + 0.3, unten = Math.min(...hoehen) - 1;
  gruppe.position.set(x, oben, z);
  gruppe.rotation.y = Math.atan2(mast.x - x, mast.z - z);
  parkScene.add(gruppe);
  add(new THREE.BoxGeometry(BREITE, oben - unten, TIEFE), schotter, gruppe, 0, -(oben - unten) / 2);

  // Transformator (1,5-fach vergrößert gebaut): Kessel auf Betonsockel, Kühlrippen an den Seiten, Ausdehnungsgefäß
  // und Durchführungen oben
  const trafo = new THREE.Group();
  trafo.position.z = -2.5;
  trafo.scale.setScalar(1.5);
  gruppe.add(trafo);
  add(new THREE.BoxGeometry(7, 0.6, 5), beton, trafo, 0, 0.3, 0);
  add(new THREE.BoxGeometry(5.6, 4.4, 3.6), kessel, trafo, 0, 2.8, 0);
  for (const seite of [-1, 1]) {
    for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(1.4, 3.4, 0.12), kessel, trafo, seite * 3.5, 2.8, -1.4 + i * 0.56);
  }
  const gefaess = add(new THREE.CylinderGeometry(0.6, 0.6, 4, 16), kessel, trafo, 0, 5.9, -1.3);
  gefaess.rotation.z = Math.PI / 2;
  const durchfuehrungen = DURCHFUEHRUNG_X.map(dx => {
    const d = add(new THREE.CylinderGeometry(0.22, 0.32, 2.2, 10), porzellan, trafo, dx, 6.1, 0.8);
    for (let k = 0; k < 3; k++) add(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 10), porzellan, d, 0, -0.6 + k * 0.5);
    return new THREE.Vector3(dx, 7.2, 0.8);
  });

  // Portal: zwei Stahlstützen mit Querträger; Isolatoren hängen darunter
  for (const sx of [-8, 8]) add(new THREE.BoxGeometry(0.6, PORTAL_H, 0.6), stahl, gruppe, sx, PORTAL_H / 2, PORTAL_Z);
  add(new THREE.BoxGeometry(17, 0.7, 0.7), stahl, gruppe, 0, PORTAL_H, PORTAL_Z);
  const portal = PORTAL_X.map(px => {
    add(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 8), porzellan, gruppe, px, PORTAL_H - 1, PORTAL_Z);
    return new THREE.Vector3(px, PORTAL_H - 1.8, PORTAL_Z);
  });

  // Zaun um den Platz
  for (const [w, d, zx, zz] of [[BREITE, 0.1, 0, TIEFE / 2], [BREITE, 0.1, 0, -TIEFE / 2], [0.1, TIEFE, BREITE / 2, 0], [0.1, TIEFE, -BREITE / 2, 0]]) {
    add(new THREE.BoxGeometry(w, 2.2, d), zaunNetz, gruppe, zx, 1.1, zz);
  }

  // Seile (in Weltkoordinaten, eigene Gruppe): vom Portal zu den Durchführungen, vom Mast zum Portal – ohne
  // Überkreuzen, also die Aufhängepunkte am Mast nach ihrer Lage quer zum Platz sortiert
  gruppe.updateMatrixWorld();
  const seile = new THREE.Group();
  parkScene.add(seile);
  const welt = v => gruppe.localToWorld(v.clone());
  portal.forEach((p, i) => seil(welt(p), trafo.localToWorld(durchfuehrungen[i].clone()), 0.6, seile));
  const quer = p => gruppe.worldToLocal(p.clone()).x;
  [...mast.haenge].sort((a, b) => quer(a) - quer(b)).forEach((h, i) => seil(h, welt(portal[i]), 2, seile));

  const schild = makeTag('Transformator');
  schild.position.set(0, 20, 0);
  gruppe.add(schild);
  return { gruppe, schild, seile };
}

// Mast als Ziel: Fußpunkt (x, z) und die Aufhängepunkte seiner Seile
const mast = haenge => {
  const mitte = haenge.reduce((s, h) => s.add(h), new THREE.Vector3()).divideScalar(haenge.length);
  return { x: mitte.x, z: mitte.z, haenge };
};
// am Windpark vor dem ersten Mast (zwischen Windrad 3 und Leitung), am Dorf neben dem letzten Mast (dort ist Platz
// zwischen den Häusern, und das Gelände ist eben)
export const umspannwerke = {
  anfang: umspannwerk(118, -226, mast(LEITUNG[0])),
  ende: umspannwerk(100, 30, mast(LEITUNG[LEITUNG.length - 1])),
};

const SCHILD_HOEHE = 0.024;   // Anteil der Bildhöhe
const punkt = new THREE.Vector3();
export function syncUmspannwerke(camera) {
  for (const [name, { gruppe, schild, seile }] of Object.entries(umspannwerke)) {
    const an = name === 'anfang' ? state.trafoAnfang : state.trafoEnde;
    gruppe.visible = seile.visible = an;
    if (!an) continue;
    const seiten = schild.userData.seiten ??= schild.scale.x / schild.scale.y;
    const h = SCHILD_HOEHE * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.distanceTo(schild.getWorldPosition(punkt));
    schild.scale.set(h * seiten, h, 1);
  }
}
