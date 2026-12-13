// ------------------------------------------------------------------
// Gemeinsam genutzte Materialien
// ------------------------------------------------------------------
import * as THREE from 'three';
import { COLORS } from './config.js';

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, ...extra });

export const mat = {
  iron: std(0x9aa1a8, { metalness: 0.75, roughness: 0.38 }),         // verzinktes Eisenblech
  steel: std(0xc3c9cf, { metalness: 1, roughness: 0.25 }),           // Achse
  coil: std(COLORS.wire, { metalness: 0.45, roughness: 0.32 }),       // Wicklungen: derselbe grün isolierte Draht
  coilCore: std(0x1d5e27, { metalness: 0.3, roughness: 0.5 }),
  copper: std(0xd07a3a, { metalness: 1, roughness: 0.3 }),            // blanke Drahtenden, Kupferstifte
  wire: std(COLORS.wire, { metalness: 0.45, roughness: 0.32 }),       // isolierte Anschlussdrähte (Enden blank: copper)
  brass: std(0xd2ae55, { metalness: 1, roughness: 0.32 }),
  insulator: std(0xf1ece0, { roughness: 0.55 }),                      // Stromwender, Rädchen
  plate: std(0xf3f0e8, { roughness: 0.85 }),                          // Deckel der Schachtel
  table: std(0xc8a27a, { roughness: 0.8 }),
  screw: std(0xb0b6bc, { metalness: 1, roughness: 0.3 }),
  slot: std(0x3a3f44, { roughness: 0.6 }),
  housing: std(0x3d4a5c, { roughness: 0.55 }),
  socketPlus: std(0xc62828, { roughness: 0.45 }),
  socketMinus: std(0x26292d, { roughness: 0.45 }),
  north: std(COLORS.north, { roughness: 0.5 }),
  south: std(COLORS.south, { roughness: 0.5 }),
};

// Polschuhe D und E: eigene Materialien, damit sie sich durchsichtig schalten lassen
export const matShoe = mat.iron.clone();
matShoe.transparent = true;

// Kupferstifte und Schleifkontakte: eigene Materialien, damit der berührende Stift aufleuchten kann
export const matPin = { J: mat.copper.clone(), K: mat.copper.clone() };
export const matContact = { O: mat.brass.clone(), P: mat.brass.clone() };
