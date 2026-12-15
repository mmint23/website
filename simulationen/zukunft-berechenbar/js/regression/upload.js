// ------------------------------------------------------------------
// Eigene Daten: Datei laden (ziehen, wählen, einfügen, Beispiel), Spalten wählen, Zeilen filtern, Gerade anpassen.
// - CSV/TSV/TXT (Trennzeichen und Kopfzeile automatisch, Umlaute auch bei Excel-CSV), Excel und LibreOffice
//   (.xlsx, .xls, .ods; die Bibliothek SheetJS wird erst dann geladen)
// - Zahlen in deutschem oder englischem Format, Datumsspalten als Dezimaljahr, leere Zellen werden übersprungen
// - Filter (z. B. nur ein Land oder nur ein Jahr) – wichtig für Daten von Our World in Data
// - Punkte antippen: Name und Werte; Vorhersage ŷ für ein beliebiges x
// Die zuletzt geladene Datei bleibt im Browser gespeichert (nur auf diesem Gerät).
// ------------------------------------------------------------------
import { Diagramm } from './diagramm.js';
import { regler, schalter } from './regler.js';
import { regression, loss, korrelation, bereich, zahl, anzahl, gleichung, leseEingabe } from './statistik.js';
import { zerlegeCsv, rateTrennzeichen, hatKopfzeile, baueTabelle, filtere, punkteAus, werteListe, dekodiere } from './tabelle.js';
import { mitFormeln } from './mathe.js';
import { BEISPIELE } from './texte.js';

const SHEETJS = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs';
const SPEICHER = 'zukunft-berechenbar:eigene-daten';
const NAMEN_SPALTE = /^(entity|country|land|staat|name|location|region|ort|stadt|city|bezeichnung)$/i;
const TYP = { zahl: 'Zahl', datum: 'Datum', text: 'Text' };
const html = s => String(s).replace(/[<&"]/g, z => ({ '<': '&lt;', '&': '&amp;', '"': '&quot;' }[z]));

export function baueUpload(seite) {
  seite.innerHTML = `
    <h2 class="seiten-titel">Eigene Daten</h2>
    <div class="karte laden" tabindex="-1">
      <div class="ablage">
        <p><strong>Datei hierher ziehen</strong> oder <label class="knopf-haupt datei-knopf">Datei wählen
          <input type="file" accept=".csv,.tsv,.txt,.xlsx,.xls,.ods,text/csv" hidden /></label></p>
        <p class="klein">CSV-, Text-, Excel- und LibreOffice-Dateien. Die Daten bleiben auf diesem Gerät.</p>
        <div class="beispiele"><span class="klein">Beispiele:</span></div>
        <details class="einfuegen"><summary>Daten aus einer Tabelle einfügen (kopieren und einfügen)</summary>
          <textarea rows="6" placeholder="Zellen in Excel, LibreOffice oder Numbers markieren, kopieren und hier einfügen – mit Spaltennamen in der ersten Zeile."></textarea>
          <button type="button" class="uebernehmen">Übernehmen</button>
        </details>
      </div>
      <p class="meldung" role="status" hidden></p>
      <div class="datei-info" hidden>
        <div class="datei-kopf"><strong class="datei-name"></strong><span class="datei-zahlen klein"></span>
          <button type="button" class="leeren" title="Daten entfernen">Andere Datei</button></div>
        <div class="optionen">
          <label class="feld blatt-feld" hidden>Tabellenblatt <select class="blatt"></select></label>
          <label class="feld trenn-feld">Trennzeichen <select class="trenn">
            <option value="auto">automatisch</option><option value=";">Semikolon ;</option><option value=",">Komma ,</option>
            <option value="&#9;">Tabulator</option></select></label>
          <label class="haken"><input type="checkbox" class="kopf" /> Erste Zeile enthält die Spaltennamen</label>
        </div>
      </div>
    </div>

    <div class="karte spalten-wahl" hidden>
      <div class="achsen">
        <label class="feld">x-Achse <select class="x-spalte"></select></label>
        <button type="button" class="tauschen" title="x und y tauschen" aria-label="x und y tauschen">⇄</button>
        <label class="feld">y-Achse <select class="y-spalte"></select></label>
        <label class="feld">Punkte benennen mit <select class="name-spalte"></select></label>
      </div>
      <div class="tipp" hidden></div>
      <div class="filter-liste"></div>
      <button type="button" class="filter-dazu">+ Zeilen filtern</button>
      <details class="uebersicht"><summary>Spalten und erste Zeilen ansehen</summary><div class="uebersicht-inhalt"></div></details>
    </div>

    <div class="arbeitsflaeche auswertung" hidden>
      <div class="karte">
        <div class="diagramm-platz"></div>
        <p class="punkte-info klein"></p>
        <div class="werte"></div>
      </div>
      <aside class="karte steuerung">
        <div class="regler-platz"></div>
        <p class="klein">Der obere Regler dreht die Gerade um die Mitte des Diagramms. Genaue Werte kannst du in die Felder tippen.</p>
        <div class="schalter-platz"></div>
        <button type="button" class="uebernehmen-optimal" hidden>Optimale Gerade übernehmen</button>
        <div class="vorhersage">
          <h3>Vorhersage mit deiner Gerade</h3>
          <label class="feld"><span class="vorhersage-x">x</span> <input class="vx" type="text" inputmode="decimal" placeholder="z. B. 200" /></label>
          <p class="vy"></p>
        </div>
      </aside>
    </div>`;

  const $ = s => seite.querySelector(s);
  const z = {
    name: '', quelle: null,      // quelle: { art: 'text', text } oder { art: 'mappe', blaetter: { name: zeilen } }
    blatt: '', trenn: 'auto', kopf: null, tabelle: null,
    x: -1, y: -1, nameSp: -1, filter: [], mitNull: false, an: { gerade: true, residuen: false, loss: false, optimal: false },
    m: 0, mitteY: 0, mitteX: 0, punkte: [],
  };

  // ---------- Laden ----------
  const meldung = (text, art = 'fehler') => {
    const m = $('.meldung');
    m.hidden = !text;
    m.textContent = text;
    m.className = `meldung ${art}`;
  };
  const dateiFeld = $('input[type=file]');
  dateiFeld.addEventListener('change', () => { if (dateiFeld.files[0]) ladeDatei(dateiFeld.files[0]); dateiFeld.value = ''; });
  const ablage = $('.laden');
  ['dragenter', 'dragover'].forEach(t => ablage.addEventListener(t, e => { e.preventDefault(); ablage.classList.add('drueber'); }));
  ['dragleave', 'drop'].forEach(t => ablage.addEventListener(t, () => ablage.classList.remove('drueber')));
  ablage.addEventListener('drop', e => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) ladeDatei(f);
  });
  // irgendwo auf der Seite abgelegt: auch laden (statt die Datei im Browser zu öffnen)
  seite.addEventListener('dragover', e => e.preventDefault());
  seite.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files[0]) ladeDatei(e.dataTransfer.files[0]); });
  $('.uebernehmen').addEventListener('click', () => {
    const text = $('.einfuegen textarea').value;
    if (!text.trim()) return;
    setzeQuelle('Eingefügte Daten', { art: 'text', text });
  });
  BEISPIELE.forEach((b, i) => {
    const k = document.createElement('button');
    k.type = 'button';
    k.className = 'chip';
    k.textContent = b.name;
    k.addEventListener('click', () => ladeBeispiel(i));
    $('.beispiele').appendChild(k);
  });
  $('.leeren').addEventListener('click', () => {
    z.quelle = null; z.tabelle = null;
    try { localStorage.removeItem(SPEICHER); } catch { /* kein Speicher */ }
    zeigeBereiche();
    meldung('');
  });

  async function ladeDatei(datei) {
    meldung(`„${datei.name}“ wird gelesen …`, 'info');
    try {
      const endung = datei.name.split('.').pop().toLowerCase();
      const bytes = new Uint8Array(await datei.arrayBuffer());
      if (['xlsx', 'xls', 'ods', 'xlsm'].includes(endung)) {
        const XLSX = await import(SHEETJS).catch(() => { throw new Error('Für Excel- und LibreOffice-Dateien wird eine Internetverbindung gebraucht. Alternativ: in der Tabellenkalkulation „Speichern unter … CSV“.'); });
        const mappe = XLSX.read(bytes, { type: 'array', cellDates: true });
        const blaetter = {};
        for (const name of mappe.SheetNames) {
          blaetter[name] = XLSX.utils.sheet_to_json(mappe.Sheets[name], { header: 1, raw: true, defval: '' })
            .map(zeile => zeile.map(zelle => (zelle instanceof Date ? zelle.toISOString().slice(0, 10) : zelle)))
            .filter(zeile => zeile.some(zelle => String(zelle).trim() !== ''));
        }
        setzeQuelle(datei.name, { art: 'mappe', blaetter });
      } else {
        setzeQuelle(datei.name, { art: 'text', text: dekodiere(bytes) });
      }
    } catch (err) {
      meldung(`Die Datei konnte nicht gelesen werden. ${err.message ?? ''}`);
    }
  }

  async function ladeBeispiel(i) {
    const b = BEISPIELE[i];
    try {
      const antwort = await fetch(b.datei);
      if (!antwort.ok) throw new Error(antwort.statusText);
      setzeQuelle(b.datei.split('/').pop(), { art: 'text', text: await antwort.text() }, b);
    } catch (err) {
      meldung(`Das Beispiel konnte nicht geladen werden (${err.message}).`);
    }
  }

  /** Neue Daten: Tabelle bauen, sinnvolle Spalten vorschlagen. vorschlag: { x, y, filter, name_spalte } (Beispiele) */
  function setzeQuelle(name, quelle, vorschlag = null) {
    z.name = name;
    z.quelle = quelle;
    z.blatt = quelle.art === 'mappe' ? Object.keys(quelle.blaetter).find(b => quelle.blaetter[b].length > 1) ?? Object.keys(quelle.blaetter)[0] : '';
    z.trenn = 'auto';
    z.kopf = null;
    z.filter = [];
    if (!baue()) return;
    waehleSpalten(vorschlag);
    speichere();
  }

  /** Tabelle aus der Quelle (neu) bauen; false bei Fehlern */
  function baue() {
    let zeilen;
    if (z.quelle.art === 'mappe') zeilen = z.quelle.blaetter[z.blatt] ?? [];
    else zeilen = zerlegeCsv(z.quelle.text, z.trenn === 'auto' ? rateTrennzeichen(z.quelle.text) : z.trenn);
    if (z.kopf === null) z.kopf = hatKopfzeile(zeilen);
    if (zeilen.length < 2) {
      meldung('In den Daten wurden weniger als zwei Zeilen gefunden.');
      z.tabelle = null;
      zeigeBereiche();
      return false;
    }
    z.tabelle = baueTabelle(zeilen, z.kopf);
    const zahlSpalten = z.tabelle.spalten.filter(s => s.typ !== 'text');
    if (zahlSpalten.length < 2) {
      meldung(`Es wurden weniger als zwei Spalten mit Zahlen gefunden${z.quelle.art === 'text' ? ' – stimmt das Trennzeichen?' : '.'}`);
    } else meldung('');
    zeigeBereiche();
    return true;
  }

  function waehleSpalten(vorschlag) {
    const sp = z.tabelle.spalten;
    const finde = name => sp.findIndex(s => s.name.trim() === String(name).trim());
    const zahlIdx = sp.map((s, i) => (s.typ !== 'text' ? i : -1)).filter(i => i >= 0);
    z.x = vorschlag?.x ? finde(vorschlag.x) : -1;
    z.y = vorschlag?.y ? finde(vorschlag.y) : -1;
    // Sonst: Jahr/Zeit/Datum gern auf die x-Achse, die nächste Zahlenspalte auf die y-Achse
    if (z.x < 0) z.x = zahlIdx.find(i => /jahr|year|zeit|time|date|datum|tag|day/i.test(sp[i].name) && sp[i].verschiedene > 2) ?? zahlIdx[0] ?? -1;
    if (z.y < 0 || z.y === z.x) z.y = zahlIdx.find(i => i !== z.x && !/^(code|id)$/i.test(sp[i].name)) ?? -1;
    z.nameSp = vorschlag?.name_spalte ? finde(vorschlag.name_spalte) : sp.findIndex(s => s.typ === 'text' && NAMEN_SPALTE.test(s.name.trim()));
    if (vorschlag?.filter) {
      const f = finde(vorschlag.filter.spalte);
      if (f >= 0) z.filter = [{ spalte: f, werte: new Set([vorschlag.filter.wert]) }];
    }
    z.m = 0; z.mitteY = NaN;   // neue Startgerade (waagrecht durch die Bildmitte)
    zeigeAuswahl();
    zeigeFilter();
    aktualisiere();
  }

  // ---------- Optionen ----------
  $('.blatt').addEventListener('change', e => { z.blatt = e.target.value; z.kopf = null; z.filter = []; if (baue()) waehleSpalten(); });
  $('.trenn').addEventListener('change', e => { z.trenn = e.target.value; if (baue()) waehleSpalten(); });
  $('.kopf').addEventListener('change', e => { z.kopf = e.target.checked; z.filter = []; if (baue()) waehleSpalten(); });
  $('.x-spalte').addEventListener('change', e => { z.x = +e.target.value; z.m = 0; z.mitteY = NaN; aktualisiere(); });
  $('.y-spalte').addEventListener('change', e => { z.y = +e.target.value; z.m = 0; z.mitteY = NaN; aktualisiere(); });
  $('.name-spalte').addEventListener('change', e => { z.nameSp = +e.target.value; aktualisiere(); });
  $('.tauschen').addEventListener('click', () => { [z.x, z.y] = [z.y, z.x]; z.m = 0; z.mitteY = NaN; zeigeAuswahl(); aktualisiere(); });

  function zeigeBereiche() {
    const da = !!z.tabelle;
    $('.datei-info').hidden = !da;
    $('.spalten-wahl').hidden = !da;
    $('.auswertung').hidden = !da;
    $('.ablage').classList.toggle('klein-ablage', da);
    if (!da) return;
    const t = z.tabelle;
    $('.datei-name').textContent = z.name;
    $('.datei-zahlen').textContent = `${anzahl(t.anzahlZeilen)} Zeilen · ${t.spalten.length} Spalten`;
    $('.blatt-feld').hidden = z.quelle.art !== 'mappe' || Object.keys(z.quelle.blaetter).length < 2;
    if (z.quelle.art === 'mappe') {
      $('.blatt').innerHTML = Object.keys(z.quelle.blaetter).map(b => `<option ${b === z.blatt ? 'selected' : ''}>${html(b)}</option>`).join('');
    }
    $('.trenn-feld').hidden = z.quelle.art !== 'text';
    $('.trenn').value = z.trenn;
    $('.kopf').checked = !!z.kopf;
    zeigeUebersicht();
  }

  function zeigeAuswahl() {
    const sp = z.tabelle.spalten;
    const beschreibung = s => (s.typ === 'text' ? `${s.name}` : `${s.name} (${zahl(s.min, 4)} bis ${zahl(s.max, 4)})`);
    const optionen = (nurZahl, gewaehlt, leer) => (leer ? `<option value="-1">– keine –</option>` : '') + sp.map((s, i) =>
      (nurZahl ? s.typ !== 'text' : s.typ === 'text') ? `<option value="${i}" ${i === gewaehlt ? 'selected' : ''}>${html(beschreibung(s))}${s.typ === 'datum' ? ' · Datum' : ''}</option>` : '').join('');
    $('.x-spalte').innerHTML = optionen(true, z.x);
    $('.y-spalte').innerHTML = optionen(true, z.y);
    $('.name-spalte').innerHTML = optionen(false, z.nameSp, true);
    $('.name-spalte').closest('.feld').hidden = !sp.some(s => s.typ === 'text');
  }

  function zeigeUebersicht() {
    const t = z.tabelle;
    const beispiele = s => {
      if (s.typ !== 'text') return `${zahl(s.min, 4)} bis ${zahl(s.max, 4)}`;
      return werteListe(s).slice(0, 4).map(w => html(w.wert)).join(', ') + (s.verschiedene > 4 ? ' …' : '');
    };
    const erste = Math.min(t.anzahlZeilen, 6);
    $('.uebersicht-inhalt').innerHTML = `
      <div class="tabelle-scroll"><table class="spalten-tabelle"><thead><tr><th>Spalte</th><th>Art</th><th>mit Wert</th><th>Werte</th></tr></thead><tbody>
        ${t.spalten.map(s => `<tr><td>${html(s.name)}</td><td>${TYP[s.typ]}</td><td>${anzahl(s.anzahl)}</td><td>${beispiele(s)}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="tabelle-scroll"><table class="vorschau"><thead><tr>${t.spalten.map(s => `<th>${html(s.name)}</th>`).join('')}</tr></thead><tbody>
        ${Array.from({ length: erste }, (_, r) => `<tr>${t.spalten.map(s => `<td>${html(s.roh[r] ?? '')}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>`;
  }

  // ---------- Filter ----------
  $('.filter-dazu').addEventListener('click', () => {
    const sp = z.tabelle.spalten;
    // zuerst eine Text-Spalte mit Wiederholungen (z. B. Land), sonst die erste Spalte
    const vorschlag = sp.findIndex(s => s.typ === 'text' && s.verschiedene < z.tabelle.anzahlZeilen);
    z.filter.push({ spalte: vorschlag >= 0 ? vorschlag : 0, werte: new Set() });
    zeigeFilter();
    aktualisiere();
  });

  function zeigeFilter() {
    const sp = z.tabelle.spalten, box = $('.filter-liste');
    box.innerHTML = '';
    z.filter.forEach((f, fi) => {
      const s = sp[f.spalte];
      const div = document.createElement('div');
      div.className = 'filter';
      const liste = werteListe(s);
      const auswahlListe = s.typ === 'text' || liste.length <= 400;
      div.innerHTML = `
        <div class="filter-kopf"><label class="feld">Nur Zeilen, in denen <select class="f-spalte">
          ${sp.map((c, i) => `<option value="${i}" ${i === f.spalte ? 'selected' : ''}>${html(c.name)}</option>`).join('')}</select></label>
          <button type="button" class="f-weg" aria-label="Filter entfernen">×</button></div>
        ${auswahlListe ? `
          <input class="f-suche" type="search" placeholder="Suchen (${liste.length} Werte) …" />
          <div class="f-werte">${liste.map(w => `<label><input type="checkbox" value="${html(String(w.wert))}" ${f.werte.has(w.wert) ? 'checked' : ''} />
            ${html(s.typ === 'text' ? w.wert : zahl(w.wert, 6))} <span class="klein">(${w.anzahl})</span></label>`).join('')}</div>
          <p class="klein f-info">${f.werte.size ? `${f.werte.size} ausgewählt` : 'Nichts ausgewählt: alle Zeilen'}</p>` : ''}
        ${s.typ !== 'text' ? `<div class="f-bereich"><label class="feld">von <input class="f-von" inputmode="decimal" value="${Number.isFinite(f.von) ? zahl(f.von, 6) : ''}" /></label>
          <label class="feld">bis <input class="f-bis" inputmode="decimal" value="${Number.isFinite(f.bis) ? zahl(f.bis, 6) : ''}" /></label></div>` : ''}`;
      box.appendChild(div);
      div.querySelector('.f-spalte').addEventListener('change', e => { z.filter[fi] = { spalte: +e.target.value, werte: new Set() }; zeigeFilter(); aktualisiere(); });
      div.querySelector('.f-weg').addEventListener('click', () => { z.filter.splice(fi, 1); zeigeFilter(); aktualisiere(); });
      div.querySelector('.f-suche')?.addEventListener('input', e => {
        const q = e.target.value.toLowerCase();
        div.querySelectorAll('.f-werte label').forEach(l => { l.hidden = q && !l.textContent.toLowerCase().includes(q); });
      });
      div.querySelectorAll('.f-werte input').forEach(cb => cb.addEventListener('change', () => {
        const wert = s.typ === 'text' ? cb.value : Number(cb.value);
        if (cb.checked) f.werte.add(wert); else f.werte.delete(wert);
        div.querySelector('.f-info').textContent = f.werte.size ? `${f.werte.size} ausgewählt` : 'Nichts ausgewählt: alle Zeilen';
        aktualisiere();
      }));
      for (const k of ['von', 'bis']) {
        div.querySelector(`.f-${k}`)?.addEventListener('change', e => { f[k] = leseEingabe(e.target.value); aktualisiere(); });
      }
    });
  }

  // Hinweis bei Daten mit mehreren Zeilen pro Land und Jahr (Our World in Data, Kaggle …)
  function zeigeTipp() {
    const sp = z.tabelle.spalten, t = $('.tipp');
    const name = sp.findIndex(s => s.typ === 'text' && NAMEN_SPALTE.test(s.name.trim()) && s.verschiedene < z.tabelle.anzahlZeilen * 0.5);
    const jahr = sp.findIndex(s => s.typ !== 'text' && /^(year|jahr)$/i.test(s.name.trim()));
    const schonGefiltert = z.filter.some(f => f.werte.size || Number.isFinite(f.von) || Number.isFinite(f.bis));
    t.hidden = name < 0 || jahr < 0 || schonGefiltert || z.x === jahr;
    if (t.hidden) return;
    const jahre = werteListe(sp[jahr]).filter(w => w.anzahl > 20).map(w => w.wert);
    const letztes = jahre[jahre.length - 1];
    t.innerHTML = `💡 In dieser Datei steht jedes ${html(sp[name].name)} mehrmals – einmal pro Jahr. Für einen Vergleich bietet sich ein Filter an:
      <button type="button" class="tipp-jahr">nur das Jahr ${letztes ?? ''}</button>
      <button type="button" class="tipp-land">ein ${html(sp[name].name)} über die Jahre</button>`;
    t.querySelector('.tipp-jahr').addEventListener('click', () => { z.filter = [{ spalte: jahr, werte: new Set([letztes]) }]; zeigeFilter(); aktualisiere(); });
    t.querySelector('.tipp-land').addEventListener('click', () => {
      const land = werteListe(sp[name]).find(w => /^(germany|deutschland)$/i.test(w.wert))?.wert ?? werteListe(sp[name])[0].wert;
      z.filter = [{ spalte: name, werte: new Set([land]) }];
      z.x = jahr;
      zeigeAuswahl(); zeigeFilter(); aktualisiere();
    });
  }

  // ---------- Diagramm und Gerade ----------
  const diagramm = new Diagramm($('.diagramm-platz'));
  // Gerade: Steigung m und Höhe in der Bildmitte (mitteY) – der m-Regler dreht um die Mitte statt um x = 0,
  // das bei Jahreszahlen weit außerhalb liegt. Das Feld zeigt trotzdem den y-Achsenabschnitt t.
  const tAus = () => z.mitteY - z.m * z.mitteX;
  const rm = regler($('.regler-platz'), {
    name: 'Steigung m', min: -1, max: 1, wert: 0, stellen: 4,
    onWert: v => { z.m = v; rt.auffrischen(); zeichneGerade(); },
  });
  const rt = regler($('.regler-platz'), {
    name: 'y-Achsenabschnitt t', min: 0, max: 1, wert: 0, stellen: 4,
    alsText: mitte => mitte - z.m * z.mitteX, ausText: t => t + z.m * z.mitteX,
    onWert: v => { z.mitteY = v; zeichneGerade(); },
  });
  schalter($('.schalter-platz'), 'Gerade anzeigen', true, v => { z.an.gerade = v; zeichneGerade(); });
  schalter($('.schalter-platz'), 'Abweichungen', false, v => { z.an.residuen = v; zeichneGerade(); });
  schalter($('.schalter-platz'), 'Loss anzeigen', false, v => { z.an.loss = v; zeichneGerade(); });
  schalter($('.schalter-platz'), 'Optimale Gerade', false, v => { z.an.optimal = v; $('.uebernehmen-optimal').hidden = !v; zeichneGerade(); });
  schalter($('.schalter-platz'), 'Achsen bei 0 beginnen', false, v => { z.mitNull = v; aktualisiere(); });
  $('.uebernehmen-optimal').addEventListener('click', () => {
    const reg = regression(z.punkte);
    z.m = reg.m; z.mitteY = reg.m * z.mitteX + reg.t;
    reglerBereiche(); zeichneGerade();
  });
  $('.vx').addEventListener('input', zeichneGerade);

  let bild = null;   // aktueller Ausschnitt
  function aktualisiere() {
    if (!z.tabelle || z.x < 0 || z.y < 0) { $('.auswertung').hidden = true; return; }
    $('.auswertung').hidden = false;
    const t = z.tabelle, sx = t.spalten[z.x], sy = t.spalten[z.y];
    const zeilen = filtere(t, z.filter);
    const { punkte, ohneWert } = punkteAus(t, z.x, z.y, zeilen, z.nameSp);
    z.punkte = punkte;
    const [x0, x1] = bereich(punkte.map(p => p.x), z.mitNull);
    const [y0, y1] = bereich(punkte.map(p => p.y), z.mitNull);
    bild = { x0, x1, y0, y1 };
    diagramm.setze({ punkte, xName: sx.name + (sx.typ === 'datum' ? ' (als Jahr)' : ''), yName: sy.name }, bild);
    const gefiltert = zeilen.length < t.anzahlZeilen ? ` (Filter: ${anzahl(zeilen.length)} von ${anzahl(t.anzahlZeilen)} Zeilen)` : '';
    $('.punkte-info').textContent = `${anzahl(punkte.length)} Punkte${gefiltert}` +
      (ohneWert ? ` · ${anzahl(ohneWert)} Zeilen ohne Zahl in x oder y übersprungen` : '') +
      (z.nameSp >= 0 ? ' · Punkt antippen: Name und Werte' : '');
    $('.vorhersage-x').textContent = sx.name;
    // neue Startgerade: waagrecht durch die Mitte
    z.mitteX = (x0 + x1) / 2;
    if (!Number.isFinite(z.mitteY)) { z.m = 0; z.mitteY = (y0 + y1) / 2; }
    reglerBereiche();
    zeigeTipp();
    zeichneGerade();
    speichere();
  }

  function reglerBereiche() {
    if (!bild) return;
    const reg = z.punkte.length > 1 ? regression(z.punkte) : { m: 0 };
    const steil = (bild.y1 - bild.y0) / Math.max(1e-12, bild.x1 - bild.x0);
    const mMax = Math.max(Math.abs(steil) * 2, Math.abs(reg.m) * 1.5, Math.abs(z.m));
    rm.bereich(-mMax, mMax, mMax / 1000);
    rm.setze(z.m, true);
    const yMin = Math.min(bild.y0, z.mitteY), yMax = Math.max(bild.y1, z.mitteY);
    rt.bereich(yMin, yMax, (yMax - yMin) / 2000);
    rt.setze(z.mitteY, true);
  }

  function zeichneGerade() {
    if (!bild) return;
    const g = { m: z.m, t: tAus() };
    const n = z.punkte.length;
    const reg = n > 1 ? regression(z.punkte) : null;
    diagramm.setzeAnzeige({ gerade: z.an.gerade ? g : null, residuen: z.an.residuen && z.an.gerade, optimal: z.an.optimal && reg ? reg : null });
    const teile = [`<div class="wert gerade"><span>Deine Gerade</span><strong>${gleichung(g.m, g.t, 4)}</strong></div>`];
    if (z.an.loss) {
      teile.push(`<div class="wert loss"><span>Loss $L$ deiner Gerade</span><strong>${zahl(loss(z.punkte, g.m, g.t), 4)}</strong>
        ${reg && z.an.optimal ? `<small>optimale Gerade: $L$ = ${zahl(loss(z.punkte, reg.m, reg.t), 4)}</small>` : ''}</div>`);
    }
    if (z.an.optimal && reg) {
      const r = korrelation(z.punkte);
      teile.push(`<div class="wert optimal"><span>Optimale Gerade (gestrichelt)</span><strong>${gleichung(reg.m, reg.t, 4)}</strong>
        <small>Korrelationskoeffizient r = ${zahl(r, 3)}</small></div>`);
    }
    $('.werte').innerHTML = mitFormeln(teile.join(''));
    const vx = leseEingabe($('.vx').value);
    $('.vy').innerHTML = Number.isFinite(vx)
      ? `ŷ = ${zahl(g.m, 4)} · ${zahl(vx, 4)} ${g.t < 0 ? '−' : '+'} ${zahl(Math.abs(g.t), 4)} ≈ <strong>${zahl(g.m * vx + g.t, 4)}</strong>`
      : '<span class="klein">x eintippen: Was sagt deine Gerade voraus?</span>';
  }

  // ---------- Merken (nur auf diesem Gerät) ----------
  function speichere() {
    if (!z.quelle) return;
    try {
      const daten = JSON.stringify({
        name: z.name, quelle: z.quelle, blatt: z.blatt, trenn: z.trenn, kopf: z.kopf, x: z.x, y: z.y, nameSp: z.nameSp,
        filter: z.filter.map(f => ({ ...f, werte: [...f.werte] })),
      });
      if (daten.length < 4e6) localStorage.setItem(SPEICHER, daten);
    } catch { /* Speicher voll oder gesperrt: dann eben nicht */ }
  }
  function stelleWiederHer() {
    try {
      const d = JSON.parse(localStorage.getItem(SPEICHER) ?? 'null');
      if (!d?.quelle) return;
      Object.assign(z, { name: d.name, quelle: d.quelle, blatt: d.blatt, trenn: d.trenn, kopf: d.kopf });
      if (!baue()) return;
      z.x = d.x; z.y = d.y; z.nameSp = d.nameSp;
      z.filter = d.filter.map(f => ({ ...f, werte: new Set(f.werte) }));
      z.m = 0; z.mitteY = NaN;
      zeigeAuswahl(); zeigeFilter(); aktualisiere();
      meldung(`Zuletzt verwendete Daten „${d.name}“ wieder geöffnet.`, 'info');
    } catch { /* nichts gespeichert */ }
  }

  zeigeBereiche();
  stelleWiederHer();
  return { zeige: () => diagramm.zeichne(), ladeBeispiel };
}
