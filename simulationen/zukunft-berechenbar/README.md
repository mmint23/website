# Ist die Zukunft berechenbar?

Simulation für die Wissenschaftswoche (11. Klasse, Kleingruppen). Drei Bereiche:

1. **Lineare Regression** (`#regression`): Lektion 1 aus `simulationen/lineare-regression`.
2. **Eigene Daten** (`#daten`): die Upload-Seite aus `simulationen/lineare-regression` (CSV, Excel, ODS, Einfügen,
   Filter).
3. **Wie sagt eine KI das nächste Wort voraus?** (`#sprache-1` … `#sprache-5`, `#sprache-abschluss`): ein
   Zähl-Sprachmodell (N-Gramm-Modell).

Bereich 1 und 2 sind **Kopien** (`js/regression/`, `daten/`, `css/style.css`). Änderungen an der Regression müssen
deshalb ggf. in beiden Simulationen gemacht werden. „Eigene Daten“ speichert unter einem eigenen Schlüssel.

## Sprachmodell

- **Zerlegen:**
  - Satzzeichen `. , ! ? ; :` sind eigene Tokens.
  - Anführungszeichen und Klammern fallen weg.
  - Der Text wird standardmäßig kleingeschrieben; die Groß-/Kleinschreibung lässt sich zuschalten.
  - Vor jedem Satz steht ▶ (Satzanfang). Kontexte reichen nie über ein Satzende hinaus.
- **Zählen:** Für Kontextlänge n = 1, 2, 3 zählt das Modell, wie oft jedes Wort auf jeden Kontext folgt. Die
  Wahrscheinlichkeiten erscheinen immer als Bruch und Prozent.
- **Rückfall:** Kam ein Kontext nie vor, nimmt das Modell den nächstkürzeren und zeigt die ganze Kette an (bis zur
  Häufigkeit aller Wörter).
- **Würfeln:** Eine Zufallszahl r fällt auf einen Zahlenstrahl, der in Abschnitte nach den Wahrscheinlichkeiten
  geteilt ist. Mit einem Startwert ist das Ergebnis immer dasselbe.
- **Temperatur:** Gewicht = Anzahl^(1/T), danach normiert. T = 0 nimmt immer das häufigste Wort.
- **Lektionen:**
  - 1: Mini-Text, Folgewörter von „Hund“ eintragen und prüfen, Baumdiagramm, Satz würfeln mit Pfadregel
  - 2: eigener Text, Folgewort-Tabellen, Text erzeugen
  - 3: Kontextlänge, Kennzahlen, kopierte 5-Wort-Folgen, Rückfall
  - 4: Trainings- und Testtext, Trefferquote für n = 1–3
  - 5: Temperatur
  - Abschlussaufgabe
- **Texte:** Grimms Märchen „Rotkäppchen“, „Hänsel und Gretel“ und „Der Froschkönig“, Kinder- und Hausmärchen 1857,
  gemeinfrei, von Wikisource in Originalschreibweise. Jedes hat über 1200 Wörter, es gibt auch alle drei zusammen. Die
  Texte sind fest eingebaut, es wird nichts nachgeladen und keine KI aufgerufen.

## Aufbau

```
js/main.js                    Bereiche und Lektionen (über die Adresse)
js/regression/                Kopie aus lineare-regression (Lektion 1, Upload, Diagramm, Rechnen)
js/sprache/modell.js          Sprachmodell, rein und getestet
js/sprache/texte-maerchen.js  eingebaute Texte
js/sprache/bausteine.js       Textauswahl, Folgewort-Tabelle, Zahlenstrahl, Startwert
js/sprache/lektionen.js       Lektionen 1–5, Abschlussaufgabe
css/style.css, css/sprache.css
tests/                        sprachmodell.test.mjs (neu), statistik.test.mjs (Kopie)
```

## Tests

```sh
node --test tests/*.test.mjs     # oder im Repo-Ordner: npm test
```

Die Tests prüfen:

- die Prüfwerte aus Lektion 1 (P(der | ▶) = 3/4, P(hund | der) = 1, P(bellt | hund) = 1/3, Pfad 3/4 · 1 · 1/3 · 1)
- dass sich die Wahrscheinlichkeiten in jedem Kontext aller Märchen zu 1 summieren
- Rückfall, Temperatur, Würfeln und die Reproduzierbarkeit mit Startwert
- die Zerlegung in Wörter und die Trefferquote
