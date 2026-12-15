// ------------------------------------------------------------------
// Aufgabentexte (wie in der bisherigen Version). $…$ wird mit KaTeX gesetzt (mathe.js).
// ------------------------------------------------------------------

export const AUFGABEN = {
  lektion1: `
    <ol>
      <li>Analysiere die Datensätze (1) bis (5).</li>
      <li>Versuche, für jeden der Datensätze (1) bis (5) eine Gerade durch die Punkte zu legen, die die Datenpunkte
        möglichst gut beschreibt.</li>
      <li>Lies mithilfe deiner Geraden jeweils die folgenden Werte ab. Wähle eines der Beispiele aus und berechne den
        gesuchten Wert mithilfe der Geradengleichung.
        <ul>
          <li>Jeweils die Schuhgröße einer Person mit einer Körpergröße von $1{,}77\\,\\mathrm{m}$ beziehungsweise
            $1{,}10\\,\\mathrm{m}$.</li>
          <li>Die Lerndauer einer Person mit der Note $2$.</li>
          <li>In der Stadt hat ein neues Sonnenbrillengeschäft eröffnet. Dadurch wurden deutlich mehr Sonnenbrillen als
            in den vergangenen Jahren verkauft, und zwar insgesamt $200$ Stück. Berechne, wie viel Eiscreme verkauft
            wurde.</li>
          <li>Die Anzahl der Bakterien nach $20$ Tagen.</li>
          <li>Das Leistungsvermögen bei einem Stresslevel von $8{,}9$.</li>
        </ul>
      </li>
      <li>Beurteile, wie sinnvoll deine Vorhersagen sind.</li>
      <li>(Optional) Schaue dir nun das unten eingebettete Video an und fülle die Lücken auf deinem Arbeitsblatt aus.</li>
    </ol>`,

  lektion2: `
    <ol>
      <li>Wähle einen der Datensätze aus und versuche wieder, eine möglichst passende Gerade durch die Datenpunkte zu
        legen.
        <p class="hinweis">Beschreibe dieses Mal, wie du dabei vorgehst.</p>
        <p class="hinweis">Hinweis: Du kannst in der Simulation den Knopf „Abweichungen“ verwenden.</p></li>
      <li>Wähle jetzt den Datensatz „Drei Punkte“ aus. Stelle als Regressionsgerade die Gerade $y = 0{,}5x + 1$ und danach
        die Gerade $y = 0{,}6x + 3$ ein. Beurteile, welche der beiden Geraden besser passt.</li>
      <li>Klicke jetzt auf „Lossfunktion L anzeigen“. Das ist die Formel, mit der ausgerechnet wird, wie gut die Gerade
        durch die Punkte gelegt wurde. Erkläre diese Formel mithilfe des Graphen.</li>
      <li>Gehe wieder zum Datensatz „Drei Punkte“ und stelle nacheinander die beiden oben angegebenen Geraden ein.
        Berechne jeweils den Verlust $L$ für beide Geraden, indem du die Abstände der Punkte zu den Geraden am Graphen
        abschätzt und in die Formel für $L$ einsetzt.</li>
      <li>Optional: Berechne den Wert der Lossfunktion $L$ für beide Geraden, indem du die Formel für $L$ direkt für die
        drei angegebenen Punkte anwendest.</li>
      <li>Optional:
        <p class="hinweis">Die Abstände der Datenpunkte zur Ausgleichsgeraden werden quadriert. Überlege dir Gründe, sowie
          Vor- und Nachteile davon.</p></li>
    </ol>`,

  lektion3: `
    <ol>
      <li>Gegeben sind die folgenden Datenpunkte: $(1,2), (2,3), (3,5)$. Für die Regressionsgerade sei bekannt, dass für
        den y-Achsenabschnitt $t = \\tfrac{1}{3}$ gilt. Also: $y = mx + \\tfrac{1}{3}$. Versuche mithilfe des Datensatzes
        „Manuell“ die optimale Steigung $m$ zu bestimmen.</li>
      <li>Stelle jetzt einen Term für die Lossfunktion $L$ in Abhängigkeit von $m$ für diese Situation auf.</li>
      <li>Berechne den Wert von $m$, für den die Lossfunktion $L$ minimal ist.
        <p class="hinweis">Hinweis: Erinnere dich, was du über das Bestimmen von Extremstellen von Funktionen gelernt
          hast.</p></li>
      <li>Gib mithilfe deines Ergebnisses die optimale Regressionsgerade an und vergleiche mit der Simulation.
        <p class="hinweis">Erstelle eine Schritt-für-Schritt-Anleitung, wie also die optimale Regressionsgerade berechnet
          wird.</p></li>
    </ol>`,

  newton: `
    <ol>
      <li>Berechne die Nullstelle der Funktion $f(x) = \\frac{1}{3}x^3 - x^2 - \\frac{1}{3}$. Was fällt dir auf?</li>
      <li>Mache dich jetzt mit der Simulation zum Newtonverfahren vertraut. Wähle zunächst die Funktion
        $f(x) = 3\\ln(x) - 5$ mit dem Startwert $x_0 = 0{,}2$ aus. Klicke dich mithilfe des Knopfes „Nächster Schritt“
        langsam durch die Simulation und beschreibe in Schritten, wie das Newtonverfahren funktioniert. Du kannst dein
        Ergebnis mithilfe des Knopfes „Schritte benennen“ überprüfen.</li>
      <li>Zeichne in den abgebildeten Graphen im Kasten „Das Newtonverfahren“ die ersten drei Durchgänge des
        Newtonverfahrens ein.</li>
      <li>Durch den Knopf „Herleitung der Iterationsformel“ kannst du dir anschauen, wie mithilfe des Newtonverfahrens
        rechnerisch die Nullstellen von Funktionen angenähert werden können.</li>
      <li>Wende das Newtonverfahren zweimal an, um die Nullstelle der Funktion $f(x) = \\frac{1}{3}x^3 - x^2 - \\frac{1}{3}$
        anzunähern. Du kannst den Knopf „Rechnung anzeigen“ oder die Tabelle unterhalb des Graphen verwenden, um deine
        Ergebnisse schrittweise zu überprüfen.</li>
      <li>Verwende jetzt die Funktion $f(x) = x^3 - 2x + 2$ und starte das Newtonverfahren mit unterschiedlichen
        Startwerten $x_0$. Findet das Verfahren immer die Nullstellen der Funktion? Verwende nun auch die anderen
        Beispielfunktionen und beobachte, für welche Startwerte das Newtonverfahren funktioniert und für welche es nicht
        funktioniert.</li>
    </ol>`,

  abschluss: `
    <p>In dieser Abschlussaufgabe wird anhand von Klimadaten analysiert, wie KI-Modelle aus Daten lernen können.</p>
    <h3>Aufgabe 1</h3>
    <ol type="a">
      <li>Öffne den Datensatz „CO2-temperatur.csv“ im Reiter „Eigene Daten“ (Knopf unten) oder lade ihn
        <a href="daten/CO2-temperatur.csv" download>hier herunter</a>.</li>
      <li>Finde Korrelationen und Kausalitäten zwischen folgenden Daten: „years since 1850“, „cumulative CO2 emission (in
        billion t)“, „c02-emission(in billion t)“, „change in temperature since 1850“.</li>
      <li>Lasse dir jetzt auf der x-Achse „years since 1850“ und auf der y-Achse „change in temperature since 1850“
        anzeigen. Finde mithilfe der Simulation eine passende Regressionsgerade und gib deren Geradengleichung an.</li>
      <li>Berechne mithilfe deiner Regressionsgeraden den Wert der vorhergesagten Temperatur für 2050 und vergleiche mit
        recherchierten Daten von Wissenschaftlern. Beurteile die Qualität deiner Vorhersage. Solltest du unzufrieden mit
        deiner Vorhersage sein, wähle eine neue Regressionsgerade und erkläre, wie du dabei vorgegangen bist.</li>
      <li>(Optional) Wähle jetzt einen geeigneten Datensatz aus, um mithilfe linearer Regression zu berechnen, wie viel CO2
        insgesamt noch ausgestoßen wird, bis die Erderwärmung $2\\,^\\circ\\mathrm{C}$ erreicht. Beurteile, ob diese
        Vorgehensweise zur Berechnung der CO2-Emissionen sinnvoll ist.</li>
      <li>Sollten in den folgenden Jahren die Klimaschutzmaßnahmen nicht eingehalten werden, gehen Wissenschaftler sogar
        von einem noch schnelleren Anstieg der Temperatur aus. Näherungsweise lässt sich der Temperaturanstieg durch
        folgende Polynomfunktion darstellen:
        $$T(x) = 0{,}000004x^3 - 0{,}00155x^2 + 0{,}2146x - 12{,}375$$
        Dabei steht $x$ für die vergangenen Jahre seit 1850. Berechne mithilfe des Newtonverfahrens einen Näherungswert
        für das Jahr, in dem in diesem Modell $2\\,^\\circ\\mathrm{C}$ erreicht würden.</li>
    </ol>
    <h3>Aufgabe 2</h3>
    <p>Öffne nun den Reiter „Abschlussaufgabe 2 – Zuordnung“. Ordne dort die Beschreibung, wie Maschinen aus Daten lernen,
      auch anhand deiner eigenen Vorgehensweise in Aufgabe 1.</p>
    <p>Erstelle eine Präsentation, die auch mit Einbezug der obigen Aufgaben sowie der Beschreibung des maschinellen
      Lernens in der Simulation mögliche Antworten auf die folgenden Fragen liefert:</p>
    <ol type="a">
      <li>Warum können KI-Modelle falsch liegen?</li>
      <li>Warum ist sehr viel Geld notwendig, um große KI-Modelle zu trainieren?</li>
      <li>Warum kann es gefährlich sein, wenn wenige ausgewählte Menschen die Kontrolle über weit verbreitete KI-Modelle
        haben?</li>
      <li>Warum kann KI vieles (und immer noch mehr) besser als ein Mensch?</li>
    </ol>`,
};

export const LOSS_FORMEL = String.raw`\begin{aligned} L &= (y_1-\hat{y}_1)^2 + (y_2-\hat{y}_2)^2 + \ldots + (y_n-\hat{y}_n)^2 \\ &= (y_1 - (m x_1 + t))^2 + (y_2 - (m x_2 + t))^2 + \ldots + (y_n - (m x_n + t))^2 \end{aligned}`;

export const ZUORDNUNG = [
  'Dem KI-Modell werden große Mengen an Daten bereitgestellt.',
  'Das KI-Modell sucht nach mathematischen Mustern in den Daten.',
  'Das KI-Modell berechnet (teilweise mit gewaltigem) Rechenaufwand den Zusammenhang der Daten.',
  'Für diese Berechnung werden meist auch Algorithmen wie das Newtonverfahren verwendet.',
  'Fachleute überprüfen, ob das Modell bei den Fachleuten bekannten Daten richtige Vorhersagen trifft.',
  'Das KI-Modell wird veröffentlicht und trifft Vorhersagen zu unbekannten Daten.',
];

// Beispieldatensätze für „Eigene Daten“
export const BEISPIELE = [
  { datei: 'daten/CO2-temperatur.csv', name: 'CO₂ und Temperatur (1850–2023)', x: 'years since 1850', y: 'change in temperature since 1850' },
  { datei: 'daten/alkohol-lebenserwartung.csv', name: 'Alkoholkonsum und Lebenserwartung (Länder)' },
  { datei: 'daten/bip-glueck.csv', name: 'Wohlstand und Lebenszufriedenheit (Länder, viele Jahre)', x: 'GDP per capita', y: 'Life satisfaction', filter: { spalte: 'Year', wert: 2019 }, name_spalte: 'Entity' },
];
