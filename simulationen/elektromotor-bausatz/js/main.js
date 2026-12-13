// ------------------------------------------------------------------
// Start der Simulation und Render-Schleife
// ------------------------------------------------------------------
import * as THREE from 'three';
import { renderer, labelRenderer, scene, camera, controls, setView } from './szene.js';
import { initLaser } from '../../../gemeinsam/laser/laser.js';
import { ZEITLUPE } from './config.js';
import { state, sim, live } from './state.js';
import { simuliere, zustand, uProMin } from './physik.js';
import { motor, achse, kommGruppe, rotorDraehte, kontakteBiegen } from './modell.js';
import { initAnleitung, syncAnleitung, teilSichtbar, anleitungZeit } from './anleitung.js';
import { syncStrom } from './strompfad.js';
import { syncFelder } from './felder.js';
import { initBeschriftung, syncBeschriftung } from './beschriftung.js';
import { initSchnitt, zeichneSchnitt } from './schnitt.js';
import { initDiagramm, zeichneDiagramm } from './diagramm.js';
import { initUi, refresh, updateLive } from './bedienfeld.js';
import { tweensWeiter } from './hilfen.js';
import './ziehen.js';

// Laserpointer (gemeinsam/laser/): Knopf im Bedienfeld, Taste L
initLaser({ renderer, camera, controls });

initBeschriftung();
initSchnitt(document.getElementById('schnitt'));
initDiagramm(document.getElementById('diagramm'));
initUi();
initAnleitung(refresh);
refresh();
setView('start', true);
window.dispatchEvent(new Event('resize'));   // Linienbreiten (felder.js) an die Fenstergröße anpassen

// Debug-Hilfen nur mit ?debug=1: window.__sim und Bilder pro Sekunde
const debug = new URLSearchParams(location.search).has('debug');
if (debug) {
  window.__sim = { state, sim, live, refresh, setView, renderer, camera, controls, anleitungZeit };
  document.getElementById('fps').hidden = false;
}

const clock = new THREE.Clock();
let textTimer = 0, fpsZeit = 0, fpsBilder = 0, mittelI2 = 0, letztesC = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (document.hidden) return;
  tweensWeiter(dt);

  // Physik: Simulationszeit = Bildschirmzeit · Zeitlupe; im Einzelschritt und beim Drehen am Rädchen nur der Zustand
  const faktor = ZEITLUPE.find(z => z.id === state.zeitlupe).faktor;
  let r;
  if (faktor > 0 && !live.greifen) r = simuliere(sim, state.quelle, state.montage, dt * faktor);
  else {
    sim.t += dt * faktor;
    r = zustand(sim, state.quelle, state.montage);
    r = { ...r, mittelI: r.I, mittelI2: r.I * r.I };
  }
  Object.assign(live, { U: r.U, I: r.I, c: r.c, T: r.T });
  if (r.c !== 0 && letztesC !== 0 && r.c !== letztesC) live.blinken = 0.4;   // Stromwender hat umgeschaltet
  if (r.c !== 0) letztesC = r.c;
  live.blinken = Math.max(0, live.blinken - dt);
  const a = 1 - Math.exp(-dt / 0.2);
  mittelI2 += (r.mittelI2 - mittelI2) * a;
  live.anzeigeI = Math.sqrt(Math.max(0, mittelI2));
  live.anzeigeN += (uProMin(sim.omega) - live.anzeigeN) * a;

  // Darstellung
  syncAnleitung(dt);
  achse.rotation.x = -sim.theta;
  kommGruppe.rotation.x = state.montage.phiErr;
  rotorDraehte(state.montage.phiErr);   // H und I folgen den Stiften
  kontakteBiegen(sim.theta, state.montage.phiErr, state.montage.p);   // Stifte drücken die Schleifkontakte nach außen
  motor.updateMatrixWorld(true);
  syncStrom(state.anzeigen.strom && !state.anleitung.offen, r.mittelI, r.c, dt, state.stromAnzeige === 'elektronen', state.montage.phiErr);
  syncFelder(state, live, dt);
  syncBeschriftung(state.anzeigen.labels, teilSichtbar);
  if (state.anzeigen.schnitt) zeichneSchnitt(sim, live, state.montage);
  if (state.anzeigen.diagramm) zeichneDiagramm(sim, state.montage);

  textTimer += dt;
  if (textTimer > 0.1) { updateLive(); textTimer = 0; }
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);

  if (debug) {
    fpsZeit += dt; fpsBilder++;
    if (fpsZeit > 0.5) {
      document.getElementById('fps').textContent = `${Math.round(fpsBilder / fpsZeit)} fps`;
      fpsZeit = 0; fpsBilder = 0;
    }
  }
});
