// ------------------------------------------------------------------
// „Ist die Zukunft berechenbar?“ (Wissenschaftswoche): drei Bereiche
//   1 Lineare Regression (Lektion 1, Kopie aus simulationen/lineare-regression)
//   2 Eigene Daten (Upload, Kopie aus simulationen/lineare-regression)
//   3 Sprachmodell mit Lektionen 1–5 und Abschlussaufgabe
// Seiten über die Adresse: #regression, #daten, #sprache-1 … #sprache-5, #sprache-abschluss. Jede Seite wird erst
// beim ersten Öffnen aufgebaut.
// ------------------------------------------------------------------
import { initLaser } from '../../../gemeinsam/laser/laser.js';
import { showLink } from '../../../gemeinsam/link.js';
import { baueLektion } from './regression/lektion.js';
import { baueUpload } from './regression/upload.js';
import { baueSprachLektion, SPRACH_LEKTIONEN } from './sprache/lektionen.js';

initLaser();
document.getElementById('linkBtn').addEventListener('click', () => showLink());

const seiten = {
  regression: s => baueLektion(s, 'lektion1'),
  daten: s => baueUpload(s),
};
for (const [nr] of SPRACH_LEKTIONEN) seiten[`sprache-${nr}`] = s => baueSprachLektion(s, nr);

const inhalt = document.getElementById('inhalt');
const unter = document.querySelector('.unterreiter');
unter.innerHTML = SPRACH_LEKTIONEN.map(([nr, name]) => `<a href="#sprache-${nr}">${name}</a>`).join('');
const gebaut = {};

function zeige() {
  let name = location.hash.slice(1);
  if (name === 'sprache') name = 'sprache-1';
  if (!(name in seiten)) name = 'regression';
  if (!gebaut[name]) {
    const s = document.createElement('section');
    s.className = 'seite';
    s.dataset.seite = name;
    inhalt.appendChild(s);
    gebaut[name] = { el: s, api: seiten[name](s) };
  }
  for (const [k, g] of Object.entries(gebaut)) g.el.hidden = k !== name;
  const bereich = name.startsWith('sprache') ? 'sprache' : name;
  document.querySelectorAll('.reiter a').forEach(a => a.setAttribute('aria-current', a.dataset.bereich === bereich ? 'page' : 'false'));
  unter.hidden = bereich !== 'sprache';
  unter.querySelectorAll('a').forEach(a => a.setAttribute('aria-current', a.hash === `#${name}` ? 'page' : 'false'));
  gebaut[name].api?.zeige?.();
}
window.addEventListener('hashchange', () => { zeige(); window.scrollTo(0, 0); });
zeige();
