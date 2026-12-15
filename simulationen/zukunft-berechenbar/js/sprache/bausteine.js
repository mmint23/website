// ------------------------------------------------------------------
// Gemeinsame Bausteine der Sprachmodell-Lektionen: gewählter Text (für Lektion 2–5 derselbe), Textauswahl,
// Folgewort-Tabelle mit Balken, Zahlenstrahl fürs Würfeln, Startwert für den Zufall.
// ------------------------------------------------------------------
import { tokenisiere, baueModell, bruchText, kontextText, alsText, START } from './modell.js';
import { TEXTE } from './texte-maerchen.js';

export const html = s => String(s).replace(/[<&"]/g, z => ({ '<': '&lt;', '&': '&amp;', '"': '&quot;' }[z]));
const prozent = p => `${String(Math.round(p * 1000) / 10).replace('.', ',')} %`;

// ---------- gemeinsamer Text ----------
export const sz = { textKey: 'rotkaeppchen', eigenerText: '', gross: false, startwert: '' };
const zuhoerer = new Set();
export const beiTextwechsel = fn => zuhoerer.add(fn);
let cache = null;

export function textInhalt() {
  return sz.textKey === 'eigen' ? sz.eigenerText : TEXTE[sz.textKey].text;
}
/** Tokens und Modell des gewählten Texts (zwischengespeichert) */
export function aktuell() {
  const schluessel = `${sz.textKey}|${sz.gross}|${sz.textKey === 'eigen' ? sz.eigenerText : ''}`;
  if (cache?.schluessel !== schluessel) {
    const tokens = tokenisiere(textInhalt(), sz.gross);
    cache = { schluessel, tokens, modell: baueModell(tokens) };
  }
  return cache;
}
export function setzeText(textKey, eigenerText) {
  sz.textKey = textKey;
  if (eigenerText !== undefined) sz.eigenerText = eigenerText;
  for (const fn of zuhoerer) fn();
}

/** Auswahl des Texts und Schalter Groß-/Kleinschreibung; bleibt mit allen anderen Auswahlfeldern gleich */
export function textWahl(parent, { mitMini = true } = {}) {
  const box = document.createElement('div');
  box.className = 'text-wahl';
  box.innerHTML = `<label class="feld">Text <select></select></label>
    <label class="haken"><input type="checkbox" /> Groß-/Kleinschreibung beachten</label>`;
  parent.appendChild(box);
  const sel = box.querySelector('select'), cb = box.querySelector('input');
  const fuelle = () => {
    sel.innerHTML = Object.entries(TEXTE).filter(([k]) => mitMini || k !== 'mini')
      .map(([k, t]) => `<option value="${k}">${html(t.name)}</option>`).join('')
      + (sz.eigenerText.trim() ? '<option value="eigen">Eigener Text (aus Lektion 2)</option>' : '');
    sel.value = sz.textKey;
    if (sel.value !== sz.textKey) sel.value = 'rotkaeppchen';
    cb.checked = sz.gross;
  };
  sel.addEventListener('change', () => setzeText(sel.value));
  cb.addEventListener('change', () => { sz.gross = cb.checked; setzeText(sz.textKey); });
  beiTextwechsel(fuelle);
  fuelle();
  return box;
}

/** Startwert für den Zufall (leer = jedes Mal anders) */
export function startwertFeld(parent) {
  const l = document.createElement('label');
  l.className = 'feld startwert';
  l.innerHTML = 'Startwert für den Zufall <input type="text" inputmode="numeric" placeholder="leer = jedes Mal anders" />';
  const inp = l.querySelector('input');
  inp.value = sz.startwert;
  inp.addEventListener('input', () => { sz.startwert = inp.value.trim(); for (const i of document.querySelectorAll('.startwert input')) if (i !== inp) i.value = inp.value; });
  parent.appendChild(l);
  return l;
}
/** Zahl als Startwert, wenn eine eingegeben ist */
export const startwert = () => (sz.startwert === '' ? undefined : /^\d+$/.test(sz.startwert) ? Number(sz.startwert) : sz.startwert);

// ---------- Anzeigen ----------

/** Folgewort-Tabelle: Wort, Anzahl, Wahrscheinlichkeit als Bruch und Prozent, Balken. Mit Rückfall-Hinweis. */
export function verteilungHtml(v, { max = 12, titel = true } = {}) {
  if (!v.eintraege.length) return '<p class="klein">Keine Folgewörter gefunden.</p>';
  const rueck = rueckfallHtml(v);
  const zeilen = v.eintraege.slice(0, max).map(e => `<tr><td class="wort">${html(e.wort)}</td><td class="zahl">${e.anzahl}</td>
    <td class="bruch">${bruchText(e.anzahl, v.summe)}</td><td class="balken-zelle"><span class="balken" style="width:${(e.anzahl / v.eintraege[0].anzahl) * 100}%"></span></td></tr>`).join('');
  const rest = v.eintraege.length > max ? `<p class="klein">… und ${v.eintraege.length - max} weitere Wörter (zusammen ${v.eintraege.slice(max).reduce((s, e) => s + e.anzahl, 0)}-mal)</p>` : '';
  return `${titel ? `<p class="kontext-titel">Nach „<strong>${html(kontextText(v.kontext))}</strong>“ kam im Text ${v.summe}-mal ein Wort:</p>` : ''}${rueck}
    <table class="folge"><thead><tr><th>Folgewort</th><th>Anzahl</th><th>Wahrscheinlichkeit</th><th></th></tr></thead><tbody>${zeilen}</tbody></table>${rest}`;
}

/** Hinweis beim Rückfall: „Kontext ‚der alte wolf‘ nie gesehen, ‚alte wolf‘ auch nicht – nutze ‚wolf‘.“ */
export function rueckfallHtml(v) {
  if (!v.rueckfall.length) return '';
  const [erster, ...weitere] = v.rueckfall.map(k => `„${html(kontextText(k))}“`);
  const nutze = v.n ? `„${html(kontextText(v.kontext))}“` : 'die Häufigkeit aller Wörter';
  return `<p class="rueckfall">Kontext ${erster} nie gesehen${weitere.length ? `, ${weitere.join(', ')} auch nicht` : ''} – nutze ${nutze}.</p>`;
}

const FARBEN = ['#1d4f91', '#e65100', '#2e7d32', '#8e24aa', '#00838f', '#c62828', '#6d4c41', '#5d6d7e'];
/**
 * Zahlenstrahl von 0 bis 1, in Abschnitte proportional zu den Wahrscheinlichkeiten eingeteilt; r markiert, das
 * gezogene Wort hervorgehoben. verteilt: [{ wort, p }]
 */
export function zahlenstrahlHtml(verteilt, r, gezogen) {
  let links = 0;
  const sichtbar = verteilt.filter(e => e.p > 0);
  const abschnitte = sichtbar.map((e, i) => {
    const breite = e.p * 100;
    const t = `<div class="abschnitt ${e.wort === gezogen ? 'gezogen' : ''}" style="left:${links}%;width:${breite}%;background:${FARBEN[i % FARBEN.length]}"
      title="${html(e.wort)}: ${prozent(e.p)}">${breite > 7 ? `<span>${html(e.wort)}</span>` : ''}</div>`;
    links += breite;
    return t;
  }).join('');
  const marke = r === undefined ? '' : `<div class="marke" style="left:${r * 100}%"><span>r = ${String(Math.round(r * 1000) / 1000).replace('.', ',')}</span></div>`;
  const legende = sichtbar.length > 1 ? `<p class="klein legende">${sichtbar.slice(0, 10).map((e, i) =>
    `<span><i style="background:${FARBEN[i % FARBEN.length]}"></i>${html(e.wort)} ${prozent(e.p)}</span>`).join('')}${sichtbar.length > 10 ? ' …' : ''}</p>` : '';
  return `<div class="zahlenstrahl"><div class="strahl">${abschnitte}${marke}</div>
    <div class="skala"><span>0</span><span>0,5</span><span>1</span></div></div>${legende}`;
}

/** Erklärung eines erzeugten Worts: Kontext, Zahlenstrahl mit r, Rückfall */
export function schrittHtml(s) {
  const rueck = rueckfallHtml(s);
  return `<p>Nach „<strong>${html(kontextText(s.kontext))}</strong>“ wurde gewürfelt: Zufallszahl r fällt in den Abschnitt von
    „<strong>${html(s.wort)}</strong>“.</p>${rueck}${zahlenstrahlHtml(s.verteilt, s.r, s.wort)}`;
}

/** Erzeugte Wörter als antippbare Kette; markiert: Set von Indizes (z. B. kopierte Stellen) */
export function wortKette(schritte, { bis = schritte.length, markiert = null, aktiv = -1 } = {}) {
  return schritte.slice(0, bis).map((s, i) => {
    const satzzeichen = /^[.,!?;:]$/.test(s.wort);
    return `${satzzeichen || i === 0 ? '' : ' '}<button type="button" class="wort-knopf ${markiert?.has(i) ? 'kopiert' : ''} ${i === aktiv ? 'aktiv' : ''}" data-i="${i}">${html(s.wort)}</button>${s.wort === '.' || s.wort === '!' || s.wort === '?' ? '<br>' : ''}`;
  }).join('');
}

export { alsText, START };
