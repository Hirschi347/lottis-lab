// Wachsschicht: sitzt in Schollen auf dem Squishy, reißt beim Drücken und splittert ab.
import * as THREE from 'three';
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export class Wachs {
  constructor(geo, { farbe, dicke = 0.5 }, klar) {
    this.von = geo; this.dick = 0.022 + dicke * 0.05; this.zaeh = 0.1 + dicke * 0.35;
    const ix = geo.index.array, r = geo.attributes.ruhe.array, n = ix.length, S = 58, s = []; let z = 11; const zu = () => (z = (z * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < S; i++) { const k = Math.floor((zu() * r.length) / 3) * 3; s.push([r[k], r[k + 1], r[k + 2]]); }
    this.ix = ix; this.zelle = new Uint8Array(n / 3); this.z = s.map(() => ({ zustand: 0, t: 0, m: new THREE.Vector3(), p: new THREE.Vector3(), v: new THREE.Vector3(), d: new THREE.Vector3(), w: new THREE.Vector3(), n: 0 }));
    for (let t = 0; t < n; t += 3) { const c = [0, 1, 2].map((a) => (r[ix[t] * 3 + a] + r[ix[t + 1] * 3 + a] + r[ix[t + 2] * 3 + a]) / 3); let b = 0, bd = 1e9; s.forEach((q, i) => { const d = (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 + (c[2] - q[2]) ** 2; if (d < bd) { bd = d; b = i; } }); this.zelle[t / 3] = b; const Z = this.z[b]; Z.m.add(V.fromArray(c)); Z.n++; }
    for (const Z of this.z) Z.m.divideScalar(Z.n || 1);
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.fest = new Float32Array(n * 3); this.festN = new Float32Array(n * 3);
    this.mat = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.33, envMapIntensity: 1.2, side: THREE.DoubleSide, transparent: klar, opacity: klar ? 0.8 : 1 });
    this.netz = new THREE.Mesh(this.geo, this.mat); this.netz.frustumCulled = false; this.netz.castShadow = true; this.netz.renderOrder = 4; this.schreibe();
  }
  /** Finger: { x, y, z, zeit } im Ruhezustand */
  schritt(dt, finger, boden = 0) {
    let neu = 0;
    for (const Z of this.z) {
      if (Z.zustand < 2) { let nah = 0; for (const f of finger) { if (f.zeit < this.zaeh) continue; const R = 0.42 + Math.min(0.35, (f.zeit - this.zaeh) * 0.3) + f.zug.length() * 0.35, d = Math.hypot(Z.m.x - f.x, Z.m.y - f.y, Z.m.z - f.z); if (d < R) nah = 2; else if (d < R + 0.35) nah = Math.max(nah, 1); }
        if (nah && !Z.zustand) { Z.zustand = 1; Z.t = 0; neu++; } if (Z.zustand) Z.t += nah === 2 ? dt : 0;
        if (Z.t > 0.16 + this.zaeh * 0.5) { Z.zustand = 2; Z.loest = true; Z.p.set(0, 0, 0); V.copy(Z.m).setY(0).normalize(); Z.v.set(V.x * (0.9 + Math.random()), 1.3 + Math.random() * 1.2, V.z * (0.9 + Math.random())); Z.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(9); neu++; } }
      else if (Z.zustand === 2) { Z.v.y -= 6 * dt; Z.p.addScaledVector(Z.v, dt); Z.d.addScaledVector(Z.w, dt); if (Z.m.y + Z.p.y < boden + 0.03) { Z.p.y = boden + 0.03 - Z.m.y; if (Z.v.y < -0.7) { Z.v.y *= -0.25; Z.v.multiplyScalar(0.6); Z.w.multiplyScalar(0.4); } else Z.zustand = 3; } }
    }
    this.schreibe(); return neu;
  }
  schreibe() {
    const p = this.von.attributes.position.array, q = this.von.attributes.normal.array, P = this.geo.attributes.position, N = this.geo.attributes.normal, a = P.array, b = N.array, { ix } = this;
    const dreh = this.z.map((Z) => (Z.zustand > 1 ? new THREE.Matrix4().makeRotationFromQuaternion(Q.setFromEuler(E.set(Z.d.x, Z.d.y, Z.d.z))).elements : null)), mitte = this.z.map((Z) => (Z.zustand === 1 ? [0, 0, 0, 0] : null));
    for (let t = 0; t < ix.length; t++) { const M = mitte[this.zelle[(t / 3) | 0]]; if (M) { const l = ix[t] * 3; M[0] += p[l]; M[1] += p[l + 1]; M[2] += p[l + 2]; M[3]++; } }
    for (let t = 0; t < ix.length; t++) { const c = this.zelle[(t / 3) | 0], Z = this.z[c], l = ix[t] * 3, o = t * 3;
      if (Z.zustand < 2 || Z.loest) for (let k = 0; k < 3; k++) { let u = p[l + k] + q[l + k] * this.dick; if (mitte[c]) u += (mitte[c][k] / mitte[c][3] - u) * 0.07; a[o + k] = u; b[o + k] = q[l + k]; this.fest[o + k] = u - Z.m.getComponent(k); this.festN[o + k] = q[l + k]; }
      if (Z.zustand > 1) { const R = dreh[c], f = this.fest, g = this.festN, x = f[o], y = f[o + 1], z = f[o + 2], i = g[o], j = g[o + 1], h = g[o + 2]; a[o] = R[0] * x + R[4] * y + R[8] * z + Z.m.x + Z.p.x; a[o + 1] = Math.max(0.006, R[1] * x + R[5] * y + R[9] * z + Z.m.y + Z.p.y); a[o + 2] = R[2] * x + R[6] * y + R[10] * z + Z.m.z + Z.p.z; b[o] = R[0] * i + R[4] * j + R[8] * h; b[o + 1] = R[1] * i + R[5] * j + R[9] * h; b[o + 2] = R[2] * i + R[6] * j + R[10] * h; } }
    for (const Z of this.z) Z.loest = false; P.needsUpdate = N.needsUpdate = true;
  }
  weg() { this.netz.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
}
