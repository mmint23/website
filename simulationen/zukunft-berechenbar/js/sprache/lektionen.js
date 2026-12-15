// ------------------------------------------------------------------
// Reiter „Sprachmodell“: Wie sagt eine KI das nächste Wort voraus? Lektionen 1–5 und Abschlussaufgabe.
// ------------------------------------------------------------------
import {
  tokenisiere, baueModell, verteilung, verteilungFuer, kontextText, kontextStatistik, kuerze, leseBruch,
  zufall, mitTemperatur, ziehe, erzeuge, kopiert, teste, baum, START,
} from './modell.js';
import { MINI_TEXT, TEXTE } from './texte-maerchen.js';
import {
  html, sz, aktuell, setzeText, beiTextwechsel, textWahl, startwertFeld, startwert, verteilungHtml, schrittHtml, wortKette,
} from './bausteine.js';

export const SPRACH_LEKTIONEN = [
  ['1', 'Lektion 1: Von Hand'], ['2', 'Lektion 2: Eigener Text'], ['3', 'Lektion 3: Mehr Kontext'],
  ['4', 'Lektion 4: Vorhersage testen'], ['5', 'Lektion 5: Würfeln oder nicht?'], ['abschluss', 'Abschlussaufgabe'],
];

const prozent = p => `${String(Math.round(p * 1000) / 10).replace('.', ',')} %`;
const $$ = (wurzel, s) => wurzel.querySelector(s);

export function baueSprachLektion(seite, nr) {
  const bauer = { 1: lektion1, 2: lektion2, 3: lektion3, 4: lektion4, 5: lektion5, abschluss };
  return bauer[nr](seite);
}

// ================= Lektion 1: Von Hand =================
function lektion1(seite) {
  const tokens = tokenisiere(MINI_TEXT);
  const modell = baueModell(tokens);
  const wurzel = { wort: START, kinder: baum(modell) };
  seite.innerHTML = `
    <h2 class="seiten-titel">Von Hand: Welches Wort kommt als Nächstes?</h2>
    <div class="karte text-block">
      <p>Ein Sprachmodell lernt aus Texten, welches Wort wie oft auf ein anderes folgt. Hier ist ein sehr kleiner Text:</p>
      <p class="mini-text">${html(MINI_TEXT)}</p>
      <p class="klein">Für das Modell wird alles kleingeschrieben, und jeder Satz beginnt mit einem unsichtbaren Zeichen
        <strong>▶ Satzanfang</strong>. Auch der Punkt zählt als „Wort“.</p>
    </div>
    <div class="karte">
      <h3>Aufgabe 1: Welche Wörter folgen auf „Hund“ – und wie wahrscheinlich?</h3>
      <p>Trage die Folgewörter und ihre Wahrscheinlichkeiten als Bruch ein, z. B. <em>1/2</em>. Dann prüfen.</p>
      <table class="eingabe-tabelle"><thead><tr><th>Folgewort</th><th>P(Wort | hund)</th><th></th></tr></thead><tbody>
        ${[0, 1, 2, 3].map(i => `<tr><td><input class="e-wort" data-i="${i}" autocomplete="off" autocapitalize="none" spellcheck="false" /></td>
          <td><input class="e-p" data-i="${i}" inputmode="text" placeholder="z. B. 1/2" /></td><td class="e-ok" data-i="${i}"></td></tr>`).join('')}
      </tbody></table>
      <div class="zeile"><button type="button" class="knopf-haupt pruefen">Prüfen</button>
        <button type="button" class="loesung">Lösung und Baumdiagramm zeigen</button></div>
      <p class="rueckmeldung" role="status"></p>
    </div>
    <div class="karte baum-karte" hidden>
      <h3>Baumdiagramm ab ▶ Satzanfang</h3>
      <p class="klein">An den Ästen: bedingte Wahrscheinlichkeit P(Wort | vorheriges Wort). Nach dem Punkt ist der Satz zu Ende.</p>
      <div class="baum"></div>
      <div class="zeile"><button type="button" class="knopf-haupt wuerfeln">Satz würfeln</button></div>
      <div class="startwert-platz"></div>
      <div class="pfad-info"></div>
      <div class="schritt-info"></div>
    </div>`;
  const vHund = verteilung(modell, ['der', 'hund'], 1);

  $$(seite, '.pruefen').addEventListener('click', () => {
    const richtig = new Map(vHund.eintraege.map(e => [e.wort, e.anzahl / vHund.summe]));
    let treffer = 0, falsch = 0;
    const genannt = new Set();
    seite.querySelectorAll('.e-wort').forEach(inp => {
      const i = inp.dataset.i, wort = inp.value.trim().toLocaleLowerCase('de');
      const pText = $$(seite, `.e-p[data-i="${i}"]`).value;
      const ok = $$(seite, `.e-ok[data-i="${i}"]`);
      if (!wort && !pText.trim()) { ok.textContent = ''; return; }
      const pRichtig = richtig.get(wort);
      const p = leseBruch(pText);
      genannt.add(wort);
      if (pRichtig !== undefined && Math.abs(p - pRichtig) < 0.005) { ok.textContent = '✓'; ok.className = 'e-ok richtig'; treffer++; }
      else {
        ok.textContent = pRichtig === undefined ? '✗ folgt nie' : '✗ Wahrscheinlichkeit';
        ok.className = 'e-ok falsch';
        falsch++;
      }
    });
    const fehlt = [...richtig.keys()].filter(w => !genannt.has(w)).length;
    const r = $$(seite, '.rueckmeldung');
    if (treffer === richtig.size && !falsch) {
      r.textContent = '✓ Alles richtig! Hund kommt 3-mal vor – danach jeweils einmal „bellt“, „schläft“ und „frisst“.';
      r.className = 'rueckmeldung richtig';
      zeigeBaum();
    } else {
      r.textContent = `${treffer} richtig${falsch ? `, ${falsch} falsch` : ''}${fehlt ? `, ${fehlt} Folgewort${fehlt > 1 ? 'e fehlen' : ' fehlt'}` : ''}. Zähle, wie oft „Hund“ vorkommt und was danach steht.`;
      r.className = 'rueckmeldung falsch';
    }
  });
  $$(seite, '.loesung').addEventListener('click', () => {
    vHund.eintraege.forEach((e, i) => {
      $$(seite, `.e-wort[data-i="${i}"]`).value = e.wort;
      $$(seite, `.e-p[data-i="${i}"]`).value = kuerze(e.anzahl, vHund.summe).join('/');
    });
    zeigeBaum();
  });

  startwertFeld($$(seite, '.startwert-platz'));
  let pfad = [];   // Indizes der gewählten Äste
  function zeigeBaum() {
    $$(seite, '.baum-karte').hidden = false;
    $$(seite, '.baum').innerHTML = baumSvg(wurzel, pfad);
  }

  let laeuft = null;
  $$(seite, '.wuerfeln').addEventListener('click', () => {
    clearInterval(laeuft);
    const rand = zufall(startwert());
    pfad = [];
    let knoten = wurzel;
    const faktoren = [];
    const verlauf = [];
    const info = $$(seite, '.schritt-info');
    zeigeBaum();
    $$(seite, '.pfad-info').innerHTML = '';
    laeuft = setInterval(() => {
      if (!knoten.kinder.length) { clearInterval(laeuft); return; }
      const v = verteilung(modell, verlauf, 1);
      const verteilt = mitTemperatur(v.eintraege, 1);
      const r = rand();
      const gezogen = ziehe(verteilt, r);
      const index = knoten.kinder.findIndex(k => k.wort === gezogen.wort);
      knoten = knoten.kinder[index];
      pfad.push(index);
      faktoren.push([knoten.zaehler, knoten.nenner]);
      verlauf.push(knoten.wort);
      zeigeBaum();
      info.innerHTML = schrittHtml({ wort: gezogen.wort, verteilt, r, kontext: v.kontext, n: v.n, rueckfall: v.rueckfall });
      const satz = verlauf.map((w, i) => (i === 0 ? w[0].toUpperCase() + w.slice(1) : w)).join(' ').replace(' .', '.');
      const zaehler = faktoren.reduce((p, [a]) => p * a, 1), nenner = faktoren.reduce((p, [, b]) => p * b, 1);
      const [a, b] = kuerze(zaehler, nenner);
      const fertig = !knoten.kinder.length;
      $$(seite, '.pfad-info').innerHTML = `<p class="pfad">P(„${html(satz)}${fertig ? '' : ' …'}“) = ${faktoren.map(([x, y]) => {
        const [p, q] = kuerze(x, y); return q === 1 ? p : `${p}/${q}`; }).join(' · ')}${faktoren.length > 1 || fertig ? ` = <strong>${b === 1 ? a : `${a}/${b}`}</strong>` : ''}</p>
        ${fertig ? '<p class="klein">Pfadregel: Die Wahrscheinlichkeiten entlang des Pfads werden multipliziert.</p>' : ''}`;
    }, 900);
  });
  return { zeige() {} };
}

/** Baumdiagramm als SVG; pfad: Indizes der hervorgehobenen Äste */
function baumSvg(wurzel, pfad) {
  const SP = 150, ZE = 46;
  let zeile = 0;
  const knoten = [], kanten = [];
  (function lege(k, tiefe, weg, markiert) {
    let y;
    if (!k.kinder?.length) { y = zeile++ * ZE; }
    else {
      const ys = k.kinder.map((kind, i) => lege(kind, tiefe + 1, [...weg, i], markiert && pfad[weg.length] === i));
      y = (ys[0] + ys[ys.length - 1]) / 2;
      k.kinder.forEach((kind, i) => kanten.push({ x1: tiefe * SP, y1: y, x2: (tiefe + 1) * SP, y2: ys[i], kind,
        an: markiert && pfad[weg.length] === i && pfad.length > weg.length }));
    }
    knoten.push({ x: tiefe * SP, y, wort: k.wort, an: markiert && pfad.length >= weg.length });
    return y;
  })(wurzel, 0, [], true);
  const hoehe = zeile * ZE, breite = Math.max(...knoten.map(k => k.x)) + 90;
  const name = w => (w === START ? '▶ Satzanfang' : w);
  return `<svg viewBox="-70 -26 ${breite + 70} ${hoehe + 16}" class="baum-svg" role="img" aria-label="Baumdiagramm der möglichen Sätze">
    ${kanten.map(e => {
      const [a, b] = kuerze(e.kind.zaehler, e.kind.nenner);
      const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
      return `<line x1="${e.x1 + 40}" y1="${e.y1}" x2="${e.x2 - 40}" y2="${e.y2}" class="${e.an ? 'an' : ''}" />
        <text x="${mx}" y="${my - 6}" class="ast ${e.an ? 'an' : ''}" text-anchor="middle">${b === 1 ? a : `${a}/${b}`}</text>`;
    }).join('')}
    ${knoten.map(k => `<g class="knoten ${k.an ? 'an' : ''}"><rect x="${k.x - 40}" y="${k.y - 14}" width="80" height="28" rx="8" />
      <text x="${k.x}" y="${k.y + 5}" text-anchor="middle">${html(name(k.wort))}</text></g>`).join('')}
  </svg>`;
}

// ================= Lektion 2: Eigener Text =================
function lektion2(seite) {
  seite.innerHTML = `
    <h2 class="seiten-titel">Eigener Text: Das Modell zählt einen ganzen Text</h2>
    <div class="karte text-block">
      <p>Wähle einen Text oder schreibe bzw. kopiere einen eigenen in das Feld. Das Modell zählt für jedes Wort, welche
        Wörter danach kommen. Tippe ein Wort im Text an, um seine Folgewörter zu sehen.</p>
      <p class="leitfrage">Leitfrage: Klingen die erzeugten Sätze sinnvoll? Woran liegt es?</p>
    </div>
    <div class="arbeitsflaeche">
      <div class="karte">
        <div class="text-platz"></div>
        <textarea class="eigen" rows="6" spellcheck="false"></textarea>
        <p class="statistik klein"></p>
        <div class="text-anzeige" aria-label="Text, Wörter antippbar"></div>
      </div>
      <aside class="karte steuerung">
        <label class="feld">Wort nachschlagen <input class="nachschlagen" type="text" autocomplete="off" autocapitalize="none" placeholder="z. B. wolf" /></label>
        <div class="folge-box"></div>
      </aside>
    </div>
    <div class="karte">
      <h3>Text erzeugen (Kontextlänge 1: nur das letzte Wort zählt)</h3>
      <div class="zeile"><button type="button" class="knopf-haupt erzeugen">Text erzeugen (30 Wörter)</button></div>
      <div class="startwert-platz"></div>
      <p class="erzeugt"></p>
      <p class="klein">Tippe ein erzeugtes Wort an: Aus welcher Verteilung wurde es gezogen?</p>
      <div class="schritt-info"></div>
    </div>`;
  textWahl($$(seite, '.text-platz'));
  startwertFeld($$(seite, '.startwert-platz'));
  const ta = $$(seite, '.eigen');
  let zuletzt = '';

  function zeigeText() {
    const { tokens, modell } = aktuell();
    if (ta.value !== (sz.textKey === 'eigen' ? sz.eigenerText : TEXTE[sz.textKey].text)) ta.value = sz.textKey === 'eigen' ? sz.eigenerText : TEXTE[sz.textKey].text;
    const woerter = tokens.filter(t => /\p{L}|\p{N}/u.test(t));
    $$(seite, '.statistik').textContent = `${tokens.length} Tokens (Wörter und Satzzeichen) · ${new Set(woerter).size} verschiedene Wörter`;
    $$(seite, '.text-anzeige').innerHTML = tokens.map((t, i) => `${/^[.,!?;:]$/.test(t) || i === 0 ? '' : ' '}<span class="tok" data-w="${html(t)}">${html(t)}</span>`).join('');
    zeigeFolge(zuletzt && modell.woerter.has(zuletzt) ? zuletzt : modell.woerter.has('wolf') ? 'wolf' : tokens[0] ?? '');
  }
  function zeigeFolge(wort) {
    zuletzt = wort;
    const v = verteilungFuer(aktuell().modell, wort, 1, sz.gross);
    $$(seite, '.folge-box').innerHTML = verteilungHtml(v);
    $$(seite, '.nachschlagen').value = wort;
    seite.querySelectorAll('.tok.an').forEach(t => t.classList.remove('an'));
    seite.querySelectorAll(`.tok[data-w="${CSS.escape(wort)}"]`).forEach(t => t.classList.add('an'));
  }
  $$(seite, '.text-anzeige').addEventListener('click', e => { const t = e.target.closest('.tok'); if (t) zeigeFolge(t.dataset.w); });
  $$(seite, '.nachschlagen').addEventListener('change', e => zeigeFolge(e.target.value.trim()));
  ta.addEventListener('input', () => { setzeText('eigen', ta.value); });
  beiTextwechsel(() => { if (seite.isConnected) zeigeText(); });

  let schritte = [], laeuft = null;
  $$(seite, '.erzeugen').addEventListener('click', () => {
    clearInterval(laeuft);
    schritte = erzeuge(aktuell().modell, { n: 1, anzahl: 30, rand: zufall(startwert()) });
    let bis = 0;
    const ziel = $$(seite, '.erzeugt');
    $$(seite, '.schritt-info').innerHTML = '';
    laeuft = setInterval(() => {
      bis++;
      ziel.innerHTML = wortKette(schritte, { bis });
      if (bis >= schritte.length) clearInterval(laeuft);
    }, 180);
  });
  $$(seite, '.erzeugt').addEventListener('click', e => {
    const b = e.target.closest('.wort-knopf');
    if (!b) return;
    seite.querySelectorAll('.erzeugt .aktiv').forEach(x => x.classList.remove('aktiv'));
    b.classList.add('aktiv');
    $$(seite, '.schritt-info').innerHTML = schrittHtml(schritte[+b.dataset.i]);
  });
  zeigeText();
  return { zeige: zeigeText };
}

// ================= Lektion 3: Mehr Kontext =================
function lektion3(seite) {
  seite.innerHTML = `
    <h2 class="seiten-titel">Mehr Kontext: Das Modell schaut weiter zurück</h2>
    <div class="karte text-block">
      <p>Bisher hat das Modell nur das letzte Wort beachtet. Mit Kontextlänge 2 oder 3 zählt es, was nach den letzten
        zwei oder drei Wörtern kommt. Was passiert mit den erzeugten Texten?</p>
    </div>
    <div class="arbeitsflaeche">
      <div class="karte">
        <div class="text-platz"></div>
        <label class="feld">Kontextlänge n = <output class="n-aus">1</output>
          <input class="n" type="range" min="1" max="3" step="1" value="1" /></label>
        <div class="kennzahlen"></div>
        <h3>Text erzeugen</h3>
        <div class="zeile"><button type="button" class="knopf-haupt erzeugen">Text erzeugen (60 Wörter)</button></div>
        <div class="startwert-platz"></div>
        <p class="erzeugt"></p>
        <p class="kopiert-info"></p>
        <div class="schritt-info"></div>
      </div>
      <aside class="karte steuerung">
        <label class="feld">Kontext nachschlagen <input class="nachschlagen" type="text" autocomplete="off" autocapitalize="none" value="der alte wolf" /></label>
        <p class="klein">Die letzten n Wörter zählen. Gab es den Kontext im Text nie, fällt das Modell auf einen kürzeren zurück.</p>
        <div class="folge-box"></div>
      </aside>
    </div>
    <div class="karte infokasten">
      <h3>Warum zählen echte KI-Modelle nicht einfach?</h3>
      <p>Bei 1000 verschiedenen Wörtern gibt es schon 1000 · 1000 = 1 000 000 mögliche Wortpaare, bei drei Wörtern
        Kontext sogar eine Milliarde Kombinationen. Die allermeisten davon kommen in keinem Text je vor – das Modell
        hätte dafür keine Zahlen. Deshalb zählen echte KI-Modelle nicht, sondern lernen die Wahrscheinlichkeiten mit
        einem <strong>neuronalen Netz</strong>. Das kann auch für nie gesehene Kontexte sinnvolle Wahrscheinlichkeiten
        angeben. Das Prinzip bleibt aber: Wahrscheinlichkeit des nächsten Worts bestimmen, dann würfeln.</p>
    </div>`;
  textWahl($$(seite, '.text-platz'));
  startwertFeld($$(seite, '.startwert-platz'));
  const nEl = $$(seite, '.n');
  const n = () => Number(nEl.value);
  let schritte = [];

  function kennzahlen() {
    const { modell } = aktuell();
    $$(seite, '.n-aus').textContent = n();
    $$(seite, '.kennzahlen').innerHTML = `<table class="kennzahl-tabelle"><thead><tr><th></th>${[1, 2, 3].map(k => `<th class="${k === n() ? 'an' : ''}">n = ${k}</th>`).join('')}</tr></thead><tbody>
      <tr><td>verschiedene Kontexte im Text</td>${[1, 2, 3].map(k => `<td class="${k === n() ? 'an' : ''}">${kontextStatistik(modell, k).anzahl}</td>`).join('')}</tr>
      <tr><td>davon mit nur <strong>einem einzigen</strong> Folgewort</td>${[1, 2, 3].map(k => `<td class="${k === n() ? 'an' : ''}">${prozent(kontextStatistik(modell, k).anteilEindeutig)}</td>`).join('')}</tr>
    </tbody></table>`;
    nachschlagen();
  }
  function nachschlagen() {
    $$(seite, '.folge-box').innerHTML = verteilungHtml(verteilungFuer(aktuell().modell, $$(seite, '.nachschlagen').value, n(), sz.gross));
  }
  nEl.addEventListener('input', () => { kennzahlen(); $$(seite, '.erzeugt').innerHTML = ''; $$(seite, '.kopiert-info').innerHTML = ''; });
  $$(seite, '.nachschlagen').addEventListener('input', nachschlagen);
  $$(seite, '.erzeugen').addEventListener('click', () => {
    const { tokens, modell } = aktuell();
    schritte = erzeuge(modell, { n: n(), anzahl: 60, rand: zufall(startwert()) });
    const k = kopiert(tokens, schritte.map(s => s.wort), 5);
    $$(seite, '.erzeugt').innerHTML = wortKette(schritte, { markiert: k.kopiert });
    $$(seite, '.kopiert-info').innerHTML = `<span class="markierung">Gelb</span>: wörtlich aus dem Originaltext kopiert. ${k.treffer} von ${k.folgen}
      Folgen aus 5 Wörtern stehen genau so im Original – <strong>${prozent(k.anteil)}</strong> „kopiert“.`;
    $$(seite, '.schritt-info').innerHTML = '';
  });
  $$(seite, '.erzeugt').addEventListener('click', e => {
    const b = e.target.closest('.wort-knopf');
    if (b) $$(seite, '.schritt-info').innerHTML = schrittHtml(schritte[+b.dataset.i]);
  });
  beiTextwechsel(() => { kennzahlen(); $$(seite, '.erzeugt').innerHTML = ''; $$(seite, '.kopiert-info').innerHTML = ''; });
  kennzahlen();
  return { zeige: kennzahlen };
}

// ================= Lektion 4: Vorhersage testen =================
function lektion4(seite) {
  seite.innerHTML = `
    <h2 class="seiten-titel">Vorhersage testen: Wie oft liegt das Modell richtig?</h2>
    <div class="karte text-block">
      <p>Das Modell zählt nur im <strong>Trainingstext</strong> (vorderer Teil). Im <strong>Testtext</strong> (hinterer
        Teil) sagt es an jeder Stelle das <strong>wahrscheinlichste</strong> nächste Wort voraus – und wir vergleichen
        mit dem Wort, das wirklich dasteht.</p>
      <p class="klein">Das ist dasselbe Prinzip wie beim Testen einer Regressionsgerade mit Datenpunkten, die beim
        Anpassen der Geraden versteckt waren: Ein Modell ist nur so gut wie seine Vorhersagen für Daten, die es nicht kannte.</p>
    </div>
    <div class="arbeitsflaeche">
      <div class="karte">
        <div class="text-platz"></div>
        <label class="feld">Aufteilung: <output class="anteil-aus"></output>
          <input class="anteil" type="range" min="0.5" max="0.95" step="0.05" value="0.8" /></label>
        <p class="aufteilung klein"></p>
        <div class="balken-diagramm"></div>
      </div>
      <aside class="karte steuerung">
        <h3>Beispiel aus dem Testtext</h3>
        <div class="segmented n-wahl" role="group" aria-label="Kontextlänge">
          <button type="button" data-n="1" class="active">n = 1</button><button type="button" data-n="2">n = 2</button><button type="button" data-n="3">n = 3</button></div>
        <p class="klein"><span class="treffer-farbe">grün</span> = richtig vorhergesagt, <span class="fehler-farbe">rot</span> = falsch. Wort antippen: Was hat das Modell vorhergesagt?</p>
        <div class="vorhersage-info"></div>
      </aside>
    </div>
    <div class="karte"><p class="beispiel-text"></p></div>`;
  textWahl($$(seite, '.text-platz'), { mitMini: false });
  let nBeispiel = 1, ergebnisse = [];

  function rechne() {
    const { tokens } = aktuell();
    const anteil = Number($$(seite, '.anteil').value);
    $$(seite, '.anteil-aus').textContent = `${Math.round(anteil * 100)} % Training · ${Math.round((1 - anteil) * 100)} % Test`;
    ergebnisse = [1, 2, 3].map(n => teste(tokens, anteil, n));
    const e = ergebnisse[0];
    $$(seite, '.aufteilung').textContent = `Trainingstext: ${e.anzahlTraining} Tokens · Testtext: ${e.anzahlTest} Tokens (Grenze am nächsten Satzende)`;
    $$(seite, '.balken-diagramm').innerHTML = `<h3>Trefferquote</h3>${ergebnisse.map((r, i) => `
      <div class="balken-zeile"><span class="b-name">n = ${i + 1}</span>
        <span class="b-spur"><span class="b-wert treffer" style="width:${r.trefferquote * 100}%"></span></span>
        <span class="b-zahl">${prozent(r.trefferquote)}</span></div>
      <div class="balken-zeile klein"><span class="b-name"></span>
        <span class="b-spur"><span class="b-wert unbekannt" style="width:${r.anteilUnbekannt * 100}%"></span></span>
        <span class="b-zahl">${prozent(r.anteilUnbekannt)} Kontext unbekannt</span></div>`).join('')}
      <p class="klein">Grauer Balken: Anteil der Stellen im Testtext, deren Kontext im Trainingstext nie vorkam (dann Rückfall auf kürzeren Kontext).</p>`;
    beispiel();
  }
  function beispiel() {
    const r = ergebnisse[nBeispiel - 1];
    const ausschnitt = r.stellen.slice(0, 160);
    $$(seite, '.beispiel-text').innerHTML = `<strong>Testtext (Anfang), n = ${nBeispiel}:</strong> ` + ausschnitt.map((s, i) =>
      `${/^[.,!?;:]$/.test(s.wort) || i === 0 ? '' : ' '}<button type="button" class="wort-knopf ${s.treffer ? 'treffer' : 'fehler'}" data-i="${i}">${html(s.wort)}</button>`).join('')
      + (r.stellen.length > 160 ? ' …' : '');
    $$(seite, '.vorhersage-info').innerHTML = '';
    seite.querySelectorAll('.n-wahl button').forEach(b => b.classList.toggle('active', +b.dataset.n === nBeispiel));
  }
  $$(seite, '.beispiel-text').addEventListener('click', e => {
    const b = e.target.closest('.wort-knopf');
    if (!b) return;
    const s = ergebnisse[nBeispiel - 1].stellen[+b.dataset.i];
    $$(seite, '.vorhersage-info').innerHTML = `<p>Echtes Wort: <strong>${html(s.wort)}</strong><br>Vorhersage: <strong>${html(s.vorhersage ?? '–')}</strong> ${s.treffer ? '✓' : '✗'}</p>
      ${verteilungHtml(s.verteilung, { max: 5 })}`;
  });
  seite.querySelectorAll('.n-wahl button').forEach(b => b.addEventListener('click', () => { nBeispiel = +b.dataset.n; beispiel(); }));
  $$(seite, '.anteil').addEventListener('input', rechne);
  beiTextwechsel(() => { if (sz.textKey === 'mini') return; rechne(); });
  // Zum Testen braucht es einen langen Text
  if (sz.textKey === 'mini') setzeText('alle');
  rechne();
  return { zeige: rechne };
}

// ================= Lektion 5: Temperatur =================
function lektion5(seite) {
  seite.innerHTML = `
    <h2 class="seiten-titel">Würfeln oder nicht? Die Temperatur</h2>
    <div class="karte text-block">
      <p>Mit der <strong>Temperatur T</strong> lässt sich einstellen, wie stark das Modell würfelt. Jede Anzahl wird
        hoch 1/T genommen, danach wird wieder durch die Summe geteilt:</p>
      <p class="formel-zeile">neues Gewicht = Anzahl<sup>1/T</sup></p>
      <ul>
        <li><strong>T = 0</strong>: immer das wahrscheinlichste Wort, kein Zufall.</li>
        <li><strong>T = 1</strong>: die gezählten Wahrscheinlichkeiten, unverändert.</li>
        <li><strong>T &gt; 1</strong>: Die Verteilung wird flacher, seltene Wörter kommen öfter dran.</li>
      </ul>
      <p class="leitfrage">Erzeuge einen Text bei T = 0 und einen bei T = 2. Was fällt dir auf?</p>
    </div>
    <div class="arbeitsflaeche">
      <div class="karte">
        <div class="text-platz"></div>
        <label class="feld">Temperatur T = <output class="t-aus"></output>
          <input class="t" type="range" min="0" max="2" step="0.1" value="1" /></label>
        <div class="zeile"><button type="button" data-t="0">T = 0</button><button type="button" data-t="1">T = 1</button><button type="button" data-t="2">T = 2</button></div>
        <label class="feld">Kontextwort <input class="kontext" type="text" autocomplete="off" autocapitalize="none" value="der" /></label>
        <div class="temp-balken"></div>
      </div>
      <aside class="karte steuerung">
        <h3>Text erzeugen</h3>
        <div class="segmented n-wahl" role="group" aria-label="Kontextlänge">
          <button type="button" data-n="1" class="active">n = 1</button><button type="button" data-n="2">n = 2</button><button type="button" data-n="3">n = 3</button></div>
        <button type="button" class="knopf-haupt erzeugen">Text erzeugen (40 Wörter)</button>
        <div class="startwert-platz"></div>
        <p class="erzeugt"></p>
        <div class="schritt-info"></div>
      </aside>
    </div>`;
  textWahl($$(seite, '.text-platz'));
  startwertFeld($$(seite, '.startwert-platz'));
  let n = 1, schritte = [];
  const T = () => Number($$(seite, '.t').value);

  function balken() {
    $$(seite, '.t-aus').textContent = String(T()).replace('.', ',');
    const v = verteilungFuer(aktuell().modell, $$(seite, '.kontext').value, 1, sz.gross);
    const verteilt = mitTemperatur(v.eintraege, T()).slice(0, 12);
    const max = Math.max(...verteilt.map(e => e.p), 0.01);
    $$(seite, '.temp-balken').innerHTML = !verteilt.length ? '<p class="klein">Kein Folgewort gefunden.</p>' :
      `<p class="kontext-titel">Nach „<strong>${html(kontextText(v.kontext))}</strong>“:</p>` + verteilt.map(e => {
        const original = e.anzahl / v.summe;
        return `<div class="balken-zeile"><span class="b-name">${html(e.wort)}</span>
          <span class="b-spur"><span class="b-wert" style="width:${(e.p / max) * 100}%"></span><span class="b-original" style="left:${(original / max) * 100}%" title="bei T = 1"></span></span>
          <span class="b-zahl">${prozent(e.p)}</span></div>`;
      }).join('') + '<p class="klein">Senkrechter Strich: Wahrscheinlichkeit bei T = 1 (gezählt).</p>';
  }
  $$(seite, '.t').addEventListener('input', balken);
  seite.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { $$(seite, '.t').value = b.dataset.t; balken(); }));
  $$(seite, '.kontext').addEventListener('input', balken);
  seite.querySelectorAll('.n-wahl button').forEach(b => b.addEventListener('click', () => {
    n = +b.dataset.n;
    seite.querySelectorAll('.n-wahl button').forEach(x => x.classList.toggle('active', x === b));
  }));
  $$(seite, '.erzeugen').addEventListener('click', () => {
    schritte = erzeuge(aktuell().modell, { n, anzahl: 40, T: T(), rand: zufall(startwert()) });
    $$(seite, '.erzeugt').innerHTML = `<span class="klein">T = ${String(T()).replace('.', ',')}, n = ${n}:</span><br>` + wortKette(schritte);
    $$(seite, '.schritt-info').innerHTML = '';
  });
  $$(seite, '.erzeugt').addEventListener('click', e => {
    const b = e.target.closest('.wort-knopf');
    if (b) $$(seite, '.schritt-info').innerHTML = schrittHtml(schritte[+b.dataset.i]);
  });
  beiTextwechsel(balken);
  balken();
  return { zeige: balken };
}

// ================= Abschlussaufgabe =================
function abschluss(seite) {
  seite.innerHTML = `
    <h2 class="seiten-titel">Abschlussaufgabe: Ist die Zukunft berechenbar?</h2>
    <div class="karte text-block aufgaben-text">
      <p>Ihr habt ein Sprachmodell gebaut, das zählt, welche Wörter aufeinander folgen, daraus bedingte
        Wahrscheinlichkeiten P(nächstes Wort | bisheriger Text) bestimmt und dann würfelt. Echte Chatbots arbeiten im
        Kern genauso – nur mit einem neuronalen Netz statt einer Zähltabelle und mit riesigen Textmengen.</p>
      <ol>
        <li>Gebt einem echten Chatbot fünfmal denselben Satzanfang. Warum unterscheiden sich die Antworten?</li>
        <li>Ein Sprachmodell sagt das Wahrscheinlichste voraus, gemessen an Texten aus der Vergangenheit. Was bedeutet
          das für Fragen nach der Zukunft oder nach Ereignissen nach dem Trainingszeitraum?</li>
        <li>Warum kann ein Sprachmodell überzeugend klingende, aber falsche Aussagen erzeugen?</li>
      </ol>
      <p class="klein">Tipp: Denkt an die Temperatur (Lektion 5), an unbekannte Kontexte (Lektion 3 und 4) und an die
        lineare Regression: Auch eine Gerade sagt außerhalb der gemessenen Daten etwas voraus – ob es stimmt, weiß sie nicht.</p>
    </div>`;
  return { zeige() {} };
}

