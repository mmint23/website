// ------------------------------------------------------------------
// Renderer, Szene, Kamera, Licht, Tisch und Beschriftungs-Ebene (CSS2DRenderer)
// ------------------------------------------------------------------
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { addMesh, tween } from './hilfen.js';
import { mat } from './materialien.js';
import { GEO } from './config.js';

const container = document.getElementById('scene');
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
container.appendChild(renderer.domElement);

// Buchstaben A–T als HTML über der Szene (folgen den Teilen)
export const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.className = 'labels';
container.appendChild(labelRenderer.domElement);

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe8edf2);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;

export const camera = new THREE.PerspectiveCamera(38, 1, 2, 2000);
export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.49;   // nicht unter den Tisch schauen
controls.minDistance = 40;
controls.maxDistance = 600;

const VIEWS = {
  start: { position: [-55, 135, 200], target: [40, 22, 2] },           // Motor und Batterie, schräg von vorne
  achse: { position: [-135, 50, 0], target: [20, 40, 0] },             // entlang der Achse von der Seite des Rädchens
  stromwender: { position: [-52, 124, 30], target: [-14, 40, 0] },      // Nahansicht Stromwender und Schleifkontakte
  // Bauanleitung
  stator: { position: [-45, 115, 135], target: [18, 18, 0] },
  werkbank: { position: [-25, 175, 320], target: [-8, 0, 120] },
  tisch: { position: [-30, 210, 300], target: [0, 0, 75] },
  rotorNah: { position: [-42, 105, 235], target: [-18, 8, 114] },
  stifteNah: { position: [-78, 50, 142], target: [-60, 17, 100] },        // Kupferstifte neben dem Achsende (Werkbank)
  stromwenderNah: { position: [-44, 52, 146], target: [-22, 17, 100] },   // Stromwender auf der Werkbank
  kontakte: { position: [-85, 125, 125], target: [-6, 14, 4] },
  endmontage: { position: [-110, 125, 175], target: [8, 26, 0] },
  anschluss: { position: [25, 175, 250], target: [92, 8, 8] },
};

/** Kamera zu einer Ansicht fliegen lassen (sofort: ohne Animation) */
export function setView(name = 'start', sofort = false) {
  const v = VIEWS[name];
  const zielPos = new THREE.Vector3(...v.position), zielTarget = new THREE.Vector3(...v.target);
  if (sofort) {
    camera.position.copy(zielPos);
    controls.target.copy(zielTarget);
    return;
  }
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  tween(0.9, k => {
    camera.position.lerpVectors(p0, zielPos, k);
    controls.target.lerpVectors(t0, zielTarget, k);
  });
}

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 0.8));
const sun = new THREE.DirectionalLight(0xffffff, 1.7);
sun.position.set(60, 180, 110);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 120, bottom: -120, near: 20, far: 450 });
sun.shadow.bias = -0.0004;
scene.add(sun);

const table = addMesh(new THREE.BoxGeometry(480, 8, 300), mat.table, scene);
table.position.set(40, GEO.tableY - 4, 10);

// Bild verschieben (Pixel, positiv: nach rechts bzw. unten), z. B. damit der Motor neben dem Fenster der Bauanleitung
// in der Mitte steht. Die Kamera selbst bleibt, wo sie ist.
let versatz = 0, versatzY = 0;
export function setBildVersatz(px, py = 0) {
  versatz = Math.round(px);
  versatzY = Math.round(py);   // positiv: nach unten
  const w = container.clientWidth, h = container.clientHeight;
  if (versatz || versatzY) camera.setViewOffset(w, h, -versatz, -versatzY, w, h);
  else camera.clearViewOffset();
}

// Größe anpassen; im Hochformat das Sichtfeld vergrößern
export const resizeListeners = [];
function resize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
  camera.aspect = w / h;
  const BASE_FOV = 38;
  const BASE_ASPECT = 1.5;
  camera.fov = camera.aspect >= BASE_ASPECT
    ? BASE_FOV
    : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * BASE_ASPECT / camera.aspect));
  camera.updateProjectionMatrix();
  setBildVersatz(versatz, versatzY);
  for (const f of resizeListeners) f(w, h);
}
window.addEventListener('resize', resize);
resize();
