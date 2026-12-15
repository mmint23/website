// ------------------------------------------------------------------
// Lektionen 1–3: Datensatz wählen, Gerade mit m und t einstellen, je nach Lektion Abweichungen, Loss, Lossfunktion,
// Beschriftung yᵢ/ŷᵢ und optimale Gerade. Im Datensatz „Manuell“ lassen sich Punkte ziehen, eintippen, hinzufügen.
// ------------------------------------------------------------------
import { Diagramm } from './diagramm.js';
import { regler, schalter } from './regler.js';
import { regression, loss, bereich, zahl, gleichung, leseEingabe } from './statistik.js';
import { DATENSAETZE, kopie } from './datensaetze.js';
import { mitFormeln, formel } from './mathe.js';
import { AUFGABEN, LOSS_FORMEL } from './texte.js';

// Was jede Lektion zeigt (an: zu Beginn eingeschaltet)
export const LEKTIONEN = {
  lektion1: {
    titel: 'Lineare Regression', aufgaben: AUFGABEN.lektion1, video: '0Cduhc-UccU',
    schalter: [],
  },
  lektion2: {
    titel: 'Lossfunktion', aufgaben: AUFGABEN.lektion2,
    schalter: [['residuen', 'Abweichungen', true], ['loss', 'Loss anzeigen', true]],
    formel: true, labels: true, uebernehmen: true,
  },
  lektion3: {
    titel: 'Lossfunktion minimieren', aufgaben: AUFGABEN.lektion3,
    schalter: [['residuen', 'Abweichungen', true], ['loss', 'Loss anzeigen', true], ['optimal', 'Optimale Gerade', false]],
    uebernehmen: true,
  },
};

const html = s => s.replace(/[<&]/g, z => (z === '<' ? '&lt;' : '&amp;'));

export function baueLektion(seite, schluessel) {
  const cfg = LEKTIONEN[schluessel];
  seite.innerHTML = `
    <h2 class="seiten-titel">${cfg.titel}</h2>
    <details class="aufgaben karte" open><summary>Lernaufgaben</summary><div class="aufgaben-text">${mitFormeln(cfg.aufgaben)}</div></details>
    <div class="arbeitsflaeche">
      <div class="karte">
        <div class="diagramm-platz"></div>
        <div class="werte"></div>
      </div>
      <aside class="karte steuerung">
        <label class="feld">Datensatz <select class="datensatz"></select></label>
        <div class="regler-platz"></div>
        <div class="schalter-platz"></div>
        <div class="knoepfe"></div>
        <div class="editor" hidden></div>
      </aside>
    </div>
    ${cfg.video ? `<div class="video karte"><iframe src="https://www.youtube-nocookie.com/embed/${cfg.video}" title="Lineare Regression erklärt"
      loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>` : ''}`;

  const $ = s => seite.querySelector(s);
  const zustand = { schluessel: 'koerperSchuh', daten: {}, an: {}, formel: false, labels: false };
  for (const k of Object.keys(DATENSAETZE)) zustand.daten[k] = kopie(k);
  for (const [k, , an] of cfg.schalter) zustand.an[k] = an;

  const diagramm = new Diagramm($('.diagramm-platz'), {
    onZiehen(punkt, x, y) { punkt.x = x; punkt.y = y; aktualisiere(); },
    onZiehenEnde() { aktualisiere(); editor(); },
  });

  // Datensatz-Auswahl
  const auswahl = $('.datensatz');
  for (const [k, d] of Object.entries(DATENSAETZE)) auswahl.add(new Option(d.name, k));
  auswahl.addEventListener('change', () => { zustand.schluessel = auswahl.value; reglerBereich(); aktualisiere(); editor(); });

  // Regler m und t
  const rm = regler($('.regler-platz'), { name: 'Steigung m', min: -1, max: 1, wert: 0.8, onWert: aktualisiere });
  const rt = regler($('.regler-platz'), { name: 'y-Achsenabschnitt t', min: -1, max: 1, wert: 1, onWert: aktualisiere });

  // Schalter
  for (const [k, text] of cfg.schalter) schalter($('.schalter-platz'), text, zustand.an[k], v => { zustand.an[k] = v; aktualisiere(); });
  if (cfg.labels) schalter($('.schalter-platz'), 'Punkte beschriften (yᵢ, ŷᵢ)', false, v => { zustand.labels = v; aktualisiere(); });
  if (cfg.formel) schalter($('.schalter-platz'), 'Lossfunktion L anzeigen', false, v => { zustand.formel = v; aktualisiere(); });
  if (cfg.uebernehmen) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'knopf-haupt';
    b.textContent = 'Optimale Gerade übernehmen';
    b.addEventListener('click', () => {
      const { m, t } = regression(daten().punkte);
      rm.setze(Math.round(m * 100) / 100, true);
      rt.setze(Math.round(t * 100) / 100);
    });
    $('.knoepfe').appendChild(b);
  }

  const daten = () => zustand.daten[zustand.schluessel];

  // Reglerbereiche passend zum Datensatz – symmetrisch um 0, damit die Mitte nicht die Lösung verrät
  function reglerBereich() {
    const p = daten().punkte;
    const xs = p.map(q => q.x), ys = p.map(q => q.y);
    const reg = regression(p);
    const datenSteigung = (Math.max(...ys) - Math.min(...ys)) / Math.max(1, Math.max(...xs) - Math.min(...xs));
    const mMax = Math.max(1, Math.abs(datenSteigung) * 2, Math.abs(reg.m) * 2);
    const tMax = Math.max(1, ...ys.map(Math.abs), Math.abs(reg.t)) * 1.5;
    rm.bereich(-mMax, mMax, 0.01);
    rt.bereich(-tMax, tMax, 0.01);
    rm.setze(Math.min(mMax, Math.max(-mMax, rm.wert)), true);
    rt.setze(Math.min(tMax, Math.max(-tMax, rt.wert)), true);
  }

  function aktualisiere() {
    const d = daten();
    const xs = d.punkte.map(p => p.x), ys = d.punkte.map(p => p.y);
    // „Manuell“: mindestens 0 bis 10, sonst ab 0, damit der y-Achsenabschnitt zu sehen ist
    const extra = d.ziehbar ? [0, 10] : [];
    const [x0, x1] = bereich([...xs, ...extra], true);
    const [y0, y1] = bereich([...ys, ...extra], true);
    diagramm.setze({ punkte: d.punkte, xName: d.xName, yName: d.yName, ziehbar: !!d.ziehbar }, { x0, x1, y0, y1 });
    const g = { m: rm.wert, t: rt.wert };
    const reg = regression(d.punkte);
    diagramm.setzeAnzeige({
      gerade: g, residuen: zustand.an.residuen, labels: zustand.labels && d.punkte.length <= 12,
      optimal: zustand.an.optimal ? reg : null,
    });
    // Werte unter dem Diagramm
    const teile = [];
    if (zustand.an.loss) {
      teile.push(`<div class="wert loss"><span>Loss $L$ deiner Gerade</span><strong>${zahl(loss(d.punkte, g.m, g.t), 3)}</strong></div>`);
    }
    if (zustand.an.optimal) {
      teile.push(`<div class="wert optimal"><span>Optimale Gerade (gestrichelt)</span><strong>${gleichung(reg.m, reg.t)}</strong>
        <small>Loss $L$ = ${zahl(loss(d.punkte, reg.m, reg.t), 3)} – kleiner geht es nicht.</small></div>`);
    }
    // (die Lossfunktion erst nach mitFormeln einsetzen: sie ist schon gesetzt)
    const formelHtml = zustand.formel ? `<div class="wert formel">${formel(LOSS_FORMEL, true)}</div>` : '';
    $('.werte').innerHTML = mitFormeln(teile.join('')) + formelHtml;
    $('.werte').hidden = !teile.length && !formelHtml;
  }

  // Punkte des Datensatzes „Manuell“ eintippen, hinzufügen, entfernen
  function editor() {
    const box = $('.editor'), d = daten();
    box.hidden = !d.ziehbar;
    if (!d.ziehbar) return;
    box.innerHTML = `<h3>Punkte</h3><p class="klein">Ziehen rastet in halben Schritten ein. Werte eintippen und mit Enter bestätigen.</p>
      <table><tbody>${d.punkte.map((p, i) => `<tr><th>P${i + 1}</th>
        <td><input data-i="${i}" data-k="x" inputmode="decimal" aria-label="P${i + 1} x" value="${html(zahl(p.x, 4))}"></td>
        <td><input data-i="${i}" data-k="y" inputmode="decimal" aria-label="P${i + 1} y" value="${html(zahl(p.y, 4))}"></td>
        <td><button type="button" class="weg" data-i="${i}" aria-label="P${i + 1} entfernen" ${d.punkte.length <= 2 ? 'disabled' : ''}>×</button></td></tr>`).join('')}</tbody></table>
      <div class="zeile"><button type="button" class="dazu">+ Punkt</button><button type="button" class="zurueck">↻ Zurücksetzen</button></div>`;
    box.querySelectorAll('input').forEach(inp => {
      const nimm = () => {
        const v = leseEingabe(inp.value);
        if (Number.isFinite(v)) { d.punkte[+inp.dataset.i][inp.dataset.k] = v; aktualisiere(); }
        inp.value = zahl(d.punkte[+inp.dataset.i][inp.dataset.k], 4);
      };
      inp.addEventListener('change', nimm);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
    });
    box.querySelectorAll('.weg').forEach(b => b.addEventListener('click', () => { d.punkte.splice(+b.dataset.i, 1); aktualisiere(); editor(); }));
    box.querySelector('.dazu').addEventListener('click', () => {
      const letzter = d.punkte[d.punkte.length - 1];
      d.punkte.push({ x: Math.min(10, (letzter?.x ?? 0) + 1), y: letzter?.y ?? 1 });
      aktualisiere(); editor();
    });
    box.querySelector('.zurueck').addEventListener('click', () => { zustand.daten[zustand.schluessel] = kopie(zustand.schluessel); aktualisiere(); editor(); });
  }

  reglerBereich();
  aktualisiere();
  editor();
  return { zeige: () => diagramm.zeichne() };
}
