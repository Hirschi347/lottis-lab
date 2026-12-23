// Ein Squishy oder Slime: aus dem gespeicherten Rezept wird hier das sichtbare 3D-Teil.
import * as THREE from 'three';
import { FORMEN, formNetz } from './formen.js';
import { Weich, GEFUEHL } from './weich.js';
import { weichMat, glasMat, leinwand, mats, Bau } from './bauen.js';
import { Wachs } from './wachs.js';
import { dekoNetz, STUECKE, stueckGeo, PASTELL } from './dinge.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), O = new THREE.Object3D(), OBEN = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
const zufall = (s) => () => { s = (s * 16807) % 2147483647; return (s & 0xfffffff) / 0x10000000; };
const aussehen = {
  massiv: { rauh: 0.42, lack: 0.35, rand: 0.3 },
  clearwobbly: { rauh: 0.08, lack: 1, rand: 0.35, klar: 0.8 },
  taba: { rauh: 0.1, lack: 1, rand: 0.5 },
  haut_wasser: { rauh: 0.16, lack: 0.9, rand: 0.4, klar: 0.6 },
  haut_knete: { rauh: 0.5, lack: 0.25, rand: 0.35 },
  haut_orbeez: { rauh: 0.14, lack: 0.9, rand: 0.3, klar: 0.66 },
  clear: { rauh: 0.07, lack: 1, rand: 0.25, klar: 0.52 },
  cloud: { rauh: 0.95, lack: 0, rand: 0.42, korn: 0.85, kornGr: 30 },
  butter: { rauh: 0.52, lack: 0.22, rand: 0.32 },
};
/** Mischformen: Werte der Slime-Arten nach Anteil mischen */
export function gemischt(tabelle, mix) { const o = {}, s = Object.values(mix).reduce((a, b) => a + b, 0) || 1; for (const [k, a] of Object.entries(mix)) for (const [e, v] of Object.entries(tabelle[k])) o[e] = (o[e] || 0) + (v * a) / s; return o; }
const tunke = { flausch: { rauh: 1, lack: 0, rand: 0.6, korn: 0.5, kornGr: 34 }, schaum: { rauh: 0.92, lack: 0, rand: 0.45, korn: 0.55, kornGr: 15 } };
const artVon = (r) => (r.typ === 'haut' ? 'haut_' + (r.kern || 'knete') : r.typ);
const mixVon = (r) => r.mix || { [r.typ]: 1 };
export const gefuehlVon = (r) => (r.art === 'slime' ? gemischt(GEFUEHL, mixVon(r)) : GEFUEHL[artVon(r)]);
export function matVon(r) {
  const a = r.art === 'slime' ? gemischt(aussehen, mixVon(r)) : { ...aussehen[artVon(r)], ...(tunke[r.tunke] || {}) }; a.klar = a.klar || 0;
  if (r.art === 'slime' && a.klar < 0.18) a.klar = 0;
  const farbe = r.kern === 'wasser' ? '#' + new THREE.Color(r.farbe).lerp(new THREE.Color('#8fcaff'), 0.35).getHexString() : r.farbe;
  return weichMat({ ...a, farbe, farbe2: r.farbe2 || farbe, marmor: r.marmor || 0, malen: r.typ === 'massiv', glitzer: r.glitzer || 0 });
}
export function malFarben(geo, r) {
  const p = geo.attributes.ruhe.array, n = p.length / 3, c = new Float32Array(n * 3).fill(1), g = new THREE.Color(r.farbe);
  for (const s of r.malen || []) malStrich(p, c, g, s);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
}
/** Malen: gespeichert werden nur die Tupfer, so passt es auf jede Netzgröße */
export function malStrich(p, c, grund, s) { C.set(s[4]); const R = s[3]; for (let k = 0; k < p.length; k += 3) { const q = (p[k] - s[0]) ** 2 + (p[k + 1] - s[1]) ** 2 + (p[k + 2] - s[2]) ** 2; if (q > R * R) continue; const a = 1 - THREE.MathUtils.smoothstep(Math.sqrt(q), R * 0.55, R); c[k] += (C.r / Math.max(grund.r, 0.02) - c[k]) * a; c[k + 1] += (C.g / Math.max(grund.g, 0.02) - c[k + 1]) * a; c[k + 2] += (C.b / Math.max(grund.b, 0.02) - c[k + 2]) * a; } }

export const glasGeo = new THREE.LatheGeometry([[0, 0], [0.86, 0], [0.98, 0.06], [1.0, 0.2], [1.0, 1.42], [0.93, 1.55], [0.93, 1.66], [0.98, 1.7], [0.94, 1.73], [0.88, 1.69]].map(([a, b]) => new THREE.Vector2(a, b)), 36);
const tellerGeo = new THREE.LatheGeometry([[0, 0.03], [0.55, 0.03], [0.62, 0], [0.7, 0.02], [1.18, 0.15], [1.22, 0.18], [1.17, 0.19], [0.75, 0.08], [0, 0.07]].map(([a, b]) => new THREE.Vector2(a, b)), 40);
const tellerMat = new THREE.MeshStandardMaterial({ color: '#fff4f7', roughness: 0.25, side: THREE.DoubleSide });

export class Teil {
  /** lebendig = zum Spielen und Herstellen, sonst einfache Fassung fürs Regal */
  constructor(rezept, { lebendig = false, fein = lebendig ? 46 : 26 } = {}) {
    this.r = rezept; this.g = new THREE.Group(); this.lebendig = lebendig; this.dekos = []; this.stuecke = [];
    this.form = rezept.art === 'slime' ? (lebendig ? 'haufen' : 'imglas') : rezept.form;
    const roh = formNetz(this.form, fein); this.F = FORMEN[this.form]; this.mitte = -this.unterkante();
    this.weich = lebendig ? new Weich(roh, gefuehlVon(rezept)) : null; this.geo = lebendig ? this.weich.geo : roh.clone();
    if (rezept.typ === 'massiv') malFarben(this.geo, rezept);
    this.mat = matVon(rezept); this.netz = new THREE.Mesh(this.geo, this.mat); this.netz.castShadow = true; this.netz.receiveShadow = this.mat.userData.u.uKlar.value === 0; this.netz.frustumCulled = !lebendig; this.netz.renderOrder = 3; this.g.add(this.netz);
    if (this.mat.transparent) { const h = this.mat.clone(); h.userData.u = this.mat.userData.u; h.onBeforeCompile = this.mat.onBeforeCompile; h.customProgramCacheKey = this.mat.customProgramCacheKey; h.side = THREE.BackSide; h.depthWrite = false; this.hinten = new THREE.Mesh(this.geo, h); this.hinten.renderOrder = 1; this.hinten.frustumCulled = !lebendig; this.g.add(this.hinten); }
    if (rezept.tunke === 'flausch') this.fell();
    if (rezept.wachs) this.wachsDrauf();
    if (rezept.aufdruck && !rezept.wachs) this.aufdruck(rezept.aufdruck);
    const z = zufall(7 + [...rezept.id || 'x'].reduce((a, c) => a + c.charCodeAt(0) * 31, 0));
    for (const f of rezept.fuellung || rezept.addins || []) this.stueckeRein(f.art, f.n, { z });
    if (!lebendig && this.stuecke.length) for (let i = 0; i < 50; i++) this.stueckSchritt(1 / 30);
    if (this.stuecke.length) this.stueckZeigen();
    for (const d of rezept.deko || []) this.dekoDrauf(d);
    this.geo.computeBoundingSphere();
  }
  /** Flausch: ein paar dünne Härchen-Schichten übereinander */
  fell() { this.felle = []; const L = this.lebendig ? 7 : 4; for (let i = 1; i <= L; i++) { const t = i / L, m = new THREE.MeshLambertMaterial({ color: new THREE.Color(this.r.farbe).lerp(new THREE.Color('#fff'), 0.12 + t * 0.3) }); m.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec3 ruhe; varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vR = ruhe; transformed += objectNormal * ${(t * 0.11).toFixed(4)};`); s.fragmentShader = 'varying vec3 vR; float hh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n vec3 q = vR * 34.; if (hh(floor(q)) < ${(0.12 + t * 0.6).toFixed(3)} || length(fract(q) - .5) > ${(0.8 - t * 0.35).toFixed(3)}) discard;`); }; m.customProgramCacheKey = () => 'fell' + L + i; const n = new THREE.Mesh(this.geo, m); n.frustumCulled = !this.lebendig; n.renderOrder = 3; this.felle.push(n); this.g.add(n); } }
  wachsDrauf() { this.wachs?.weg(); this.wachs = new Wachs(this.geo, this.r.wachs, this.mat.transparent); this.g.add(this.wachs.netz); }
  unterkante() { let y = -this.F.box[1]; if (this.F.schnitt !== undefined) return this.F.schnitt; for (; y < 0; y += 0.02) for (let x = -1; x <= 1; x += 0.25) for (let z = -0.5; z <= 0.5; z += 0.25) if (this.F.f(x, y, z) < 0) return y; return y; }
  aufdruck(text) {
    const t = leinwand(512, 160, (g) => { g.fillStyle = '#e0709b'; g.font = '700 118px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 86, 480); });
    const geo = new THREE.PlaneGeometry(1.5, 0.47, 26, 9).rotateX(-Math.PI / 2).translate(0, this.geo.boundingBox.max.y + 0.006, 0.02);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })); m.renderOrder = 4; m.receiveShadow = true; m.frustumCulled = false; this.weich?.hefte(geo); this.g.add(m);
  }
  // ——— Deko ———
  nah(p) { const a = this.geo.attributes.ruhe.array; let b = 0, bd = 1e9; for (let i = 0; i < a.length; i += 3) { const d = (a[i] - p.x) ** 2 + (a[i + 1] - p.y) ** 2 + (a[i + 2] - p.z) ** 2; if (d < bd) { bd = d; b = i / 3; } } return b; }
  dekoDrauf(d) {
    if (d.art === 'sosse') return this.sosse(d);
    if (d.art === 'streu') return this.streu(d);
    const n = dekoNetz(d.art), m = new THREE.Mesh(n.geo, n.mat); m.castShadow = !n.mat.transparent; m.scale.setScalar(d.s || 1); m.renderOrder = 5;
    const e = { m, d }; m.userData.deko = e; this.g.add(m); this.dekos.push(e); this.dekoOrt(e); return e;
  }
  dekoOrt(e) { V.fromArray(e.d.p); if (this.form === 'imglas') { V.x *= 0.52; V.z *= 0.52; V.y = 2; } const a = this.geo.attributes.ruhe.array;
    if (this.form === 'imglas') { let b = 0, bw = -9; for (let i = 0; i < a.length; i += 3) { const s = a[i + 1] - 4 * Math.hypot(a[i] - V.x, a[i + 2] - V.z); if (s > bw) { bw = s; b = i / 3; } } e.i = b; e.rest = [0, 0, 0]; } else { e.i = this.nah(V); e.rest = [V.x - a[e.i * 3], V.y - a[e.i * 3 + 1], V.z - a[e.i * 3 + 2]]; } this.dekoStellen(e); }
  dekoStellen(e) { const p = this.geo.attributes.position, n = this.geo.attributes.normal; W.fromBufferAttribute(n, e.i); e.m.position.fromBufferAttribute(p, e.i).add(V.fromArray(e.rest)).addScaledVector(W, -0.012 + (this.wachs && this.wachs.netz.visible ? this.wachs.dick : 0) + (this.felle ? 0.05 : 0)); e.m.quaternion.setFromUnitVectors(OBEN, W); e.m.rotateY(e.d.w || 0); }
  dekoWeg(e) { this.g.remove(e.m); if (e.geo) e.geo.dispose(); this.dekos = this.dekos.filter((x) => x !== e); this.r.deko = this.r.deko.filter((x) => x !== e.d); if (e.geo && this.weich) this.weich.anhang = this.weich.anhang.filter((x) => x.geo !== e.geo); }
  sosse(d) {
    if (d.punkte.length < 2) d.punkte.push(d.punkte[0].map((v, i) => v + (i === 0 ? 0.03 : 0)));
    const k = this.form === 'imglas' ? 0.52 : 1, pts = d.punkte.map(([x, y, z]) => new THREE.Vector3(x * k, k < 1 ? 1.6 - (x * x + z * z) * 0.12 : y + 0.025, z * k)), kurve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(kurve, Math.min(160, pts.length * 4), 0.062 * (k < 1 ? 0.7 : 1), 7, false);
    const kappe = new Bau().add(geo, d.farbe); for (const q of [pts[0], pts[pts.length - 1]]) kappe.kugel(d.farbe, 0.064 * (k < 1 ? 0.7 : 1), q.x, q.y, q.z, 1, 1, 1, 10);
    const g2 = kappe.geo(), m = new THREE.Mesh(g2, mats.glanz); m.renderOrder = 4; m.castShadow = true; m.frustumCulled = false; this.weich?.hefte(g2); this.g.add(m); const e = { m, d, geo: g2 }; this.dekos.push(e); return e;
  }
  streu(d) {
    const glas = this.form === 'imglas', b = new Bau(), k = glas ? 0.52 : 1, kap = new THREE.CapsuleGeometry(0.02, 0.075, 3, 6);
    d.punkte.forEach(([x, y, z, f], i) => b.add(kap, PASTELL[f], x * k, glas ? 1.58 - (x * x + z * z) * 0.12 : y + 0.012, z * k, Math.PI / 2, 0, i * 1.7, glas ? 0.7 : 1));
    const geo = b.geo(), m = new THREE.Mesh(geo, mats.glanz); m.renderOrder = 4; m.frustumCulled = false; this.weich?.hefte(geo); this.g.add(m); const e = { m, d, geo }; this.dekos.push(e); return e;
  }
  // ——— Füllung und Add-ins ———
  stueckeRein(art, n, { z = Math.random, von = null } = {}) {
    const S = STUECKE[art]; if (!S) return; const slime = this.r.art === 'slime', klar = this.mat.userData.u.uKlar.value > 0.3;
    const m = new THREE.InstancedMesh(stueckGeo(art), S.mat, n); m.renderOrder = 2; m.frustumCulled = false; m.castShadow = false;
    const gruppe = { art, m, S, l: [] }, farben = S.farben || PASTELL, ru = this.geo.attributes.ruhe, no = this.geo.attributes.normal;
    for (let i = 0; i < n; i++) {
      const o = { p: new THREE.Vector3(), v: new THREE.Vector3(), rot: new THREE.Euler(z() * 6, z() * 6, z() * 6), gr: 0.85 + z() * 0.35, warte: von ? i * 0.035 : 0, platt: 0 };
      if (slime) { // steckt im Slime: hängt an einem Punkt der Oberfläche, bei Clear auch tiefer drin
        let k = 0; for (let t = 0; t < 30; t++) { k = Math.floor(z() * ru.count); if (ru.getY(k) > this.geo.boundingBox.max.y * 0.22) break; } o.i = k; o.tief = klar ? 0.1 + z() * 0.45 : S.r * (0.1 + z() * 0.5); o.fall = von ? 1.4 : 0;
      } else if (von) { o.p.copy(von).add(V.set((z() - 0.5) * 0.4, 0.5 + z() * 0.5, (z() - 0.5) * 0.4)); o.v.set((z() - 0.5) * 2.6, 0, (z() - 0.5) * 2.2); o.frei = true; }
      else { for (let t = 0; t < 60; t++) { o.p.set((z() * 2 - 1) * this.F.box[0], (z() * 2 - 1) * this.F.box[1], (z() * 2 - 1) * this.F.box[2]); if (this.F.f(o.p.x, o.p.y, o.p.z) < -S.r * 1.3) break; if (t > 57) o.p.set(this.form === 'donut' ? 0.64 : 0, 0, 0); } o.p.y += this.mitte; }
      m.setColorAt(i, C.set(farben[Math.floor(z() * farben.length)])); gruppe.l.push(o);
    }
    void no; this.stuecke.push(gruppe); this.g.add(m); return gruppe;
  }
  stueckSchritt(dt) {
    const fl = this.weich, f = this.F.f, alle = [];
    for (const g of this.stuecke) for (const o of g.l) {
      if (this.r.art === 'slime') { if (o.fall > 0) { o.warte -= dt; if (o.warte < 0) o.fall = Math.max(0, o.fall - dt * 3.2); } if (g.S.broesel && fl && !o.platt) for (const q of fl.finger.values()) { const a = fl.ruhe; if (q.zeit > 0.25 && Math.hypot(a[o.i * 3] - q.x, a[o.i * 3 + 2] - q.z) < 0.36) { o.platt = 0.001; this.onBroesel?.(o); } } if (o.platt) o.platt = Math.min(1, o.platt + dt * 6); continue; }
      if (o.warte > 0) { o.warte -= dt; continue; }
      const schwer = o.frei ? 5 : 0.35; o.v.y -= schwer * dt; if (fl) { o.v.x -= fl.sv.x * dt * 2.6; o.v.z -= fl.sv.z * dt * 2.6; o.v.y -= fl.qv * dt * 2; for (const q of fl.finger.values()) { V.set(o.p.x - q.x, (o.p.y - q.y) * 0.6, o.p.z - q.z); const l = V.length(); if (l < 0.7) o.v.addScaledVector(V, (dt * 9 * (0.7 - l)) / (l + 0.05)); } }
      o.v.multiplyScalar(Math.exp(-(o.frei ? 0.6 : 1.5) * dt)); o.p.addScaledVector(o.v, dt); o.rot.x += o.v.z * dt * 5; o.rot.z -= o.v.x * dt * 5;
      const x = o.p.x, y = o.p.y - this.mitte, z = o.p.z, d = f(x, y, z) + g.S.r * 1.15;
      if (o.frei && y < this.F.box[1] * 0.45 && d < 0.12) o.frei = false; if (o.frei && y < 0) o.frei = false;
      if (!o.frei && d > 0) { const e = 0.02; V.set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); o.p.addScaledVector(V, -Math.min(d, 0.12)); const s = o.v.dot(V); if (s > 0) o.v.addScaledVector(V, -1.35 * s); }
      alle.push(o); o.R = g.S.r;
    }
    for (let i = 0; i < alle.length; i++) for (let j = i + 1; j < alle.length; j++) { const a = alle[i], b = alle[j], x = a.p.x - b.p.x, y = a.p.y - b.p.y, z = a.p.z - b.p.z, R = (a.R + b.R) * 0.95, q = x * x + y * y + z * z; if (q < R * R && q > 1e-8) { const l = Math.sqrt(q), k = ((R - l) / l) * 0.42; a.p.x += x * k; a.p.y += y * k; a.p.z += z * k; b.p.x -= x * k; b.p.y -= y * k; b.p.z -= z * k; } }
  }
  stueckZeigen() {
    const p = this.geo.attributes.position, n = this.geo.attributes.normal, fl = this.weich;
    for (const g of this.stuecke) { g.l.forEach((o, i) => {
      O.rotation.copy(o.rot); O.scale.setScalar(o.gr);
      if (this.r.art === 'slime') { V.fromBufferAttribute(p, o.i); W.fromBufferAttribute(n, o.i); O.position.copy(V).addScaledVector(W, -Math.min(o.tief, V.y * 0.6)); O.position.y = Math.max(0.05, O.position.y) + o.fall * 1.6; if (o.fall >= 1.4) O.scale.setScalar(0.0001); if (o.platt) O.scale.set(o.gr * (1 + 0.35 * o.platt), o.gr * (1 - 0.72 * o.platt), o.gr * (1 + 0.25 * o.platt)); }
      else { O.position.copy(o.p); if (o.warte > 0) O.scale.setScalar(0.0001); if (fl && !o.frei) { const a = Math.max(0, o.p.y / fl.hoch) ** 1.5; O.position.x += fl.s.x * a; O.position.z += fl.s.z * a; O.position.y *= 1 - fl.q; for (const q of fl.finger.values()) { const e = Math.exp(-((o.p.x - q.x) ** 2 + (o.p.z - q.z) ** 2) / 0.3); O.position.addScaledVector(q.zug, e * 0.8); O.position.y += (Math.max(0.06, O.position.y * (1 - (q.tiefe || 0) / fl.hoch)) - O.position.y) * e; } } }
      O.updateMatrix(); g.m.setMatrixAt(i, O.matrix); }); g.m.instanceMatrix.needsUpdate = true; }
  }
  schritt(dt) { if (!this.weich) return; this.weich.schritt(dt); if (this.wachs) { const n = this.wachs.schritt(dt, [...this.weich.finger.values()]); if (n) this.onRiss?.(n); } if (this.stuecke.length) { this.stueckSchritt(Math.min(dt, 0.033)); this.stueckZeigen(); } for (const e of this.dekos) if (e.i !== undefined) this.dekoStellen(e); }
  weg() { this.g.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.hinten?.material.dispose(); this.wachs?.weg(); this.felle?.forEach((f) => f.material.dispose()); for (const s of this.stuecke) s.m.dispose(); for (const d of this.dekos) d.geo?.dispose(); }
}
/** Fassung fürs Regal: Squishy auf dem Tellerchen, Slime im Glas. Ungefähr 1 breit. */
export function regalTeil(r) {
  const g = new THREE.Group(), t = new Teil(r); g.userData.teil = t;
  if (r.art === 'slime') { t.g.scale.setScalar(1.06); t.g.position.y = 0.05; const gl = new THREE.Mesh(glasGeo, glasMat('#ffffff', 0.1)); gl.renderOrder = 6; const b = new Bau().ring('#ffc3d8', 0.985, 0.045, 0, 0.98, 0, Math.PI / 2); void b; g.add(t.g, gl); g.scale.setScalar(0.4); }
  else { const te = new THREE.Mesh(tellerGeo, tellerMat); te.castShadow = te.receiveShadow = true; t.g.position.y = 0.09; t.g.rotation.y = r.form === 'butter' ? 0.2 : 0; const flach = ['herz', 'stern', 'pfote', 'donut', 'hasenkissen', 'baerkissen'].includes(r.form), kipp = flach ? 1.12 : ['butter', 'erdnuss'].includes(r.form) ? 0.42 : 0; if (kipp) { const h = t.geo.boundingBox; t.g.rotation.x = kipp; t.g.position.y += Math.sin(kipp) * h.max.z; t.g.position.z = flach ? -0.35 : 0; }  const k = 1 / Math.max(1, t.geo.boundingBox.max.x / 1.12, t.geo.boundingBox.max.z / 1.12); t.g.scale.setScalar(k); if (kipp) t.g.position.y = 0.09 + (t.g.position.y - 0.09) * k; g.add(te, t.g); g.scale.setScalar(0.4); }
  return g;
}
