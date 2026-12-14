// ------------------------------------------------------------------
// Alle Texte der Oberfläche, die nicht direkt in index.html stehen: Bauteile A–T und Erklärungen
// Bezeichnungen der Bauteile wie in der Bauanleitung des Bausatzes
// ------------------------------------------------------------------

export const TEILE = {
  A: { name: 'Statorspule', text: 'Ein Eisenstreifen mit einer Drahtwicklung in der Mitte. Fließt Strom durch die Wicklung, wird der Eisenstreifen zum Elektromagneten. Er bildet zusammen mit den Polschuhen D und E den feststehenden Teil des Motors (Stator).' },
  B: { name: 'Draht Statorspule – Schleifkontakt', text: 'Kurzes Drahtende der Statorspule. Es führt zur Lötöse M und damit zum Schleifkontakt O.' },
  C: { name: 'Draht Statorspule – Stromquelle', text: 'Langes Drahtende der Statorspule. Es führt zur Stromquelle.' },
  D: { name: 'Stator-Polschuh', text: 'Gebogenes Eisenblech auf dem Ende der Statorspule. Es leitet das Magnetfeld bis dicht an den Rotor heran. Hier entsteht ein Magnetpol des Stators.' },
  E: { name: 'Stator-Polschuh', text: 'Gegenstück zu D auf der anderen Seite des Rotors. Ist D ein Nordpol, so ist E ein Südpol – und umgekehrt.' },
  F: { name: 'Rotorspule', text: 'Der drehbare Elektromagnet: ein flacher Eisenkern aus zwei Blechhälften, der beiderseits der Achse mit Draht umwickelt ist. Seine beiden Enden werden zu Magnetpolen, sobald Strom fließt.' },
  G: { name: 'Drehachse', text: 'Stahlachse, auf der Rotorspule, Stromwender und Antriebsrädchen sitzen. Sie ist in den Stützen Q und R gelagert.' },
  H: { name: 'Draht Rotorspule – Kupferstift', text: 'Ein Drahtende der Rotorspule. Es ist an den Kupferstift J angeschlossen und dreht sich mit.' },
  I: { name: 'Draht Rotorspule – Kupferstift', text: 'Das andere Drahtende der Rotorspule. Es ist an den Kupferstift K angeschlossen und dreht sich mit.' },
  J: { name: 'Kupferstift', text: 'Einer der beiden Kontakte des Stromwenders. Er berührt beim Drehen abwechselnd den Schleifkontakt P und den Schleifkontakt O.' },
  K: { name: 'Kupferstift', text: 'Der zweite Kontakt des Stromwenders, J gegenüber. Wenn J an P liegt, liegt K an O – nach einer halben Drehung ist es umgekehrt.' },
  L: { name: 'Stromwender', text: 'Isolierender Körper auf der Achse, der die Kupferstifte J und K trägt. Er sorgt dafür, dass sich die Stromrichtung in der Rotorspule bei jeder halben Drehung umkehrt (auch Kommutator genannt).' },
  M: { name: 'Lötöse', text: 'Verbindet das Drahtende B der Statorspule mit dem Schleifkontakt O.' },
  N: { name: 'Lötöse', text: 'Verbindet den Draht T von der Stromquelle mit dem Schleifkontakt P.' },
  O: { name: 'Schleifkontakt', text: 'Federnder Messingstreifen. Er schleift an den Kupferstiften des Stromwenders und leitet den Strom zur Lötöse M und weiter zur Statorspule.' },
  P: { name: 'Schleifkontakt', text: 'Federnder Messingstreifen gegenüber von O. Über ihn kommt der Strom von der Stromquelle zum Stromwender.' },
  Q: { name: 'Stütze', text: 'Lagerbock für die Drehachse auf der Seite ohne Stromwender.' },
  R: { name: 'Stütze', text: 'Lagerbock für die Drehachse auf der Seite des Stromwenders.' },
  S: { name: 'Antriebsrädchen', text: 'Hier kann man den Motor anwerfen: Mit dem Finger über das Rädchen wischen. Später könnte hier ein Riemen eine Maschine antreiben.' },
  T: { name: 'Draht zur Stromquelle', text: 'Separates Drahtstück von der Lötöse N zur Stromquelle.' },
  quelle: { name: 'Stromquelle', text: '4,5-V-Flachbatterie. Der kurze Messingstreifen ist der Pluspol, der lange der Minuspol. Dreht man die Batterie um, ist der Motor umgepolt. Vorsicht: Niemals mit Strom aus der Steckdose experimentieren – 230 V können tödlich sein!' },
  platte: { name: 'Grundplatte', text: 'Der Deckel der Schachtel. Die Positionen der Teile sind darauf aufgedruckt.' },
};

export const ERKLAERUNGEN = {
  hauptschluss: {
    titel: 'Was ist ein Hauptschlussmotor?',
    text: [
      'Der Motor hat zwei Elektromagnete: die feststehende Statorspule A und die drehbare Rotorspule F.',
      'Beim Hauptschlussmotor (auch Reihenschlussmotor) sind die beiden Spulen in Reihe geschaltet: Derselbe Strom fließt erst durch die Rotorspule und dann durch die Statorspule.',
      'Weg des Stroms: Stromquelle → T → Lötöse N → Schleifkontakt P → Kupferstift → Rotorspule → anderer Kupferstift → Schleifkontakt O → Lötöse M → B → Statorspule → C → Stromquelle.',
    ],
  },
  stromwender: {
    titel: 'Warum braucht man den Stromwender?',
    text: [
      'Der Rotor ist ein Elektromagnet. Sein Nordpol wird vom Südpol des Stators angezogen und vom Nordpol abgestoßen. Ohne Stromwender würde er sich so lange drehen, bis seine Pole den ungleichnamigen Statorpolen gegenüberstehen – und dann stehen bleiben.',
      'Genau dort wechselt der Stromwender die Anschlüsse: Die Kupferstifte J und K tauschen ihre Schleifkontakte. Dadurch kehrt sich der Strom in der Rotorspule um, ihre Pole tauschen die Plätze.',
      'So wird der Rotor nach jeder halben Drehung wieder in dieselbe Richtung weitergezogen. Das Drehmoment wirkt immer in die gleiche Richtung.',
    ],
  },
  wechselstrom: {
    titel: 'Warum läuft der Motor auch mit Wechselstrom?',
    text: [
      'Stator- und Rotorspule werden vom selben Strom durchflossen. Polt man die Stromquelle um, kehren sich beide Magnetfelder gleichzeitig um.',
      'Aus „Nordpol zieht Südpol an“ wird dann „Südpol zieht Nordpol an“ – die Kräfte und damit die Drehrichtung bleiben gleich. Deshalb läuft der Motor auch mit Wechselstrom, bei dem sich die Richtung des Stroms ständig ändert (Allstrommotor).',
      'Anders beim Gleichstrommotor mit einem Dauermagneten als Stator: Sein Feld bleibt beim Umpolen gleich, nur das Rotorfeld kehrt sich um – er läuft dann rückwärts. Mit Wechselstrom würde er nur zittern.',
    ],
  },
  totpunkt: {
    titel: 'Was ist der Totpunkt?',
    text: [
      'Steht die Rotorspule genau in Richtung der Statorpole (θ = 0° oder 180°), dann ziehen die Statorpole den Rotor nur nach außen, aber nicht zur Seite. Es entsteht kein Drehmoment.',
      'Außerdem liegen die Kupferstifte gerade zwischen den Schleifkontakten – es fließt gar kein Strom.',
      'Steht der Motor im Totpunkt, läuft er nach dem Einschalten nicht von selbst an. Man muss ihn anwerfen: am Rädchen S drehen. Im Lauf schwingt der Rotor durch seinen Schwung über den Totpunkt hinweg.',
    ],
  },
  gegenspannung: {
    titel: 'Warum sinkt der Strom, wenn der Motor schneller wird?',
    text: [
      'Die Rotorspule dreht sich im Magnetfeld des Stators. Dabei wird in ihr eine Spannung induziert – wie in einem Generator.',
      'Diese induzierte Spannung ist der Spannung der Stromquelle entgegengerichtet (Gegenspannung). Je schneller der Motor läuft, desto größer ist sie und desto kleiner wird der Strom.',
      'Beim Anlaufen gibt es noch keine Gegenspannung: Dann fließt der größte Strom (Anlaufstrom). Wird der Motor gebremst, steigt der Strom wieder.',
    ],
  },
  vereinfacht: {
    titel: 'Was ist hier vereinfacht?',
    text: [
      'Feldlinien, Kräfte und Wicklungen sind vereinfacht dargestellt – zum Beispiel sind nicht alle Windungen einzeln gezeichnet, und die Feldlinien zeigen nur die Richtung des Magnetfelds, nicht seinen genauen Verlauf.',
      'Die Rechnung im Hintergrund ist ein einfaches Modell: Statorfeld ∝ I, Rotorfeld ∝ I, Drehmoment ∝ I² · sin θ. Die Selbstinduktion der Spulen und die Funken an den Kontakten werden nicht berücksichtigt.',
      'Bei Echtzeit dreht sich der Motor so schnell (über 2000 Umdrehungen pro Minute), dass der Bildschirm die Drehung nicht mehr richtig zeigen kann. Dafür gibt es die Zeitlupe.',
    ],
  },
};

// Kurzerklärungen zu den Anzeigen (Knopf „i“ daneben)
export const ANZEIGEN = {
  strom: { titel: 'Stromfluss', text: ['Leuchtende Punkte wandern entlang des Stromwegs. Je größer die Stromstärke, desto schneller. In der Rotorspule kehrt sich die Richtung bei jeder halben Drehung um, in der Statorspule nicht.', 'Technische Stromrichtung: vom Pluspol zum Minuspol. Die Elektronen bewegen sich in Wirklichkeit andersherum, vom Minuspol zum Pluspol.'] },
  stator: { titel: 'Statorfeld', text: ['Feldlinien des Magnetfelds, das die Statorspule A erzeugt. Die Polschuhe D und E leiten es zum Rotor. Der Polschuh, aus dem die Feldlinien austreten, ist ein Nordpol (rot), der andere ein Südpol (grün).', 'Gestrichelt: Rückweg des Magnetfelds durch das Eisen von A.'] },
  rotor: { titel: 'Rotorfeld', text: ['Magnetfeld der Rotorspule F mit ihren Polen (Nordpol rot, Südpol grün). Wenn der Stromwender umschaltet, blinkt der Rotor kurz auf: Seine Pole haben die Plätze getauscht.'] },
  kraefte: { titel: 'Kräfte und Drehmoment', text: ['Pfeile an den Rotorpolen: Kräfte der Statorpole, die den Rotor zur Seite ziehen bzw. drücken. Der gebogene Pfeil an der Achse zeigt das Drehmoment. Je länger die Pfeile, desto größer.', 'Gleichnamige Pole stoßen sich ab, ungleichnamige ziehen sich an.'] },
  schnitt: { titel: 'Schnittansicht', text: ['Blick entlang der Achse von der Seite des Rädchens S. Links der Polschuh E, rechts D, in der Mitte der Rotor. Oben links klein: der Stromwender mit den Kupferstiften J, K und den Schleifkontakten O, P.'] },
  diagramm: { titel: 'Drehmoment-Diagramm', text: ['Drehmoment auf den Rotor in Abhängigkeit vom Drehwinkel θ (bei gleichbleibender Stromstärke). Der senkrechte Strich zeigt die aktuelle Stellung. Grau: Totpunkte, an denen die Kupferstifte keinen Kontakt haben.', 'Mit richtig montiertem Stromwender ist das Drehmoment nie negativ – es zieht den Rotor immer in dieselbe Richtung.'] },
  justieren: { titel: 'Stromwender und Schleifkontakte justieren', text: ['Der Stromwender muss so auf der Achse sitzen, dass die Ebene der Kupferstifte J und K senkrecht auf der Rotorspule steht. Ist er verdreht, wechselt die Stromrichtung an der falschen Stelle.', 'Die Schleifkontakte müssen die Stifte sicher berühren, dürfen aber nicht zu stark drücken – sonst bremst die Reibung den Motor.'] },
};

// Kurzmeldung oben im Bedienfeld
export const STATUS = {
  aus: 'Strom aus. Schalte die Stromquelle ein.',
  totpunkt: 'Der Rotor steht im Totpunkt: Die Kupferstifte haben keinen Kontakt, es fließt kein Strom. Wirf den Motor an!',
  kontaktFehlt: 'Es fließt kein Strom: Die Schleifkontakte berühren die Kupferstifte nicht.',
  steht: 'Der Motor steht still, obwohl Strom fließt. Woran könnte das liegen?',
  laeuft: 'Der Motor läuft.',
  laeuftAn: 'Der Motor läuft an.',
  schritt: 'Einzelschritt: Drehe den Rotor mit den Schrittknöpfen weiter.',
  keineSpannung: 'Die Spannung ist auf 0 V gestellt.',
  anleitung: 'Bauanleitung geöffnet. Strom gibt es erst, wenn der Motor fertig aufgebaut ist.',
};

export const KOMMUTATOR_TEXT = { 1: 'J an P, K an O', [-1]: 'K an P, J an O', 0: 'kein Kontakt (Totpunkt)' };

// Bauanleitung (Fenster „Bauanleitung“, anleitung.js): Wortlaut der Bauanleitung des Bausatzes, leicht gekürzt.
// Jeder Absatz ist ein Arbeitsschritt mit eigener Animation (ABLAUF in anleitung.js, gleiche Reihenfolge).
// ansicht: Kameraansicht zu Beginn (szene.js), teile: Teile des Schritts
export const ANLEITUNG = [
  {
    kurz: 'Vorbereitung', titel: 'Vorbereitung', ansicht: 'start', teile: [],
    absaetze: [
      'Sie benötigen zusätzlich folgende Materialien: Stromquelle (ca. 3–5 Volt Gleich- oder Wechselspannung, z. B. 4,5-V-Batterie), Schere, feinkörniges Schmirgelpapier (beides auch zum Abisolieren des Drahtes), Kreuzschlitz-Schraubendreher, kleine Zange (Flachzange oder Rundzange), Nähmaschinenöl, eventuell Lötzeug.',
      'Der Motor wird auf die Grundplatte (Deckel der Schachtel) montiert. Dort sind die Positionen der einzelnen Teile bereits abgebildet. Achten Sie darauf, keine Kleinteile zu verlieren, am besten lassen Sie die nicht benötigten Teile in der Schachtel liegen!',
    ],
  },
  {
    kurz: 'Stator', titel: '1. Stator', ansicht: 'werkbank', teile: ['A', 'B', 'C', 'T', 'D', 'E'],
    absaetze: [
      'Wickeln Sie den Draht vorsichtig ab, so dass er sich nicht verheddert. (Tipp: Nehmen Sie eine Stuhllehne zu Hilfe!) Teilen Sie ihn in zwei gleich lange Stücke.',
      'Schneiden Sie von einer Hälfte des Drahtes ein ca. 10 cm langes Stück ab und legen Sie es beiseite.',
      'Wickeln Sie den Rest der Drahthälfte gleichmäßig und straff auf den Kern der Statorspule A. Lassen Sie dabei ein Drahtende B ca. 5 cm, das andere Drahtende C ca. 10 cm überstehen.',
      'Schaben Sie von den Drahtenden B und C mit Schmirgelpapier oder der Schere ca. 2 cm der Isolierung ab, bis der Kupferdraht völlig blank ist.',
      'Legen Sie den Kern des Stators A auf die Grundplatte (Position A), stellen Sie die Polschuhe des Stators D und E darauf und befestigen Sie den Stator mit Schrauben auf der Grundplatte.',
    ],
  },
  {
    kurz: 'Rotor', titel: '2. Rotor', ansicht: 'rotorNah', teile: ['G', 'F', 'H', 'I'],
    absaetze: [
      'Legen Sie die beiden Hälften des Kerns der Rotorspule F über die Drehachse G.',
      'Umwickeln Sie ihn gleichmäßig und straff mit der anderen Hälfte des Drahtes. Achten Sie dabei darauf, dass der Draht über beide Seiten des Kerns annähernd gleich verteilt wird, und dass Sie bei einem Seitenwechsel unbedingt die Richtung der Wicklung beibehalten!',
      'Die Drahtenden H und I sollen ca. 3 cm überstehen. Schaben Sie mit Schmirgelpapier oder der Schere jeweils ca. 1 cm der Drahtenden blank.',
    ],
  },
  {
    kurz: 'Stromwender', titel: '3. Stromwender', ansicht: 'werkbank', teile: ['J', 'K', 'L'],
    absaetze: [
      'Nun zum vielleicht schwierigsten Teil des Zusammenbaus: Biegen Sie mit der Zange an die beiden Kupferstifte J und K je eine kleine Öse oder einen Haken.',
      'Ziehen Sie die Drahtenden der Rotorspule H und I durch die Ösen, so dass ein guter elektrischer Kontakt entsteht (eventuell löten!).',
      'Stecken Sie die Stifte in die Bohrungen des Stromwenders L und biegen Sie die Enden um. Schieben Sie die Drehachse G durch den Stromwender.',
      'Sorgen Sie dafür, dass die Drahtenden der Rotorspule H und I die Drehachse G nicht berühren. (Kurzschlussgefahr!)',
      'Drehen Sie den Stromwender L so, dass die Ebene, in der die Kupferstifte J und K liegen, senkrecht auf der Rotorspule F steht.',
    ],
  },
  {
    kurz: 'Schleifkontakte', titel: '4. Schleifkontakte', ansicht: 'kontakte', teile: ['B', 'M', 'O', 'T', 'N', 'P'],
    absaetze: [
      'Verbinden Sie das kürzere Ende B des Drahtes der Statorspule elektrisch leitend mit der Fahne der Lötöse M (eventuell löten!).',
      'Befestigen Sie den Schleifkontakt O und die Lötöse M mit einer Schraube an der Grundplatte. (Ob der Schleifkontakt oder die Lötöse oben zu liegen kommt, ist nicht von Bedeutung.)',
      'Schaben Sie die Enden des beiseitegelegten Drahtstücks T mit Schmirgelpapier oder der Schere ca. 2 cm blank und verbinden Sie den Draht leitend mit der Fahne der anderen Lötöse N.',
      'Schrauben Sie den Schleifkontakt P und die Lötöse N auf die Grundplatte.',
    ],
  },
  {
    kurz: 'Endmontage', titel: '5. Endmontage', ansicht: 'werkbank', teile: ['Q', 'R', 'S', 'C', 'T'],
    absaetze: [
      'Stecken Sie die Drehachse G in die Stützen Q und R, und schrauben Sie diese an der Grundplatte fest (Position Q bzw. R).',
      'Stecken Sie das Antriebsrädchen S auf die Drehachse G.',
      'Überprüfen Sie zuletzt nochmals die Stabilität der gesamten Anordnung.',
      'Stellen Sie die Schleifkontakte O und P so ein, dass sie den Kontakt mit den Stiften J und K im Stromwender gut schließen. Der Andruck soll jedoch so leicht sein, dass sich die Achse fast frei drehen kann.',
      'Ölen Sie die Drehlager.',
      'Schließen Sie die Drahtenden C und T an die Stromquelle an, und setzen Sie den Motor mit dem Antriebsrädchen S in Gang!',
      'Warnhinweis: Experimentieren Sie niemals mit Strom direkt aus der Steckdose. Die Spannung im Haushalt beträgt 230 V ~ und kann tödlich sein!',
    ],
  },
];

// Erklärtexte, die in der Bauanleitung beim passenden Arbeitsschritt aufploppen (anleitung.js), und die Beschriftung
// der Drahtstücke auf dem Tisch: Welcher Draht wird wofür verwendet?
export const DRAHT_HINWEISE = {
  teilen: 'Den Draht halbieren: Aus dem Drahtring werden zwei gleich lange Hälften. Hälfte 1 ist für die Statorspule A (Schritt 1), Hälfte 2 für die Rotorspule F (Schritt 2).',
  abschneiden: 'Von Hälfte 1 werden ca. 10 cm abgeschnitten und beiseitegelegt – daraus wird später Draht T (Schritt 4). Der Rest von Hälfte 1 ist jetzt kürzer als Hälfte 2.',
  stator: 'Für die Statorspule A wird der kürzere Rest von Hälfte 1 verwendet.',
  rotor: 'Für die Rotorspule F wird die längere Drahthälfte verwendet: Hälfte 2.',
  drahtT: 'Jetzt kommt das beiseitegelegte 10-cm-Stück aus Schritt 1 zum Einsatz: Es wird Draht T.',
};
export const DRAHT_BESCHRIFTUNG = {
  haelfte1: 'Hälfte 1 → Statorspule A',
  haelfte1Kurz: 'Hälfte 1 (kürzer) → Statorspule A',
  haelfte2: 'Hälfte 2 → Rotorspule F',
  haelfte2Lang: 'Hälfte 2 (länger) → Rotorspule F',
  stueckT: '10 cm → Draht T (Schritt 4)',
};
