# Elektromotor aus dem Bausatz (Hauptschlussmotor)

3D-Simulation des Lehr-Elektromotors aus dem Bausatz (flacher, beiderseits der Achse bewickelter Rotor, Stromwender aus zwei Kupferstiften). Stator-
und Rotorspule sind in Reihe geschaltet (Hauptschluss- bzw. Reihenschlussmotor). Die Bauteile heißen A bis T wie in
der Bauanleitung. Alle Modelle sind prozedural in three.js erzeugt; Fotos oder Grafiken der Anleitung sind nicht
eingebunden.

Zielgerät: iPad im Querformat (Safari), Bedienung mit dem Finger. Desktop-Browser und Hochformat gehen auch.

## Bedienung

- **Bauanleitung** (Knopf oben im Bedienfeld): eigenes Fenster, gegliedert wie die Papier-Anleitung des Bausatzes
  (Vorbereitung, 1. Stator, 2. Rotor, 3. Stromwender, 4. Schleifkontakte, 5. Endmontage), mit deren Wortlaut (leicht
  gekürzt; in Schritt 5 heißt es richtig „Stiften J und K“ statt „H und I“; abisoliert wird – wie im Unterricht
  empfohlen – mit Schmirgelpapier oder der Schere statt mit dem Messer). Jeder Schritt ist einzeln anklickbar.
  Jeder Absatz ist ein Arbeitsschritt mit eigener Animation; die Absätze laufen nacheinander ab, der gezeigte ist
  hervorgehoben, Antippen eines Absatzes springt dorthin. Gewickelt und vormontiert wird auf der Werkbank vor der
  Grundplatte (Drahtringe, beiseitegelegtes Drahtstück T, Statorspule, Rotor mit Stromwender); Drahtenden werden
  sichtbar abisoliert, Schrauben eingedreht, der Stromwender ausgerichtet, die Rotor-Baugruppe mit den Stützen Q und R
  eingesetzt. „Motor ausprobieren“ schließt das Fenster und schaltet den Strom ein. Solange das Fenster offen ist,
  bleibt der Strom aus; beim Schließen ist der Motor wieder fertig aufgebaut.
- **Ansicht:** ein Finger dreht, zwei Finger zoomen und verschieben. Knöpfe „Gesamtansicht“ und „Blick entlang der
  Achse“.
- **Teil antippen** (oder seinen Buchstaben): Infokarte mit Name und Aufgabe des Teils.
- **Rädchen S drehen:** Der Rotor folgt dem Finger und behält beim Loslassen den Schwung (Anwerfen). Dazu gibt es den
  Knopf „Anwerfen“.
- **Stromquelle:** 4,5-V-Flachbatterie wie in der Bauanleitung (kurzer Messingstreifen +, langer −). Strom ein/aus,
  „Batterie umdrehen“ polt um (die Batterie dreht sich sichtbar). Wechselspannung ist in der Bedienung nicht mehr
  vorgesehen; die Physik kann sie weiterhin (`state.quelle.art = 'ac'`).
- **Ablauf:** Echtzeit, Zeitlupe 1 : 10 / 1 : 50 / 1 : 200 oder Einzelschritt (45°-Schritte). Die Drehzahlanzeige zeigt
  immer die echte Drehzahl. „In den Totpunkt“ stellt den Rotor dorthin, wo er nicht von selbst anläuft.
- **Anzeigen:** Stromfluss (technische Stromrichtung oder Elektronen), Statorfeld, Rotorfeld (Pole rot = Nord,
  grün = Süd), Kräfte und Drehmoment, Stromwender von nahem, Polschuhe durchsichtig, Beschriftung A–T,
  Schnittansicht (SVG) und Drehmoment-Diagramm. Zu jeder Anzeige ein „i“ mit Erklärung.
- **Justieren:** Stromwender auf der Achse verdrehen (±15°) und Anpressdruck der Schleifkontakte – ein falsch
  sitzender Stromwender oder zu fest drückende Kontakte bremsen den Motor bis zum Stillstand.
- **Erklärungen:** Hauptschlussmotor, Stromwender, Totpunkt, Wechselstrom (Allstrommotor), Gegenspannung, was
  vereinfacht ist.
- Laserpointer und Link/QR-Code wie in den anderen Simulationen (gemeinsame Bausteine).
- Mit `?debug=1`: Bilder pro Sekunde oben in der Mitte und `window.__sim` (Zustand, Simulation) in der Konsole.

## Physik (js/physik.js, vereinfacht)

θ ist der Winkel zwischen der Längsachse des Rotors und der Statorfeldachse, c ∈ {+1, −1, 0} der Zustand des
Stromwenders (J an P, K an P, kein Kontakt im Bereich ±35° um den Totpunkt). Die Schleifkontakte sind Federn, die in
Ruhe so weit innen liegen, dass ein Kupferstift sie genau in diesem Kontaktbereich erreicht und nach außen drückt
(`kontaktInnen` in physik.js, `kontakteBiegen` in modell.js) – Berührung im Bild und Stromfluss in der Rechnung fallen
also zusammen. Ohne Strom werden keine Stromfluss-Punkte gezeigt.

```
I     = U / (R + kE · ω)           (Gegenspannung ∝ ω · I, Stromkreis offen ⇒ I = 0)
T_el  = kT · I² · sin θ · c        (Statorfeld ∝ I, Rotorfeld ∝ c · I)
J · dω/dt = T_el − b·ω − Haft-/Gleitreibung (Lager + kP · p⁶ + Schmutz)
```

Weil I quadratisch eingeht, ändern Umpolen und Wechselspannung die Drehrichtung nicht. Gerechnet wird mit festen
Schritten von 1/5000 s Simulationszeit. Parameter in `js/config.js`, kalibriert auf: Anlaufstrom 2,5 A, etwa
2600 U/min nach weniger als 1 s, Leerlaufstrom knapp 0,5 A, Auslaufen nach dem Ausschalten in etwa 1 s (Zeitlupe 1 : 50:
etwa 50 s).

Draht wie im Bausatz grün isoliert (Anschlussdrähte und Wicklungen), nur die abgeschabten Enden sind blank. Die
Rotorwicklung ist ein durchgehender Draht: von H am äußeren Ende der einen Seite nach innen, schräg vor dem Kern über
die Achse, auf der anderen Seite nach außen bis I – mit gleichem Wicklungssinn.

Wicklungssinn und Polfarben passen zur Physik: Bei positivem Strom ist E Nordpol, D Südpol; das Rotorende bei +u ist
bei c · I > 0 ein Südpol. Der Rotor dreht sich (von S aus gesehen) gegen den Uhrzeigersinn.

## Aufbau

```
index.html
css/style.css
js/config.js        Maße (1 Einheit = 1 mm), Farben, Physik-Parameter, Zeitlupe
js/state.js         Zustand: Stromquelle, Montage (Anpressdruck, Verdrehung, blanke Drahtenden, Schmutz), Anzeigen
js/physik.js        reine Funktionen (ohne three.js), getestet
js/modell.js        3D-Modell aller Teile A–T, Grundplatte mit Aufdruck, 4,5-V-Flachbatterie
js/strompfad.js     Stromfluss-Punkte entlang des Strompfads (Rotorteil je nach Stromwender vor- oder rückwärts)
js/felder.js        Stator-/Rotorfeld, Polfarben, Kräfte, Drehmoment, Durchsichtigkeit, Hervorhebung am Stromwender
js/schnitt.js       2D-Schnittansicht (SVG)
js/diagramm.js      Drehmoment über θ (Canvas)
js/anleitung.js     Bauanleitung: Schritte, Sichtbarkeit und Animation der Teile, Fenster
js/beschriftung.js  Buchstaben A–T (CSS2DRenderer) und Infokarte
js/ziehen.js        Antippen, Rädchen S drehen
js/bedienfeld.js    Knöpfe, Regler, Messwerte, Statusmeldung
js/texte.js         alle Texte (Teile, Erklärungen, Meldungen)
js/hilfen.js        Blech-, Wicklungs- und Drahtgeometrie, kleine Animationen
tests/physik.test.mjs
```

## Tests

```sh
node --test tests/*.test.mjs     # oder im Repo-Ordner: npm test
```

## Anpassungen gegenüber der ursprünglichen Spezifikation

Die Spezifikation sah ein eigenes Vite-Projekt mit PWA und eigenem Deployment vor. Damit die Simulation zur Website
passt, ist sie wie alle anderen gebaut:

- statische ES-Module ohne Build-Schritt, three.js 0.170 über die Importmap (wie die übrigen Simulationen);
  kein GSAP, sondern eine kleine eigene Tween-Funktion
- Tests mit `node --test` statt Vitest; Bereitstellung über das Website-Repo (GitHub Pages), Karte auf der
  Übersichtsseite – kein eigener Workflow, kein Service Worker. Für den Offline-Einsatz gibt es auf der Website den
  Weg über `npm run downloads` (Offline-Version als eine HTML-Datei, läuft allerdings nicht auf dem iPad).
- Dateinamen und Kommentare auf Deutsch wie im Rest des Repos
- Laserpointer und Link/QR-Code aus `gemeinsam/`

## Stand und offene Punkte

Fertig (Meilensteine 0–3 der Spezifikation): Modell, Physik mit Tests, Steuerung, alle Anzeigen, Schnittansicht,
Diagramm, Erklärtexte.

Noch offen:
- **Aufbau-Modus zum Selberbauen** (die Bauanleitung zeigt den Aufbau; selbst ziehen und einrasten fehlt noch: Teilekasten, Ziehen und Einrasten, Werkbank für den Rotor, Explosionsansicht, „Nächster Schritt“,
  „Alles montieren/zerlegen“). Verdrehung des Stromwenders und Anpressdruck sind schon im Zustand und wirken auf die
  Physik; im Moment werden sie unter „Justieren“ eingestellt.
- **Fehlersuche** (sechs Szenarien, Prüflämpchen). Die Physik kennt bereits nicht blanke Drahtenden und verschmutzte
  Kontakte (`state.montage.blank`, `state.montage.schmutzig`).
- Startbildschirm mit Moduswahl, Bedienhilfe
- Test auf einem echten iPad (Bildrate, Größe der Tippflächen)
