// ------------------------------------------------------------------
// Bedienfeld: Stromquelle, Ablauf (Zeitlupe, Einzelschritt, Anwerfen), Anzeigen, Justieren, Erklärungen,
// Messwerte und Statusmeldung
// ------------------------------------------------------------------
import { ZEITLUPE, STEP, ANWERFEN, START_THETA, PHYS } from './config.js';
import { state, sim, live } from './state.js';
import { kreisGeschlossen, normWinkel } from './physik.js';
import { quelleZeichnen } from './modell.js';
import { setView } from './szene.js';
import { tween, tweenLaeuft, formatNumber } from './hilfen.js';
import { zeigeInfo, schliesseInfo } from './beschriftung.js';
import { ERKLAERUNGEN, ANZEIGEN, STATUS, KOMMUTATOR_TEXT } from './texte.js';
import { showLink } from '../../../gemeinsam/link.js';

const $ = id => document.getElementById(id);
const grad = rad => Math.round(rad * 180 / Math.PI);
const setPressed = (el, an) => {
  el.setAttribute('aria-pressed', String(an));
  el.classList.toggle('active', an);
};

export function refresh() {
  const q = state.quelle;
  const power = $('powerBtn');
  power.classList.toggle('on', q.an);
  power.textContent = q.an ? 'Strom ausschalten' : 'Strom einschalten';
  power.setAttribute('aria-pressed', String(q.an));
  power.disabled = state.anleitung.offen;   // erst fertig aufbauen
  const anleitung = $('anleitungBtn');
  anleitung.textContent = state.anleitung.offen ? 'Zurück zum fertigen Motor' : 'Bauanleitung Schritt für Schritt';
  anleitung.setAttribute('aria-pressed', String(state.anleitung.offen));
  $('polStatus').textContent = `Pluspol (kurzer Streifen) an Draht ${q.polung > 0 ? 'T' : 'C'}, Minuspol (langer Streifen) an Draht ${q.polung > 0 ? 'C' : 'T'}`;
  quelleZeichnen(q);

  for (const b of document.querySelectorAll('[data-zeitlupe]')) setPressed(b, b.dataset.zeitlupe === state.zeitlupe);
  $('schrittBox').hidden = state.zeitlupe !== 'schritt';

  for (const b of document.querySelectorAll('[data-anzeige]')) b.setAttribute('aria-pressed', String(state.anzeigen[b.dataset.anzeige]));
  $('stromArt').hidden = !state.anzeigen.strom;
  for (const b of document.querySelectorAll('[data-stromart]')) setPressed(b, b.dataset.stromart === state.stromAnzeige);
  $('detailBtn').setAttribute('aria-pressed', String(state.detail));
  $('schnittBox').hidden = !state.anzeigen.schnitt;
  $('diagrammBox').hidden = !state.anzeigen.diagramm;

  const phi = grad(state.montage.phiErr);
  $('phiOut').textContent = phi === 0 ? '0° (richtig)' : `${phi > 0 ? '+' : '−'}${Math.abs(phi)}° verdreht`;
  $('pSlider').value = state.montage.p;
  const p = state.montage.p;
  $('pOut').textContent = p < PHYS.pMin ? 'kein Kontakt' : p > 0.75 ? 'zu fest' : p > 0.55 ? 'fest' : 'gut';
}

/** Messwerte und Statusmeldung (etwa zehnmal pro Sekunde) */
export function updateLive() {
  const q = state.quelle;
  $('mDrehzahl').textContent = `${Math.round(Math.abs(live.anzeigeN))} U/min`;
  $('mStrom').textContent = `${formatNumber(live.anzeigeI, 2)} A`;
  $('mSpannung').textContent = q.an ? `${formatNumber(q.U0 * q.polung, 1)} V` : '0 V';
  $('mWinkel').textContent = `${grad(normWinkel(sim.theta)) % 360}°`;
  $('mKommutator').textContent = KOMMUTATOR_TEXT[live.c];

  const status = $('status');
  let text, art = '';
  const steht = Math.abs(sim.omega) < 1;
  if (state.anleitung.offen) [text, art] = [STATUS.anleitung, 'aus'];
  else if (!q.an) [text, art] = [steht ? STATUS.aus : `${STATUS.aus.split('.')[0]}. Der Motor läuft aus.`, 'aus'];
  else if (q.U0 === 0) [text, art] = [STATUS.keineSpannung, 'aus'];
  else if (state.zeitlupe === 'schritt') text = STATUS.schritt;
  else if (!kreisGeschlossen(state.montage)) [text, art] = [STATUS.kontaktFehlt, 'warn'];
  else if (steht && live.c === 0) [text, art] = [STATUS.totpunkt, 'warn'];
  else if (steht) [text, art] = [STATUS.steht, 'warn'];
  else text = live.anzeigeN > 1800 ? STATUS.laeuft : STATUS.laeuftAn;
  if (status.textContent !== text) status.textContent = text;
  status.className = `motion-status ${art}`;
  $('schrittVor').disabled = $('schrittZurueck').disabled = tweenLaeuft();
}

// Einzelschritt: zur nächsten (bzw. vorigen) 45°-Stellung drehen
function schritt(richtung) {
  if (tweenLaeuft()) return;
  const k = sim.theta / STEP;
  const ziel = (richtung > 0 ? Math.floor(k + 1e-6) + 1 : Math.ceil(k - 1e-6) - 1) * STEP;
  const start = sim.theta;
  tween(0.6, f => { sim.theta = start + (ziel - start) * f; });
}

function ansichtenGeoeffnet() {
  refresh();
  window.dispatchEvent(new Event('resize'));
}

export function initUi() {
  const q = state.quelle;
  $('powerBtn').addEventListener('click', () => { q.an = !q.an; refresh(); });
  $('polBtn').addEventListener('click', () => { q.polung *= -1; refresh(); });

  // Zeitlupe
  const zl = $('zeitlupe');
  for (const z of ZEITLUPE) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.zeitlupe = z.id;
    b.textContent = z.text;
    b.addEventListener('click', () => {
      state.zeitlupe = z.id;
      if (z.id === 'schritt') sim.omega = 0;
      refresh();
    });
    zl.appendChild(b);
  }
  $('schrittVor').addEventListener('click', () => schritt(1));
  $('schrittZurueck').addEventListener('click', () => schritt(-1));
  $('anwerfenBtn').addEventListener('click', () => {
    if (state.zeitlupe === 'schritt') state.zeitlupe = '50';
    sim.omega = Math.max(sim.omega, 0) + ANWERFEN;
    refresh();
  });
  $('totpunktBtn').addEventListener('click', () => {
    sim.omega = 0;
    const ziel = Math.round(sim.theta / Math.PI) * Math.PI + state.montage.phiErr;
    const start = sim.theta;
    tween(0.6, f => { sim.theta = start + (ziel - start) * f; });
  });
  $('resetBtn').addEventListener('click', () => {
    Object.assign(sim, { theta: START_THETA, omega: 0, t: 0 });
    Object.assign(state.quelle, { an: false, art: 'dc', U0: PHYS.U0, f: 50, polung: 1 });
    Object.assign(state.montage, { p: PHYS.pStd, phiErr: 0, schmutzig: false });
    state.zeitlupe = '50';
    refresh();
  });

  // Anzeigen
  for (const b of document.querySelectorAll('[data-anzeige]')) {
    b.addEventListener('click', () => {
      const k = b.dataset.anzeige;
      state.anzeigen[k] = !state.anzeigen[k];
      if (k === 'schnitt' || k === 'diagramm') ansichtenGeoeffnet(); else refresh();
    });
  }
  for (const b of document.querySelectorAll('[data-schliessen]')) {
    b.addEventListener('click', () => { state.anzeigen[b.dataset.schliessen] = false; ansichtenGeoeffnet(); });
  }
  for (const b of document.querySelectorAll('[data-stromart]')) b.addEventListener('click', () => { state.stromAnzeige = b.dataset.stromart; refresh(); });
  $('detailBtn').addEventListener('click', () => {
    state.detail = !state.detail;
    setView(state.detail ? 'stromwender' : 'start');
    refresh();
  });
  $('viewStart').addEventListener('click', () => { state.detail = false; setView('start'); refresh(); });
  $('viewAchse').addEventListener('click', () => { state.detail = false; setView('achse'); refresh(); });

  // Justieren
  for (const b of document.querySelectorAll('[data-phi]')) {
    b.addEventListener('click', () => {
      const d = Number(b.dataset.phi);
      const neu = d === 0 ? 0 : Math.round(state.montage.phiErr * 180 / Math.PI) + d;
      state.montage.phiErr = Math.max(-180, Math.min(180, neu)) * Math.PI / 180;
      refresh();
    });
  }
  $('pSlider').addEventListener('input', e => { state.montage.p = Number(e.target.value); refresh(); });

  // Erklärungen und Infoknöpfe
  for (const b of document.querySelectorAll('[data-erklaerung]')) {
    b.addEventListener('click', () => {
      const e = ERKLAERUNGEN[b.dataset.erklaerung];
      zeigeInfo(e.titel, e.text);
    });
  }
  for (const b of document.querySelectorAll('[data-info]')) {
    b.addEventListener('click', () => {
      const e = ANZEIGEN[b.dataset.info];
      zeigeInfo(e.titel, e.text);
    });
  }
  $('infoSchliessen').addEventListener('click', schliesseInfo);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') schliesseInfo(); });
  $('linkBtn').addEventListener('click', () => showLink());
}
