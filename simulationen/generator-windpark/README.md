# Windpark – vom Wind zum Licht im Dorf

Interaktive 3D-Simulation für den Physikunterricht (Energieumwandlung, Generator, elektromagnetische Induktion;
Tablet geeignet): ein Windpark in einer Landschaft mit Dorf und Stromleitung, mit Tageszeit und einem Wohnzimmer im
Dorf. Er ist der Einstieg zu zwei eigenständigen Simulationen, die er nur einbettet (Seitenwechsel, Wind und Uhrzeit
gehen in der Adresse mit und beim Zurückkommen wieder zurück):

- **Generator-Leiterschleife** (`../generator-leiterschleife/`): rotierende Leiterschleife im Magnetfeld mit
  Erklärmodus und Tafel – über Haus B im Dorf.
- **Innenpolgenerator** (`../innenpolgenerator/`): so sind getriebelose Windkraftgeneratoren gebaut – über ein
  Windrad (Blick in die Gondel, dann noch einmal tippen).

## Funktionen

- Stilisierte Hügellandschaft mit Wiesen und Feldern, fünf Windrädern (Nabenhöhe 90 m, Blattlänge 45 m,
  rote Blattspitzen), einem Dorf mit Kirche und einer Stromleitung mit Gittermasten vom Windpark zum Dorf.
- **Wind-Regler** 0–20 m/s mit Windstärke nach Beaufort. Der Wind kommt von links vorne; die Rotoren stehen
  im Wind. Helle Windstreifen ziehen mit dem Wind – bei mehr Wind mehr und schnellere Streifen.
- Windräder wie echte Anlagen: Unter 3 m/s stehen sie, dann drehen sie mit wachsendem Wind schneller (ab
  6 U/min), ab 12 m/s mit Nenndrehzahl 14 U/min. Sie sind träge (laufen in einigen Sekunden hoch bzw. aus).
  Die aktuelle Drehzahl steht im Bedienfeld.
- **Uhrzeit-Regler** (0–24 Uhr, Start 12 Uhr): Die Sonne geht um 6 Uhr auf und um 20 Uhr unter und zieht von
  links (morgens) nach rechts (abends); abends steht sie tief, das Licht wird warm, der Himmel rötlich, dann
  dunkelblau. Nachts bleibt die Landschaft im schwachen Mondlicht erkennbar, die Windstreifen werden blass.
  In der Dämmerung gehen im Dorf nach und nach die Lichter an (Fenster mit Lichtschein, auch in der Kirche),
  und auf den Gondeln blinkt die rote Flugsicherungsbefeuerung. So lässt sich die Energiekette beschreiben:
  Wind → Rotor → Generator → Stromleitung → Licht in den Häusern.
- **Haus antippen** (das Haus am Dorfrand mit dem Schild „A“; mit der Maus wird es hervorgehoben):
  Kamerafahrt vor die Haustür, Überblendung in ein Wohnzimmer. Durchs Fenster sieht man die Windräder – sie
  drehen so schnell wie im Windpark, der Himmel passt zur Uhrzeit, nachts blinkt die Befeuerung. Eine Stehlampe
  hängt an der Steckdose und brennt abends. Am Fenster steht jemand und fragt sich: „Wie macht das Windrad aus der
  Bewegungsenergie des Windes elektrische Energie für meine Lampen?“ – Einstieg in die Energiekette. Im Bedienfeld: „Zurück zum
  Windpark“ und „Zum Generator-Modell“ (dort die Antwort; eigene Simulation).
- **Windrad antippen** (jedes der fünf; mit der Maus wird es beim Darüberfahren hervorgehoben): Die Kamera
  fliegt seitlich an die Gondel, das Gehäuse wird durchsichtig, und man sieht Rotorwelle und Generator
  (Schild „Innenpolgenerator“). Dargestellt ist ein Generator ohne Getriebe wie in der Simulation
  Innenpolgenerator: Auf der Rotorwelle dreht sich mit dem Rotor ein Stabmagnet (Polrad, Nordpol rot, Südpol grün),
  rechts und links davon stehen zwei Spulen mit Eisenkern fest, aus denen Kabel nach unten in den Turm laufen. Die Ansicht
  bleibt stehen, bis noch einmal getippt wird (Hinweis unten); dann wird ausgeblendet und die Simulation
  **Innenpolgenerator** geöffnet (eigene Seite; so sind getriebelose Windkraftgeneratoren gebaut: das Magnetfeld
  dreht sich innen, die Spulen stehen außen fest). Wind und Uhrzeit gehen in der Adresse mit; „Zurück zum
  Windpark“ im Innenpolgenerator bringt in denselben Windpark zurück. Antippen während der Fahrt überspringt sie.
  Der Windpark übernimmt `?wind=…&zeit=…` aus der Adresse auch sonst (z. B. für einen Link mit Abendstimmung).
- **Haus B antippen** (im Dorf, Schild „B“ darüber; auf der Vorderwand in großer Schrift „HCG“ an Stelle der
  vorderen Fenster): Kamerafahrt vor das Haus; die Ansicht bleibt dort stehen (wie beim Windrad, Hinweis unten), bis
  noch einmal getippt wird. Dann Ausblenden und Wechsel zur Simulation **Generator-Leiterschleife** (eigene Seite, Antrieb „Wind“ mit dem Wind von hier, kurz
  „Vereinfachtes Modell des Generators“). „Direkt zum Generator-Modell“ im Bedienfeld und der Knopf im
  Wohnzimmer wechseln ohne Kamerafahrt dorthin. „← Zurück zum Windpark“ dort bringt in denselben Windpark zurück.
- **Kohlekraftwerk** (Knopf „Kohlekraftwerk zeigen“ im Bedienfeld, auch `?kraftwerk=1` in der Adresse; bleibt im
  Tab eingeblendet, auch nach dem Wechsel zu einer anderen Simulation): hinter dem Windpark ein Kraftwerk mit
  Kohlehalde und Förderband, Kesselhaus, Schornstein (Rauch), Maschinenhaus, Kühlturm (Dampfwolke) und eigener
  Stromleitung ins Dorf. **Kraftwerk antippen**: Kamerafahrt davor, die Wände werden durchsichtig, und man sieht die
  Energiekette: Kohle verbrennt im Feuerraum → die Kesselrohre glühen (Hitze), das Wasser darin wird zu Dampf → der
  Dampf strömt sichtbar durch eine durchsichtige Leitung in die Dampfturbine und dreht ihre Laufräder → auf derselben
  Welle dreht sich der Generator, gebaut wie im Windrad (Stabmagnet als Polrad, zwei feste Spulen, Kabel zum
  Transformator) → im Kondensator wird der Dampf wieder zu Wasser und zurückgepumpt. Beschriftungen an Feuer,
  Kessel, Turbine, Generator und Kondensator. Eigenes Bedienfeld mit der Energiekette, **Feuer ausmachen/anzünden**
  (ohne Feuer kühlt der Kessel ab, der Dampf versiegt, Turbine und Generator laufen aus – mit Anzeige von Hitze, Dampf
  und Drehzahl, in Wirklichkeit 3000 U/min, dargestellt stark verlangsamt), dem Vergleich mit dem Windrad („Was ist
  gleich, was ist anders?“) und Knöpfen zum Innenpolgenerator, zum Generator-Modell und zurück zum Windpark. Man kann
  sich um das Kraftwerk herumdrehen und heranzoomen; abends brennt im Kraftwerk Hallenlicht.
- **Transformatoren an der Hochspannungsleitung** (unter „Weitere Einstellungen“ → „Hochspannungsleitung“): zwei
  Knöpfe bauen je ein Umspannwerk ein oder aus – „davor“ am Windpark vor dem ersten Mast, „danach“ am Dorfrand neben
  dem letzten Mast. Jedes ist ein eingezäunter Schotterplatz mit Transformator (Kessel mit Kühlrippen,
  Ausdehnungsgefäß, vier Durchführungen) und einem Portal, an dem die Seile vom Mast ankommen; darüber das Schild
  „Transformator“ (bleibt auf dem Bildschirm gleich groß). Spannungswerte zeigt die Simulation bewusst nicht. Bleibt im
  Tab eingebaut, auch nach dem Wechsel zu einer anderen Simulation.
- **Knopf „Frage“** (klein, unter der Uhrzeit, auch in der Startansicht): blendet groß über der Landschaft die
  Leitfrage ein: „Wie wandelt das Windrad die Bewegungsenergie des Windes in elektrische Energie um?“ Die Frage lässt
  sich mit Finger oder Maus dorthin ziehen, wo sie stören soll (bleibt dort, solange die Seite offen ist). Noch ein
  Klick auf den Knopf oder ein kurzer Klick auf die Frage blendet sie wieder aus.
- Das Bedienfeld zeigt zunächst nur die Uhrzeit; Wind, Kohlekraftwerk und Generator stehen unter „Weitere
  Einstellungen“ (per Klick ausklappen). So steht in der Startansicht nirgends „Wind“ oder „Generator“ (auch der
  Seitentitel heißt nur „Licht im Dorf“) – gut als Unterrichtseinstieg.
- Die Startansicht zeigt alle fünf Windräder und das Dorf links vom Bedienfeld; die Schilder der betretbaren Häuser
  bleiben auch aus der Ferne gleich groß.
- Alles ist aus einfachen Formen gebaut (keine geladenen 3D-Modelle), damit es schnell lädt und auf Tablets
  flüssig läuft.

## Als Lehrerseite (Live-Steuerung und Teilen in einem Tab)

Der Windpark selbst hat keine Live-Steuerung. Über den Abgabe-Server (im Ordner `website/` `npm start`) als
Lehrerseite geöffnet – <http://localhost:8080/lehrer/generator-windpark> bzw. auf dem iPad
`http://<Laptop-IP>:8080/lehrer/generator-windpark` – gibt er beim Wechsel `lehrer` und den Raumcode an
Generator-Modell und Innenpolgenerator weiter (`uebergang.js`), und „← Zurück zum Windpark“ bringt beides wieder mit.
Beide Simulationen sind dann gleich Lehrerseite (Live-Steuerung, Abgaben, QR-Codes mit Raumcode), immer im selben
Raum – kein zweiter Tab nötig. Steuert gerade ein Schüler, ist auch „Zurück zum Windpark“ gesperrt: erst „Ich
steuere“. Ein verbundenes Schülergerät bleibt verbunden, solange die Lehrkraft im Windpark ist (es sieht dann „Die
Lehrkraft steuert gerade“); zurück im Innenpolgenerator gibt „Schüler steuert“ ohne neues Scannen wieder ab.

## Starten

Die Simulation lädt [three.js](https://threejs.org) aus dem Internet und muss über einen Webserver
geöffnet werden (ein Doppelklick auf `index.html` reicht nicht), am besten im Ordner `website/`, damit die
Wechsel zu den anderen Simulationen funktionieren:

- **Terminal:** im Ordner `website/` `python3 -m http.server` ausführen und
  <http://localhost:8000/simulationen/generator-windpark/> öffnen
- **VS Code:** Erweiterung „Live Server“ mit dem Ordner `website/` als Arbeitsbereich

Die Adresse kann Wind und Uhrzeit vorgeben, z. B. `…/generator-windpark/?wind=12&zeit=21` (Abendstimmung).

## Projektstruktur

```text
generator-windpark/
├── index.html          # Seitengerüst, Bedienfelder (Windpark, Wohnzimmer)
├── css/style.css
├── js/
│   ├── main.js         # Start, Render-Schleife (Windpark oder Wohnzimmer)
│   ├── config.js       # Windräder, Dauern der Übergänge
│   ├── state.js        # Zustand (Ansicht, Wind, Uhrzeit); Wind und Uhrzeit aus der Adresse
│   ├── physik.js       # Drehzahl der Windräder, Feuer → Hitze → Dampf → Turbine im Kraftwerk (ohne 3D, testbar)
│   ├── szene.js        # Renderer, Kamera, Einstellungen je Ansicht
│   ├── landschaft.js   # Gelände, Windräder (mit Innenleben der Gondel), Dorf, betretbare Häuser, Stromleitung, Windstreifen
│   ├── tageszeit.js    # Uhrzeit: Sonnenstand, Himmel, Licht, Lichter im Dorf, Befeuerung der Windräder
│   ├── umspannwerk.js  # Umspannwerke (Transformatoren) vor und nach der Hochspannungsleitung, einzeln einblendbar
│   ├── kraftwerk.js    # Kohlekraftwerk (einblendbar): außen, Innenleben mit Feuer, Dampf, Turbine, Generator
│   ├── raum.js         # Wohnzimmer im Dorf: Blick auf die Windräder, Lampe an der Steckdose, Person mit Frage
│   ├── uebergang.js    # Windrad bzw. Haus antippen, Kamerafahrt, Wechsel ins Wohnzimmer bzw. zu den anderen Simulationen
│   ├── bedienfeld.js   # Regler, Knöpfe, Anzeigen
│   └── hilfen.js       # Hilfsfunktionen
├── tests/physik.test.mjs
└── package.json
```

## Tests

```bash
npm test
```
