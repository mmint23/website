// ------------------------------------------------------------------
// Datensätze der Lektionen 1–3 (wie in der bisherigen Version). „Manuell“: Punkte ziehen und eintippen.
// ------------------------------------------------------------------
const pkt = liste => liste.map(([x, y]) => ({ x, y }));

export const DATENSAETZE = {
  koerperSchuh: {
    name: '(1) Körpergröße zu Schuhgröße', xName: 'Körpergröße (cm)', yName: 'Schuhgröße',
    punkte: pkt([[150, 35], [155, 36], [160, 37], [165, 38], [170, 39], [175, 41], [180, 42], [185, 43], [190, 45]]),
  },
  lernenNote: {
    name: '(2) Lerndauer zur Schulnote', xName: 'Lerndauer (h)', yName: 'Note',
    punkte: pkt([[0, 5.5], [1, 5.0], [2, 4.4], [3, 3.8], [4, 3.2], [5, 2.7], [6, 2.3], [7, 2.0], [8, 1.7]]),
  },
  eisSonnenbrillen: {
    name: '(3) Eisverkäufe zu Sonnenbrillenverkäufen', xName: 'Eisverkäufe', yName: 'Sonnenbrillen',
    punkte: pkt([[10, 12], [20, 23], [30, 31], [40, 43], [50, 51], [60, 62], [70, 72], [80, 81], [90, 93]]),
  },
  bakterien: {
    name: '(4) Zeit zu Bakterienanzahl', xName: 'Zeit (Tage)', yName: 'Bakterienanzahl',
    punkte: pkt([[0, 10], [1, 15], [2, 23], [3, 34], [4, 51], [5, 76], [6, 114], [7, 171], [8, 256]]),
  },
  stressLeistung: {
    name: '(5) Stress und Leistung (Yerkes-Dodson)', xName: 'Stresslevel (0–10)', yName: 'Leistung (%)',
    punkte: pkt([[0, 20], [1, 35], [2, 52], [3, 67], [4, 80], [5, 90], [6, 95], [7, 85], [8, 65], [9, 40], [10, 18]]),
  },
  dreiPunkte: {
    name: 'Drei Punkte', xName: 'x', yName: 'y',
    punkte: pkt([[1, 2], [2, 3], [3, 5]]),
  },
  manuell: {
    name: 'Manuell (Punkte ziehen oder eintippen)', xName: 'x', yName: 'y', ziehbar: true,
    punkte: pkt([[1, 2], [4, 3], [6, 5]]),
  },
};

/** Frische Kopie (der Datensatz „Manuell“ wird verändert) */
export const kopie = schluessel => ({ ...DATENSAETZE[schluessel], punkte: DATENSAETZE[schluessel].punkte.map(p => ({ ...p })) });
