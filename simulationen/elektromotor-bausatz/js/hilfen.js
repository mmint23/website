// ------------------------------------------------------------------
// Hilfsfunktionen für die 3D-Darstellung
// ------------------------------------------------------------------
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function addMesh(geometry, material, parent) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Gebogenes Blech: Mittellinie als Profil [[z, y], …] in der yz-Ebene, Dicke senkrecht dazu, Breite entlang x
 * (um x = 0 zentriert). So entstehen Polschuhe, Stützen, Schleifkontakte und der Eisenstreifen A.
 */
export function bandGeometry(profil, dicke, breite) {
  const n = profil.length;
  const normalen = profil.map((p, i) => {
    const a = profil[Math.max(0, i - 1)], b = profil[Math.min(n - 1, i + 1)];
    const dz = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dz, dy) || 1;
    return [-dy / l, dz / l];
  });
  const links = profil.map((p, i) => new THREE.Vector2(p[0] + normalen[i][0] * dicke / 2, p[1] + normalen[i][1] * dicke / 2));
  const rechts = profil.map((p, i) => new THREE.Vector2(p[0] - normalen[i][0] * dicke / 2, p[1] - normalen[i][1] * dicke / 2));
  const shape = new THREE.Shape([...links, ...rechts.reverse()]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: breite, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -breite / 2);
  geo.rotateY(-Math.PI / 2);   // Profil-x → Welt-z, Extrusion → Welt-x
  geo.computeVertexNormals();
  return geo;
}

/** Kreisbogen als Profil [[z, y], …] um (zc, yc): Winkel ψ von +z aus zur +y-Seite gezählt */
export function bogen(r, von, bis, n = 24, zc = 0, yc = 0) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const psi = von + (bis - von) * i / n;
    pts.push([zc + r * Math.cos(psi), yc + r * Math.sin(psi)]);
  }
  return pts;
}

/** Glattes Profil durch Stützpunkte [[z, y], …] */
export function glatt(stuetzen, n = 40) {
  const kurve = new THREE.CatmullRomCurve3(stuetzen.map(([z, y]) => new THREE.Vector3(z, y, 0)));
  return kurve.getPoints(n).map(p => [p.x, p.y]);
}

// Abgerundetes Rechteck als „Superellipse“: Punkt beim Umlaufwinkel φ mit den Halbachsen a (x) und b (y)
const se = v => Math.sign(v) * Math.pow(Math.abs(v), 0.3);
export const ringPunkt = (a, b, phi) => [a * se(Math.cos(phi)), b * se(Math.sin(phi))];

/**
 * Wicklung um die z-Achse: Kern (abgerundeter Block) und darauf einzelne sichtbare Windungen.
 * a, b: Halbachsen in x und y; von, bis: Bereich auf der z-Achse.
 */
export function wicklungGeometrien(a, b, von, bis, drahtR = 0.42) {
  const kernForm = new THREE.Shape();
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const [x, y] = ringPunkt(a - drahtR, b - drahtR, i / n * Math.PI * 2);
    if (i === 0) kernForm.moveTo(x, y); else kernForm.lineTo(x, y);
  }
  const kern = new THREE.ExtrudeGeometry(kernForm, { depth: bis - von, bevelEnabled: false });
  kern.translate(0, 0, von);

  const windungen = [];
  const anzahl = Math.max(2, Math.floor((bis - von) / (2 * drahtR * 1.05)));
  for (let k = 0; k < anzahl; k++) {
    const z = von + drahtR + (bis - von - 2 * drahtR) * k / (anzahl - 1);
    const punkte = [];
    for (let i = 0; i < 32; i++) {
      const [x, y] = ringPunkt(a, b, i / 32 * Math.PI * 2);
      punkte.push(new THREE.Vector3(x, y, z));
    }
    windungen.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte, true), 48, drahtR, 5, true));
  }
  return { kern, windungen: mergeGeometries(windungen) };
}

/**
 * Draht (Rohr) entlang einer Kurve: isoliert, nur an den angeschlossenen Enden ein kurzes blankes Stück.
 * blankEnden: welche Enden abisoliert sind – 'beide', 'anfang' (Kurvenanfang) oder 'ende'. Wo der Draht aus einer
 * Spule kommt, ist er nicht abisoliert.
 */
export function drahtGeometrien(kurve, r = 0.6, blank = 0.05, blankEnden = 'beide') {
  const teil = (t0, t1, n) => new THREE.CatmullRomCurve3(
    Array.from({ length: n + 1 }, (_, i) => kurve.getPointAt(Math.min(1, Math.max(0, t0 + (t1 - t0) * i / n)))));
  const anfang = blankEnden !== 'ende', ende = blankEnden !== 'anfang';
  const enden = [];
  if (anfang) enden.push(new THREE.TubeGeometry(teil(0, blank + 0.01, 4), 6, r * 0.6, 6, false));
  if (ende) enden.push(new THREE.TubeGeometry(teil(1 - blank - 0.01, 1, 4), 6, r * 0.6, 6, false));
  return {
    isoliert: new THREE.TubeGeometry(teil(anfang ? blank : 0, ende ? 1 - blank : 1, 40), 80, r, 8, false),
    enden: mergeGeometries(enden),
  };
}

// Kleine Animationen (Kamera, Einzelschritt): in jedem Bild von main.js weitergeschaltet
const tweens = new Set();
export function tween(dauer, update, fertig) {
  const t = { zeit: 0, dauer, update, fertig };
  tweens.add(t);
  return () => tweens.delete(t);
}
export function tweensWeiter(dt) {
  for (const t of tweens) {
    t.zeit = Math.min(t.dauer, t.zeit + dt);
    const k = t.zeit / t.dauer;
    t.update(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);   // sanft an- und auslaufen
    if (t.zeit >= t.dauer) {
      tweens.delete(t);
      t.fertig?.();
    }
  }
}
export const tweenLaeuft = () => tweens.size > 0;

// Zahl mit deutschem Dezimalkomma
export const formatNumber = (value, digits) => value.toFixed(digits).replace('.', ',').replace(/^-/, '−');
