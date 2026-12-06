// ------------------------------------------------------------------
// Start: Zeichenfläche und Bedienfeld
// ------------------------------------------------------------------
import { initAnsicht } from './ansicht.js';
import { initStrahl } from './strahl.js';
import { initBedienfeld, sichtbarkeit } from './bedienfeld.js';
import { initLaser } from '../../../gemeinsam/laser/laser.js';

// Laserpointer (gemeinsam/laser/, 2D-Seite ohne Kamera): Knopf im Bedienfeld, Taste L
initLaser();

initAnsicht(() => sichtbarkeit());
initStrahl(() => sichtbarkeit());
initBedienfeld();

// iPad / Safari: Zoomen der ganzen Seite mit zwei Fingern verhindern (der Zahlenstrahl zoomt selbst)
for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
