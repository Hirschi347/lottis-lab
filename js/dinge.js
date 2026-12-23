// Kleine Sachen: Charms, Früchte, Gesichter, Füllungen, Add-ins. Neues Teil = neuer Eintrag in der Liste.
import * as THREE from 'three';
import { Bau, mats, leinwand } from './bauen.js';
import { formNetz } from './formen.js';

export const PASTELL = ['#ffb3cf', '#ffd1e0', '#d9c2ff', '#b9a5f0', '#bfe3ff', '#b8efd9', '#fff0a8', '#ffcfa3', '#ffffff'];
export const FARBEN = ['#ff9dc4', '#ffc4da', '#ff8f9e', '#ffb38f', '#ffe08a', '#c6efb0', '#a5e8d6', '#a8d8ff', '#b7b4ff', '#d6b8ff', '#fffaf2', '#c99a78'];
const mini = (n, fein) => formNetz(n, fein);
const lager = {};
const einmal = (k, f) => (lager[k] ??= f());

/** Deko zum Draufsetzen. Steht auf y = 0, Größe ungefähr 0.4 */
export const DEKO = {
  schleife: { f: () => { const b = new Bau(); for (const s of [-1, 1]) { b.kugel('#ff8fba', 0.15, s * 0.15, 0.1, 0, 1.05, 0.55, 0.85); b.kugel('#ff79ab', 0.06, s * 0.17, 0.15, 0, 1.2, 0.5, 0.8); b.add(new THREE.CapsuleGeometry(0.045, 0.14, 4, 10), '#ff8fba', s * 0.09, 0.05, 0.16, Math.PI / 2, 0, s * -0.45, 1, 1, 0.6); } return b.kugel('#ffb5d1', 0.075, 0, 0.12, 0); } },
  herz: { f: () => new Bau().add(mini('herz', 22), '#ff7fae', 0, 0, 0, 0, 0, 0, 0.19) },
  stern: { f: () => new Bau().add(mini('stern', 24), '#ffe27a', 0, 0, 0, 0, 0, 0, 0.18) },
  blume: { f: () => { const b = new Bau(); for (let i = 0; i < 5; i++) { const w = (i * Math.PI * 2) / 5; b.kugel('#ffffff', 0.095, Math.cos(w) * 0.12, 0.05, Math.sin(w) * 0.12, 1, 0.5, 1, 14); } return b.kugel('#ffd86b', 0.07, 0, 0.08, 0, 1, 0.7, 1, 14); } },
  erdbeere: { f: () => { const b = new Bau().dreh('#ff5d78', [[0, 0], [0.13, 0.015], [0.185, 0.08], [0.16, 0.19], [0.09, 0.3], [0, 0.345]], 0, 0, 0); for (let i = 0; i < 22; i++) { const h = 0.06 + (i / 22) * 0.24, w = i * 2.4, r = h < 0.1 ? 0.178 : 0.186 - (h - 0.09) * 0.52; b.kugel('#ffe6a3', 0.012, Math.cos(w) * r, h, Math.sin(w) * r, 1, 1.4, 1, 6); } return b; } },
  kirsche: { f: () => { const b = new Bau(); for (const [x, z] of [[-0.11, 0], [0.11, 0.03]]) { b.kugel('#f0436a', 0.115, x, 0.1, z); b.add(new THREE.CylinderGeometry(0.011, 0.011, 0.27, 6), '#86b56b', x * 0.52, 0.3, z, 0, 0, x * 3.4); } return b.kugel('#a4d68b', 0.06, 0.07, 0.43, 0, 1.4, 0.35, 0.8, 12); } },
  blaubeere: { f: () => new Bau().kugel('#7f8fe0', 0.11, 0, 0.1, 0).ring('#5f6cc0', 0.035, 0.014, 0, 0.2, 0, Math.PI / 2) },
  haeschen: { f: () => new Bau().add(mini('hase', 26), '#ffffff', 0, 0, 0, 0, 0, 0, 0.17) },
  baerchen: { f: () => new Bau().add(mini('baer', 26), '#e8bf98', 0, 0, 0, 0, 0, 0, 0.17) },
  perle: { f: () => new Bau().kugel('#fff3f8', 0.09, 0, 0.07, 0) },
  sahne: { f: () => { const b = new Bau(); [[0.17, 0.05], [0.135, 0.13], [0.09, 0.205], [0.045, 0.265]].forEach(([r, y]) => b.ring('#fffaf5', r * 0.62, r * 0.45, 0, y, 0, Math.PI / 2)); return b.kugel('#fffaf5', 0.035, 0, 0.31, 0, 1, 1.5, 1, 10); } },
};
const strich = (g, f) => { g.strokeStyle = g.fillStyle = f; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 9; };
const wange = (g, x) => { g.fillStyle = 'rgba(255,130,165,.55)'; g.beginPath(); g.ellipse(x, 86, 17, 11, 0, 0, 7); g.fill(); };
const punkt = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const GESICHTER = {
  gesicht1: (g) => { wange(g, 34); wange(g, 222); strich(g, '#5a3a48'); punkt(g, 78, 58, 11); punkt(g, 178, 58, 11); g.beginPath(); g.arc(128, 68, 15, 0.3, 2.84); g.stroke(); },
  gesicht2: (g) => { wange(g, 34); wange(g, 222); strich(g, '#5a3a48'); g.beginPath(); g.arc(76, 66, 18, 3.5, 5.92); g.moveTo(197, 60); g.arc(180, 66, 18, 3.5, 5.92); g.stroke(); g.lineWidth = 7; g.beginPath(); g.arc(119, 72, 9, 0, 3.14); g.moveTo(146, 72); g.arc(137, 72, 9, 0, 3.14); g.stroke(); },
  gesicht3: (g) => { strich(g, '#5a3a48'); punkt(g, 74, 60, 11); punkt(g, 182, 60, 11); g.lineWidth = 8; g.beginPath(); g.moveTo(118, 68); g.lineTo(138, 86); g.moveTo(138, 68); g.lineTo(118, 86); g.stroke(); },
};
export function dekoNetz(art) {
  return einmal('deko' + art, () => {
    if (GESICHTER[art]) { const t = leinwand(256, 128, (g) => GESICHTER[art](g)); return { geo: new THREE.PlaneGeometry(0.62, 0.31, 14, 7).rotateX(-Math.PI / 2).translate(0, 0.012, 0), mat: new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) }; }
    return { geo: DEKO[art].f().geo(), mat: mats.glanz };
  });
}
/** Füllungen für durchsichtige Hüllen und Add-ins für Slime */
const weiss = new THREE.MeshStandardMaterial({ roughness: 0.2, envMapIntensity: 1.4 });
const glitz = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.55, envMapIntensity: 2.4, side: THREE.DoubleSide });
const schaum = new THREE.MeshStandardMaterial({ roughness: 0.9 });
const jelly = new THREE.MeshStandardMaterial({ roughness: 0.08, transparent: true, opacity: 0.68, envMapIntensity: 2 });
export const STUECKE = {
  perlen: { r: 0.075, n: 9, mat: weiss, g: () => new THREE.SphereGeometry(0.075, 14, 10) },
  glitzer: { r: 0.03, n: 22, mat: glitz, g: () => new THREE.CircleGeometry(0.034, 6) },
  streusel: { r: 0.045, n: 13, mat: weiss, g: () => new THREE.CapsuleGeometry(0.026, 0.095, 4, 8) },
  sternchen: { r: 0.08, n: 7, mat: weiss, g: () => mini('stern', 14).clone().scale(0.085, 0.085, 0.085) },
  herzchen: { r: 0.08, n: 7, mat: weiss, g: () => mini('herz', 14).clone().scale(0.085, 0.085, 0.085) },
  orbeez: { r: 0.12, n: 34, mat: jelly, g: () => new THREE.SphereGeometry(0.125, 16, 12) },
  hasen: { r: 0.14, n: 2, mat: weiss, farben: ['#ffffff', '#ffd1e0'], g: () => mini('hase', 22).clone().translate(0, -1.1, 0).scale(0.125, 0.125, 0.125) },
  baeren: { r: 0.14, n: 2, mat: jelly, g: () => mini('baer', 22).clone().translate(0, -1, 0).scale(0.135, 0.135, 0.135) },
  lava: { r: 0.09, n: 8, mat: schaum, farben: ['#8d6fb8', '#ff8fb5', '#ffffff', '#b9a5f0'], g: () => { const g = new THREE.IcosahedronGeometry(0.095, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = 1 + 0.25 * Math.sin(p.getX(i) * 91 + p.getY(i) * 57 + p.getZ(i) * 73); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); return g; } },
  jelly: { r: 0.12, n: 5, mat: jelly, broesel: true, g: () => new THREE.BoxGeometry(0.21, 0.21, 0.21) },
  schaum: { r: 0.045, n: 26, mat: schaum, g: () => new THREE.SphereGeometry(0.048, 8, 6) },
};
export const stueckGeo = (art) => einmal('st' + art, () => STUECKE[art].g());
export const FUELLUNG = ['perlen', 'glitzer', 'streusel', 'sternchen', 'herzchen', 'hasen', 'baeren'];
export const ADDINS = ['perlen', 'jelly', 'schaum', 'lava', 'glitzer', 'sternchen'];
