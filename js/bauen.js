// Baukasten: viele kleine Formen zu wenigen großen Netzen verschmelzen (hält die App flüssig), dazu die Materialien.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/addons/RoundedBoxGeometry.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), C = new THREE.Color();
export class Bau {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(geo, farbe, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    const g = geo.clone().applyMatrix4(M), o = this.p.length / 3, a = g.attributes.position.array, b = g.attributes.normal.array;
    C.set(farbe); for (let k = 0; k < a.length; k++) { this.p.push(a[k]); this.n.push(b[k]); } for (let k = 0; k < a.length / 3; k++) this.c.push(C.r, C.g, C.b);
    if (g.index) for (const v of g.index.array) this.i.push(v + o); else for (let k = 0; k < a.length / 3; k++) this.i.push(k + o);
    return this;
  }
  box(f, w, h, t, x, y, z, r = 0.04, ry = 0, rx = 0, rz = 0) { return this.add(new RoundedBoxGeometry(w, h, t, 3, Math.min(r, w / 2.01, h / 2.01, t / 2.01)), f, x, y, z, rx, ry, rz); }
  kugel(f, r, x, y, z, sx = 1, sy = 1, sz = 1, fein = 18) { return this.add(new THREE.SphereGeometry(r, fein, Math.ceil(fein * 0.7)), f, x, y, z, 0, 0, 0, sx, sy, sz); }
  zyl(f, r1, r2, h, x, y, z, rx = 0, ry = 0, rz = 0, seg = 24) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), f, x, y, z, rx, ry, rz); }
  dreh(f, punkte, x, y, z, s = 1, seg = 32) { return this.add(new THREE.LatheGeometry(punkte.map(([a, b]) => new THREE.Vector2(a, b)), seg), f, x, y, z, 0, 0, 0, s); }
  ring(f, R, r, x, y, z, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.TorusGeometry(R, r, 10, 72), f, x, y, z, rx, ry, rz); }
  kapsel(f, r, l, x, y, z, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.CapsuleGeometry(r, l, 6, 14), f, x, y, z, rx, ry, rz); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  netz(mat, schatten = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = schatten; m.receiveShadow = true; return m; }
}

export const mats = {
  matt: new THREE.MeshLambertMaterial({ vertexColors: true }),
  glanz: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, envMapIntensity: 1.3 }),
  metall: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.85, envMapIntensity: 1.5 }),
};
export const glasMat = (farbe = '#ffffff', a = 0.16) => { const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.06, transparent: true, opacity: a, depthWrite: false, envMapIntensity: 2 }); return glasKante(m, a); };
function glasKante(m, a) {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.4); vec3 gl = reflectedLight.directSpecular + reflectedLight.indirectSpecular; diffuseColor.a = clamp(mix(${a.toFixed(3)}, 0.72, fr) + max(gl.r, max(gl.g, gl.b)) * 0.55, 0.0, 1.0);\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'glas' + a; return m;
}
const RAUSCHEN = `
varying vec3 vRuhe; varying float vTief; uniform vec3 uF2; uniform float uMarmor, uKorn, uKornGr, uRand, uKlar, uGlitzer; uniform mat3 normalMatrix;
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
/** Material für alles Weiche. klar 0..1 = durchsichtig, korn = fluffige Oberfläche, marmor = zweite Farbe in Schlieren */
export function weichMat({ farbe = '#ffc0d6', farbe2 = '#ffffff', marmor = 0, korn = 0, kornGr = 22, rauh = 0.35, lack = 0.5, rand = 0.35, klar = 0, glitzer = 0, malen = false }) {
  const m = new THREE.MeshPhysicalMaterial({ color: farbe, roughness: rauh, clearcoat: lack, clearcoatRoughness: 0.2, vertexColors: malen, envMapIntensity: klar ? 1.5 : 0.9, transparent: klar > 0, depthWrite: klar < 0.65 });
  const u = m.userData.u = { uF2: { value: new THREE.Color(farbe2) }, uMarmor: { value: marmor }, uKorn: { value: korn }, uKornGr: { value: kornGr }, uRand: { value: rand }, uKlar: { value: klar }, uGlitzer: { value: glitzer } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec3 ruhe; varying vec3 vRuhe; varying float vTief;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRuhe = ruhe; vTief = clamp((ruhe.y - position.y) * 1.5, 0., 1.);');
    s.fragmentShader = RAUSCHEN + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (uMarmor > .01) { vec3 q = vRuhe * 2.; q += 1.3 * vec3(ns(q + 3.1), ns(q + 7.7), ns(q + 1.3)); float b = sin((q.x + q.z * .7 + q.y) * 4.2 + ns(q * 2.) * 4.); diffuseColor.rgb = mix(diffuseColor.rgb, uF2, smoothstep(.5 - .9 * uMarmor, 1.05 - .5 * uMarmor, b * .5 + .5)); }
        diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .6, .68), vTief * (1. - uKlar * .6));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uKorn > .01) { vec3 k = vRuhe * uKornGr; float a = ns(k); vec3 g = vec3(ns(k + vec3(.4,0,0)) - a, ns(k + vec3(0,.4,0)) - a, ns(k + vec3(0,0,.4)) - a); normal = normalize(normal - normalize(normalMatrix * vec3(1.)) * 0. - (normalMatrix * g) * uKorn); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.2); totalEmissiveRadiance += diffuseColor.rgb * (uRand * fr + .06 + uKlar * fr * .5) * (1. - vTief * .6);
        if (uGlitzer > .01) { vec3 c = floor(vRuhe * 46.); float gz = step(1. - .05 * uGlitzer, h3(c)) * pow(.5 + .5 * sin(h3(c + 5.) * 40. + dot(normalize(vViewPosition), vec3(31., 23., 17.))), 5.); totalEmissiveRadiance += gz * vec3(1.2); }`)
      .replace('#include <opaque_fragment>', `if (uKlar > .01) { vec3 gl = reflectedLight.directSpecular + reflectedLight.indirectSpecular; diffuseColor.a = clamp(mix(1. - uKlar, .93, fr) + max(gl.r, max(gl.g, gl.b)) * .6, 0., 1.); outgoingLight = max(outgoingLight, diffuseColor.rgb * .8); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'weich'; return m;
}
export function leinwand(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export const scheinTex = leinwand(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const schattenMat = new THREE.MeshBasicMaterial({ map: scheinTex, color: '#a0567e', transparent: true, opacity: 0.42, depthWrite: false });
/** weicher Kontaktschatten */
export function fleck(rx, rz) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), schattenMat); m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.renderOrder = -1; return m; }
export function umgebung(renderer) {
  const s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1);
  const w = (f, k, x, y, z, a, b, c) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(f).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.scale.set(a, b, c); s.add(m); };
  w('#fff3f2', 0.8, 0, 0, 0, 12, 8, 12); w('#ffffff', 7, -5.5, 1.5, 0, 0.2, 3, 3.4); w('#fff2e6', 6, 1.5, 3.8, 1, 3.5, 0.2, 1.6); w('#f1dcff', 4, 5.5, 1, 2, 0.2, 2.6, 1.4); w('#ffdfe6', 0.7, 0, -3.9, 0, 12, 0.2, 12);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
}
/** Funkeln und Konfetti */
export class Funken {
  constructor(szene, n = 160) { this.n = n; this.m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), n); this.m.frustumCulled = false; this.a = Array.from({ length: n }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })); this.k = 0; this.o = new THREE.Object3D(); for (let i = 0; i < n; i++) this.m.setColorAt(i, C.set('#fff')); szene.add(this.m); this.schritt(0); }
  los(p, zahl = 24, kraft = 1, farben = ['#fff6b0', '#ffc4dc', '#dcc7ff', '#ffffff'], gr = 0.02) { for (let j = 0; j < zahl; j++) { const i = this.k++ % this.n, a = this.a[i]; a.l = a.d = 0.6 + Math.random() * 0.8; a.g = gr * (0.5 + Math.random()); a.p.copy(p); a.v.set(Math.random() - 0.5, Math.random() * 0.9 + 0.1, Math.random() - 0.5).multiplyScalar(2.2 * kraft); this.m.setColorAt(i, C.set(farben[(Math.random() * farben.length) | 0])); } this.m.instanceColor.needsUpdate = true; }
  schritt(dt) { let an = false; for (let i = 0; i < this.n; i++) { const a = this.a[i]; if (a.l > 0) { an = true; a.l -= dt; a.v.y -= 2.4 * dt; a.v.multiplyScalar(Math.exp(-1.6 * dt)); a.p.addScaledVector(a.v, dt); } const s = a.l > 0 ? a.g * Math.sin((Math.PI * a.l) / a.d) : 0; this.o.position.copy(a.p); this.o.rotation.set(a.l * 5, a.l * 7, 0); this.o.scale.setScalar(Math.max(s, 1e-5)); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); } this.m.visible = an; this.m.instanceMatrix.needsUpdate = true; }
}
