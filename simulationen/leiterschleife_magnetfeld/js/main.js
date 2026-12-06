// ------------------------------------------------------------------
// Start der Simulation und Render-Schleife
// ------------------------------------------------------------------
import * as THREE from 'three';
import { renderer, scene, camera, controls, setView } from './szene.js';
import { initLaser } from '../../../gemeinsam/laser/laser.js';
import { syncApparatus } from './aufbau.js';
import { syncSupply } from './netzgeraet.js';
import { updateParts, busy } from './abnehmen.js';
import { drawSketch } from './schaltskizze.js';
import { initUi, refresh, updateLive } from './bedienfeld.js';
import { state } from './state.js';
import { step } from './physik.js';
import { stromwegDeckkraft, stromwegAktualisieren } from './stromweg.js';

// Laserpointer (gemeinsam/laser/): Knopf im Bedienfeld, Taste L
initLaser({ renderer, camera, controls });

initUi();
refresh();
setView('start');
document.getElementById('viewStart').addEventListener('click', () => setView('start'));
document.getElementById('viewFront').addEventListener('click', () => setView('front'));

const clock = new THREE.Clock();
let textTimer = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const factor = state.slowMotion ? 0.2 : 1;
  updateParts(dt);
  if (state.playing && !busy()) step(state, dt * factor);   // während des Abnehmens/Aufsetzens ruht die Physik
  syncApparatus(state.playing ? dt * factor : 0);
  syncSupply();
  stromwegDeckkraft(state.showCircuit ? 1 : 0);
  stromwegAktualisieren(dt);                           // Stromfluss in Echtzeit, auch in der Zeitlupe
  if (state.showSketch) drawSketch();
  textTimer += dt;
  if (textTimer > 0.1) { updateLive(); textTimer = 0; }   // Texte nicht in jedem Bild neu setzen
  controls.update();
  renderer.render(scene, camera);
});
