// Das Spielgefühl: jeder Punkt der Oberfläche federt einzeln. Pro Art gibt es nur andere Werte.
import * as THREE from 'three';

/* tief: wie weit man höchstens reindrückt (Anteil der Dicke) · tau: Sekunden bis tief drin · sofort: Anteil, der gleich nachgibt
   radius: Fingergröße · feder/daempf: Rückfedern · netz: wie stark Nachbarn mitgehen · merk: wie schnell Abdrücke entstehen
   zurueck: wie schnell sie verschwinden (pro Sekunde) · fliess: Verlaufen · wulst: Hochquellen am Rand
   dehn: wie weit man ziehen kann · griff: Größe der gezogenen Stelle · wabbel/wdaempf/wstark: Wackelpudding-Schwingen */
export const GEFUEHL = {
  massiv: { tief: 0.8, tau: 1.0, sofort: 0.28, radius: 0.36, feder: 130, daempf: 15, netz: 60, merk: 5, zurueck: 0.85, fliess: 0.6, wulst: 0.2, dehn: 0.42, griff: 0.7, wabbel: 95, wdaempf: 7, wstark: 0.5 },
  clearwobbly: { tief: 0.7, tau: 0.45, sofort: 0.4, radius: 0.42, feder: 120, daempf: 5, netz: 90, merk: 0, zurueck: 5, fliess: 0, wulst: 0.42, dehn: 0.6, griff: 0.85, wabbel: 75, wdaempf: 2.6, wstark: 1.2 },
  taba: { tief: 0.5, tau: 0.7, sofort: 0.5, radius: 0.42, feder: 75, daempf: 3.2, netz: 80, merk: 0, zurueck: 5, fliess: 0, wulst: 0.35, dehn: 1.0, griff: 1.0, wabbel: 48, wdaempf: 1.9, wstark: 1.7 },
  haut_wasser: { tief: 0.93, tau: 0.12, sofort: 0.8, radius: 0.5, feder: 190, daempf: 6, netz: 60, merk: 0, zurueck: 5, fliess: 0, wulst: 0.22, dehn: 0.5, griff: 0.8, wabbel: 120, wdaempf: 4, wstark: 0.4 },
  haut_knete: { tief: 0.85, tau: 1.5, sofort: 0.16, radius: 0.42, feder: 120, daempf: 19, netz: 25, merk: 5, zurueck: 0.05, fliess: 0.3, wulst: 0.3, dehn: 0.5, griff: 0.6, wabbel: 100, wdaempf: 11, wstark: 0.2 },
  haut_orbeez: { tief: 0.75, tau: 0.6, sofort: 0.35, radius: 0.33, feder: 120, daempf: 8, netz: 60, merk: 1.5, zurueck: 1.5, fliess: 0.5, wulst: 0.4, dehn: 0.5, griff: 0.7, wabbel: 90, wdaempf: 6, wstark: 0.5 },
  clear: { tief: 0.88, tau: 0.6, sofort: 0.25, radius: 0.3, feder: 90, daempf: 17, netz: 70, merk: 7, zurueck: 0.75, fliess: 5, wulst: 0.3, dehn: 1.15, griff: 0.5, wabbel: 60, wdaempf: 7, wstark: 0.5 },
  cloud: { tief: 0.85, tau: 0.5, sofort: 0.35, radius: 0.33, feder: 110, daempf: 21, netz: 25, merk: 8, zurueck: 0.16, fliess: 0.8, wulst: 0.06, dehn: 0.85, griff: 0.48, wabbel: 80, wdaempf: 11, wstark: 0.25 },
  butter: { tief: 0.85, tau: 0.8, sofort: 0.2, radius: 0.27, feder: 130, daempf: 22, netz: 15, merk: 11, zurueck: 0.018, fliess: 0.12, wulst: 0.24, dehn: 0.95, griff: 0.42, wabbel: 100, wdaempf: 12, wstark: 0.2 },
};

export class Weich {
  constructor(geo, gefuehl) {
    this.g = gefuehl;
    this.geo = geo.clone();
    const p = this.geo.attributes.position; p.setUsage(THREE.DynamicDrawUsage); this.geo.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    this.n = p.count; this.ruhe = geo.attributes.position.array.slice(); this.nr = geo.attributes.normal.array.slice();
    this.d = new Float32Array(this.n * 3); this.v = new Float32Array(this.n * 3); this.m = new Float32Array(this.n * 3); this.z = new Float32Array(this.n * 3); this.t = new Float32Array(this.n * 3); this.w = new Float32Array(this.n);
    this.hoch = geo.boundingBox.max.y; this.finger = new Map();
    this.s = new THREE.Vector3(); this.sv = new THREE.Vector3(); this.q = 0; this.qv = 0;
    // Nachbarn
    const ix = this.geo.index.array, sets = Array.from({ length: this.n }, () => new Set());
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; sets[a].add(b).add(c); sets[b].add(a).add(c); sets[c].add(a).add(b); }
    this.start = new Uint32Array(this.n + 1); const nb = []; sets.forEach((s, i) => { this.start[i] = nb.length; nb.push(...s); }); this.start[this.n] = nb.length; this.nb = Uint32Array.from(nb);
    this.anhang = [];
  }
  /** nächster Punkt zur Stelle (im verformten Zustand) */
  naechster(p) { const a = this.geo.attributes.position.array; let b = 0, bd = 1e9; for (let i = 0; i < this.n; i++) { const x = a[i * 3] - p.x, y = a[i * 3 + 1] - p.y, z = a[i * 3 + 2] - p.z, d = x * x + y * y + z * z; if (d < bd) { bd = d; b = i; } } return b; }
  druecke(id, punkt, richtung) {
    const i = this.naechster(punkt), r = this.ruhe;
    const f = { x: r[i * 3], y: r[i * 3 + 1], z: r[i * 3 + 2], dir: richtung.clone(), zeit: 0, zug: new THREE.Vector3(), ziel: new THREE.Vector3() };
    this.finger.set(id, f); this.qv += 0.6 * this.g.wstark; return f;
  }
  /** Finger ist um "zug" gewandert (in Objekt-Einheiten) */
  ziehe(id, zug) { const f = this.finger.get(id); if (!f) return; const l = zug.length(), m = this.g.dehn; f.ziel.copy(zug).multiplyScalar(l > 0 ? (m * Math.tanh(l / m)) / l : 0); }
  /** Stelle wechseln, wenn der Finger weitergerutscht ist */
  rutsche(id, punkt) { const f = this.finger.get(id); if (!f) return; const i = this.naechster(punkt), r = this.ruhe; f.x = r[i * 3]; f.y = r[i * 3 + 1]; f.z = r[i * 3 + 2]; }
  los(id) { const f = this.finger.get(id); if (!f) return; this.sv.addScaledVector(f.zug, -3 * this.g.wstark); this.qv -= Math.min(1, f.zeit * 2 + 0.3) * 2.4 * this.g.wstark; this.finger.delete(id); }
  stups(x, z, y = 0) { this.sv.x += x; this.sv.z += z; this.qv += y; }
  /** Teil (Deko, Aufdruck) an der Oberfläche festmachen: geht bei jeder Verformung mit */
  hefte(geo) {
    const a = geo.attributes.position.array.slice(), n = a.length / 3, bi = new Uint32Array(n * 3), bw = new Float32Array(n * 3), r = this.ruhe;
    for (let v = 0; v < n; v++) { const best = [[1e9, 0], [1e9, 0], [1e9, 0]];
      for (let i = 0; i < this.n; i++) { const d = (r[i * 3] - a[v * 3]) ** 2 + (r[i * 3 + 1] - a[v * 3 + 1]) ** 2 + (r[i * 3 + 2] - a[v * 3 + 2]) ** 2; if (d < best[2][0]) { best[2] = [d, i]; best.sort((p, q) => p[0] - q[0]); } }
      let s = 0; best.forEach(([d, i], k) => { bi[v * 3 + k] = i; s += bw[v * 3 + k] = 1 / (d + 1e-4); }); for (let k = 0; k < 3; k++) bw[v * 3 + k] /= s; }
    this.anhang.push({ geo, a, n, bi, bw });
  }
  schritt(dt) {
    const g = this.g, { d, v, m, t, w, ruhe: r, nr, nb, start, n, z } = this, H = this.hoch;
    dt = Math.min(dt, 1 / 24); const teile = dt > 1 / 80 ? 2 : 1, h = dt / teile;
    let zugX = 0, zugZ = 0, press = 0;
    for (const f of this.finger.values()) { f.zeit += dt; f.zug.lerp(f.ziel, 1 - Math.exp(-dt * 18)); f.tiefe = g.tief * Math.max(0.55 * H, f.y) * (g.sofort * Math.min(1, f.zeit * 9) + (1 - g.sofort) * (1 - Math.exp(-f.zeit / g.tau))); zugX += f.zug.x; zugZ += f.zug.z; press += f.tiefe / H; }
    // Zielform durch die Finger
    t.fill(0); w.fill(0);
    for (const f of this.finger.values()) {
      const R2 = g.radius ** 2 * (1 + 0.5 * f.tiefe), G2 = g.griff ** 2, T = f.tiefe * Math.max(0.3, 1 - f.zug.length() * 0.6), dx = f.dir.x * T, dy = f.dir.y * T, dz = f.dir.z * T;
      for (let i = 0, k = 0; i < n; i++, k += 3) {
        const x = r[k] - f.x, y = r[k + 1] - f.y, zz = r[k + 2] - f.z, q = x * x + y * y * 0.8 + zz * zz; if (q > 4.5) continue;
        const e = Math.exp(-q / R2), gr = Math.exp(-q / G2), ring = (q / R2) * Math.exp(-q / (R2 * 1.9)) * g.wulst * T;
        t[k] += dx * e + f.zug.x * gr + nr[k] * ring; t[k + 1] += dy * e + f.zug.y * gr + nr[k + 1] * ring; t[k + 2] += dz * e + f.zug.z * gr + nr[k + 2] * ring;
        w[i] = Math.max(w[i], e, gr);
      }
    }
    // Abdrücke merken, zurückgehen, verlaufen
    const rueck = Math.exp(-g.zurueck * dt), merk = 1 - Math.exp(-g.merk * dt), fl = Math.min(0.5, g.fliess * dt);
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const e = w[i] * merk, zr = w[i] > 0.05 ? 1 : rueck;
      for (let c = 0; c < 3; c++) { let u = m[k + c] * zr; if (e > 0.002) { const ziel = t[k + c]; if (Math.abs(ziel) > Math.abs(u) || ziel * u < 0) u += (ziel * 0.94 - u) * e; } m[k + c] = u; }
    }
    if (fl > 0.0005) { z.set(m); for (let i = 0, k = 0; i < n; i++, k += 3) { const a = start[i], b = start[i + 1], q = fl / (b - a); let x = 0, y = 0, zz = 0; for (let j = a; j < b; j++) { const l = nb[j] * 3; x += z[l]; y += z[l + 1]; zz += z[l + 2]; } m[k] += x * q - z[k] * fl; m[k + 1] += y * q - z[k + 1] * fl; m[k + 2] += zz * q - z[k + 2] * fl; } }
    // Federn
    const dae = Math.exp(-g.daempf * h), zaeh = Math.exp(-26 * h);
    for (let s = 0; s < teile; s++) {
      z.set(d);
      for (let i = 0, k = 0; i < n; i++, k += 3) {
        const a = start[i], b = start[i + 1], c1 = b - a, wi = w[i], K = g.feder + wi * 260, D = dae + (zaeh - dae) * wi; let x = 0, y = 0, zz = 0;
        for (let j = a; j < b; j++) { const l = nb[j] * 3; x += z[l]; y += z[l + 1]; zz += z[l + 2]; }
        const N = g.netz * 4;
        for (let c = 0; c < 3; c++) { const sum = c === 0 ? x : c === 1 ? y : zz, u = z[k + c], ziel = m[k + c] + (t[k + c] - m[k + c]) * (Math.abs(t[k + c]) > Math.abs(m[k + c]) || wi > 0.4 ? 1 : 0);
          v[k + c] = (v[k + c] + (K * (ziel - u) + N * (sum / c1 - u)) * h) * D; d[k + c] = u + v[k + c] * h; }
      }
      // Wabbeln als Ganzes
      this.sv.x += (-g.wabbel * this.s.x + zugX * 18 * g.wstark) * h; this.sv.z += (-g.wabbel * this.s.z + zugZ * 18 * g.wstark) * h; this.sv.multiplyScalar(Math.exp(-g.wdaempf * h)); this.s.addScaledVector(this.sv, h);
      this.qv += (-g.wabbel * 1.5 * this.q + press * 9 * g.wstark) * h; this.qv *= Math.exp(-g.wdaempf * h); this.q += this.qv * h;
    }
    this.s.clampLength(0, 0.5); this.q = Math.max(-0.22, Math.min(0.25, this.q));
    // fertige Lage
    const P = this.geo.attributes.position, p = P.array, sy = 1 - this.q, sb = 1 + this.q * 0.5;
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const y0 = r[k + 1], a = (y0 / H) ** 1.5; let y = (y0 + d[k + 1]) * sy; const boden = 0.004 + 0.05 * y0;
      if (y < boden) y = boden;
      p[k] = (r[k] + d[k]) * sb + this.s.x * a; p[k + 1] = y; p[k + 2] = (r[k + 2] + d[k + 2]) * sb + this.s.z * a;
    }
    P.needsUpdate = true; this.normalen();
    for (const h2 of this.anhang) { const q = h2.geo.attributes.position, o = q.array; for (let i = 0; i < h2.n; i++) for (let c = 0; c < 3; c++) { let u = h2.a[i * 3 + c]; for (let e = 0; e < 3; e++) { const l = h2.bi[i * 3 + e] * 3 + c; u += (p[l] - r[l]) * h2.bw[i * 3 + e]; } o[i * 3 + c] = u; } q.needsUpdate = true; h2.geo.computeVertexNormals(); }
  }
  normalen() {
    const p = this.geo.attributes.position.array, N = this.geo.attributes.normal, q = N.array, ix = this.geo.index.array; q.fill(0);
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[c] - p[a], by = p[c + 1] - p[a + 1], bz = p[c + 2] - p[a + 2], x = ay * bz - az * by, y = az * bx - ax * bz, zz = ax * by - ay * bx;
      q[a] += x; q[a + 1] += y; q[a + 2] += zz; q[b] += x; q[b + 1] += y; q[b + 2] += zz; q[c] += x; q[c + 1] += y; q[c + 2] += zz; }
    for (let i = 0; i < q.length; i += 3) { const l = Math.hypot(q[i], q[i + 1], q[i + 2]) || 1; q[i] /= l; q[i + 1] /= l; q[i + 2] /= l; }
    N.needsUpdate = true;
  }
  ruhig() { return !this.finger.size && Math.abs(this.qv) + this.sv.length() < 0.002; }
}
