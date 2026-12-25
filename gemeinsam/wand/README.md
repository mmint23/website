# Gemeinsame Wand: Zustand, den alle Geräte eines Raums gemeinsam ändern

Grundlage für gemeinsame Werkzeuge im Unterricht, zuerst die [Kärtchen-Wand](../../simulationen/kaertchen-wand/).
Anders als die Abgabe (Schüler → Lehrkraft) und die Live-Steuerung (ein Gerät steuert, alle schauen zu) dürfen hier
**mehrere Geräte gleichzeitig** ändern, je nach Rolle.

- `wand.js`: der Zustand (Kärtchen, Linien, Einstellung „wer darf sortieren“) und die Regeln als reine Funktion
  `anwenden(wand, akteur, nachricht)`. Dieselbe Datei läuft auf dem Abgabe-Server und im Browser, z. B. im
  Einzelgerät-Modus ohne Server. Tests: `tests/wand.test.mjs`.
- `waage.js`: dasselbe Muster für die Argumentationswaage (Thema, Argumente mit Gewicht, Neigung). Nachrichten beginnen
  mit `waage-`. Tests: `tests/waage.test.mjs`.
- **Server** (`server/server.js`):
  - Er hält die Wand je Raum im Arbeitsspeicher.
  - Er prüft jede Änderung mit `anwenden` und reicht sie an alle Geräte weiter, die mit `wand-abo` dabei sind.
  - Er begrenzt neue Kärtchen je Gerät.
  - Wer ein Kärtchen besitzt, steht als aus der Geräte-ID abgeleitete Kennung auf dem Kärtchen. Die Geräte-ID selbst
    bleibt geheim.

## Rechte

| | Schüler | Lehrkraft |
|---|---|---|
| Kärtchen freigeben | ja (höchstens 40) | ja („Anheften“, auch als Thema) |
| eigenes Kärtchen ändern, zurückziehen | ja | ja |
| fremdes Kärtchen entfernen | nein | ja |
| verschieben | eigene, alle bei „Sortieren: alle dürfen“ | alle |
| verbinden | bei „Sortieren: alle dürfen“ | ja |
| Sortieren freigeben, leeren, laden | nein | ja |

**Argumentationswaage:** Schüler geben Argumente frei (höchstens 20 je Gerät) und ändern Text und Gewicht der eigenen.
Auflegen, Thema, Leeren und Laden darf nur die Lehrkraft; sie kann auch jedes Gewicht ändern und jedes Argument
entfernen.

**Festhalten beim Verschieben:** Wer ein Kärtchen greift, hält es fest (`wand-greifen`). Ein Zweiter wird abgewiesen
und sein Kärtchen springt zurück. Die Sperre endet beim Loslassen, 8 s nach der letzten Bewegung oder wenn das Gerät
die Verbindung verliert.

## Ein neues Werkzeug darauf bauen

Eine eigene Datei nach dem Muster von `waage.js` anlegen und in `server/server.js` unter `WERKZEUGE` eintragen. Ein
Werkzeug braucht dann nur noch seine eigene Oberfläche: Es schickt seine Nachrichten über
`gemeinsam/verbindung.js` und zeichnet, was zurückkommt.
