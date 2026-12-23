// Alle Formen als weiche Rechen-Formen (SDF). Daraus entsteht ein gleichmäßiges Netz,
// das sich beim Spielen gut eindrücken lässt. Neue Form = ein neuer Eintrag in FORMEN.
import * as THREE from 'three';

const { hypot, abs, max, min, sin, cos, atan2, PI, sqrt } = Math;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const kugel = (x, y, z, r) => hypot(x, y, z) - r;
const ell = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), g = hypot(x / (a * a), y / (b * b), z / (c * c)); return g < 1e-6 ? -min(a, b, c) : (k * (k - 1)) / g; };
const kiste = (x, y, z, a, b, c, r) => { const u = abs(x) - a + r, v = abs(y) - b + r, w = abs(z) - c + r; return hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0) - r; };
const kapsel = (x, y, z, ax, ay, az, bx, by, bz, r) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az;
  const t = max(0, min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return hypot(px - dx * t, py - dy * t, pz - dz * t) - r;
};
/** Flache 2D-Form zu einem Kissen aufpusten */
const kissen = (d2, y, a) => hypot(max(d2 + a, 0), y) - a;
const herz2 = (x, y) => { // nach Inigo Quilez
  x = abs(x);
  if (y + x > 1) return hypot(x - 0.25, y - 0.75) - sqrt(2) / 4;
  const m = 0.5 * max(x + y, 0);
  return sqrt(min(x * x + (y - 1) ** 2, (x - m) ** 2 + (y - m) ** 2)) * Math.sign(x - y);
};
const stern2 = (x, y, R, r) => { // Fünfzack
  const n = PI / 5; let w = atan2(x, y); w = abs(((w % (2 * n)) + 3 * n) % (2 * n) - n);
  const l = hypot(x, y), px = l * cos(w), py = l * sin(w);
  const ax = R, ay = 0, bx = r * cos(n), by = r * sin(n), ex = bx - ax, ey = by - ay;
  const t = max(0, min(1, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey)));
  const d = hypot(px - ax - ex * t, py - ay - ey * t);
  return (px - ax) * ey - (py - ay) * ex < 0 ? -d : d;
};
const scheibe = (x, y, z, R, h, r) => { const a = hypot(x, z) - R + r, b = abs(y) - h + r; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r; };

export const FORMEN = {
  butter: { box: [1.3, 0.5, 0.7], f: (x, y, z) => kiste(x, y, z, 1.15, 0.4, 0.5, 0.15) },
  donut: { box: [1.15, 0.5, 1.15], f: (x, y, z) => hypot(hypot(x, z) - 0.64, y * 1.06) - 0.4 },
  pancake: { box: [1.15, 0.8, 1.15], f: (x, y, z) => smin(smin(scheibe(x + 0.03, y + 0.46, z, 1, 0.23, 0.2), scheibe(x - 0.04, y, z + 0.03, 0.97, 0.23, 0.2), 0.07), scheibe(x + 0.02, y - 0.46, z - 0.03, 0.94, 0.23, 0.2), 0.07) },
  herz: { box: [1.2, 0.5, 1.2], f: (x, y, z) => { const s = 1.62; return kissen(herz2(x / s, -z / s + 0.56) * s - 0.1, y, 0.4); } },
  stern: { box: [1.3, 0.5, 1.3], f: (x, y, z) => kissen(stern2(x, -z, 0.95, 0.56) - 0.2, y, 0.4) },
  wolke: { box: [1.4, 0.8, 0.8], f: (x, y, z) => smin(smin(smin(ell(x, y + 0.2, z, 1.05, 0.42, 0.55), kugel(x + 0.28, y - 0.12, z, 0.52), 0.18), kugel(x - 0.42, y + 0.02, z, 0.42), 0.18), kugel(x + 0.82, y + 0.2, z, 0.34), 0.15) },
  hase: { box: [0.85, 1.35, 0.85], f: (x, y, z) => { const ax = abs(x);
    let d = smin(ell(x, y + 0.72, z, 0.62, 0.56, 0.56), ell(x, y - 0.12, z - 0.04, 0.6, 0.5, 0.52), 0.14);
    d = smin(d, kapsel(ax, y, z, 0.24, 0.5, 0, 0.32, 1.02, -0.04, 0.17), 0.1);
    d = smin(d, kugel(ax - 0.28, y + 1.1, z - 0.42, 0.2), 0.08);
    return smin(d, kugel(ax - 0.52, y + 0.6, z - 0.28, 0.17), 0.08); } },
  baer: { box: [0.95, 1.2, 0.85], f: (x, y, z) => { const ax = abs(x);
    let d = smin(ell(x, y + 0.6, z, 0.66, 0.54, 0.58), ell(x, y - 0.22, z - 0.03, 0.7, 0.56, 0.56), 0.14);
    d = smin(d, kugel(ax - 0.48, y - 0.68, z, 0.24), 0.08);
    d = smin(d, ell(x, y - 0.1, z - 0.52, 0.24, 0.17, 0.16), 0.08);
    d = smin(d, kugel(ax - 0.32, y + 0.95, z - 0.42, 0.22), 0.08);
    return smin(d, kugel(ax - 0.58, y + 0.48, z - 0.28, 0.19), 0.08); } },
  pfote: { box: [1.2, 0.65, 1.2], f: (x, y, z) => { const ax = abs(x);
    let d = kissen(smin(hypot(x, (z - 0.12) * 1.1) - 0.86, hypot(ax - 0.42, z + 0.5) - 0.5, 0.3), y + 0.12, 0.36);
    const p = min(ell(x, y - 0.2, z - 0.32, 0.42, 0.2, 0.32), ell(ax - 0.2, y - 0.2, z + 0.52, 0.16, 0.18, 0.21), ell(ax - 0.6, y - 0.18, z + 0.18, 0.15, 0.18, 0.2));
    return smin(d, p, 0.05); } },
  erdnuss: { box: [1.35, 0.65, 0.7], f: (x, y, z) => { const d = smin(ell(x + 0.52, y, z, 0.68, 0.5, 0.54), ell(x - 0.56, y, z, 0.62, 0.46, 0.5), 0.35); return d + 0.018 * (sin(x * 15) * sin(atan2(y, z) * 9)); } },
  dumpling: { box: [1.15, 0.8, 1.15], f: (x, y, z) => { // Teigtasche mit gedrehten Falten
    const r = hypot(x, z), w = atan2(z, x), o = max(0, min(1, (y + 0.1) * 1.6)); return (smin(ell(x, y + 0.12, z, 1.0, 0.62, 1.0), ell(x, y - 0.42, z, 0.27, 0.22, 0.27), 0.3) + 0.05 * o * sin(w * 11 + r * 5) * min(1, r * 3)) * 0.85; } },
  // Slime-Haufen fürs Spielen und Slime im Glas
  haufen: { box: [1.5, 0.75, 1.5], f: (x, y, z) => { // weich gedrehter Klecks wie Softeis, unten verlaufen
    const r = hypot(x, z), w = atan2(z, x), a = 1 + 0.05 * sin(w * 3 + 1) + 0.035 * sin(w * 5 + 2);
    const d = smin(ell(x / a, y + 0.36, z / a, 1.02, 0.86, 1.0), ell(x / a, y + 0.42, z / a, 1.32, 0.3, 1.28), 0.3);
    return (d + 0.075 * sin(w + r * 10.5 - y * 2) * min(1, r * 2.6) * max(0, min(1, (y + 0.36) * 4))) * 0.8; }, schnitt: -0.42 },
  polster: { box: [1.1, 0.5, 1.1], f: (x, y, z) => (hypot((x ** 6 + z ** 6) ** (1 / 6) * 0.98 + 0.1 * (1 - abs(x) * abs(z)) - 0.1, y * 2.3) - 1) * 0.42 },
  imglas: { box: [1.0, 1.0, 1.0], f: (x, y, z) => { const r = hypot(x, z), w = atan2(z, x); return smin(scheibe(x, y + 0.25, z, 0.84, 0.6, 0.18), ell(x, y - 0.3, z, 0.74, 0.42 + 0.03 * sin(w * 3 + r * 8), 0.74), 0.12); } },
};

// Häschen und Bärchen zum Drücken liegen auf dem Rücken
FORMEN.hasenkissen = { box: [0.85, 0.85, 1.35], f: (x, y, z) => FORMEN.hase.f(x, -z, y) };
FORMEN.baerkissen = { box: [0.95, 0.85, 1.2], f: (x, y, z) => FORMEN.baer.f(x, -z, y) };

const lager = new Map();
/** Netz einer Form. fein = Anzahl Zellen auf der längsten Seite. Steht immer mit der Unterseite auf y = 0. */
export function formNetz(name, fein = 40) {
  const key = name + fein; if (lager.has(key)) return lager.get(key);
  const F = FORMEN[name] || FORMEN.butter;
  const f = F.schnitt === undefined ? F.f : (x, y, z) => { const a = F.f(x, y, z), b = F.schnitt - y; const h = max(0.26 - abs(a - b), 0) / 0.26; return max(a, b) + h * h * 0.065; };
  const h = (max(...F.box) * 2) / fein, n = F.box.map((b) => Math.ceil((2 * b) / h) + 3), o = n.map((k) => (-(k - 1) * h) / 2);
  const [nx, ny, nz] = n, wert = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) wert[id(i, j, k)] = f(o[0] + i * h, o[1] + j * h, o[2] + k * h);
  const pos = [], idx = [], vert = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    const kante = (a, b, c2, d, e, g) => { const u = wert[id(i + a, j + b, k + c2)], v = wert[id(i + d, j + e, k + g)]; if ((u < 0) === (v < 0)) return; const t = u / (u - v); sx += a + (d - a) * t; sy += b + (e - b) * t; sz += c2 + (g - c2) * t; c++; };
    for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) { kante(0, p, q, 1, p, q); kante(p, 0, q, p, 1, q); kante(p, q, 0, p, q, 1); }
    if (!c) continue;
    let x = o[0] + (i + sx / c) * h, y = o[1] + (j + sy / c) * h, z = o[2] + (k + sz / c) * h;
    const e = h * 0.2;
    for (let s = 0; s < 2; s++) { const d = f(x, y, z), gx = f(x + e, y, z) - d, gy = f(x, y + e, z) - d, gz = f(x, y, z + e) - d, l = hypot(gx, gy, gz) || 1, m = max(-h * 0.5, min(h * 0.5, d)); x -= (gx / l) * m; y -= (gy / l) * m; z -= (gz / l) * m; }
    vert[id(i, j, k)] = pos.length / 3; pos.push(x, y, z);
  }
  const quad = (a, b, c, d, um) => { if (min(a, b, c, d) < 0) return; um ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const w = wert[id(i, j, k)] < 0;
    if (w !== wert[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !w);
    if (w !== wert[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !w);
    if (w !== wert[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !w);
  }
  let tief = 1e9; for (let i = 1; i < pos.length; i += 3) tief = min(tief, pos[i]);
  for (let i = 1; i < pos.length; i += 3) pos[i] -= tief;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  g.setAttribute('ruhe', new THREE.Float32BufferAttribute(pos, 3));
  lager.set(key, g); return g;
}
