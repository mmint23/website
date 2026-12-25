// ------------------------------------------------------------------
// Argumentationswaage: Thema, Argumente mit Gewicht und ihr Platz (Ablage, Pro, Contra) – und die Regeln, wer was
// ändern darf. Gleiches Muster wie wand.js: reine Funktionen ohne Bildschirm und ohne Netz, genutzt vom Abgabe-Server
// und im Browser für den Einzelgerät-Modus. Akteur und Rückgabe von anwenden(): siehe wand.js.
// Getestet in tests/waage.test.mjs.
// ------------------------------------------------------------------

export const GRENZEN = { FRAGE: 160, TEXT: 160, NAME: 30, ARGUMENTE: 200, ARGUMENTE_JE_GERAET: 20, GEWICHT: 5 };
export const ORTE = ['ablage', 'pro', 'contra'];
export const GEWICHT_NORMAL = 3;
const ID = /^[a-z0-9]{6,24}$/;
const NEIGUNG_MAX = 12;   // Grad

/** argumente: Reihenfolge = Reihenfolge des Auflegens */
export const neueWaage = () => ({ frage: '', argumente: new Map() });

const sauber = (text, max) => String(text ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const gewichtOder = (wert, sonst) => (Number.isInteger(wert) && wert >= 1 && wert <= GRENZEN.GEWICHT ? wert : sonst);

/** Auflegen und herunternehmen: nur die Lehrkraft */
export const darfLegen = akteur => akteur.lehrer;
/** Gewicht ändern und entfernen: wer das Argument geschrieben hat, und die Lehrkraft */
export const darfGewichten = (akteur, argument) => akteur.lehrer || argument.von === akteur.kennung;
/** Text ändern: nur wer es geschrieben hat */
export const darfSchreiben = (akteur, argument) => argument.von === akteur.kennung;

/** Summe der Gewichte je Seite */
export function summen(argumente) {
  const s = { pro: 0, contra: 0 };
  for (const a of argumente) if (a.ort !== 'ablage') s[a.ort] += a.gewicht;
  return s;
}

/** Neigung des Balkens in Grad: negativ = Pro (links) sinkt. Kleine Unterschiede sind deutlich, große laufen in den Anschlag */
export const neigung = ({ pro, contra }) => NEIGUNG_MAX * Math.tanh((contra - pro) / 7);

export function stand(waage, akteur) {
  return {
    typ: 'waage-stand', ich: akteur.kennung, lehrer: akteur.lehrer, frage: waage.frage,
    argumente: [...waage.argumente.values()],
  };
}

export function anwenden(waage, akteur, n, jetzt = Date.now()) {
  const alle = nachricht => ({ meldungen: [{ an: 'alle', nachricht }] });
  const nein = fehler => ({ fehler });
  const argument = waage.argumente.get(n.id);

  switch (n.typ) {
    // neues Argument, landet immer in der Ablage
    case 'waage-karte': {
      const k = n.karte ?? {};
      const text = sauber(k.text, GRENZEN.TEXT);
      if (!ID.test(String(k.id)) || !text) return nein('Ungültiges Argument');
      if (waage.argumente.has(k.id)) return nein('Dieses Argument gibt es schon');
      if (waage.argumente.size >= GRENZEN.ARGUMENTE) return nein('Es sind schon zu viele Argumente');
      const eigene = [...waage.argumente.values()].filter(a => a.von === akteur.kennung).length;
      if (!akteur.lehrer && eigene >= GRENZEN.ARGUMENTE_JE_GERAET) return nein('Du hast schon sehr viele Argumente freigegeben');
      const karte = {
        id: k.id, text, gewicht: gewichtOder(k.gewicht, GEWICHT_NORMAL), name: sauber(k.name, GRENZEN.NAME),
        von: akteur.kennung, ort: 'ablage', zeit: jetzt,
      };
      waage.argumente.set(karte.id, karte);
      return alle({ typ: 'waage-karte', karte });
    }
    case 'waage-text': {
      if (!argument) return nein('Argument nicht gefunden');
      if (!darfSchreiben(akteur, argument)) return nein('Nur eigene Argumente lassen sich umschreiben');
      const text = sauber(n.text, GRENZEN.TEXT);
      if (!text) return nein('Das Argument ist leer');
      argument.text = text;
      argument.gewicht = gewichtOder(n.gewicht, argument.gewicht);
      return alle({ typ: 'waage-karte', karte: argument });
    }
    case 'waage-gewicht': {
      if (!argument) return nein('Argument nicht gefunden');
      if (!darfGewichten(akteur, argument)) return nein('Das Gewicht ändert nur, wer das Argument geschrieben hat, oder die Lehrkraft');
      const gewicht = gewichtOder(n.gewicht, null);
      if (gewicht === null) return nein('Ungültiges Gewicht');
      argument.gewicht = gewicht;
      return alle({ typ: 'waage-karte', karte: argument });
    }
    // auf eine Schale legen oder zurück in die Ablage
    case 'waage-legen': {
      if (!argument) return nein('Argument nicht gefunden');
      if (!darfLegen(akteur)) return nein('Auf die Waage legt nur die Lehrkraft');
      if (!ORTE.includes(n.ort)) return nein('Ungültiger Platz');
      if (argument.ort === n.ort) return { meldungen: [] };
      argument.ort = n.ort;
      waage.argumente.delete(argument.id);   // zuletzt Aufgelegtes kommt ans Ende
      waage.argumente.set(argument.id, argument);
      return alle({ typ: 'waage-karte', karte: argument, ansEnde: true });
    }
    case 'waage-loeschen': {
      if (!argument) return { meldungen: [] };
      if (!darfGewichten(akteur, argument)) return nein('Nur die Lehrkraft kann fremde Argumente entfernen');
      waage.argumente.delete(argument.id);
      return alle({ typ: 'waage-weg', id: argument.id });
    }
    // nur Lehrkraft
    case 'waage-frage': {
      if (!akteur.lehrer) return nein('Nur die Lehrkraft legt das Thema fest');
      waage.frage = sauber(n.frage, GRENZEN.FRAGE);
      return alle({ typ: 'waage-frage', frage: waage.frage });
    }
    case 'waage-leeren': {
      if (!akteur.lehrer) return nein('Nur die Lehrkraft');
      Object.assign(waage, neueWaage());
      return { meldungen: [{ an: 'stand' }] };
    }
    case 'waage-laden': {
      if (!akteur.lehrer) return nein('Nur die Lehrkraft');
      const neu = neueWaage();
      neu.frage = sauber(n.frage, GRENZEN.FRAGE);
      for (const k of (Array.isArray(n.argumente) ? n.argumente : []).slice(0, GRENZEN.ARGUMENTE)) {
        const text = sauber(k?.text, GRENZEN.TEXT);
        if (!ID.test(String(k?.id)) || !text) continue;
        neu.argumente.set(k.id, {
          id: k.id, text, gewicht: gewichtOder(k.gewicht, GEWICHT_NORMAL), name: sauber(k.name, GRENZEN.NAME),
          von: /^[a-z0-9]{1,24}$/.test(String(k.von)) ? k.von : 'lehrer', ort: ORTE.includes(k.ort) ? k.ort : 'ablage',
          zeit: Number(k.zeit) || jetzt,
        });
      }
      Object.assign(waage, neu);
      return { meldungen: [{ an: 'stand' }] };
    }
    default:
      return nein('Unbekannte Nachricht');
  }
}
