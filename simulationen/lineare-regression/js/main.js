// ------------------------------------------------------------------
// Start: Reiter (über die Adresse, z. B. …/lineare-regression/#daten – so lässt sich jeder Reiter direkt verlinken),
// Laserpointer und Link/QR-Code aus gemeinsam/. Jede Seite wird erst beim ersten Öffnen aufgebaut.
// ------------------------------------------------------------------
import { initLaser } from '../../../gemeinsam/laser/laser.js';
import { showLink } from '../../../gemeinsam/link.js';
import { baueLektion } from './lektion.js';
import { baueNewton } from './newton.js';
import { baueAbschluss } from './abschluss.js';
import { baueZuordnung } from './zuordnung.js';
import { baueUpload } from './upload.js';

initLaser();
document.getElementById('linkBtn').addEventListener('click', () => showLink());

const seiten = {
  lektion1: s => baueLektion(s, 'lektion1'),
  lektion2: s => baueLektion(s, 'lektion2'),
  lektion3: s => baueLektion(s, 'lektion3'),
  newton: s => baueNewton(s),
  abschluss: s => baueAbschluss(s, i => { gebaut.daten ??= seiten.daten(seite('daten')); gebaut.daten.ladeBeispiel(i); location.hash = 'daten'; }),
  zuordnung: s => baueZuordnung(s),
  daten: s => baueUpload(s),
};
const gebaut = {};
const seite = name => document.getElementById(`seite-${name}`);

function zeige() {
  const name = location.hash.slice(1) in seiten ? location.hash.slice(1) : 'lektion1';
  for (const k of Object.keys(seiten)) seite(k).hidden = k !== name;
  document.querySelectorAll('.reiter a').forEach(a => a.setAttribute('aria-current', a.hash === `#${name}` ? 'page' : 'false'));
  gebaut[name] ??= seiten[name](seite(name));
  gebaut[name].zeige?.();
  document.querySelector('.reiter a[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
window.addEventListener('hashchange', () => { zeige(); window.scrollTo(0, 0); });
zeige();
