// ------------------------------------------------------------------
// Bedienung in der Szene (Pointer Events, für Finger, Stift und Maus):
// - Antippen eines Teils (kurz, kaum bewegt): Infokarte
// - Am Antriebsrädchen S ziehen: Rotor drehen; beim Loslassen behält er den Schwung (Anwerfen)
// - sonst: Ansicht drehen (ein Finger), zoomen und verschieben (zwei Finger) über die OrbitControls
// ------------------------------------------------------------------
import * as THREE from 'three';
import { GEO, ZEITLUPE } from './config.js';
import { state, sim, live } from './state.js';
import { renderer, camera, controls } from './szene.js';
import { antippbar } from './modell.js';
import { zeigeTeil } from './beschriftung.js';

const canvas = renderer.domElement;
const raycaster = new THREE.Raycaster();
const zeiger = new THREE.Vector2();
const TIPP_PX = 6, TIPP_MS = 300;

function treffer(event) {
  const rect = canvas.getBoundingClientRect();
  zeiger.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
  raycaster.setFromCamera(zeiger, camera);
  return raycaster.intersectObjects(antippbar, false).find(h => h.object.visible);
}

// Bildschirmpunkt (Pixel) eines Weltpunkts
const rect = () => canvas.getBoundingClientRect();
const proj = new THREE.Vector3();
function aufBildschirm(p) {
  proj.copy(p).project(camera);
  const r = rect();
  return new THREE.Vector2((proj.x + 1) / 2 * r.width, (1 - proj.y) / 2 * r.height);
}

let tipp = null;   // { id, x, y, zeit }
let rad = null;    // { id, y, z (Griffpunkt relativ zur Achse), x, letzte: { x, y, zeit }, omega }

canvas.addEventListener('pointerdown', event => {
  if (rad || !event.isPrimary) {
    tipp = null;
    return;
  }
  tipp = { id: event.pointerId, x: event.clientX, y: event.clientY, zeit: performance.now() };
  const h = treffer(event);
  if (h?.object.userData.teil !== 'S') return;
  // Rädchen gegriffen: Griffpunkt merken (Abstand von der Achse in y und z)
  rad = {
    id: event.pointerId, x: h.point.x, y: h.point.y - GEO.axisY, z: h.point.z,
    letzte: { x: event.clientX, y: event.clientY, zeit: performance.now() }, omega: 0,
  };
  if (Math.hypot(rad.y, rad.z) < 2) rad.y = GEO.pulley.r;   // zu nah an der Achse: auf den Rand legen
  controls.enabled = false;
  canvas.setPointerCapture(event.pointerId);
  live.greifen = true;
  sim.omega = 0;
}, { capture: true });

canvas.addEventListener('pointermove', event => {
  if (!rad || event.pointerId !== rad.id) {
    if (event.pointerType === 'mouse' && !rad) canvas.style.cursor = treffer(event)?.object.userData.teil === 'S' ? 'grab' : '';
    return;
  }
  canvas.style.cursor = 'grabbing';
  // Tangente des Griffpunkts für wachsendes θ (Drehung um −x): (dy, dz) = (z, −y), auf den Bildschirm projiziert
  const p = new THREE.Vector3(rad.x, GEO.axisY + rad.y, rad.z);
  const eps = 0.05;
  const a = aufBildschirm(p);
  const b = aufBildschirm(p.clone().add(new THREE.Vector3(0, rad.z * eps, -rad.y * eps)));
  const t = b.sub(a).divideScalar(eps);   // Pixel je Radiant
  const d = new THREE.Vector2(event.clientX - rad.letzte.x, event.clientY - rad.letzte.y);
  if (t.lengthSq() < 1) return;
  const dTheta = Math.max(-0.6, Math.min(0.6, d.dot(t) / t.lengthSq()));
  sim.theta += dTheta;
  const cos = Math.cos(dTheta), sin = Math.sin(dTheta);
  [rad.y, rad.z] = [rad.y * cos + rad.z * sin, -rad.y * sin + rad.z * cos];
  const jetzt = performance.now();
  const dt = Math.max(1, jetzt - rad.letzte.zeit) / 1000;
  rad.omega = 0.6 * rad.omega + 0.4 * dTheta / dt;
  rad.letzte = { x: event.clientX, y: event.clientY, zeit: jetzt };
});

function loslassen(event) {
  if (rad && event.pointerId === rad.id) {
    // Schwung mitnehmen: Bildschirmzeit → echte Zeit (Zeitlupe berücksichtigen)
    const faktor = ZEITLUPE.find(z => z.id === state.zeitlupe).faktor;
    const ruhig = performance.now() - rad.letzte.zeit > 120;   // vor dem Loslassen angehalten
    sim.omega = faktor > 0 && !ruhig ? Math.max(-600, Math.min(600, rad.omega / faktor)) : 0;
    rad = null;
    live.greifen = false;
    controls.enabled = true;
    canvas.style.cursor = '';
    tipp = null;
    return;
  }
  if (tipp && event.pointerId === tipp.id && event.type === 'pointerup') {
    const kurz = performance.now() - tipp.zeit < TIPP_MS;
    const ruhig = Math.hypot(event.clientX - tipp.x, event.clientY - tipp.y) < TIPP_PX;
    if (kurz && ruhig) {
      const h = treffer(event);
      if (h) zeigeTeil(h.object.userData.teil);
    }
  }
  tipp = null;
}
canvas.addEventListener('pointerup', loslassen);
canvas.addEventListener('pointercancel', loslassen);
