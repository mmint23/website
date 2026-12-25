# Kärtchen-Wand

Schüler schreiben Kärtchen, legen sie zuerst **nur auf ihrem eigenen Bildschirm** ab und geben sie dann frei. Am
Beamer und auf allen Geräten erscheinen sie sofort. Die Lehrkraft (und auf Wunsch alle) sortiert, verbindet und
ordnet sie, zum Beispiel als Mindmap um ein Thema-Kärtchen.

## Im Unterricht

1. Am Laptop im Ordner `website`: `npm start`. Dann <http://localhost:8080/lehrer/kaertchen-wand> am Beamer öffnen.
2. **QR-Code für die Schüler** zeigen und scannen lassen. Oben steht, wie viele Geräte verbunden sind.
3. **Schüler:**
   - Text eintippen, Farbe wählen, **Ablegen**. Das Kärtchen ist gestrichelt und „nur für dich sichtbar“.
   - Es lässt sich verschieben, bearbeiten (✎) oder wegwerfen (×).
   - **Freigeben** am Kärtchen bzw. **Alle freigeben** oben macht es für alle sichtbar.
   - Ein Name ist freiwillig.
4. **Lehrkraft:**
   - Kärtchen ziehen.
   - Antippen zeigt ✎, 🔗 und ×, mit × wird ein Kärtchen **entfernt**.
   - Eigene Kärtchen werden direkt angeheftet; mit der Farbe **Thema** entsteht ein großes Kärtchen für die Mitte.
   - **🔗 Verbinden**: zwei Kärtchen nacheinander antippen. Eine Linie antippen entfernt sie.
   - **Sortieren: nur ich / alle dürfen** gibt Verschieben und Verbinden für alle frei. Schüler verschieben ihre
     eigenen Kärtchen immer.
5. **Fläche:** Ein Finger auf freiem Platz verschiebt die Ansicht, zwei Finger bzw. das Mausrad zoomen,
   **Alles zeigen** holt alle Kärtchen ins Bild.
6. **Mehr …:**
   - Lehrerseite zusätzlich auf dem iPad öffnen
   - Wand als Datei speichern bzw. laden
   - Alles entfernen

**Sicherheit der Daten:**

- Alles bleibt im WLAN auf dem Laptop, nichts geht ins Internet. Beim Beenden des Servers ist die Wand weg.
- Die Lehrerseite merkt sich den letzten Stand. Nach einem Neustart des Servers bietet sie **„Letzten Stand
  wiederherstellen“** an.
- Zum Aufheben: **Wand als Datei speichern**.

**Ohne Server** (z. B. auf GitHub Pages) läuft die Seite im **Einzelgerät-Modus**: Alles bleibt auf diesem Gerät.
Das ist gut zum Vorbereiten oder Ausprobieren.

## Reiter „Argumentationswaage“

Argumente zu einer Frage sammeln, gewichten und abwägen. Der Balken neigt sich zur schwereren Seite.

1. Oben auf **Argumentationswaage** wechseln und das **Thema festlegen**. Der **QR-Code** führt jetzt direkt zur Waage
   (gleicher Raum wie die Wand; wer schon verbunden ist, tippt oben auf den Reiter).
2. **Schüler** schreiben ein Argument, wählen ein **Gewicht von 1 bis 5** und geben es frei. Es erscheint in der
   Ablage unter der Waage.
3. **Lehrkraft** zieht es auf **Pro** oder **Contra** (oder antippen und **Auf Pro** / **Auf Contra**), zurück in die
   Ablage geht genauso.
4. **Gewicht ändern:** Argument antippen, dann − oder +. Das dürfen, wer es geschrieben hat, und die Lehrkraft.
   Schwerere Argumente sind größer.

Wand und Waage haben getrennte Kärtchen. Speichern, Laden und Entfernen unter **Mehr …** gelten für den Reiter, der
gerade offen ist.

## Aufbau

```
js/main.js      Rollen, Senden und Empfangen, Entwürfe, Schreibleiste, Werkzeuge der Lehrkraft, Einzelgerät-Modus
js/flaeche.js   Darstellung: Kärtchen, Linien, Verschieben (sofort unter dem Finger, an andere höchstens alle 40 ms,
                dort weiches Gleiten), Fläche verschieben und zoomen, freier Platz für neue Kärtchen
js/waage.js     Reiter Argumentationswaage: Ablage und Schalen, Ziehen, Neigung des Balkens, Gewichte
```

Regeln und Zustand: [`gemeinsam/wand/`](../../gemeinsam/wand/README.md). Server: `server/server.js` (Abschnitt
„Gemeinsame Wand“).
