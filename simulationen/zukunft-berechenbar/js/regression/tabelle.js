// ------------------------------------------------------------------
// Tabellen einlesen und verstehen (für „Eigene Daten“): CSV/TSV-Text zerlegen, Kopfzeile erkennen, Spalten als
// Zahl, Datum oder Text einordnen, Zahlen in deutschem und englischem Format lesen, Zeilen filtern.
// Reine Funktionen ohne Bildschirm – getestet in tests/tabelle.test.mjs
// ------------------------------------------------------------------

// ---------- CSV ----------

/** Trennzeichen raten: das Zeichen, das in den ersten Zeilen am häufigsten und gleichmäßigsten vorkommt */
export function rateTrennzeichen(text) {
  const zeilen = text.split(/\r?\n/).filter(z => z.trim()).slice(0, 15);
  let bestes = ',', punkte = -1;
  for (const t of [';', ',', '\t', '|']) {
    const anzahl = zeilen.map(z => zaehleAusserhalbAnfuehrung(z, t));
    if (!anzahl.length || anzahl[0] === 0) continue;
    const gleich = anzahl.filter(a => a === anzahl[0]).length / anzahl.length;
    const wert = anzahl[0] * gleich;
    if (wert > punkte) { punkte = wert; bestes = t; }
  }
  return bestes;
}

function zaehleAusserhalbAnfuehrung(zeile, t) {
  let n = 0, inA = false;
  for (const c of zeile) {
    if (c === '"') inA = !inA;
    else if (!inA && c === t) n++;
  }
  return n;
}

/** Text in Zeilen und Zellen zerlegen (Anführungszeichen, verdoppelte "", Zeilenumbrüche in Zellen, BOM) */
export function zerlegeCsv(text, trenn = rateTrennzeichen(text)) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const zeilen = [];
  let zeile = [], zelle = '', inA = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inA) {
      if (c === '"' && text[i + 1] === '"') { zelle += '"'; i++; }
      else if (c === '"') inA = false;
      else zelle += c;
    } else if (c === '"' && zelle.trim() === '') { inA = true; zelle = ''; }
    else if (c === trenn) { zeile.push(zelle.trim()); zelle = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      zeile.push(zelle.trim());
      if (zeile.some(z => z !== '')) zeilen.push(zeile);
      zeile = []; zelle = '';
    } else zelle += c;
  }
  zeile.push(zelle.trim());
  if (zeile.some(z => z !== '')) zeilen.push(zeile);
  return zeilen;
}

// ---------- Zahlen ----------

const LEER = new Set(['', '-', '–', '—', 'na', 'n/a', 'nan', 'null', 'none', '..', '...', '?', 'x']);

/**
 * Wie werden Dezimalzahlen in einer Spalte geschrieben? 'komma' (1.234,5), 'punkt' (1,234.5).
 * Entscheidet nach allen Werten der Spalte, weil „1,234“ allein nicht eindeutig ist.
 */
export function rateDezimal(werte) {
  let komma = 0, punkt = 0;
  for (const w of werte) {
    const s = String(w ?? '').replace(/[\s ']/g, '');
    const k = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (k >= 0 && p >= 0) { if (k > p) komma++; else punkt++; }
    else if (k >= 0) {
      // „1,5“ oder „12,25“: Komma als Dezimalzeichen; „1,234“ könnte auch Tausender sein (zählt nicht)
      if (!/^-?\d{1,3}(,\d{3})+$/.test(s)) komma++;
    } else if (p >= 0) {
      if (!/^-?\d{1,3}(\.\d{3})+$/.test(s)) punkt++;
    }
  }
  return komma > punkt ? 'komma' : 'punkt';
}

/** Eine Zelle als Zahl lesen (NaN, wenn es keine ist). Erlaubt Tausendertrennzeichen, %, führendes + */
export function leseZahl(wert, dezimal = 'punkt') {
  if (typeof wert === 'number') return Number.isFinite(wert) ? wert : NaN;
  let s = String(wert ?? '').trim();
  if (LEER.has(s.toLowerCase())) return NaN;
  s = s.replace(/[\s ']/g, '').replace(/−/g, '-').replace(/%$/, '');
  if (dezimal === 'komma') s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return NaN;
  return Number(s);
}

// ---------- Datum ----------

/**
 * Datum als Dezimaljahr lesen (2020-07-01 → 2020,5). Erkennt 2020-07-01 (auch mit Uhrzeit), 01.07.2020 und 7/1/2020.
 * Reine Jahreszahlen bleiben Zahlen (die erkennt leseZahl).
 */
export function leseDatum(wert) {
  const s = String(wert ?? '').trim();
  let j, mo, t, rest = 0;
  let m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?(?:[T ](\d{1,2}):(\d{2}))?/);
  if (m) { j = +m[1]; mo = +m[2]; t = +(m[3] ?? 1); if (m[4]) rest = (+m[4] + +m[5] / 60) / 24; }
  else if ((m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/))) { t = +m[1]; mo = +m[2]; j = +m[3]; }
  else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { mo = +m[1]; t = +m[2]; j = +m[3]; }
  else return NaN;
  if (mo < 1 || mo > 12 || t < 1 || t > 31) return NaN;
  const anfang = Date.UTC(j, 0, 1), ende = Date.UTC(j + 1, 0, 1);
  return j + (Date.UTC(j, mo - 1, t) + rest * 864e5 - anfang) / (ende - anfang);
}

// ---------- Tabelle ----------

/** Sieht die erste Zeile wie eine Kopfzeile aus? (Text, wo darunter überwiegend Zahlen stehen) */
export function hatKopfzeile(zeilen) {
  if (zeilen.length < 2) return false;
  const erste = zeilen[0], zweite = zeilen.slice(1, 6);
  let hinweise = 0;
  erste.forEach((zelle, i) => {
    const obenZahl = Number.isFinite(leseZahl(zelle)) || Number.isFinite(leseZahl(zelle, 'komma'));
    const untenZahl = zweite.some(z => Number.isFinite(leseZahl(z[i])) || Number.isFinite(leseZahl(z[i], 'komma')));
    if (!obenZahl && zelle !== '' && untenZahl) hinweise++;
  });
  const alleText = erste.every(z => z === '' || !Number.isFinite(leseZahl(z, 'komma')));
  return hinweise > 0 || alleText;
}

/**
 * Aus Zeilen eine Tabelle machen: { spalten: [{ name, typ, dezimal, werte(Zahlen bzw. Texte), anzahl, min, max,
 * verschiedene }], anzahlZeilen }. typ: 'zahl', 'datum' oder 'text'.
 */
export function baueTabelle(zeilen, kopf = hatKopfzeile(zeilen)) {
  const breite = Math.max(0, ...zeilen.map(z => z.length));
  const namenRoh = kopf ? zeilen[0] : [];
  const daten = kopf ? zeilen.slice(1) : zeilen;
  const vergeben = new Map();
  const spalten = [];
  for (let i = 0; i < breite; i++) {
    let name = String(namenRoh[i] ?? '').trim() || `Spalte ${i + 1}`;
    const n = vergeben.get(name) ?? 0;
    vergeben.set(name, n + 1);
    if (n) name = `${name} (${n + 1})`;
    const roh = daten.map(z => z[i] ?? '');
    spalten.push(ordneSpalte(name, roh));
  }
  return { spalten, anzahlZeilen: daten.length };
}

function ordneSpalte(name, roh) {
  const belegt = roh.filter(w => !LEER.has(String(w).trim().toLowerCase()));
  const dezimal = rateDezimal(belegt.slice(0, 500));
  const zahlen = roh.map(w => leseZahl(w, dezimal));
  const anzahlZahl = zahlen.filter(Number.isFinite).length;
  let typ = 'text', werte = roh.map(w => String(w));
  if (belegt.length && anzahlZahl >= belegt.length * 0.8) { typ = 'zahl'; werte = zahlen; }
  else {
    const daten = roh.map(leseDatum);
    if (belegt.length && daten.filter(Number.isFinite).length >= belegt.length * 0.8) { typ = 'datum'; werte = daten; }
  }
  const spalte = { name, typ, dezimal, werte, roh, anzahl: belegt.length };
  if (typ !== 'text') {
    const ok = werte.filter(Number.isFinite);
    spalte.anzahl = ok.length;
    spalte.min = ok.length ? Math.min(...ok) : NaN;
    spalte.max = ok.length ? Math.max(...ok) : NaN;
  }
  const verschieden = new Set(typ === 'text' ? belegt : werte.filter(Number.isFinite));
  spalte.verschiedene = verschieden.size;
  return spalte;
}

/** Alle verschiedenen Werte einer Spalte, sortiert, mit Häufigkeit (für die Filterauswahl) */
export function werteListe(spalte) {
  const zaehler = new Map();
  spalte.werte.forEach((w, i) => {
    const schluessel = spalte.typ === 'text' ? String(w).trim() : w;
    if (spalte.typ === 'text' ? schluessel === '' : !Number.isFinite(schluessel)) return;
    zaehler.set(schluessel, (zaehler.get(schluessel) ?? 0) + 1);
    void i;
  });
  const liste = [...zaehler.entries()].map(([wert, anzahl]) => ({ wert, anzahl }));
  liste.sort((a, b) => (typeof a.wert === 'number' ? a.wert - b.wert : String(a.wert).localeCompare(String(b.wert), 'de')));
  return liste;
}

/**
 * Filter anwenden. filter: [{ spalte (Index), werte: Set (erlaubte Werte) | null, von, bis }]
 * Gibt die Indizes der Zeilen zurück, die alle Filter erfüllen.
 */
export function filtere(tabelle, filter) {
  const zeilen = [];
  for (let z = 0; z < tabelle.anzahlZeilen; z++) {
    let ok = true;
    for (const f of filter) {
      const sp = tabelle.spalten[f.spalte];
      if (!sp) continue;
      const w = sp.typ === 'text' ? String(sp.werte[z]).trim() : sp.werte[z];
      if (f.werte && f.werte.size && !f.werte.has(w)) { ok = false; break; }
      if (Number.isFinite(f.von) && !(w >= f.von)) { ok = false; break; }
      if (Number.isFinite(f.bis) && !(w <= f.bis)) { ok = false; break; }
    }
    if (ok) zeilen.push(z);
  }
  return zeilen;
}

/**
 * Punkte für das Diagramm: x und y aus zwei Spalten, nur Zeilen mit Zahlen in beiden.
 * Gibt { punkte: [{ x, y, zeile, name }], ohneWert } zurück.
 */
export function punkteAus(tabelle, xSpalte, ySpalte, zeilen, nameSpalte = -1) {
  const sx = tabelle.spalten[xSpalte], sy = tabelle.spalten[ySpalte], sn = tabelle.spalten[nameSpalte];
  const punkte = [];
  let ohneWert = 0;
  for (const z of zeilen) {
    const x = sx.werte[z], y = sy.werte[z];
    if (Number.isFinite(x) && Number.isFinite(y)) punkte.push({ x, y, zeile: z, name: sn ? String(sn.roh[z]) : '' });
    else ohneWert++;
  }
  return { punkte, ohneWert };
}

/** Textdatei dekodieren: UTF-8, sonst Windows-1252 (so speichert Excel CSV-Dateien oft – sonst fehlen die Umlaute) */
export function dekodiere(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
