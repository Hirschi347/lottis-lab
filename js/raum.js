// Das Weihnachtszimmer. Ein Theme ist eine Funktion, die Möbel und Licht aufbaut: später kommen hier weitere dazu.
import * as THREE from 'three';
import { Bau, mats, leinwand, scheinTex, fleck } from './bauen.js';
import { formNetz } from './formen.js';

export const ORT = { regal: new THREE.Vector3(0.95, 0, -2.72), tisch: new THREE.Vector3(0.95, 0.86, 0.35), spiel: new THREE.Vector3(-1.5, 0.52, 1.35) };
export const REGAL = { spalten: 4, reihen: 3, x0: -0.12, dx: 0.71, y: [2.32, 1.66, 1.0], z: -2.62 };
export const platzOrt = (i) => { const p = i % 12; return new THREE.Vector3(REGAL.x0 + (p % 4) * REGAL.dx, REGAL.y[(p / 4) | 0] + 0.02, REGAL.z); };
const H = 3.5, R = 3;

function haken(szene, farbe, geo, x, y, z, ry = 0, rx = 0) { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: farbe })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; szene.add(m); return m; }

export function weihnachtszimmer(szene) {
  const b = new Bau(), g = new Bau(), zeugA = new Bau(), zeugB = new Bau(), raum = new THREE.Group(); szene.add(raum);
  // Hülle: Wände sind nur von innen sichtbar, deshalb kann man von außen hineinschauen
  const tapete = leinwand(512, 512, (c) => { c.fillStyle = '#ffe3ec'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#ffd6e4'; for (let i = 0; i < 8; i += 2) c.fillRect(i * 64, 0, 64, 512); c.fillStyle = '#fff6f9'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 128 + 96, y = j * 128 + (i % 2 ? 90 : 30); c.beginPath(); c.arc(x - 6, y, 7.5, 0, 7); c.arc(x + 6, y, 7.5, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 12.8, y + 3); c.lineTo(x, y + 18); c.lineTo(x + 12.8, y + 3); c.fill(); } });
  tapete.wrapS = tapete.wrapT = THREE.RepeatWrapping; tapete.repeat.set(3, 1.75);
  const wand = new THREE.MeshLambertMaterial({ map: tapete });
  const w = (ry, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, H), wand); m.position.set(x, H / 2, z); m.rotation.y = ry; m.receiveShadow = true; raum.add(m); };
  w(0, 0, -R); w(Math.PI / 2, -R, 0); w(-Math.PI / 2, R, 0); w(Math.PI, 0, R);
  haken(raum, '#fff3f6', new THREE.PlaneGeometry(6, 6), 0, H, 0, 0, Math.PI / 2).material.emissive.set('#8a6470');
  // Dielenboden
  const diele = ['#f3d3c4', '#f0cbbb', '#f6dacd', '#eec6b6'];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) b.box(diele[(i * 7 + j * 3) % 4], 0.488, 0.08, 1.985, -2.75 + i * 0.5, -0.04, -2 + j * 2 + (i % 2 ? 0 : 0), 0.012);
  b.box('#fff7fa', 6.36, 0.26, 6.36, 0, -0.22, 0, 0.08);
  // Außenkanten der Wände
  b.box('#fffafc', 6.3, H + 0.1, 0.14, 0, H / 2, -R - 0.075, 0.05).box('#fffafc', 0.14, H + 0.1, 6.3, -R - 0.075, H / 2, 0, 0.05);
  b.box('#ffffff', 6, 0.24, 0.05, 0, 0.12, -R + 0.03, 0.02).box('#ffffff', 0.05, 0.24, 6, -R + 0.03, 0.12, 0, 0.02);
  // ——— Regal ———
  { const x = ORT.regal.x, z = ORT.regal.z;
    b.box('#ffc9db', 3.0, 2.24, 0.06, x, 1.96, -2.95, 0.03);
    for (const s of [-1, 1]) b.box('#ffffff', 0.11, 2.4, 0.56, x + s * 1.5, 1.92, z, 0.045);
    for (const y of [...REGAL.y, 2.98]) b.box('#ffffff', 3.06, 0.075, 0.56, x, y - 0.037, z, 0.03);
    b.add(new THREE.CylinderGeometry(1.52, 1.52, 0.5, 48, 1, false, -Math.PI / 2, Math.PI), '#ffffff', x, 3.0, z, Math.PI / 2, 0, 0, 1, 1, -0.24);
    b.add(new THREE.CylinderGeometry(1.46, 1.46, 0.3, 48, 1, false, -Math.PI / 2, Math.PI), '#ffd3e1', x, 2.99, z + 0.02, Math.PI / 2, 0, 0, 1, 1, -0.22);
    g.add(formNetz('herz', 24), '#ff9dc4', x, 3.17, z + 0.27, Math.PI / 2, 0, 0, 0.13);
    b.box('#fff7fa', 3.12, 0.84, 0.62, x, 0.48, z + 0.01, 0.06); // Schränkchen
    for (const s of [-1, 0, 1]) { b.box('#ffd3e1', 0.92, 0.64, 0.05, x + s * 1.0, 0.48, z + 0.325, 0.04); g.kugel('#ffffff', 0.045, x + s * 1.0, 0.6, z + 0.375); }
    for (const s of [-1, 1]) b.zyl('#f3cdbb', 0.05, 0.04, 0.1, x + s * 1.4, 0.05, z + 0.2); }
  // ——— Werktisch ———
  { const { x, z } = ORT.tisch, y = ORT.tisch.y;
    b.box('#ffffff', 2.9, 0.08, 1.24, x, y - 0.04, z, 0.04).box('#ffd9e5', 2.72, 0.14, 1.08, x, y - 0.14, z, 0.04);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.zyl('#fff3f7', 0.065, 0.045, y - 0.1, x + s * 1.28, (y - 0.1) / 2, z + t * 0.45);
    b.box('#ffe6ee', 1.12, 0.012, 0.86, x - 0.68, y + 0.006, z + 0.05, 0.005).box('#eee2ff', 1.12, 0.012, 0.86, x + 0.68, y + 0.006, z + 0.05, 0.005);
    // Slime-Seite: Schüssel, Fläschchen, Gläser
    zeugA.dreh('#ffb9d2', [[0, 0], [0.12, 0], [0.2, 0.05], [0.265, 0.16], [0.28, 0.2], [0.262, 0.2], [0.19, 0.075], [0, 0.03]], x - 0.68, y + 0.012, z + 0.05); zeugA.zyl('#fff6fb', 0.235, 0.235, 0.012, x - 0.68, y + 0.14, z + 0.05);
    const fl = ['#ffa9c8', '#cdb6ff', '#a9dcff', '#ffe08a'];
    fl.forEach((f, i) => { const X = x - 1.24 + i * 0.17, Z = z - 0.42; g.dreh(f, [[0, 0], [0.055, 0], [0.062, 0.02], [0.062, 0.14], [0.03, 0.18], [0.026, 0.2]], X, y, Z); g.zyl('#ffffff', 0.032, 0.036, 0.05, X, y + 0.22, Z); });
    ['#ffffff', '#ffd1e0'].forEach((f, i) => { const X = x - 0.45 + i * 0.22, Z = z - 0.42; g.zyl(f, 0.085, 0.085, 0.13, X, y + 0.065, Z); g.zyl('#ff9dc4', 0.09, 0.09, 0.04, X, y + 0.15, Z); });
    // Squishy-Seite: Formen, Spritzbeutel, Deko-Schälchen
    zeugB.add(formNetz('herz', 24), '#ffc4da', x + 0.45, y + 0.01, z + 0.1, 0, 0.2, 0, 0.17).add(formNetz('stern', 26), '#ffe9a0', x + 0.88, y + 0.01, z + 0.18, 0, 0.3, 0, 0.16).add(formNetz('pfote', 26), '#d9c2ff', x + 0.68, y + 0.01, z - 0.12, 0, 0, 0, 0.15);
    g.add(new THREE.ConeGeometry(0.08, 0.32, 18), '#ffffff', x + 0.32, y + 0.08, z - 0.38, 0, 0.4, Math.PI / 2); g.zyl('#f2a0c0', 0.018, 0.03, 0.07, x + 0.14, y + 0.08, z - 0.3, 0, 0.4, Math.PI / 2);
    [['#ff6f92', 0.72], ['#fff0a8', 0.95], ['#bfe3ff', 1.18]].forEach(([f, dx]) => { g.dreh('#ffffff', [[0, 0], [0.06, 0], [0.1, 0.06], [0.09, 0.06], [0.05, 0.015], [0, 0.015]], x + dx, y, z - 0.42); for (let i = 0; i < 9; i++) g.kugel(f, 0.022, x + dx + Math.cos(i * 2.4) * 0.045 * (i % 3) * 0.6, y + 0.055 + (i % 2) * 0.012, z - 0.42 + Math.sin(i * 2.4) * 0.045 * (i % 3) * 0.6, 1, 1, 1, 8); });
    // Hocker
    b.kugel('#ffc4da', 0.26, x, 0.53, z + 1.12, 1, 0.32, 1).zyl('#ffffff', 0.05, 0.05, 0.46, x, 0.25, z + 1.12).zyl('#ffffff', 0.2, 0.22, 0.04, x, 0.02, z + 1.12); }
  // ——— Spielecke ———
  { const { x, y, z } = ORT.spiel;
    b.zyl('#ffffff', 0.72, 0.72, 0.07, x, y - 0.035, z, 0, 0, 0, 56).ring('#ffffff', 0.72, 0.035, x, y - 0.035, z, Math.PI / 2); b.zyl('#ffd9e5', 0.6, 0.56, 0.06, x, y - 0.09, z, 0, 0, 0, 40);
    for (let i = 0; i < 4; i++) b.kapsel('#fff0f5', 0.045, y - 0.16, x + Math.cos(i * 1.571 + 0.8) * 0.45, (y - 0.08) / 2, z + Math.sin(i * 1.571 + 0.8) * 0.45);
    // Teppich mit Flauschrand
    b.zyl('#fff5f8', 1.42, 1.42, 0.035, x, 0.018, z, 0, 0, 0, 56); b.zyl('#ffd3e2', 1.06, 1.06, 0.012, x, 0.04, z, 0, 0, 0, 56); for (let i = 0; i < 44; i++) b.kugel('#fffafc', 0.085, x + Math.cos(i * 0.1428) * 1.4, 0.035, z + Math.sin(i * 0.1428) * 1.4, 1, 0.55, 1, 9);
    // Sitzbank an der Wand mit Kissen
    b.box('#fff7fa', 0.72, 0.3, 2.5, -2.62, 0.17, 1.42, 0.06).box('#ffc9da', 0.72, 0.2, 2.44, -2.6, 0.4, 1.42, 0.09);
    const kis = (f, Z, Y, gr, dr) => b.add(formNetz('polster', 30), f, -2.66, Y + 0.23, Z, 0, dr, Math.PI / 2 + 0.28, gr * 1.12, gr * 1.1, gr * 1.12);
    kis('#ffffff', 0.72, 0.52, 0.24, 0); kis('#d9c2ff', 1.2, 0.52, 0.22, 0.12); kis('#ffadc9', 2.05, 0.52, 0.24, -0.1);
    b.add(formNetz('herz', 30), '#ff9dc4', -2.62, 0.72, 1.62, Math.PI / 2, Math.PI / 2 - 0.1, 0, 0.23); }
  // eigenes Häschen als Plüschtier: rund, schlicht
  const hase = (B, x, y, z, s, ry, kleid) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)), t = new Bau(); t.add(formNetz('hase', 40), '#ffffff'); t.kugel('#4c3540', 0.045, -0.2, 1.24, 0.465, 1, 1.25, 0.5, 10).kugel('#4c3540', 0.045, 0.2, 1.24, 0.465, 1, 1.25, 0.5, 10).kugel('#ff9dbf', 0.04, 0, 1.13, 0.5, 1.3, 0.8, 0.6, 10); t.kugel('#ffc9da', 0.07, -0.33, 1.1, 0.4, 1, 0.7, 0.4, 10).kugel('#ffc9da', 0.07, 0.33, 1.1, 0.4, 1, 0.7, 0.4, 10); if (kleid) { t.ring(kleid, 0.36, 0.075, 0, 0.84, 0.02, Math.PI / 2); t.kugel(kleid, 0.1, -0.12, 0.8, 0.42, 1.2, 0.75, 0.6, 10).kugel(kleid, 0.1, 0.12, 0.8, 0.42, 1.2, 0.75, 0.6, 10); } B.add(t.geo().applyMatrix4(m), '#fff'); const n = t.c.length; B.c.splice(B.c.length - n, n, ...t.c); };
  hase(b, -2.6, 0.5, 2.42, 0.25, 1.25, '#ff9dc4'); hase(b, -0.45, 0, -2.1, 0.3, 0.5, '#c5adff');
  // ——— Weihnachtsbaum ———
  { const x = -2.05, z = -2.05; b.zyl('#e8bfa8', 0.1, 0.12, 0.3, x, 0.3, z).dreh('#ffb9d0', [[0, 0], [0.27, 0], [0.33, 0.28], [0.29, 0.3], [0, 0.27]], x, 0, z);
    [[0.98, 0.36], [0.82, 0.82], [0.65, 1.26], [0.47, 1.66], [0.28, 2.02]].forEach(([r, y], i) => { const geo = new THREE.ConeGeometry(r, 0.74 - i * 0.05, 44, 5); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const X = p.getX(k), Z = p.getZ(k), a = Math.atan2(Z, X), q = Math.hypot(X, Z) / r, s = 1 + 0.07 * Math.cos(a * 11 + i) * q; p.setXYZ(k, X * s, p.getY(k) - 0.05 * Math.cos(a * 11 + i) * q + 0.1 * q * q, Z * s); } geo.computeVertexNormals(); b.add(geo, ['#a9dcc8', '#b3e2cf', '#bde8d6', '#c8eede', '#d5f4e7'][i], x, y + 0.34, z); });
    const kf = ['#ff9dc4', '#ffffff', '#d3b8ff', '#ffe08a']; for (let i = 0; i < 38; i++) { const t = i / 38, y = 0.5 + t * 1.72, r = 0.93 * (1 - t) + 0.13, a = i * 2.4; g.kugel(kf[i % 4], 0.058 - t * 0.016, x + Math.cos(a) * r, y - 0.02, z + Math.sin(a) * r, 1, 1, 1, 12); }
    g.add(formNetz('stern', 28), '#ffe27a', x, 2.72, z, Math.PI / 2, 0.75, 0, 0.17);
    const pak = (f, s, X, Z, k, ry) => { b.box(f, k, k * 0.8, k, X, k * 0.4, Z, 0.03, ry); g.box(s, k * 1.02, k * 0.81, k * 0.16, X, k * 0.405, Z, 0.01, ry).box(s, k * 0.16, k * 0.815, k * 1.02, X, k * 0.408, Z, 0.01, ry); for (const q of [-1, 1]) g.kugel(s, k * 0.15, X + Math.cos(ry) * q * k * 0.14, k * 0.88, Z - Math.sin(ry) * q * k * 0.14, 1.1, 0.6, 0.8, 12); };
    pak('#ffc4da', '#ffffff', -1.25, -1.5, 0.42, 0.4); pak('#d9c8ff', '#fff0a8', -2.35, -0.98, 0.36, 0.2); pak('#ffffff', '#ff9dc4', -1.72, -1.02, 0.28, 0.9); }
  // ——— Fenster in der linken Wand ———
  const fen = { z: -0.35, y: 1.95, b: 1.35, h: 1.6 };
  { const X = -2.97; for (const s of [-1, 1]) b.box('#ffffff', 0.12, fen.h + 0.16, 0.1, X, fen.y, fen.z + s * (fen.b / 2 + 0.02), 0.03); for (const s of [-1, 1]) b.box('#ffffff', 0.12, 0.1, fen.b + 0.2, X, fen.y + (s * fen.h) / 2, fen.z, 0.03); b.box('#ffffff', 0.26, 0.07, fen.b + 0.36, X + 0.08, fen.y - fen.h / 2 - 0.06, fen.z, 0.03); b.box('#ffffff', 0.07, fen.h, 0.045, X, fen.y, fen.z, 0.015).box('#ffffff', 0.07, 0.045, fen.b, X, fen.y + 0.12, fen.z, 0.015);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.kapsel(i % 2 ? '#ffc0d6' : '#ffcbdc', 0.055, 1.78, X + 0.13 + (i % 2) * 0.025, fen.y - 0.08, fen.z + s * (fen.b / 2 + 0.03 + i * 0.066)); g.zyl('#f5c6ae', 0.025, 0.025, 2.4, X + 0.14, fen.y + fen.h / 2 + 0.17, fen.z, Math.PI / 2); hase(b, -2.84, fen.y - fen.h / 2 - 0.02, fen.z + 0.4, 0.14, 1.57, '#ffd86b'); }
  const himmel = new THREE.Mesh(new THREE.PlaneGeometry(fen.b, fen.h), new THREE.MeshBasicMaterial({ toneMapped: false })); himmel.position.set(-2.985, fen.y, fen.z); himmel.rotation.y = Math.PI / 2; raum.add(himmel);
  const hier = (abend) => leinwand(256, 300, (c, W, Hh) => { const v = c.createLinearGradient(0, 0, 0, Hh); (abend ? ['#4a3f7d', '#8d6fae', '#f0a7b8'] : ['#bfe2ff', '#dff0ff', '#fff1f5']).forEach((f, i) => v.addColorStop(i / 2, f)); c.fillStyle = v; c.fillRect(0, 0, W, Hh); if (abend) { c.fillStyle = '#fff3c9'; c.beginPath(); c.arc(190, 60, 20, 0, 7); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 26; i++) c.fillRect((i * 97) % W, (i * 53) % 150, 2, 2); } c.fillStyle = abend ? '#b9a5d6' : '#ffffff'; c.beginPath(); c.ellipse(60, Hh + 10, 150, 80, 0, 0, 7); c.fill(); c.fillStyle = abend ? '#cdb9e4' : '#f3f7ff'; c.beginPath(); c.ellipse(220, Hh + 20, 150, 75, 0, 0, 7); c.fill(); c.fillStyle = abend ? '#7f78ae' : '#bfe0d3'; for (const [x, y, s] of [[40, 235, 1], [84, 245, 0.7], [205, 250, 0.85]]) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x, y - 62 * s + k * 14 * s); c.lineTo(x - (13 + k * 5) * s, y - 32 * s + k * 14 * s); c.lineTo(x + (13 + k * 5) * s, y - 32 * s + k * 14 * s); c.fill(); } });
  const tag = hier(false), nacht = hier(true);
  const flocken = new THREE.InstancedMesh(new THREE.CircleGeometry(0.014, 6), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), 34); flocken.frustumCulled = false; raum.add(flocken); const fl = Array.from({ length: 34 }, (_, i) => [((i * 0.618) % 1) * fen.b - fen.b / 2, (i * 0.37) % 1, 0.05 + ((i * 0.23) % 1) * 0.06]);
  // Neon-Schriftzug
  const neonTex = leinwand(1024, 400, (c) => { c.font = '400 170px Pacifico, cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (const [bl, lw, f] of [[60, 14, '#ff5fa2'], [26, 10, '#ff7db4'], [0, 7, '#ffd3e6'], [0, 3, '#ffffff']]) { c.shadowBlur = bl; c.shadowColor = '#ff5fa2'; c.strokeStyle = f; c.lineWidth = lw; c.strokeText('Lottis Lab', 512, 200); } });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.9), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, depthWrite: false, toneMapped: false })); neon.position.set(-2.95, 1.95, 1.72); neon.rotation.y = Math.PI / 2; raum.add(neon);
  const schein = (x, y, z, s, f, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: scheinTex, color: f, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; m.scale.set(s * 1.7, s, 1); raum.add(m); return m; };
  const neonSchein = schein(-2.97, 1.95, 1.72, 2.1, '#ff6aa6', Math.PI / 2);
  // Bilder über dem Baum
  const bild = (x, y, f, form, ff, k) => { b.box('#ffffff', k, k * 1.2, 0.05, x, y, -2.96, 0.025).box(f, k * 0.8, k, 0.02, x, y, -2.932, 0.01); b.add(formNetz(form, 24), ff, x, y - (form === 'hase' ? k * 0.33 : 0), -2.93, form === 'hase' ? 0 : Math.PI / 2, 0, 0, k * 0.27, form === 'hase' ? k * 0.27 : k * 0.08, form === 'hase' ? k * 0.08 : k * 0.27); };
  bild(-1.05, 2.05, '#eadcff', 'hase', '#ffffff', 0.5); bild(-0.98, 1.35, '#fff3c4', 'herz', '#ff9dc4', 0.36);
  // Wimpelkette
  for (let i = 0; i < 9; i++) { const t = i / 8, z = -0.95 + t * 3.5, y = 3.12 - Math.sin(t * Math.PI) * 0.22; if (z > 0.6) b.add(new THREE.ConeGeometry(0.1, 0.2, 3), ['#ffadc9', '#ffffff', '#d9c2ff', '#fff0a8'][i % 4], -2.96, y, z, Math.PI, Math.PI / 6, 0, 0.12, 1, 1); }
  // Lampe: leuchtendes Häschen auf dem Nachttisch
  b.box('#ffffff', 0.5, 0.5, 0.5, -2.68, 0.25, 2.98 - 0.05, 0.05);
  { const w = new THREE.Mesh(formNetz('wolke', 40), new THREE.MeshStandardMaterial({ color: '#fff6ee', emissive: '#ffe3c0', emissiveIntensity: 0.5 })); w.scale.setScalar(0.2); w.rotation.y = 1.0; w.position.set(-2.66, 0.5, 2.92); raum.add(w); }
  const lampe = new THREE.Mesh(formNetz('hase', 40), new THREE.MeshStandardMaterial({ color: '#fff6ee', emissive: '#ffd7a8', emissiveIntensity: 0.6, roughness: 0.6 })); lampe.scale.setScalar(0.24); lampe.position.set(-0.62 + 0.02, 0.9, -2.7); raum.add(lampe);
  b.zyl('#ffd3e1', 0.26, 0.26, 0.05, -0.95, 0.62, -2.68).zyl('#ffffff', 0.05, 0.08, 0.6, -0.95, 0.3, -2.68); lampe.position.set(-0.95, 0.645, -2.68);
  // ——— Lichterketten ———
  const birnen = []; const kette = (a, e, n, tief) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(e, t); p.y -= Math.abs(Math.sin(t * Math.PI * Math.max(1, Math.round(n / 9)))) * tief; pts.push(p); if (i % 1 === 0) birnen.push(p); } b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 4, 0.008, 5), '#f7e3ea'); };
  const v = (x, y, z) => new THREE.Vector3(x, y, z); kette(v(-2.9, 3.36, -2.92), v(2.95, 3.38, -2.9), 36, 0.2); kette(v(-2.92, 3.36, -2.9), v(-2.92, 3.38, 2.95), 36, 0.2);
  for (let i = 0; i < 44; i++) { const t = i / 44, a = i * 0.88, r = 0.98 * (1 - t) + 0.1; birnen.push(v(-2.05 + Math.cos(a) * r, 0.46 + t * 1.85, -2.05 + Math.sin(a) * r)); }
  const led = []; for (const y of [2.98, REGAL.y[0], REGAL.y[1]]) led.push([ORT.regal.x, y - 0.085, -2.5]);
  const licht = new THREE.InstancedMesh(new THREE.SphereGeometry(0.027, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), birnen.length), hof = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ map: scheinTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), birnen.length);
  licht.frustumCulled = hof.frustumCulled = false; raum.add(licht, hof); const O = new THREE.Object3D(), C = new THREE.Color(), lf = ['#ffe2a8', '#ffd0e2', '#ffeccc'];
  birnen.forEach((p, i) => { O.position.copy(p); O.quaternion.identity(); O.updateMatrix(); licht.setMatrixAt(i, O.matrix); });
  const ledM = new THREE.MeshBasicMaterial({ color: '#fff1dd', toneMapped: false }); for (const [x, y, z] of led) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.014, 0.03), ledM); m.position.set(x, y, z); raum.add(m); }
  // Lichtschein im Regal (gemalt, kostet nichts)
  const rs = leinwand(8, 64, (c) => { const q = c.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(255,240,215,.85)'); q.addColorStop(1, 'rgba(255,240,215,0)'); c.fillStyle = q; c.fillRect(0, 0, 8, 64); }); const rsM = new THREE.MeshBasicMaterial({ map: rs, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.7 }); for (const y of [2.94, REGAL.y[0] - 0.08, REGAL.y[1] - 0.08]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.88, 0.5), rsM); m.position.set(ORT.regal.x, y - 0.25, -2.915); raum.add(m); }
  for (const [x, z, a, c] of [[ORT.tisch.x, ORT.tisch.z, 1.8, 0.95], [ORT.spiel.x, ORT.spiel.z, 0.9, 0.9], [-2.05, -2.05, 1.15, 1.15], [-0.45, -2.1, 0.32, 0.3]]) { const f = fleck(a, c); f.position.set(x, 0.052, z); raum.add(f); }
  const zA = zeugA.netz(mats.glanz), zB = zeugB.netz(mats.glanz); raum.add(b.netz(mats.matt), g.netz(mats.glanz), zA, zB);
  // ——— Licht ———
  const sonne = new THREE.DirectionalLight('#fff', 2); sonne.position.set(3.4, 6.2, 4.6); sonne.target.position.set(-0.2, 0.6, -0.4); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); Object.assign(sonne.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 15 }); sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.025; sonne.shadow.radius = 5;
  const himmelL = new THREE.HemisphereLight('#fff', '#ffc9d8', 1), warm = new THREE.PointLight('#ffb27d', 0, 5, 1.6), rosa = new THREE.PointLight('#ff6fa8', 0, 4.5, 1.6), baum = new THREE.PointLight('#ffd49a', 0, 4, 1.7); warm.position.set(0.9, 2.7, -1.5); rosa.position.set(-2.3, 2.0, 1.7); baum.position.set(-1.2, 1.6, -1.1); szene.add(sonne, sonne.target, himmelL, warm, rosa, baum);
  const misch = (a, c, t) => C.set(a).lerp(new THREE.Color(c), t); let abend = 0;
  return { raum, zeug: { slime: zA, squishy: zB }, setzeAbend(t) { abend = t; const m = (a, c) => a + (c - a) * t;
      sonne.color.copy(misch('#fff4ea', '#c9b3ff', t)); sonne.intensity = m(2.7, 1.15); himmelL.color.copy(misch('#ffffff', '#d3b8ee', t)); himmelL.groundColor.copy(misch('#ffeef0', '#b98aa8', t)); himmelL.intensity = m(1.12, 0.92); warm.intensity = m(0.6, 6.5); rosa.intensity = m(0.5, 4); baum.intensity = m(0.5, 5); szene.environmentIntensity = m(0.46, 0.34);
      himmel.material.map = t > 0.5 ? nacht : tag; himmel.material.needsUpdate = true; neonSchein.material.opacity = m(0.28, 0.75); lampe.material.emissiveIntensity = m(0.25, 0.95); rsM.opacity = m(0.55, 0.8); hof.material.opacity = m(0.32, 0.9);
      szene.background = leinwand(16, 256, (c) => { const v2 = c.createLinearGradient(0, 0, 0, 256); v2.addColorStop(0, t > 0.5 ? '#b99ad6' : '#ffeaf2'); v2.addColorStop(1, t > 0.5 ? '#f0b3cb' : '#f3dcff'); c.fillStyle = v2; c.fillRect(0, 0, 16, 256); }); },
    schritt(zeit, kam, bild) {
      if (bild % 2 === 0) { birnen.forEach((p, i) => { const s = 0.86 + 0.14 * Math.sin(zeit * (1.1 + (i % 5) * 0.23) + i * 1.9); C.set(lf[i % 3]).multiplyScalar(s); licht.setColorAt(i, C); O.position.copy(p); O.quaternion.copy(kam.quaternion); O.scale.setScalar(0.75 + s * 0.4); O.updateMatrix(); hof.setMatrixAt(i, O.matrix); hof.setColorAt(i, C.multiplyScalar(0.62)); }); licht.instanceColor.needsUpdate = hof.instanceColor.needsUpdate = hof.instanceMatrix.needsUpdate = true;
        fl.forEach(([x, y, s], i) => { const t = (y - zeit * s * 0.7) % 1, Y = (t < 0 ? t + 1 : t) * fen.h; O.position.set(-2.98, fen.y - fen.h / 2 + Y, fen.z + x + Math.sin(zeit * 0.7 + i) * 0.05); O.rotation.set(0, Math.PI / 2, 0); O.scale.setScalar(Math.abs(O.position.z - fen.z) < fen.b / 2 ? 1 : 0.001); O.updateMatrix(); flocken.setMatrixAt(i, O.matrix); }); flocken.instanceMatrix.needsUpdate = true; }
      neon.material.opacity = 0.93 + 0.07 * Math.sin(zeit * 2.3); }, sonne, sparen() { warm.visible = baum.visible = false; } };
}

/** Geschenk für das allererste Öffnen, steht weit weg vom Zimmer */
export function geschenk(szene) {
  const g = new THREE.Group(); g.position.set(0, 0, 60); szene.add(g);
  const k = new Bau().box('#ffc4da', 1.7, 1.2, 1.7, 0, 0.6, 0, 0.09), kb = new Bau().box('#ffffff', 1.73, 1.2, 0.26, 0, 0.605, 0, 0.03).box('#ffffff', 0.26, 1.2, 1.73, 0, 0.606, 0, 0.03);
  for (let i = 0; i < 26; i++) { const s = i % 4, u = ((i * 0.618) % 1) * 1.3 - 0.65, y = 0.18 + ((i * 0.37) % 1) * 0.8; if (Math.abs(u) < 0.2) continue; const [x, z] = [[u, 0.852], [0.852, u], [u, -0.852], [-0.852, u]][s]; k.kugel('#fff0f6', 0.05, x, y, z, s % 2 ? 0.1 : 1, 1, s % 2 ? 1 : 0.1, 12); }
  const kiste = new THREE.Group(); kiste.add(k.netz(mats.matt), kb.netz(mats.glanz)); const deckel = new THREE.Group(); deckel.position.y = 1.2;
  deckel.add(new Bau().box('#ffadc9', 1.86, 0.32, 1.86, 0, 0.1, 0, 0.09).netz(mats.matt));
  const s = new Bau().box('#ffffff', 1.89, 0.325, 0.27, 0, 0.102, 0, 0.03).box('#ffffff', 0.27, 0.325, 1.89, 0, 0.103, 0, 0.03); for (const q of [-1, 1]) { s.add(new THREE.TorusGeometry(0.25, 0.1, 12, 30), '#ffffff', q * 0.3, 0.46, 0, 0.25, 0, q * 0.5, 1.15, 0.75, 1.1); s.add(new THREE.CapsuleGeometry(0.085, 0.42, 6, 12), '#ffffff', q * 0.3, 0.3, 0.38, Math.PI / 2, 0, q * -0.5, 1, 1, 0.45); } s.kugel('#ffeef5', 0.15, 0, 0.43, 0); deckel.add(s.netz(mats.glanz));
  const tag = leinwand(1024, 620, (c) => { c.fillStyle = '#fffaf3'; c.beginPath(); c.roundRect(20, 20, 984, 580, 90); c.fill(); c.lineWidth = 10; c.setLineDash([26, 20]); c.strokeStyle = '#ffb3cf'; c.beginPath(); c.roundRect(48, 48, 928, 524, 70); c.stroke(); c.setLineDash([]); c.fillStyle = '#d65f92'; c.textAlign = 'center'; c.font = '400 88px Pacifico, cursive'; c.fillText('Frohe Weihnachten', 512, 215); c.fillText('pupsi!!', 512, 335); c.font = '600 72px Fredoka, sans-serif'; c.fillText('Ich hab dich lieb <3', 512, 480); });
  const anh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.91), new THREE.MeshBasicMaterial({ map: tag, transparent: true, toneMapped: false })); anh.position.set(0.12, 0.52, 1.12); anh.rotation.set(-0.06, 0.05, -0.05);
  const boden = fleck(1.7, 1.7); boden.position.y = 0.005; g.add(kiste, deckel, anh, boden);
  const l = new THREE.DirectionalLight('#fff', 0.0); g.add(l); return { g, kiste, deckel, anh };
}
