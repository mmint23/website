# Lineare Regression und Newtonverfahren

Neuaufbau der Unterrichtseinheit „Lineare Regression“ (Jahrgangsstufe 11), bisher als React-App
`eva_lineare_regression`. Jetzt wie die übrigen Simulationen der Website: statische ES-Module ohne Build-Schritt,
Laserpointer und Link/QR-Code aus `gemeinsam/`. Aufgabentexte und Datensätze sind aus der bisherigen Version übernommen.

## Reiter

Jeder Reiter ist direkt verlinkbar, z. B. `…/lineare-regression/#daten`.

| Adresse | Inhalt |
|---|---|
| `#lektion1` | Korrelation und Kausalität: Gerade mit m und t einstellen, Video |
| `#lektion2` | Lossfunktion: Abweichungen, Loss, Beschriftung yᵢ/ŷᵢ, Formel für L |
| `#lektion3` | Lossfunktion minimieren: optimale Gerade, Datensatz „Manuell“ (Punkte ziehen, eintippen, hinzufügen) |
| `#newton` | Newtonverfahren: Schritt für Schritt, Ablauf, Rechnung, Tabelle, Herleitung; Zoomen mit Mausrad und zwei Fingern |
| `#abschluss` | Abschlussaufgabe (Klimadaten), öffnet den CO₂-Datensatz direkt in „Eigene Daten“ |
| `#zuordnung` | Abschlussaufgabe 2: Aussagen ordnen (ziehen, auch auf dem iPad, oder Pfeile) |
| `#daten` | Eigene Daten (Upload) |

## Eigene Daten

- **Datei laden:** wählen, ins Fenster ziehen, aus einer Tabelle kopieren und einfügen, oder ein Beispiel wählen
  (`daten/`).
- **Formate:** CSV, TSV und TXT, dazu Excel (`.xlsx`, `.xls`) und LibreOffice (`.ods`). Die Bibliothek SheetJS wird nur
  für Tabellendateien nachgeladen und braucht dann Internet.
- **Automatisch erkannt:**
  - Trennzeichen und Kopfzeile
  - Excel-CSV in Windows-1252, damit die Umlaute stimmen
  - Zahlen in deutschem oder englischem Format, je Spalte, mit Tausendertrennung
  - leere Zellen und „NA“
  - Datumsspalten, umgerechnet in Dezimaljahre
- **Spalten wählen:** x- und y-Achse (zum Tauschen ⇄), dazu eine Namensspalte. Antippen eines Punkts zeigt dann z. B.
  das Land und seine Werte.
- **Zeilen filtern:** nach Werten (Liste mit Suche) oder nach einem Bereich von–bis. Bei Daten von Our World in Data
  schlägt ein Hinweis „nur ein Jahr“ bzw. „ein Land über die Jahre“ vor.
- **Auswerten:**
  - Der m-Regler dreht die Gerade um die Bildmitte. Das passt auch bei Jahreszahlen, die weit von x = 0 entfernt liegen.
  - Genaue Werte lassen sich eintippen.
  - Abweichungen, Loss, optimale Gerade mit Korrelationskoeffizient r
  - Vorhersage ŷ für ein beliebiges x
- **Datenschutz:** Die Daten bleiben im Browser. Die zuletzt geladene Datei wird nur auf diesem Gerät gespeichert
  (localStorage).

## Aufbau

```
js/statistik.js   Regression, Loss, Korrelation, Achsen, Zahlenformat (rein, getestet)
js/tabelle.js     CSV zerlegen, Zahlen/Datum lesen, Spalten einordnen, Filter (rein, getestet)
js/funktion.js    Funktionsterme sicher lesen, Newtonschritte (rein, getestet)
js/diagramm.js    Streudiagramm auf Canvas (auch für zehntausende Punkte), Punkte ziehen und antippen
js/lektion.js     Lektionen 1–3 (eine Einstellung je Lektion)
js/newton.js      Lektion 4
js/upload.js      Eigene Daten
js/zuordnung.js, js/abschluss.js, js/texte.js, js/datensaetze.js, js/regler.js, js/mathe.js (KaTeX), js/main.js
daten/            Beispieldatensätze
```

## Tests

```sh
node --test tests/*.test.mjs     # oder im Repo-Ordner: npm test
```

Die Tests prüfen unter anderem die echten Dateien `CO2-temperatur.csv` (gemischte Zahlenformate) und
`bip-glueck.csv` (Filter nach Land und Jahr).
