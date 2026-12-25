// ------------------------------------------------------------------
// Gemeinsame Wand: der Zustand, den alle Geräte eines Raums sehen (Kärtchen, Verbindungslinien, Einstellungen), und
// die Regeln, wer was ändern darf. Reine Funktionen ohne Bildschirm und ohne Netz – genutzt vom Abgabe-Server
// (server/server.js) und im Browser für den Einzelgerät-Modus ohne Server. Getestet in tests/wand.test.mjs.
//
// Akteur: { kennung, lehrer, sitz } – kennung: wem ein Kärtchen gehört (Lehrkraft: 'lehrer', Schüler: aus der
// Geräte-ID abgeleitet), sitz: diese eine Verbindung (wer ein Kärtchen gerade festhält).
//
// anwenden(wand, akteur, nachricht, jetzt) gibt { fehler } oder { meldungen: [{ an: 'alle' | 'andere', nachricht }] }.
// ------------------------------------------------------------------

export const GRENZEN = {
  TEXT: 200, NAME: 30, KARTEN: 400, KARTEN_JE_GERAET: 40, LINIEN: 600, KOORDINATE: 6000,
  SPERRE: 8000,   // so lange hält ein Gerät ein Kärtchen ohne Bewegung fest (ms)
};
export const FARBEN = ['gelb', 'gruen', 'blau', 'rosa', 'orange', 'weiss', 'thema'];
const ID = /^[a-z0-9]{6,24}$/;

export function neueWand() {
  return { karten: new Map(), linien: new Map(), sortieren: 'lehrer', sperren: new Map() };
}

const sauber = (text, max) => String(text ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
const koordinate = w => (Number.isFinite(w) ? Math.max(-GRENZEN.KOORDINATE, Math.min(GRENZEN.KOORDINATE, Math.round(w))) : null);

/** Darf der Akteur dieses Kärtchen verschieben? Lehrkraft immer, Schüler die eigenen – alle, wenn „alle sortieren“ an ist */
export function darfBewegen(wand, akteur, karte) {
  return akteur.lehrer || karte.von === akteur.kennung || wand.sortieren === 'alle';
}
/** Darf der Akteur Linien ziehen und löschen? */
export const darfVerbinden = (wand, akteur) => akteur.lehrer || wand.sortieren === 'alle';

/** Ganzer Stand für ein Gerät (ohne Sperren-Interna) */
export function stand(wand, akteur) {
  return {
    typ: 'wand-stand', ich: akteur.kennung, lehrer: akteur.lehrer, sortieren: wand.sortieren,
    karten: [...wand.karten.values()], linien: [...wand.linien.values()],
    gesperrt: [...wand.sperren.keys()],
  };
}

function gesperrtVonAnderem(wand, id, akteur, jetzt) {
  const s = wand.sperren.get(id);
  return s && s.sitz !== akteur.sitz && s.bis > jetzt;
}

export function anwenden(wand, akteur, n, jetzt = Date.now()) {
  const alle = nachricht => ({ an: 'alle', nachricht });
  const andere = nachricht => ({ an: 'andere', nachricht });
  const nein = fehler => ({ fehler });

  switch (n.typ) {
    // neues Kärtchen (Schüler: beim Freigeben; die Lehrkraft heftet direkt an)
    case 'wand-karte': {
      const k = n.karte ?? {};
      const text = sauber(k.text, GRENZEN.TEXT);
      if (!ID.test(String(k.id)) || !text) return nein('Ungültiges Kärtchen');
      if (wand.karten.has(k.id)) return nein('Dieses Kärtchen gibt es schon');
      if (wand.karten.size >= GRENZEN.KARTEN) return nein('Die Wand ist voll');
      const eigene = [...wand.karten.values()].filter(x => x.von === akteur.kennung).length;
      if (!akteur.lehrer && eigene >= GRENZEN.KARTEN_JE_GERAET) return nein('Du hast schon sehr viele Kärtchen freigegeben');
      const farbe = FARBEN.includes(k.farbe) && (k.farbe !== 'thema' || akteur.lehrer) ? k.farbe : 'gelb';
      const karte = {
        id: k.id, text, farbe, name: sauber(k.name, GRENZEN.NAME), von: akteur.kennung,
        x: koordinate(k.x) ?? 0, y: koordinate(k.y) ?? 0, zeit: jetzt,
      };
      wand.karten.set(karte.id, karte);
      return { meldungen: [alle({ typ: 'wand-karte', karte })] };
    }
    // Text oder Farbe ändern: nur das eigene Kärtchen
    case 'wand-text': {
      const karte = wand.karten.get(n.id);
      if (!karte) return nein('Kärtchen nicht gefunden');
      if (karte.von !== akteur.kennung) return nein('Nur eigene Kärtchen lassen sich ändern');
      const text = sauber(n.text, GRENZEN.TEXT);
      if (!text) return nein('Das Kärtchen ist leer');
      karte.text = text;
      if (FARBEN.includes(n.farbe) && (n.farbe !== 'thema' || akteur.lehrer)) karte.farbe = n.farbe;
      return { meldungen: [alle({ typ: 'wand-karte', karte })] };
    }
    // Festhalten zum Verschieben (damit nicht zwei gleichzeitig am selben Kärtchen ziehen)
    case 'wand-greifen': {
      const karte = wand.karten.get(n.id);
      if (!karte) return nein('Kärtchen nicht gefunden');
      if (!darfBewegen(wand, akteur, karte)) return { fehler: 'Dieses Kärtchen darfst du nicht verschieben', zurueck: karte };
      if (gesperrtVonAnderem(wand, n.id, akteur, jetzt)) return { fehler: 'Jemand anderes verschiebt das Kärtchen gerade', zurueck: karte };
      wand.sperren.set(n.id, { sitz: akteur.sitz, bis: jetzt + GRENZEN.SPERRE });
      return { meldungen: [andere({ typ: 'wand-gesperrt', id: n.id, an: true })] };
    }
    case 'wand-bewegen':
    case 'wand-loslassen': {
      const karte = wand.karten.get(n.id);
      const s = wand.sperren.get(n.id);
      if (!karte || !s || s.sitz !== akteur.sitz) return { fehler: null };   // still verwerfen (Sperre abgelaufen o. Ä.)
      const x = koordinate(n.x), y = koordinate(n.y);
      if (x !== null && y !== null) { karte.x = x; karte.y = y; }
      if (n.typ === 'wand-loslassen') {
        wand.sperren.delete(n.id);
        return { meldungen: [andere({ typ: 'wand-pos', id: n.id, x: karte.x, y: karte.y, ende: true })] };
      }
      s.bis = jetzt + GRENZEN.SPERRE;
      return { meldungen: [andere({ typ: 'wand-pos', id: n.id, x: karte.x, y: karte.y })] };
    }
    // Entfernen: Lehrkraft alle, Schüler die eigenen
    case 'wand-loeschen': {
      const karte = wand.karten.get(n.id);
      if (!karte) return { meldungen: [] };
      if (!akteur.lehrer && karte.von !== akteur.kennung) return nein('Nur die Lehrkraft kann fremde Kärtchen entfernen');
      wand.karten.delete(n.id);
      wand.sperren.delete(n.id);
      const linien = [...wand.linien.values()].filter(l => l.von === n.id || l.nach === n.id).map(l => l.id);
      for (const id of linien) wand.linien.delete(id);
      return { meldungen: [alle({ typ: 'wand-weg', id: n.id, linien })] };
    }
    case 'wand-linie': {
      if (!darfVerbinden(wand, akteur)) return nein('Verbinden ist gerade nur der Lehrkraft erlaubt');
      const { von, nach } = n;
      if (von === nach || !wand.karten.has(von) || !wand.karten.has(nach)) return nein('Ungültige Verbindung');
      const id = [von, nach].sort().join('-');
      if (wand.linien.has(id)) return { meldungen: [] };
      if (wand.linien.size >= GRENZEN.LINIEN) return nein('Zu viele Verbindungen');
      const linie = { id, von, nach };
      wand.linien.set(id, linie);
      return { meldungen: [alle({ typ: 'wand-linie', linie })] };
    }
    case 'wand-linie-weg': {
      if (!darfVerbinden(wand, akteur)) return nein('Verbinden ist gerade nur der Lehrkraft erlaubt');
      if (!wand.linien.delete(n.id)) return { meldungen: [] };
      return { meldungen: [alle({ typ: 'wand-linie-weg', id: n.id })] };
    }
    // nur Lehrkraft
    case 'wand-sortieren': {
      if (!akteur.lehrer) return nein('Nur die Lehrkraft');
      wand.sortieren = n.wert === 'alle' ? 'alle' : 'lehrer';
      return { meldungen: [alle({ typ: 'wand-sortieren', wert: wand.sortieren })] };
    }
    case 'wand-leeren': {
      if (!akteur.lehrer) return nein('Nur die Lehrkraft');
      wand.karten.clear(); wand.linien.clear(); wand.sperren.clear();
      return { meldungen: [alle({ typ: 'wand-leer' })] };
    }
    // gespeicherte Wand laden (Datei der Lehrkraft); Kärtchen gehören danach der Lehrkraft, außer Kennung passt
    case 'wand-laden': {
      if (!akteur.lehrer) return nein('Nur die Lehrkraft');
      const neu = neueWand();
      neu.sortieren = wand.sortieren;
      for (const k of (Array.isArray(n.karten) ? n.karten : []).slice(0, GRENZEN.KARTEN)) {
        const text = sauber(k?.text, GRENZEN.TEXT);
        if (!ID.test(String(k?.id)) || !text) continue;
        neu.karten.set(k.id, {
          id: k.id, text, farbe: FARBEN.includes(k.farbe) ? k.farbe : 'gelb', name: sauber(k.name, GRENZEN.NAME),
          von: /^[a-z0-9]{1,24}$/.test(String(k.von)) ? k.von : 'lehrer', x: koordinate(k.x) ?? 0, y: koordinate(k.y) ?? 0, zeit: Number(k.zeit) || jetzt,
        });
      }
      for (const l of (Array.isArray(n.linien) ? n.linien : []).slice(0, GRENZEN.LINIEN)) {
        if (neu.karten.has(l?.von) && neu.karten.has(l?.nach) && l.von !== l.nach) {
          const id = [l.von, l.nach].sort().join('-');
          neu.linien.set(id, { id, von: l.von, nach: l.nach });
        }
      }
      Object.assign(wand, neu);
      return { meldungen: [{ an: 'stand' }] };   // alle bekommen den ganzen Stand neu
    }
    default:
      return nein('Unbekannte Nachricht');
  }
}

/** Sperren einer Verbindung lösen (Gerät weg); gibt die Meldungen für die anderen zurück */
export function sitzWeg(wand, sitz) {
  const meldungen = [];
  for (const [id, s] of wand.sperren) {
    if (s.sitz !== sitz) continue;
    wand.sperren.delete(id);
    const k = wand.karten.get(id);
    if (k) meldungen.push({ an: 'alle', nachricht: { typ: 'wand-pos', id, x: k.x, y: k.y, ende: true } });
  }
  return meldungen;
}
