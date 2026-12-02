// ------------------------------------------------------------------
// Renderer, Szene, Kamera, Licht und Tisch (wie bei der Leiterschaukel; im Erklärmodus ohne Tisch)
// ------------------------------------------------------------------
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { addMesh } from './hilfen.js';
import { mat } from './materialien.js';
import { TABLE_TOP, DREHUNG } from './config.js';

const container = document.getElementById('scene');
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
container.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe8edf2);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.7;

// Der Generator-Aufbau, um DREHUNG um die Senkrechte gedreht (config.js); Messgerät, Lampe und Tisch bleiben außerhalb
export const aufbau = new THREE.Group();
aufbau.rotation.y = DREHUNG;
scene.add(aufbau);
aufbau.updateMatrixWorld();

export const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 1000);
export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 20;
controls.maxDistance = 200;
// nicht unter den Tisch schauen (im Erklärmodus ohne Tisch: frei, siehe setTable)
const POLAR_TISCH = Math.PI * 0.49;
controls.maxPolarAngle = POLAR_TISCH;

// Startansicht: von vorne, etwas von oben und links – Blick entlang der Welle in den offenen Spalt des Magneten,
// Messgerät rechts
export function resetView() {
  camera.position.set(-4, 32, 66);
  controls.target.set(4, -5, 0);
}

// Ansicht von vorne im Modell (Knopf unter „Anzeige“): entlang der Welle von der Seite der Kurbel wie im Erklärmodus,
// nur knapp von oben (die Kamera bleibt über der Tischebene, POLAR_TISCH)
export function frontView() {
  camera.position.set(0, 2.6, 62);
  controls.target.set(0, -1, 0);
}

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(30, 60, 50);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 200 });
sun.shadow.bias = -0.0005;
scene.add(sun);

// Tisch unter dem Aufbau
const table = addMesh(new THREE.BoxGeometry(150, 4, 100), mat.table, scene);
table.position.set(8, TABLE_TOP - 2, -5);

// Tisch ein/aus (im Erklärmodus aus; dann darf man auch von unten schauen)
export function setTable(visible) {
  table.visible = visible;
  controls.maxPolarAngle = visible ? POLAR_TISCH : Math.PI;
}

// Bild seitlich verschieben (Pixel, positiv: nach rechts), z. B. im Schülermodus in die Mitte der freien Fläche
// rechts neben dem einzigen Bedienfeld. Die Kamera selbst bleibt, wo sie ist (Ansicht, Live-Steuerung, Kurbel greifen).
let versatz = 0;
export function setBildVersatz(px) {
  versatz = Math.round(px);
  const w = container.clientWidth, h = container.clientHeight;
  if (versatz) camera.setViewOffset(w, h, -versatz, 0, w, h);
  else camera.clearViewOffset();
}

// Größe anpassen; im Hochformat das Sichtfeld vergrößern, damit das ganze Modell sichtbar bleibt
function resize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  const BASE_FOV = 38;
  const BASE_ASPECT = 1.6;
  camera.fov = camera.aspect >= BASE_ASPECT
    ? BASE_FOV
    : THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * BASE_ASPECT / camera.aspect));
  camera.updateProjectionMatrix();
  setBildVersatz(versatz);
}
window.addEventListener('resize', resize);
resize();
