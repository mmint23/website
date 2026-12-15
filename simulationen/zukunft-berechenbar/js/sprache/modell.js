// ------------------------------------------------------------------
// Zähl-Sprachmodell (N-Gramm-Modell): Text in Wörter zerlegen, für jeden Kontext (die letzten n Wörter) zählen,
// welches Wort folgt, daraus bedingte Wahrscheinlichkeiten P(Wort | Kontext). Rückfall auf kürzeren Kontext, Würfeln
// mit sichtbarer Zufallszahl, Temperatur, Testen mit Trainings- und Testtext.
// Reine Funktionen ohne Bildschirm – getestet in tests/sprachmodell.test.mjs
//
// Kontexte reichen nie über ein Satzende hinaus: Vor jedem Satz stehen unsichtbare Start-Tokens ▶ („Satzanfang“).
// ------------------------------------------------------------------

export const START = '▶';
export const SATZENDE = new Set(['.', '!', '?']);
export const MAX_N = 3;

// ---------- Zerlegen in Wörter (Tokenisierung) ----------

/**
 * Text in Tokens zerlegen: Wörter und die Satzzeichen . , ! ? ; : als eigene Tokens. Anführungszeichen und
 * Klammern fallen weg. gross = false: alles klein.
 */
export function tokenisiere(text, gross = false) {
  let s = String(text)
    .replace(/["„“”‚‘’'«»‹›()[\]{}]/g, ' ')
    .replace(/\s[-–—]+\s/g, ' ');
  if (!gross) s = s.toLocaleLowerCase('de');
  return s.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*|[.,!?;:]/gu) ?? [];
}

/** Tokens in Sätze aufteilen (ein Satz endet mit . ! ?; ein Rest ohne Satzzeichen ist der letzte Satz) */
export function saetze(tokens) {
  const liste = [];
  let satz = [];
  for (const t of tokens) {
    satz.push(t);
    if (SATZENDE.has(t)) { liste.push(satz); satz = []; }
  }
  if (satz.length) liste.push(satz);
  return liste;
}

// ---------- Zählen ----------

/** Kontext (Liste von Tokens) als Schlüssel */
export const schluessel = kontext => kontext.join(' ');

/** Die letzten n Tokens vor einer Stelle im Satz, am Satzanfang mit ▶ aufgefüllt */
export function kontextVor(verlauf, n) {
  if (n === 0) return [];
  const aufgefuellt = [...Array(n).fill(START), ...verlauf];
  return aufgefuellt.slice(aufgefuellt.length - n);
}

/**
 * Modell aus Tokens bauen: zaehlung[k] ist eine Map Kontext-Schlüssel → Map Folgewort → Anzahl, für k = 0 … MAX_N
 * (k = 0: Häufigkeit aller Wörter, für den Rückfall ganz am Ende).
 */
export function baueModell(tokens) {
  const zaehlung = Array.from({ length: MAX_N + 1 }, () => new Map());
  for (const satz of saetze(tokens)) {
    satz.forEach((wort, i) => {
      const verlauf = satz.slice(0, i);
      for (let k = 0; k <= MAX_N; k++) {
        const key = schluessel(kontextVor(verlauf, k));
        let tabelle = zaehlung[k].get(key);
        if (!tabelle) zaehlung[k].set(key, (tabelle = new Map()));
        tabelle.set(wort, (tabelle.get(wort) ?? 0) + 1);
      }
    });
  }
  return { zaehlung, anzahlTokens: tokens.length, woerter: new Set(tokens) };
}

const sortiere = eintraege => eintraege.sort((a, b) => b.anzahl - a.anzahl || a.wort.localeCompare(b.wort, 'de'));

/**
 * Verteilung des nächsten Worts nach dem Verlauf des Satzes mit Kontextlänge n. Ist der Kontext nie vorgekommen,
 * wird auf den nächstkürzeren zurückgefallen. Ergebnis: { eintraege: [{ wort, anzahl }] (häufigste zuerst), summe,
 * kontext (genutzte Tokens), n (genutzte Länge), rueckfall: [nie gesehene Kontexte] }
 */
export function verteilung(modell, verlauf, n) {
  const rueckfall = [];
  for (let k = n; k >= 0; k--) {
    const kontext = kontextVor(verlauf, k);
    const tabelle = modell.zaehlung[k].get(schluessel(kontext));
    if (tabelle?.size) {
      const eintraege = sortiere([...tabelle].map(([wort, anzahl]) => ({ wort, anzahl })));
      return { eintraege, summe: eintraege.reduce((s, e) => s + e.anzahl, 0), kontext, n: k, rueckfall };
    }
    rueckfall.push(kontext);
  }
  return { eintraege: [], summe: 0, kontext: [], n: 0, rueckfall };
}

/** Verteilung für einen eingegebenen Kontext (z. B. „hund“ oder „der alte wolf“); ▶ steht für den Satzanfang */
export function verteilungFuer(modell, kontextText, n, gross = false) {
  const woerter = kontextText.trim() === START ? [] : tokenisiere(kontextText, gross);
  return verteilung(modell, woerter.slice(-n), n);
}

/** Kontext lesbar: führende ▶ werden zu „▶ Satzanfang“ */
export function kontextText(kontext) {
  if (!kontext.length) return '(ohne Kontext: alle Wörter)';
  const ohneStart = kontext.filter(t => t !== START);
  const start = ohneStart.length < kontext.length ? '▶ Satzanfang' : '';
  return [start, ...ohneStart].filter(Boolean).join(' ');
}

/** Statistik zu Kontextlänge n: Anzahl verschiedener Kontexte und Anteil mit nur einem einzigen Folgewort */
export function kontextStatistik(modell, n) {
  const tabellen = [...modell.zaehlung[n].values()];
  const eindeutig = tabellen.filter(t => t.size === 1).length;
  return { anzahl: tabellen.length, eindeutig, anteilEindeutig: tabellen.length ? eindeutig / tabellen.length : 0 };
}

// ---------- Brüche ----------

const ggT = (a, b) => (b ? ggT(b, a % b) : a);
export function kuerze(zaehler, nenner) {
  const g = ggT(zaehler, nenner) || 1;
  return [zaehler / g, nenner / g];
}
/** „1/3 ≈ 33 %“ (bzw. „3/4 = 75 %“, „1 = 100 %“) */
export function bruchText(zaehler, nenner) {
  const [a, b] = kuerze(zaehler, nenner);
  const prozent = (a / b) * 100;
  const gerundet = Math.round(prozent * 10) / 10;
  const p = `${String(gerundet).replace('.', ',')} %`;
  return `${b === 1 ? a : `${a}/${b}`} ${gerundet === prozent ? '=' : '≈'} ${p}`;
}

/** Eingetippten Bruch lesen: „1/3“, „0,25“, „25 %“, „1“ */
export function leseBruch(text) {
  const s = String(text).trim().replace(/\s/g, '').replace(',', '.');
  let m;
  if ((m = s.match(/^(\d+)\/(\d+)$/))) return +m[2] ? +m[1] / +m[2] : NaN;
  if ((m = s.match(/^(\d*\.?\d+)%$/))) return +m[1] / 100;
  if (/^\d*\.?\d+$/.test(s)) return +s;
  return NaN;
}

// ---------- Zufall ----------

/** Zufallszahlen zwischen 0 und 1; mit Startwert immer dieselbe Folge (mulberry32), ohne Startwert Math.random */
export function zufall(startwert) {
  if (startwert === undefined || startwert === null || startwert === '') return Math.random;
  let a = typeof startwert === 'number' ? startwert >>> 0 : [...String(startwert)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 2166136261);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Temperatur: neues Gewicht = Anzahl^(1/T), danach normiert. T = 0: nur das wahrscheinlichste Wort (bei Gleichstand
 * das erste der sortierten Liste). Ergebnis: [{ wort, anzahl, p }] in derselben Reihenfolge.
 */
export function mitTemperatur(eintraege, T = 1) {
  if (!eintraege.length) return [];
  if (T <= 0) {
    const max = Math.max(...eintraege.map(e => e.anzahl));
    const erster = eintraege.findIndex(e => e.anzahl === max);
    return eintraege.map((e, i) => ({ ...e, p: i === erster ? 1 : 0 }));
  }
  const gewichte = eintraege.map(e => e.anzahl ** (1 / T));
  const summe = gewichte.reduce((s, g) => s + g, 0);
  return eintraege.map((e, i) => ({ ...e, p: gewichte[i] / summe }));
}

/** Wort zur Zufallszahl r: der Abschnitt des Zahlenstrahls [0; 1), in den r fällt */
export function ziehe(verteilt, r) {
  let summe = 0;
  for (const e of verteilt) {
    summe += e.p;
    if (r < summe) return e;
  }
  return verteilt.filter(e => e.p > 0).at(-1);
}

/**
 * Text erzeugen: anzahl Tokens mit Kontextlänge n und Temperatur T. Jeder Schritt: { wort, verteilt, r, kontext,
 * n (genutzt), rueckfall }. Nach . ! ? beginnt ein neuer Satz.
 */
export function erzeuge(modell, { n = 1, anzahl = 30, T = 1, rand = Math.random } = {}) {
  const schritte = [];
  let verlauf = [];
  while (schritte.length < anzahl) {
    const v = verteilung(modell, verlauf, n);
    if (!v.eintraege.length) break;
    const verteilt = mitTemperatur(v.eintraege, T);
    const r = rand();
    const { wort } = ziehe(verteilt, r);
    schritte.push({ wort, verteilt, r, kontext: v.kontext, n: v.n, rueckfall: v.rueckfall });
    verlauf = SATZENDE.has(wort) ? [] : [...verlauf, wort];
  }
  return schritte;
}

/** Tokens als lesbarer Text: Leerzeichen zwischen Wörtern, keins vor Satzzeichen */
export function alsText(tokens) {
  return tokens.reduce((s, t, i) => (i === 0 ? t : /^[.,!?;:]$/.test(t) ? s + t : `${s} ${t}`), '');
}

// ---------- Kopiert? ----------

/**
 * Welche Stellen des erzeugten Texts stehen wörtlich im Original? Zählt alle Folgen aus laenge Tokens.
 * Ergebnis: { anteil (Anteil der Folgen, die im Original vorkommen), folgen, kopiert: Set der Indizes markierter Tokens }
 */
export function kopiert(original, erzeugt, laenge = 5) {
  const im = new Set();
  for (let i = 0; i + laenge <= original.length; i++) im.add(original.slice(i, i + laenge).join(' '));
  const markiert = new Set();
  let treffer = 0, folgen = 0;
  for (let i = 0; i + laenge <= erzeugt.length; i++) {
    folgen++;
    if (im.has(erzeugt.slice(i, i + laenge).join(' '))) {
      treffer++;
      for (let j = i; j < i + laenge; j++) markiert.add(j);
    }
  }
  return { anteil: folgen ? treffer / folgen : 0, folgen, treffer, kopiert: markiert };
}

// ---------- Testen ----------

/** Trennstelle: das erste Satzende ab dem Anteil anteil der Tokens (so beginnt der Testtext mit einem Satz) */
export function trennstelle(tokens, anteil) {
  let i = Math.min(tokens.length - 1, Math.max(0, Math.round(tokens.length * anteil)));
  while (i < tokens.length && !SATZENDE.has(tokens[i - 1])) i++;
  return i;
}

/**
 * Vorhersage testen: Modell aus dem Trainingstext, im Testtext an jeder Stelle das wahrscheinlichste Wort vorhersagen
 * (mit Rückfall) und mit dem echten Wort vergleichen. unbekannt: Kontext der vollen Länge n kam im Training nie vor.
 */
export function teste(tokens, anteil, n) {
  const grenze = trennstelle(tokens, anteil);
  const modell = baueModell(tokens.slice(0, grenze));
  const test = tokens.slice(grenze);
  const stellen = [];
  for (const satz of saetze(test)) {
    satz.forEach((wort, i) => {
      const v = verteilung(modell, satz.slice(0, i), n);
      const vorhersage = v.eintraege[0]?.wort ?? null;
      stellen.push({ wort, vorhersage, treffer: vorhersage === wort, unbekannt: v.n < n, verteilung: v });
    });
  }
  const treffer = stellen.filter(s => s.treffer).length;
  const unbekannt = stellen.filter(s => s.unbekannt).length;
  return {
    grenze, anzahlTraining: grenze, anzahlTest: test.length, stellen,
    trefferquote: stellen.length ? treffer / stellen.length : 0, anteilUnbekannt: stellen.length ? unbekannt / stellen.length : 0,
  };
}

// ---------- Baumdiagramm (Lektion 1) ----------

/** Baum der möglichen Sätze ab ▶ mit Kontextlänge 1: { wort, zaehler, nenner, kinder } (bis Satzende) */
export function baum(modell, verlauf = [], tiefe = 0) {
  const v = verteilung(modell, verlauf, 1);
  if (tiefe > 8 || v.n < 1) return [];
  return v.eintraege.map(e => ({
    wort: e.wort, zaehler: e.anzahl, nenner: v.summe,
    kinder: SATZENDE.has(e.wort) ? [] : baum(modell, [...verlauf, e.wort], tiefe + 1),
  }));
}
