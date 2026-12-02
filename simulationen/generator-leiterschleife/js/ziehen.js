// ------------------------------------------------------------------
// Kurbel mit Maus oder Finger drehen. Wer die Kurbel greift, schaltet den Antrieb auf „Kurbel“.
// Das Messgerät am Gehäuse greifen und seitlich ziehen: Es dreht sich um die Senkrechte (state.meterDrehung).
// Greift man daneben, dreht sich wie gewohnt die Ansicht.
// ------------------------------------------------------------------
import * as THREE from 'three';
import { CRANK, LIEGEND, METER } from './config.js';
import { state } from './state.js';
import { startCrank, crankTo, endCrank } from './physik.js';
import { crankTargets } from './modell.js';
import { meterTargets, meterGreifbar } from './messgeraet.js';
import { renderer, camera, controls, aufbau } from './szene.js';

const canvas = renderer.domElement;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
// Drehebene der Kurbel (im Aufbau senkrecht zur Welle bei x = CRANK.X), in Weltkoordinaten
const plane = new THREE.Plane(new THREE.Vector3(1, 0, 0), -CRANK.X).applyMatrix4(aufbau.matrixWorld);
const hit = new THREE.Vector3();
let activeId = null;
let messgeraetZug = null;   // Messgerät wird gedreht: { x: Startpunkt des Zeigers in px, drehung: Drehung zu Beginn }
let onDriveChange = () => {};

function setRay(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
}

// Winkel des Punkts unter dem Finger um die Welle, in der Zählung von φ (die Schleife ist um LIEGEND gedreht:
// Arm bei φ = 0 oben)
function angleAtPointer() {
  if (!raycaster.ray.intersectPlane(plane, hit)) return null;
  aufbau.worldToLocal(hit);   // in die Koordinaten des Aufbaus (Welle entlang x)
  return Math.atan2(-hit.y, hit.z) - LIEGEND;
}

// Beim Antrieb „Wind“ ist die Kurbel durch den kleinen Rotor ersetzt
const grabbed = () => state.drive !== 'wind' && raycaster.intersectObjects(crankTargets, false).length > 0;
const messgeraetGegriffen = () => meterGreifbar() && raycaster.intersectObjects(meterTargets, false).length > 0;

// Messgerät drehen (auch in der Pause): seitlich ziehen, nach rechts dreht die Front nach rechts
canvas.addEventListener('pointerdown', event => {
  if (activeId !== null) return;
  setRay(event);
  if (grabbed() || !messgeraetGegriffen()) return;
  activeId = event.pointerId;
  messgeraetZug = { x: event.clientX, drehung: state.meterDrehung };
  controls.enabled = false;
  canvas.setPointerCapture(event.pointerId);
  canvas.style.cursor = 'grabbing';
}, { capture: true });

// Erfassungsphase: läuft vor den OrbitControls, die dann für diesen Zug abgeschaltet werden
canvas.addEventListener('pointerdown', event => {
  if (activeId !== null || state.paused) return;   // in der Pause bleibt alles stehen
  setRay(event);
  if (!grabbed()) return;
  activeId = event.pointerId;
  controls.enabled = false;
  canvas.setPointerCapture(event.pointerId);
  canvas.style.cursor = 'grabbing';
  if (state.drive !== 'crank') {
    state.drive = 'crank';
    onDriveChange();
  }
  startCrank(angleAtPointer() ?? 0);
}, { capture: true });

canvas.addEventListener('pointermove', event => {
  setRay(event);
  if (event.pointerId !== activeId) {
    if (activeId === null && event.pointerType === 'mouse') canvas.style.cursor = grabbed() || messgeraetGegriffen() ? 'grab' : '';
    return;
  }
  if (messgeraetZug) {
    const d = messgeraetZug.drehung + (event.clientX - messgeraetZug.x) * METER.DREH_PRO_PIXEL;
    state.meterDrehung = Math.min(METER.DREH_MAX, Math.max(-METER.DREH_MAX, d));
    return;
  }
  const angle = angleAtPointer();
  if (angle !== null) crankTo(angle);
});

function release(event) {
  if (event.pointerId !== activeId) return;
  activeId = null;
  if (messgeraetZug) messgeraetZug = null;
  else endCrank();
  controls.enabled = true;
  canvas.style.cursor = '';
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);

// Rückmeldung an das Bedienfeld, wenn das Greifen den Antrieb umschaltet
export function onCrankGrab(callback) {
  onDriveChange = callback;
}
