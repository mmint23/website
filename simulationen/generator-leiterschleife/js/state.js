// ------------------------------------------------------------------
// Zustand der Simulation (wird vom Bedienfeld geändert und von Physik und Darstellung gelesen)
// ------------------------------------------------------------------
export const state = {
  wind: 8,            // Windgeschwindigkeit in m/s (Antrieb „Wind“: Rotor einer Windkraftanlage auf derselben Welle)
  drive: 'speed',     // Antrieb: 'speed' (Drehzahl-Regler), 'crank' (Handkurbel) oder 'wind' (Rotor wie im Windpark)
  speed: 0.5,         // Drehzahl-Regler in Umdrehungen pro Sekunde (vorwärts positiv)
  northLeft: true,    // von vorne gesehen Nordpol links, Südpol rechts (im Aufbau: Nordpol bei −z, config.js)
  coil: false,        // Spule mit COIL.TURNS Windungen statt einer einzelnen Leiterschleife
  kommutator: false,  // Kommutator statt Schleifringe (Knopf im Modell bzw. im Erklärmodus; kommutator.js)
  bauteileZeigen: false, // Ablage mit den Spulen auf dem Tisch zeigen (Knopf; dann auch die Auswahl „Auf der Welle“)
  bauteil: 'schleife', // auf der Welle: 'schleife' (Leiterschleife), 'spule' (ANKER.TURNS Windungen) oder 'eisen' (mit Eisenkern);
                      // null während eines Tauschs, solange das alte abgelegt und das neue noch nicht eingesetzt ist
  range: 3,           // Messbereich in mV (±3 mV; ab 300 im Volt-Bereich, config.js)
  display: 'meter',   // angeschlossen: 'meter' (Zeigermessgerät), 'led' (Gedankenexperiment) oder 'lamp' (Glühlampe)
  meterToo: false,
  meterDrehung: 0,    // Messgerät aus der Grundstellung um die Senkrechte gedreht (rad, am Gehäuse ziehen; ziehen.js)    // bei der Glühlampe: Messgerät parallel dazu angeschlossen
  slowMotion: false,
  showPlot: false,
  showSketch: false,  // 2D-Skizze, Blick von hinten entlang der Welle (skizze.js; rechts und im Erklärmodus)
  sketchLarge: false, // ... vergrößert (Knopf „Größer“)    // U-t-Diagramm einblenden (per Knopf, rechts und im Erklärmodus)
  hold: false,        // Schleife festgehalten: dreht sich nur per Kurbel oder Drehwinkel-Regler, bleibt dann stehen
  paused: false,      // Bewegung angehalten (Pfeile zeigen den Augenblick)
  explain: false,     // Erklärmodus: Elektronen in der Schleife, einblendbare Größen
  magnetGlass: false, // Erklärmodus: Magnet durchsichtig (Schleife auch durch den vorderen Pol zu sehen)
  sideView: false,    // Ansicht von vorne (entlang der Welle, im Modell und im Erklärmodus); aus, sobald man die Ansicht selbst dreht
  showB: false,       // Erklärmodus: Feldlinien, Pfeile v und F_L, Elektronen (zu Beginn aus)
  showV: false,
  showF: false,
  showElectron: false,       // einzelnes Elektron (vordere Längsseite)
  showTwoElectrons: false,   // zwei Elektronen: je eines in der Mitte von Längsseite A und B (beim Drehen oben/unten)
  showManyElectrons: false,  // viele Elektronen über die ganze Schleife (von Ende zu Ende), mit Atomrümpfen
  showRings: false,          // Erklärmodus: Schleifringe mit Bürsten (zu Beginn offene Enden)
  explainKomm: false,        // Erklärmodus „Erklärung: Kommutator“: Kommutator angebaut, Bürsten an einem Stromkreis mit
                             // zwei offenen Enden (Klemmen)
  showKlemmenPole: false,    // ... „+“ und „−“ an den beiden Enden des Stromkreises zeigen
};

// Schülermodus (z. B. für eine Lehrprobe): Erklärmodus ohne den Knopf für die Lorentzkraft F_L – die Schüler sollen
// sie selbst herausfinden, statt dass die Simulation sie vorwegnimmt. Tafel, Teilen und Live-Steuerung wie immer.
// Mit ?schueler in der Adresse (QR-Code) ist er fest eingeschaltet (Schülergerät); sonst schaltet ihn die Lehrkraft
// mit dem Knopf „Schülermodus“ um (bedienfeld.js). Er gehört zum Gerät und wird nicht live übertragen.
const imLink = new URLSearchParams(globalThis.location?.search ?? '').has('schueler');
export const modus = { schueler: imLink, festgelegt: imLink };

// Aus dem Windpark gekommen (?von=windpark&wind=…): Antrieb „Wind“ mit dem Wind von dort. Ohne Windpark im
// Browser (Tests) bleibt alles wie oben.
export const ausWindpark = new URLSearchParams(globalThis.location?.search ?? '').get('von') === 'windpark';
if (ausWindpark) {
  const wind = Number(new URLSearchParams(location.search).get('wind'));
  if (Number.isFinite(wind)) state.wind = Math.min(20, Math.max(0, wind));
  state.drive = 'wind';
}
