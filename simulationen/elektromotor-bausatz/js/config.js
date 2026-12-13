// ------------------------------------------------------------------
// Maße, Farben und Physik-Parameter an einer Stelle
// Einheit der Szene: 1 = 1 mm. Grundplatte in der xz-Ebene (Oberseite y = 0), y nach oben,
// Drehachse G entlang x. Auf der −x-Seite Stütze R, Stromwender L, Schleifkontakte O/P, Lötösen M/N und
// Antriebsrädchen S, auf der +x-Seite Stütze Q. Statorspule A liegt entlang z unter dem Rotor, Polschuh D vorne (+z),
// E hinten (−z) – das Statorfeld verläuft also entlang z.
// ------------------------------------------------------------------
const deg = d => d * Math.PI / 180;

export const GEO = {
  plate: { w: 180, d: 110, h: 3, x: 12, radius: 6 },
  tableY: -3,                 // Tischplatte unter der Grundplatte
  axisY: 45,                  // Höhe der Drehachse über der Platte
  rotorX: 20,                 // Mitte von Rotor und Stator

  axle: { r: 1.5, from: -44, to: 64 },

  // Rotor F: flacher Eisenkern aus zwei Blechhälften entlang der magnetischen Achse u (kein Doppel-T-Anker mit
  // gewölbten Polschuhen), beiderseits der Achse bewickelt; die beiden Enden des Kerns sind die Pole
  rotor: {
    r: 20,                    // halbe Länge des Kerns (Abstand der Kernenden von der Achse)
    poleLength: 2.5,          // unbewickeltes Ende des Kerns (Polfläche)
    webThick: 5.4,            // beide Blechhälften mit der Achse dazwischen
    webWidth: 16,             // Breite des Kerns entlang der Achse
    coilFrom: 3.5, coilTo: 17.5,  // Wicklung beiderseits der Achse (Abstand von der Achse entlang u)
    coilHalfX: 10, coilHalfY: 4.6,
  },
  gap: 1.5,                   // Luftspalt zwischen Rotor und Stator-Polschuhen

  // Stator: Eisenstreifen A mit Buckel in der Mitte (dort die Wicklung), Polschuhe D und E darauf verschraubt
  stator: {
    length: 92, width: 16, thick: 1.2,
    humpHalf: 19, humpHeight: 8,
    coilHalfZ: 15, coilHalfX: 10.5, coilHalfY: 3.6,
    shoeWidth: 18, shoeThick: 1.5, shoeArc: deg(110),
    footFrom: 32, footTo: 46,  // Fuß der Polschuhe auf den Enden von A (Abstand von der Mitte)
  },

  // Stromwender L: Nabe mit zwei Scheiben, Kupferstifte J und K parallel zur Achse
  comm: { x: -14, length: 12, hubR: 2.6, discR: 6.2, discThick: 1.5, pinOffset: 4.5, pinR: 0.75 },

  // Schleifkontakte O (hinten, −z) und P (vorne, +z) mit den Lötösen M und N unter dem Fuß
  contacts: { x: -14, width: 5, thick: 0.5, footFrom: 26, footTo: 36 },

  supportQ: { x: 58, foot: 1 },    // Fuß zeigt nach +x
  supportR: { x: -28, foot: -1 },  // Fuß zeigt nach −x
  support: { height: 54, width: 14, thick: 1.5, footLength: 14 },

  pulley: { x: -37, r: 8, width: 6 },

  battery: { x: 150, z: 4, w: 62, h: 65, d: 22, pol: 14 },   // 4,5-V-Flachbatterie rechts neben der Platte (pol: Abstand der Pole von der Mitte)
};

// Farben (Schulkonvention: Nordpol rot, Südpol grün)
export const COLORS = {
  north: 0xd32f2f,
  south: 0x2e7d32,
  statorField: 0x1565c0,
  rotorField: 0x8e24aa,
  current: 0xffb300,
  electron: 0x1e88e5,
  force: 0xd84315,
  wire: 0x2f9a3e,              // grün isolierter (lackierter) Kupferdraht wie im Bausatz – Anschlussdrähte und Wicklungen
};

// Physik (physik.js). Größen in SI-Einheiten. Kalibriert so, dass der Motor bei 4,5 V in unter einer Sekunde auf etwa
// 2500 U/min kommt (Anlaufstrom 2,5 A, im Leerlauf deutlich weniger) und nach dem Ausschalten in etwa 1 s ausläuft
// – wie ein kleiner, leichter Lehrmotor. (In der Zeitlupe 1 : 50 dauert das Auslaufen entsprechend etwa 50 s.)
export const PHYS = {
  U0: 4.5,                    // Standardspannung in V
  R: 1.8,                     // Widerstand von Stator- und Rotorwicklung zusammen in Ω
  kE: 0.021,                  // Gegenspannung = kE · ω · I (Reihenschluss: Feld ∝ I) in Ω·s
  kT: 0.004,                  // Drehmoment = kT · I² · sin θ · c in N·m/A²
  J: 2e-6,                    // Trägheitsmoment Rotor + Achse + Rädchen in kg·m²
  b: 1.2e-6,                  // geschwindigkeitsabhängige Reibung (Luft, Lager) in N·m·s
  Tc0: 3e-4,                  // Lagerreibung (Haft-/Gleitreibung) in N·m
  kP: 0.03,                   // Reibung der Schleifkontakte: kP · p⁶ (bei p = 1 bleibt der Motor stehen)
  pMin: 0.15,                 // darunter berühren die Schleifkontakte die Stifte nicht mehr
  pStd: 0.4,                  // Anpressdruck nach dem Justieren
  dirt: 1.5e-3,                // zusätzliche Reibung durch verschmutzte Kontakte in N·m
  // Winkelbereich um den Totpunkt ohne Kontakt. Passt zur Geometrie: Die Schleifkontakte federn in Ruhe so weit nach
  // innen, dass ein Kupferstift sie nur außerhalb dieses Bereichs erreicht (physik.js: kontaktInnen, modell.js)
  alphaGap: deg(70),
  dt: 1 / 5000,               // fester Zeitschritt der Simulation in s
  maxSteps: 2000,             // höchstens so viele Schritte pro Bild
};

// Zeitlupe: Faktor für die Simulationszeit (die Drehzahlanzeige zeigt immer die echte Drehzahl)
export const ZEITLUPE = [
  { id: '1', faktor: 1, text: 'Echtzeit' },
  { id: '10', faktor: 1 / 10, text: '1 : 10' },
  { id: '50', faktor: 1 / 50, text: '1 : 50' },
  { id: '200', faktor: 1 / 200, text: '1 : 200' },
  { id: 'schritt', faktor: 0, text: 'Schritt' },
];

export const START_THETA = deg(60);   // Startstellung des Rotors (außerhalb des Totpunkts)
export const STEP = deg(45);           // Einzelschritt
export const ANWERFEN = 70;            // „Anwerfen“: Drehimpuls in rad/s (echte Zeit)
