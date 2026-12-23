// Werktisch: Slime mixen und Squishies herstellen, Schritt für Schritt.
import * as THREE from 'three';
import { Teil, gemischt, malStrich, malFarben } from './teil.js';
import { formNetz } from './formen.js';
import { Bau, mats, glasMat, weichMat, fleck } from './bauen.js';
import { DEKO, GESICHTER, FARBEN, PASTELL, FUELLUNG, ADDINS, STUECKE, dekoNetz, stueckGeo } from './dinge.js';
import { lauf, huepf, sanft } from './lauf.js';
import { ui, knopf } from './ui.js';
import { ORT } from './raum.js';
import { klang } from './klang.js';

export const MASSIV_FORMEN = ['butter', 'donut', 'pancake', 'herz', 'stern', 'wolke', 'hasenkissen', 'baerkissen', 'pfote', 'erdnuss'];
const WACHS_FARBEN = ['#fff6ea', '#ffc4da', '#ff9dc4', '#dccbff', '#bfe3ff', '#c4f2e2', '#ffe9a0', '#a8705a'];
const HAUT_FARBEN = ['#fff6ec', '#ffe0ea', '#ffd0b8', '#dccbff', '#cfe6ff', '#c9efd2', '#fff1ae', '#e2b98f'];
const WEGE = { massiv: ['form', 'giessen', 'trocknen', 'farbe', 'wachs', 'deko'], clearwobbly: ['form', 'fuellen', 'wachs', 'deko'], taba: ['form', 'tabafarbe', 'giessen', 'trocknen', 'tunken', 'wachs', 'deko'], haut: ['form', 'kern', 'wachs', 'deko'] };
const START = { massiv: '#fff3ea', clearwobbly: '#ffc4dd', taba: '#ffa9cd', haut: '#fff6ec' };
const KLAR_FARBEN = ['#f4f0ff', '#ffc4dd', '#cfe6ff', '#dccbff', '#c4f2e2', '#fff1ae'];
const GR = 0.27, V = new THREE.Vector3(), C = new THREE.Color(), O = new THREE.Object3D();
const kopie = (x) => JSON.parse(JSON.stringify(x));

// ——— Farbfeld in der Schüssel: echte Schlieren beim Umrühren ———
const N = 96;
class Suppe {
  constructor() { this.a = new Float32Array(N * N * 3); this.b = new Float32Array(N * N * 3); this.px = new Uint8Array(N * N * 4).fill(255); this.t = new THREE.DataTexture(this.px, N, N); this.t.colorSpace = THREE.SRGBColorSpace; this.t.magFilter = this.t.minFilter = THREE.LinearFilter; this.vx = this.vy = this.dreh = 0; this.x = this.y = 0.5; this.farben = 0; this.fuelle('#fbf7fb'); }
  fuelle(f) { C.set(f).convertLinearToSRGB(); for (let i = 0; i < N * N; i++) { this.a[i * 3] = C.r; this.a[i * 3 + 1] = C.g; this.a[i * 3 + 2] = C.b; } this.malen(); }
  tropf(f, x, y, r) { C.set(f).convertLinearToSRGB(); const R = r * N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const w = Math.atan2(j - y * N, i - x * N), q = Math.hypot(i - x * N, j - y * N) / (R * (1 + 0.16 * Math.sin(w * 5 + x * 30))); if (q > 1) continue; const e = 1 - THREE.MathUtils.smoothstep(q, 0.72, 1), k = (j * N + i) * 3; this.a[k] += (C.r - this.a[k]) * e; this.a[k + 1] += (C.g - this.a[k + 1]) * e; this.a[k + 2] += (C.b - this.a[k + 2]) * e; } this.farben++; this.malen(); }
  ruehre(x, y, vx, vy) { this.x = x; this.y = y; this.vx = THREE.MathUtils.clamp(vx, -0.06, 0.06); this.vy = THREE.MathUtils.clamp(vy, -0.06, 0.06); this.dreh = THREE.MathUtils.clamp(this.dreh + ((x - 0.5) * vy - (y - 0.5) * vx) * 0.9, -0.05, 0.05); }
  schritt() {
    if (Math.abs(this.vx) + Math.abs(this.vy) + Math.abs(this.dreh) < 0.0006) return;
    const { a, b } = this;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / N, y = j / N, cx = x - 0.5, cy = y - 0.5, r = Math.hypot(cx, cy), w = Math.exp(-((x - this.x) ** 2 + (y - this.y) ** 2) / 0.018), dr = this.dreh * Math.max(0, 1 - (r / 0.5) ** 2);
      const sx = Math.max(0, Math.min(N - 1.01, (x - this.vx * w + cy * dr) * N)), sy = Math.max(0, Math.min(N - 1.01, (y - this.vy * w - cx * dr) * N)), ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, k = (iy * N + ix) * 3, o = (j * N + i) * 3;
      for (let c = 0; c < 3; c++) b[o + c] = (a[k + c] * (1 - fx) + a[k + 3 + c] * fx) * (1 - fy) + (a[k + N * 3 + c] * (1 - fx) + a[k + N * 3 + 3 + c] * fx) * fy;
    }
    this.a = b; this.b = a; this.vx *= 0.5; this.vy *= 0.5; this.dreh *= 0.965; this.malen();
  }
  malen() { for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) this.px[i * 4 + c] = this.a[i * 3 + c] * 255; this.t.needsUpdate = true; }
  /** Ergebnis: Hauptfarbe, zweite Farbe und wie marmoriert es noch ist */
  ergebnis() {
    const m = [0, 0, 0]; let n = 0; const drin = []; for (let j = 0; j < N; j += 2) for (let i = 0; i < N; i += 2) if (Math.hypot(i / N - 0.5, j / N - 0.5) < 0.46) { const k = (j * N + i) * 3, p = [this.a[k], this.a[k + 1], this.a[k + 2]]; drin.push(p); n++; for (let c = 0; c < 3; c++) m[c] += p[c]; }
    m.forEach((_, c) => (m[c] /= n)); const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
    let A = drin.reduce((x, p) => (d2(p, m) > d2(x, m) ? p : x), m).slice(), B = drin.reduce((x, p) => (d2(p, A) > d2(x, A) ? p : x), A).slice(), na = 1, nb = 1;
    for (let t = 0; t < 5; t++) { const sa = [0, 0, 0], sb = [0, 0, 0]; na = nb = 0; for (const p of drin) { const s = d2(p, A) < d2(p, B) ? (na++, sa) : (nb++, sb); for (let c = 0; c < 3; c++) s[c] += p[c]; } if (na) A = sa.map((v) => v / na); if (nb) B = sb.map((v) => v / nb); }
    if (nb > na) { [A, B] = [B, A]; [na, nb] = [nb, na]; } const hex = (p) => '#' + p.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join(''); const ab = Math.sqrt(d2(A, B));
    return ab < 0.09 ? { farbe: hex(m), farbe2: hex(m), marmor: 0 } : { farbe: hex(A), farbe2: hex(B), marmor: Math.min(0.62, 0.22 + (nb / (na + nb)) * 0.8) };
  }
}
const flasche = (f, deckel = '#ffffff') => new Bau().dreh(f, [[0, 0], [0.1, 0], [0.115, 0.03], [0.115, 0.23], [0.06, 0.3], [0.035, 0.32]], 0, 0, 0).zyl(deckel, 0.02, 0.045, 0.09, 0, 0.35, 0).kugel('#ffffff', 0.05, 0, 0.13, 0.105, 1.1, 1, 0.2, 12);
export const ZUTATEN = {
  kleber: { art: 'clear', farbe: '#eef4ff', bau: () => flasche('#cfe4ff', '#ff9dc4'), strahl: true },
  schaum: { art: 'cloud', farbe: '#ffffff', gr: 0.034, bau: () => new Bau().zyl('#ffb5cf', 0.09, 0.09, 0.3, 0, 0.15, 0).kugel('#ffffff', 0.09, 0, 0.3, 0, 1, 0.45, 1).zyl('#ffffff', 0.035, 0.035, 0.07, 0, 0.36, 0).kugel('#ffffff', 0.05, 0.03, 0.43, 0).kugel('#ffffff', 0.04, -0.03, 0.42, 0.01) },
  schnee: { art: 'cloud', farbe: '#f3f9ff', gr: 0.011, viele: 40, bau: () => new Bau().zyl('#e4f1ff', 0.12, 0.12, 0.2, 0, 0.1, 0).zyl('#b9d9ff', 0.125, 0.125, 0.05, 0, 0.225, 0).kugel('#ffffff', 0.045, -0.04, 0.27, 0).kugel('#ffffff', 0.055, 0.03, 0.275, 0.02) },
  knete: { art: 'butter', farbe: '#fff3df', gr: 0.045, viele: 7, bau: () => new Bau().box('#fff1d8', 0.3, 0.13, 0.2, 0, 0.065, 0, 0.05).box('#ffe3b5', 0.18, 0.1, 0.15, 0.02, 0.17, 0, 0.045, 0.3) },
};

export class Labor {
  constructor(k) { Object.assign(this, k); this.g = new THREE.Group(); this.szene.add(this.g); this.bilder = {}; this.schritte = []; this.i = 0; this.regen = []; this.drehen = 0; }
  bild(key, mach) { return (this.bilder[key] ??= this.foto(mach())); }
  foto(o, n = 144) { // kleines Vorschaubild rendern
    const rt = this.rt ??= new THREE.WebGLRenderTarget(n, n, { samples: 4 }), s = this.fs ??= (() => { const q = new THREE.Scene(); q.environment = this.szene.environment; q.environmentIntensity = 0.42; const l = new THREE.DirectionalLight('#fff', 1.25); l.position.set(-1, 3, 2.4); q.add(l, new THREE.HemisphereLight('#fff', '#ffd0df', 0.55)); return q; })();
    const h = new THREE.Group(); h.add(o); s.add(h); const b = new THREE.Box3().setFromObject(h), m = b.getCenter(new THREE.Vector3()), r = Math.max(b.getSize(V).length() * 0.5, 0.01); const k = new THREE.PerspectiveCamera(26, 1, 0.01, 60); k.position.copy(m).add(V.set(0.25, 0.95, 1.25).normalize().multiplyScalar(r / Math.sin(0.215))); k.lookAt(m);
    const R = this.renderer, a = R.getClearAlpha(), alt = R.getRenderTarget(), auto = R.shadowMap.needsUpdate; R.setClearAlpha(0); R.setRenderTarget(rt); R.clear(); R.render(s, k); const d = new Uint8Array(n * n * 4); R.readRenderTargetPixels(rt, 0, 0, n, n, d); R.setRenderTarget(alt); R.setClearAlpha(a); R.shadowMap.needsUpdate = auto; s.remove(h);
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n); const srgb = (v) => { v /= 255; return 255 * (v < 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const p = ((n - 1 - y) * n + x) * 4, q = (y * n + x) * 4, al = d[p + 3] / 255 || 1; for (let i = 0; i < 3; i++) im.data[q + i] = srgb(Math.min(255, d[p + i] / al)); im.data[q + 3] = d[p + 3]; } g.putImageData(im, 0, 0); return c.toDataURL();
  }
  ort() { return V.set(ORT.tisch.x + (this.seite === 'slime' ? -0.68 : 0.68), ORT.tisch.y + 0.014, ORT.tisch.z + 0.05).clone(); }
  // ——— Anfang und Ende ———
  async start(seite, fertigesTeil = null) {
    this.raeumen(); this.seite = seite; this.g.position.copy(this.ort()); this.g.rotation.y = 0; this.zeug.slime.visible = seite !== 'slime'; this.zeug.squishy.visible = seite !== 'squishy'; this.bearbeitet = null;
    this.r = { id: 't' + Date.now().toString(36), art: seite, typ: '', farbe: '#ffffff', deko: [], name: '' };
    this.schatten = fleck(0.4, 0.34); this.schatten.position.y = 0.003; this.g.add(this.schatten);
    if (fertigesTeil) { this.r = kopie(fertigesTeil); this.bearbeitet = fertigesTeil.id; this.vorher = JSON.stringify(this.r.deko); this.teilNeu(); this.setze(['deko']); } else this.setze(seite === 'slime' ? ['mischen', 'faerben', 'aktivator', 'addins', 'deko'] : ['typ']); await this.fahre(seite === 'slime' ? 'schuessel' : 'werk', 1.1);
  }
  bearbeite(r) { return this.start(r.art, r); }
  setze(s) { this.schritte = s; this.i = 0; this.zeige(); }
  raeumen() { this.probe?.forEach((t) => t.weg()); this.teil?.weg(); this.teil = null; this.g.clear(); this.regen = []; this.schuessel = this.form3 = this.suppe = this.loeffel = null; this.halt = null; this.pinsel = false; this.modus = null; this.zug = null; this.topf = null; this.probe = null; this.zeug.slime.visible = this.zeug.squishy.visible = true; }
  get schritt() { return this.schritte[this.i]; }
  zeige() { ui.leer(); this.halt = null; this.pinsel = false; this.modus = null; ui.links(knopf('regal', 'Zurück zum Regal', () => this.heim(), 'hell')); this['s_' + this.schritt](); }
  get geaendert() { return JSON.stringify(this.r.deko) !== this.vorher; }
  async heim() { if (this.geht) return; this.geht = true; try { if ((this.i > 0 || (this.bearbeitet && this.geaendert)) && !(await ui.frage('weg'))) return; while (this.beschaeftigt || this.fl) await lauf(0.1, () => {}); this.raeumen(); this.zumRegal(); } finally { this.geht = false; } }
  weiterKnopf(an = true, fn = () => this.weiter()) { const letzt = this.i === this.schritte.length - 1 && this.schritt === 'deko'; ui.rechts(knopf(letzt ? 'fertig' : 'weiter', letzt ? 'Fertig' : 'Weiter', () => { if (this.beschaeftigt) return; klang('knopf'); fn(); }, an ? 'gross puls' : 'gross aus')); }
  async weiter() { if (this.i < this.schritte.length - 1) { this.i++; this.zeige(); return; }
    this.beschaeftigt = true; ui.leer(); const t = this.teil; this.funken.los(this.welt(0, 1.2, 0), 40, 0.7); klang('fertig'); t.weich.stups(0, 0, -3); await lauf(0.7, (p) => { t.g.position.y = Math.sin(p * Math.PI) * 0.16; }); const ort = this.welt(0, 0, 0); const r = this.r, alt = this.bearbeitet; this.beschaeftigt = false; this.raeumen(); this.fertig(r, alt, ort); }
  welt(x, y, z) { return this.g.localToWorld(new THREE.Vector3(x * GR, y * GR, z * GR)); }
  teilNeu(huepfen = true) { this.teil?.weg(); const t = this.teil = new Teil(this.r, { lebendig: true }); t.g.scale.setScalar(GR); t.geo.boundingSphere.radius = 6; this.g.add(t.g); if (huepfen) t.weich.stups(0, 0, 2.2); return t; }
  // ——— Squishy ———
  s_typ() {
    const a = { id: 'a', art: 'squishy', typ: 'massiv', form: 'herz', farbe: '#ff9dc4', deko: [] }, b = { id: 'b', art: 'squishy', typ: 'clearwobbly', form: 'herz', farbe: '#dccbff', deko: [], fuellung: [{ art: 'perlen', n: 9 }, { art: 'sternchen', n: 6 }] };
    const c = { id: 'c', art: 'squishy', typ: 'haut', kern: 'orbeez', form: 'dumpling', farbe: '#fff0e2', deko: [], fuellung: [{ art: 'orbeez', n: 34 }] }, d = { id: 'd', art: 'squishy', typ: 'taba', form: 'pfote', farbe: '#ffa9cd', glitzer: 1, deko: [] };
    const typ = (t) => { this.r.typ = t; this.r.form = t === 'haut' ? 'dumpling' : 'herz'; this.r.farbe = START[t]; this.schritte = ['typ', ...WEGE[t]]; this.i = 1; this.zeige(); };
    const zeig = (r, x) => { const t = new Teil(r, { fein: 40 }); t.g.scale.setScalar(0.135); t.g.position.set(x, 0, 0.02); return t; }; this.probe = [zeig(a, -0.48), zeig(b, -0.16), zeig(c, 0.16), zeig(d, 0.48)]; this.probe.forEach((t, i) => { t.wahl = ['massiv', 'clearwobbly', 'haut', 'taba'][i]; this.g.add(t.g); }); this.schatten.visible = false;
    ui.leiste([{ bild: this.bild('typ-m', () => new Teil(a, { fein: 34 }).g), name: 'Massives Squishy', tipp: () => typ('massiv') }, { bild: this.bild('typ-c', () => new Teil(b, { fein: 34 }).g), name: 'Durchsichtiges Squishy mit Füllung', tipp: () => typ('clearwobbly') }, { bild: this.bild('typ-h', () => new Teil(c, { fein: 34 }).g), name: 'Squishy mit Haut und Füllung', tipp: () => typ('haut') }, { bild: this.bild('typ-t', () => new Teil(d, { fein: 34 }).g), name: 'Wabbeliges Taba-Squishy', tipp: () => typ('taba') }]); document.getElementById('leiste').classList.add('gross'); this.waehle = typ;
  }
  s_form() {
    this.probe?.forEach((t) => t.weg()); this.probe = null; this.schatten.visible = true; const klar = this.r.typ === 'clearwobbly', haut = this.r.typ === 'haut', farben = klar ? KLAR_FARBEN : haut ? HAUT_FARBEN : [];
    const nimm = (f) => { this.r.form = f; this.r.aufdruck = f === 'butter' && this.r.typ === 'massiv' ? 'BUTTER' : undefined; this.teilNeu(); this.weiterKnopf(); klang('plopp'); };
    ui.leiste([...[...(haut ? ['dumpling'] : []), ...MASSIV_FORMEN].map((f) => ({ bild: this.bild('f-' + f + klar, () => new THREE.Mesh(formNetz(f.replace('nkissen', '').replace('kissen', ''), 34), klar ? weichMat({ farbe: '#e4d4ff', klar: 0.7, rauh: 0.1, lack: 1 }) : weichMat({ farbe: '#ffd3e0' }))), name: f, waehlt: true, an: f === this.r.form, tipp: () => nimm(f) })), ...farben.map((f) => ({ farbe: f, name: 'Farbe', tipp: () => this.farbeSetzen(f) }))]); nimm(this.r.form);
  }
  farbeSetzen(f) { this.r.farbe = f; const t = this.teil; t.mat.color.set(f); t.hinten?.material.color.set(f); t.mat.userData.u.uF2.value.set(f); t.weich.stups(0, 0, 1); klang('farbe'); }
  s_tabafarbe() { const gl = knopf('glitzer', 'Glitzer', () => { this.r.glitzer = this.r.glitzer ? 0 : 1; gl.classList.toggle('an', !!this.r.glitzer); this.teil.mat.userData.u.uGlitzer.value = this.r.glitzer; this.funken.los(this.welt(0, 1, 0), 14, 0.5); }, 'hell'); gl.classList.toggle('an', !!this.r.glitzer); ui.oben(gl); ui.leiste(FARBEN.map((f) => ({ farbe: f, name: 'Farbe', waehlt: true, an: f === this.r.farbe, tipp: () => this.farbeSetzen(f) }))); this.weiterKnopf(); }
  s_kern() { // Haut füllen: Knete, Wasser oder Orbeez
    const t0 = this.teil; this.r.fuellung = []; lauf(0.4, (p) => { if (this.teil === t0) t0.g.scale.set(GR * (1 + p * 0.12), GR * (1 - p * 0.68), GR * (1 + p * 0.12)); });
    const K = { knete: ['#ffe3b5', () => new Bau().kugel('#ffe3b5', 0.2, 0, 0.15, 0, 1.15, 0.8, 1).kugel('#fff1d8', 0.12, 0.12, 0.27, 0.03, 1, 0.8, 1)], wasser: ['#a8d8ff', () => new Bau().dreh('#a8d8ff', [[0, 0], [0.13, 0.03], [0.18, 0.13], [0.13, 0.26], [0.04, 0.4], [0, 0.46]], 0, 0, 0)], orbeez: ['#d9c2ff', null] };
    const rein = async (k) => { if (this.beschaeftigt) return; this.beschaeftigt = true; ui.rechts(); klang('platsch'); this.streue(16, k === 'wasser' ? 0.018 : 0.034, K[k][0], 0.1); const alt = this.teil; await lauf(0.75, (p) => alt.g.scale.set(GR * (1.12 - p * 0.08), GR * (0.32 + p * 0.35), GR * (1.12 - p * 0.08))); this.r.kern = k; this.r.fuellung = k === 'orbeez' ? [{ art: 'orbeez', n: STUECKE.orbeez.n }] : []; const t = this.teilNeu(false); await lauf(0.5, (p) => t.g.scale.set(GR, GR * (0.67 + 0.33 * p), GR), huepf); t.weich.stups(0.6, 0.3, 4); this.funken.los(this.welt(0, 1.1, 0), 14, 0.4); this.beschaeftigt = false; this.weiterKnopf(); };
    ui.leiste(Object.entries(K).map(([k, [, b]]) => ({ bild: b ? this.bild('k-' + k, () => b().netz(mats.glanz)) : this.stueckBild('orbeez'), name: k, waehlt: true, tipp: () => rein(k) }))); document.getElementById('leiste').classList.add('gross');
  }
  s_tunken() { // Taba in Flausch oder Schaum tunken, freiwillig
    const tu = async (k) => { if (this.beschaeftigt) return; this.beschaeftigt = true; const f = k === 'flausch' ? '#ffffff' : '#fff3df', s = new THREE.Group(), n = new Bau().dreh('#ffffff', [[0, 0], [0.2, 0], [0.36, 0.1], [0.4, 0.17], [0.38, 0.17], [0.2, 0.03], [0, 0.03]], 0, 0, 0, 1.12, 48); for (let i = 0; i < 60; i++) { const r = 0.36 * Math.sqrt(i / 60), w = i * 2.4; n.kugel(i % 4 ? f : '#ffe6ef', 0.05, Math.cos(w) * r, 0.12, Math.sin(w) * r, 1, 0.8, 1, 8); } s.add(n.netz(mats.matt)); this.g.add(s); let t = this.teil;
      await lauf(0.5, (p) => { t.g.position.y = p * 0.42; s.scale.setScalar(Math.max(0.01, p)); }); await lauf(0.4, (p) => { t.g.position.y = 0.42 - p * 0.34; }); this.funken.los(this.welt(0, 0.8, 0), 30, 0.55, [f, '#ffe6ef'], 0.018); this.r.tunke = k; t = this.teilNeu(false); t.g.position.y = 0.08; t.weich.stups(1, 0.6, 3); klang('flausch'); await lauf(0.5, (p) => { t.g.rotation.y = Math.sin(p * 6.28) * 0.5; }); await lauf(0.45, (p) => { t.g.position.y = 0.08 + p * 0.32; s.position.x = -p * 0.4; }); await lauf(0.4, (p) => { s.position.x = -0.4 - p; s.scale.setScalar(Math.max(0.01, 1 - p)); t.g.position.y = 0.4 * (1 - p * p); }); this.g.remove(s); t.g.position.y = 0; t.weich.stups(0, 0, 4); this.beschaeftigt = false; };
    ui.oben(this.rueckKnopf(() => { if (!this.r.tunke || this.beschaeftigt) return; this.r.tunke = undefined; this.teilNeu(); })); const b = (k, f) => ({ bild: this.bild('tu-' + k, () => { const q = new Bau().dreh('#ffc4da', [[0, 0], [0.12, 0], [0.24, 0.12], [0.22, 0.12], [0, 0.03]], 0, 0, 0); for (let i = 0; i < 26; i++) { const r = 0.19 * Math.sqrt(i / 26), w = i * 2.4; if (k === 'flausch') q.kapsel(f, 0.022, 0.1, Math.cos(w) * r, 0.17, Math.sin(w) * r, i * 1.3, i, i * 2.1); else q.kugel(f, 0.047, Math.cos(w) * r, 0.15, Math.sin(w) * r, 1, 1, 1, 10); } return q.netz(mats.matt); }), name: k, waehlt: true, tipp: () => tu(k) }); ui.leiste([b('flausch', '#ffffff'), b('schaum', '#fff0d2')]); document.getElementById('leiste').classList.add('gross'); this.weiterKnopf();
  }
  s_wachs() { // Farbe antippen, Finger halten = eintauchen, länger = dicker
    ui.oben(this.rueckKnopf(() => { if (!this.r.wachs || this.topf) return; this.r.wachs = undefined; this.teilNeu(); }));
    ui.leiste(WACHS_FARBEN.map((f) => ({ farbe: f, name: 'Wachsfarbe', waehlt: true, tipp: () => { if (this.beschaeftigt || this.topf?.taucht) return; if (this.topf) this.g.remove(this.topf.g); if (this.r.wachs) { this.r.wachs = undefined; this.teilNeu(false); } const g = new THREE.Group(), wand = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.4, 0], [0.43, 0.03], [0.43, 0.3], [0.41, 0.32], [0.395, 0.3], [0.395, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 48), new THREE.MeshStandardMaterial({ color: '#fffafc', roughness: 0.25, side: THREE.DoubleSide })), sp = new THREE.Mesh(new THREE.CircleGeometry(0.396, 48).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: f, roughness: 0.12, clearcoat: 1 })); sp.position.y = 0.26; g.add(wand, sp); this.g.add(g); this.topf = { g, farbe: f, d: 0, y: 0.46, taucht: false }; ui.rechts(); klang('platsch'); } }))); this.weiterKnopf();
  }
  wachsTick(dt) {
    const T = this.topf, t = this.teil; if (!T || !t || T.fertig) return; const an = !!T.an; if (an) T.taucht = true; const ziel = an ? -0.12 : 0.46; T.y += (ziel - T.y) * Math.min(1, dt * 5); t.g.position.y = T.y; t.g.rotation.z = Math.sin(performance.now() * 0.002) * 0.03; if (an && T.y < 0.1) T.d = Math.min(1, T.d + dt / 2.2); const H = document.getElementById('halten'); H.className = an ? 'an oben' : 'an oben puls'; H.style.setProperty('--v', T.d);
    if (!an && T.d > 0.04 && !t.wachs) { this.r.wachs = { farbe: T.farbe, dicke: +T.d.toFixed(2) }; t.wachsDrauf(); }
    if (!an && T.d > 0.04 && T.y > 0.42) { T.fertig = true; this.beschaeftigt = true; H.className = ''; const y = T.y; lauf(0.4, (p) => { T.g.position.x = -p * 1.4; T.g.scale.setScalar(1 - p * 0.6); }).then(async () => { this.g.remove(T.g); for (let i = 0; i < 4; i++) this.funken.los(this.welt(Math.cos(i * 1.6), 1.6, Math.sin(i * 1.6)), 6, 0.25, ['#ffffff'], 0.012); await lauf(0.5, (p) => { t.g.position.y = y * (1 - p * p); }); t.g.rotation.z = 0; t.g.position.y = 0; this.topf = null; this.beschaeftigt = false; if (this.schritt === 'wachs') this.weiterKnopf(); }); }
  }
  s_giessen() { // Finger halten: Masse läuft in die Form
    ui.leiste([]); ui.rechts(); const auf = this.r.aufdruck; this.r.aufdruck = undefined; this.teilNeu(false); this.r.aufdruck = auf; const t = this.teil, h = t.weich.hoch * GR; this.ebene = new THREE.Plane(new THREE.Vector3(0, -1, 0), this.g.position.y); t.mat.clippingPlanes = [this.ebene]; t.mat.side = THREE.DoubleSide;
    this.form3 = new THREE.Mesh(formNetz(this.r.form, 40), glasMat('#ffb3cf', 0.3)); this.form3.scale.setScalar(GR * 1.07); this.form3.position.y = -0.006; this.form3.renderOrder = 6; this.g.add(this.form3);
    this.kanne = new Bau().dreh('#ffc4da', [[0, 0], [0.09, 0], [0.105, 0.04], [0.09, 0.2], [0.1, 0.23], [0.09, 0.225], [0.08, 0.2], [0, 0.02]], 0, 0, 0).ring('#ff9dc4', 0.055, 0.016, 0.125, 0.12, 0).netz(mats.glanz); this.kanne.position.set(0.22, h + 0.24, 0); this.g.add(this.kanne);
    this.strahl = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 1, 10), new THREE.MeshStandardMaterial({ color: this.r.farbe, roughness: 0.2 })); this.strahl.visible = false; this.g.add(this.strahl); this.voll = 0;
    this.halt = { puls: true, tue: (dt, an) => { this.kanne.rotation.z += ((an ? 1.15 : 0.25) - this.kanne.rotation.z) * Math.min(1, dt * 9); this.strahl.visible = an && this.voll < 1; const y = this.voll * h, o = h + 0.27; this.strahl.scale.y = o - y; this.strahl.position.set(0.01, (o + y) / 2, 0); if (an) this.voll = Math.min(1, this.voll + dt / 1.9); this.ebene.constant = this.g.position.y + y * 1.02 + 0.001; return this.voll; }, ende: async () => { this.g.remove(this.kanne, this.strahl); t.mat.clippingPlanes = null; t.mat.side = THREE.FrontSide; t.mat.needsUpdate = true; this.weiter(); } };
  }
  s_trocknen() { // Finger halten: Föhn trocknet, dann springt die Form auf
    ui.leiste([]); ui.rechts(); this.foen = new Bau().zyl('#d6b8ff', 0.07, 0.085, 0.2, 0, 0, 0, 0, 0, Math.PI / 2).kugel('#d6b8ff', 0.085, 0.1, 0, 0).kapsel('#b9a5f0', 0.03, 0.12, 0.1, -0.12, 0).zyl('#ffffff', 0.074, 0.074, 0.02, -0.1, 0, 0, 0, 0, Math.PI / 2).netz(mats.glanz); this.foen.position.set(0.42, 0.36, 0.08); this.foen.rotation.z = 0.5; this.g.add(this.foen); let f = 0; this.trocken = 0;
    this.halt = { puls: true, tue: (dt, an) => { if (an) { this.trocken = Math.min(1, this.trocken + dt / 1.7); this.foen.position.x = 0.42 + Math.sin(performance.now() * 0.03) * 0.006; if ((f += dt) > 0.07) { f = 0; this.funken.los(this.welt(0.7, 1.1, 0.2), 2, 0.5, ['#ffffff', '#ffe6f0'], 0.012); } } return this.trocken; }, ende: async () => { this.beschaeftigt = true; this.g.remove(this.foen); const m = this.form3; this.funken.los(this.welt(0, 0.8, 0), 26, 0.7); klang('plopp'); this.teilNeu(); await lauf(0.55, (p) => { m.scale.setScalar(GR * (1.07 + p * 0.5)); m.position.y = p * 0.25; m.material.opacity = 1 - p; m.visible = p < 0.75; }); this.g.remove(m); this.beschaeftigt = false; this.weiter(); } };
  }
  s_farbe() {
    this.malFarbe = '#ff9dc4'; const pin = knopf('pinsel', 'Pinsel', () => { this.pinsel = !this.pinsel; pin.classList.toggle('an', this.pinsel); }, 'hell'); ui.oben(pin, this.rueckKnopf(() => { const m = this.r.malen; if (!m?.length) return; const z = m[m.length - 1][5]; while (m.length && m[m.length - 1][5] === z) m.pop(); this.neuFaerben(); }));
    ui.leiste(FARBEN.map((f) => ({ farbe: f, name: 'Farbe', waehlt: true, tipp: () => { if (this.pinsel) { this.malFarbe = f; return; } this.r.farbe = f; this.neuFaerben(); this.teil.weich.stups(0, 0, 1.4); klang('farbe'); } }))); this.weiterKnopf();
  }
  neuFaerben() { const t = this.teil; t.mat.color.set(this.r.farbe); t.mat.userData.u.uF2.value.set(this.r.farbe); malFarben(t.geo, this.r); }
  male(p) { const m = (this.r.malen ??= []), l = m[m.length - 1]; if (m.length > 900) return; if (l && l[5] === this.zugNr && Math.hypot(l[0] - p.x, l[1] - p.y, l[2] - p.z) < 0.05) return; const s = [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), 0.19, this.malFarbe, this.zugNr]; m.push(s); const c = this.teil.geo.attributes.color; malStrich(this.teil.weich.ruhe, c.array, C2.set(this.r.farbe), s); c.needsUpdate = true; }
  rueckKnopf(fn) { return knopf('zurueck', 'Rückgängig', fn, 'hell'); }
  s_fuellen() {
    this.r.fuellung ??= []; ui.oben(this.rueckKnopf(() => { if (!this.r.fuellung.length) return; this.r.fuellung.pop(); const g = this.teil.stuecke.pop(); g.m.removeFromParent(); g.m.dispose(); }));
    const rein = (a, von) => { if (this.r.fuellung.reduce((s, f) => s + f.n, 0) + STUECKE[a].n > 95) { this.teil.weich.stups(1, 0.5, 2); return; } this.gewaehlt = a; this.r.fuellung.push({ art: a, n: STUECKE[a].n }); const o = von || new THREE.Vector3(this.r.form === 'donut' ? 0.64 : 0, 0, 0); o.y = this.teil.weich.hoch; this.teil.stueckeRein(a, STUECKE[a].n, { von: o }); this.teil.weich.stups(0, 0, 1); klang('rieseln'); }; this.fuelle = rein;
    ui.leiste(FUELLUNG.map((a) => ({ bild: this.stueckBild(a), name: a, waehlt: true, tipp: () => rein(a) }))); this.gewaehlt = 'perlen'; this.weiterKnopf();
  }
  stueckBild(a) { return this.bild('s-' + a, () => { const S = STUECKE[a], n = S.r > 0.1 ? 3 : 7, m = new THREE.InstancedMesh(stueckGeo(a), S.mat, n), f = S.farben || PASTELL; for (let i = 0; i < n; i++) { const w = i * 2.4, r = Math.sqrt(i / n) * S.r * (n > 3 ? 3 : 2.6); O.position.set(Math.cos(w) * r, 0, Math.sin(w) * r); O.rotation.set(S.r > 0.1 && a !== 'jelly' ? 0 : i, i * 1.3, a === 'glitzer' ? i : 0); O.scale.setScalar(1.15); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.set(f[i % f.length])); } m.computeBoundingBox(); return m; }); }
  // ——— Slime ———
  schuesselBauen() {
    const p = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 1.5; p.push([Math.sin(a) * 0.37, 0.27 * (1 - Math.cos(a))]); } p.push([0.385, 0.262], [0.375, 0.275], [0.355, 0.262]); const m = glasMat('#ffc4da', 0.34); m.side = THREE.DoubleSide; const s = this.schuessel = new THREE.Group(), gl = new THREE.Mesh(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 48), m); gl.renderOrder = 6; gl.castShadow = true; s.add(gl); this.suppe = new Suppe();
    const g = new THREE.CircleGeometry(1, 56).toNonIndexed(); void g; const geo = new THREE.RingGeometry(0.0001, 1, 56, 12).rotateX(-Math.PI / 2), uv = geo.attributes.uv, po = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) * 0.5 + 0.5, po.getZ(i) * 0.5 + 0.5); this.spiegel = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: this.suppe.t, roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.1 })); this.spiegel.receiveShadow = true; s.add(this.spiegel); this.bauch = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 14, 0, 7, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fbf7fb', roughness: 0.4 })); s.add(this.bauch); this.g.add(s); this.stand = 0; this.standZiel = 0; this.wellen = 0; this.zutat = {}; this.standSetzen();
  }
  standSetzen() { const y = 0.012 + this.stand * 0.215, r = 0.365 * Math.sqrt(Math.max(0, 1 - (1 - y / 0.27) ** 2)) * 0.985; this.spiegel.position.y = y; this.spiegel.scale.set(r, 1, r); this.spiegel.visible = this.bauch.visible = this.stand > 0.01; this.bauch.position.y = y - 0.007; this.bauch.scale.set(r, y * 0.96, r); this.rad = r; }
  mix() { const m = {}, z = this.zutat; const a = { clear: (z.kleber || 0) * 0.8, cloud: ((z.schaum || 0) + (z.schnee || 0)) * 1.25, butter: (z.knete || 0) * 1.35 }, s = a.clear + a.cloud + a.butter; for (const k in a) if (a[k] / s > 0.12) m[k] = a[k] / s; const g = Object.keys(m).sort((x, y) => m[y] - m[x])[0]; if (m[g] > 0.6 && g !== 'clear') { const n = {}; n[g] = 0.85; const zw = Object.keys(m).find((k) => k !== g); if (zw) n[zw] = 0.15; return { typ: g, mix: n }; } return { typ: g, mix: m }; }
  s_mischen() {
    if (!this.schuessel) this.schuesselBauen(); ui.oben();
    ui.leiste(Object.entries(ZUTATEN).map(([k, z]) => ({ bild: this.bild('z-' + k, () => z.bau().netz(mats.glanz)), name: k, puls: k === 'kleber' && !this.zutat.kleber, tipp: (b) => { b.classList.remove('puls'); this.zutatRein(k); } }))); this.weiterKnopf(!!this.zutat.kleber, () => { if (this.zutat.kleber) this.weiter(); else document.querySelector('.wahl')?.classList.add('puls'); });
  }
  zutatRein(k) {
    const z = ZUTATEN[k], sum = Object.values(this.zutat).reduce((a, b) => a + b, 0); if (this.fl) return; if (sum >= 8) { this.funken.los(this.welt(0, 1, 0), 16, 0.6, ['#ffffff']); this.wellen = 1; return; }
    this.zutat[k] = (this.zutat[k] || 0) + 1; klang('zutat'); const f = this.fl = z.bau().netz(mats.glanz); this.g.add(f); const ziel = Math.min(1, 0.26 + sum * 0.1);
    lauf(0.4, (p) => { f.position.set(0.42 - p * 0.18, 0.62, 0); f.rotation.z = p * 2.0; f.scale.setScalar(0.4 + p * 0.6); }, sanft).then(async () => {
      if (z.strahl) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 1, 10), new THREE.MeshPhysicalMaterial({ color: z.farbe, roughness: 0.05, clearcoat: 1 })); this.g.add(s); const o = 0.5; await lauf(1.1, (p) => { const u = this.spiegel ? this.spiegel.position.y : 0; s.position.set(0, (o + u) / 2, 0); s.scale.set(1 - p * 0.4, o - u, 1 - p * 0.4); this.wellen = 0.7; }); this.g.remove(s); }
      else { this.streue(z.viele || 14, z.gr, z.farbe, 0.09); await lauf(0.9, () => {}); }
      await lauf(0.3, (p) => { f.position.x = 0.24 + p * 0.3; f.rotation.z = 2 - p * 2; f.scale.setScalar(1 - p * 0.9); }); this.g.remove(f); this.fl = null; if (this.schritt === 'mischen') this.weiterKnopf(!!this.zutat.kleber, () => this.zutat.kleber && this.weiter()); });
    lauf(1.2, (p) => { this.standZiel = Math.max(this.standZiel, ziel * p); }, undefined, 0.45); const m = this.mix(); const wolk = m.mix.cloud || 0, but = m.mix.butter || 0; this.spiegel.material.roughness = 0.12 + wolk * 0.8 + but * 0.4; this.spiegel.material.clearcoat = 0.9 - wolk * 0.8 - but * 0.5; this.klump = wolk * 1.1 + but * 0.5;
  }
  streue(n, gr, farbe, breit) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(kugelGeo, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.6 })); m.scale.setScalar(gr * (0.7 + Math.random() * 0.6)); m.position.set((Math.random() - 0.5) * breit * 2, 0.5 + i * (0.5 / n), (Math.random() - 0.5) * breit * 2); m.visible = false; this.g.add(m); this.regen.push({ m, v: 0, warte: i * (0.7 / n) }); } }
  s_faerben() {
    this.loeffel ??= (() => { const l = new Bau().kapsel('#f3cdb4', 0.017, 0.5, 0, 0.3, 0).kugel('#ff9dc4', 0.05, 0, 0.02, 0, 1, 1.25, 0.45).netz(mats.matt); l.position.set(0.2, 0.12, 0); l.rotation.z = -0.5; this.g.add(l); return l; })();
    ui.leiste(FARBEN.map((f) => ({ farbe: f, name: 'Farbe', tipp: () => this.farbTropf(f) }))); ui.oben(); this.weiterKnopf();
  }
  farbTropf(f) { klang('tropf'); for (let i = 0; i < 3; i++) { const w = Math.random() * 7, q = 0.08 + Math.random() * 0.26, x = 0.5 + Math.cos(w) * q, y = 0.5 + Math.sin(w) * q, m = new THREE.Mesh(kugelGeo, new THREE.MeshStandardMaterial({ color: f, roughness: 0.15 })); m.scale.set(0.02, 0.027, 0.02); m.position.set((x - 0.5) * 2 * this.rad, 0.55, (y - 0.5) * 2 * this.rad); this.g.add(m); this.regen.push({ m, v: 0, warte: i * 0.16, unten: () => { this.suppe?.tropf(f, x, y, 0.13 + Math.random() * 0.05); this.wellen = 0.6; } }); } }
  s_aktivator() {
    this.g.remove(this.loeffel); this.loeffel = null; this.tropfen = this.tropfen && this.rette ? this.tropfen : 0; const skala = document.createElement('div'); skala.id = 'skala'; const zeig = () => { skala.innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${i < this.tropfen ? 'voll' : ''} ${i === 1 || i === 2 ? 'gut' : ''}"></i>`).join(''); }; zeig(); ui.oben(skala);
    const akt = () => new Bau().dreh('#b9a5f0', [[0, 0], [0.09, 0], [0.12, 0.04], [0.12, 0.16], [0.05, 0.24], [0.04, 0.27]], 0, 0, 0).zyl('#ffe08a', 0.03, 0.045, 0.1, 0, 0.32, 0).add(formNetz('stern', 22), '#ffe27a', 0, 0.12, 0.115, Math.PI / 2, 0, 0, 0.06).netz(mats.glanz);
    ui.leiste([{ bild: this.bild('aktivator', akt), name: 'Aktivator', puls: true, tipp: () => { if (this.beschaeftigt || this.tropfen >= 5) return; this.tropfen++; zeig(); this.weiterKnopf(true, () => this.verwandle(akt)); const m = new THREE.Mesh(kugelGeo, new THREE.MeshBasicMaterial({ color: '#d8c4ff' })); m.scale.set(0.024, 0.032, 0.024); m.position.set(0, 0.6, 0); this.g.add(m); this.regen.push({ m, v: 0, warte: 0, unten: () => { this.wellen = 1.3; this.funken.los(this.welt(0, 0.9, 0), 14, 0.45, ['#d8c4ff', '#ffffff', '#ffe08a']); klang('magie'); } }); } }]); this.weiterKnopf(false, () => {});
  }
  async verwandle() { // der magische Moment
    this.beschaeftigt = true; ui.rechts(); ui.leiste([]); const e = this.suppe.ergebnis(), m = this.mix(), voll = this.stand; if (m.mix.clear > 0.75 && this.suppe.farben === 0) e.farbe = e.farbe2 = '#f3eefc';
    Object.assign(this.r, e, m); if (Object.keys(m.mix).length === 3) this.r.glitzer = 1; // Überraschung!
    const wirbel = lauf(1.5, (p) => { this.suppe.dreh = 0.05 * (0.4 + p); this.suppe.x = this.suppe.y = 0.5; this.wellen = 0.5 + p; if (Math.random() < 0.35) this.funken.los(this.welt(Math.cos(p * 25) * 1.1, 0.9, Math.sin(p * 25) * 1.1), 2, 0.35); }); await wirbel; this.funken.los(this.welt(0, 1, 0), 46, 0.8); klang('verwandlung');
    const t = this.teilNeu(false), y0 = 0.09; t.g.scale.setScalar(0.001); t.weich.stups(0, 0, 4); if (this.r.glitzer) this.funken.los(this.welt(0, 1.6, 0), 60, 1, ['#ffb3cf', '#fff0a8', '#bfe3ff', '#d9c2ff']);
    await lauf(0.95, (p) => { t.g.scale.setScalar(GR * 0.86 * Math.max(0.01, huepf(p))); t.g.position.y = y0 + p * 0.22; t.g.rotation.y = (1 - p) * 5; this.stand = this.standZiel = voll * (1 - p); }, (x) => x);
    if (this.tropfen < 2) { // zu klebrig: rutscht zurück in die Schüssel
      await lauf(0.9, (p) => { t.g.scale.set(GR * 0.86 * (1 - p * 0.3), GR * 0.86 * (1 - p * 0.75), GR * 0.86 * (1 - p * 0.3)); t.g.position.y = (y0 + 0.22) * (1 - p); this.stand = this.standZiel = voll * p; }); this.funken.los(this.welt(0, 0.9, 0), 10, 0.3, [e.farbe]); t.weg(); this.teil = null; this.beschaeftigt = false; this.rette = true; this.zeige(); this.rette = false; this.weiterKnopf(false, () => {}); return; }
    if (this.tropfen > 3) { // zu viel: zerbröselt, ein Klecks Kleber rettet ihn
      t.weg(); this.teil = null; const kr = []; for (let i = 0; i < 26; i++) { const k = new THREE.Mesh(broesel, new THREE.MeshStandardMaterial({ color: i % 3 ? e.farbe : e.farbe2, roughness: 0.7 })); k.castShadow = true; k.position.set(0, 0.34, 0); this.g.add(k); const w = i * 2.4, q = 0.05 + 0.2 * Math.sqrt(i / 26); kr.push({ k, x: Math.cos(w) * q, z: Math.sin(w) * q, y: 0.05 + ((i * 7) % 5) * 0.018, s: 0.035 + ((i * 3) % 5) * 0.007 }); } await lauf(0.8, (p) => kr.forEach((o) => { o.k.position.set(o.x * p, 0.34 + (o.y - 0.34) * p * p + Math.sin(p * 3.14) * 0.12, o.z * p); o.k.scale.setScalar(o.s); o.k.rotation.set(p * 9 + o.x * 9, p * 7, 0); }));
      this.beschaeftigt = false; ui.leiste([{ bild: this.bild('z-kleber', () => ZUTATEN.kleber.bau().netz(mats.glanz)), name: 'Kleber zum Retten', puls: true, tipp: async () => { if (this.beschaeftigt) return; this.beschaeftigt = true; ui.leiste([]); const f = ZUTATEN.kleber.bau().netz(mats.glanz); this.g.add(f); await lauf(1.1, (p) => { f.position.set(0.24, 0.62, 0); f.rotation.z = Math.min(1, p * 3) * 2; if (Math.random() < 0.4) this.funken.los(this.welt(0, 1.4, 0), 1, 0.1, ['#eef4ff'], 0.03); }); this.g.remove(f); await lauf(0.5, (p) => kr.forEach((o) => { o.k.position.set(o.x * (1 - p), o.y + p * 0.15, o.z * (1 - p)); })); kr.forEach((o) => this.g.remove(o.k)); this.tropfen = 3; const n = this.teilNeu(); n.g.position.y = y0 + 0.22; this.funken.los(this.welt(0, 1.2, 0), 30, 0.7); await this.landen(n, y0 + 0.22); } }]); return; }
    await this.landen(t, y0 + 0.22);
  }
  async landen(t, y) { const s = this.schuessel; await lauf(0.45, (p) => { s.position.x = -p * 1.3; s.scale.setScalar(1 - p * 0.5); }); this.g.remove(s); this.schuessel = null; const a = t.g.scale.x; await lauf(0.4, (p) => { t.g.position.y = y * (1 - p * p); t.g.scale.setScalar(a + (GR - a) * p); t.g.rotation.y = 0; }, (x) => x); t.weich.stups(0, 0, 5); klang('platsch'); this.beschaeftigt = false; this.weiter(); }
  s_addins() {
    this.r.addins ??= []; ui.oben(this.rueckKnopf(() => { if (!this.r.addins.length) return; this.r.addins.pop(); const g = this.teil.stuecke.pop(); g.m.removeFromParent(); }));
    ui.leiste(ADDINS.map((a) => ({ bild: this.stueckBild(a), name: a, tipp: () => { if (this.r.addins.length >= 6) { this.teil.weich.stups(1, 1, 2); return; } this.r.addins.push({ art: a, n: STUECKE[a].n }); this.teil.stueckeRein(a, STUECKE[a].n, { von: V }); this.teil.weich.stups(0, 0, 2); klang('rieseln'); } }))); this.weiterKnopf();
  }
  // ——— Deko für alles ———
  s_deko() {
    ui.oben(this.rueckKnopf(() => { const e = this.teil.dekos[this.teil.dekos.length - 1]; if (e) this.teil.dekoWeg(e); }));
    const S = ['#ff8fba', '#7a4a3a', '#fff6ea', '#ffe08a'], tube = (f) => () => new Bau().add(new THREE.ConeGeometry(0.16, 0.44, 24), '#fffafc', 0, 0.26, 0, Math.PI, 0, 0).zyl(f, 0.165, 0.165, 0.07, 0, 0.5, 0).kugel(f, 0.05, 0, 0.0, 0).netz(mats.glanz);
    const dk = (a) => ({ bild: this.bild('d-' + a, () => { const n = dekoNetz(a); return new THREE.Mesh(n.geo, n.mat); }), name: a, start: (e) => { this.ausLeiste = { art: a, id: e.pointerId, x: e.clientX, y: e.clientY }; }, tipp: () => { this.modus = null; if (this.ausLeisteFertig) { this.ausLeisteFertig = false; return; } const t = this.teil, w = Math.random() * 7, q = t.dekos.length ? 0.15 + Math.random() * 0.3 : 0, X = (this.r.form === 'donut' ? 0.62 : 0) + Math.cos(w) * q, Z = GESICHTER[a] && /kissen/.test(this.r.form) ? -0.45 : Math.sin(w) * q * 0.6; this.dekoNeu(a, this.oben(X, Z)); } });
    ui.leiste([...Object.keys(DEKO).map(dk), ...S.map((f, i) => ({ bild: this.bild('sosse' + i, tube(f)), name: 'Soße', waehlt: true, tipp: () => { this.modus = { art: 'sosse', farbe: f }; } })), { bild: this.stueckBild('streusel'), name: 'Streusel', waehlt: true, tipp: () => { this.modus = { art: 'streu' }; } }, ...Object.keys(GESICHTER).map(dk)]); this.weiterKnopf();
  }
  oben(x, z) { const a = this.teil.weich.ruhe; let b = 0, bw = -1e9; for (let i = 0; i < a.length; i += 3) { const s = a[i + 1] - 5 * Math.hypot(a[i] - x, a[i + 2] - z); if (s > bw) { bw = s; b = i; } } return new THREE.Vector3(a[b], a[b + 1], a[b + 2]); }
  dekoNeu(art, p) { if (this.r.deko.length > 40) return null; const d = { art, p: p.toArray().map((v) => +v.toFixed(3)), w: GESICHTER[art] ? 0 : (Math.random() - 0.5) * 0.9, s: 1 }; this.r.deko.push(d); const e = this.teil.dekoDrauf(d); lauf(0.35, (q) => e.m.scale.setScalar(Math.max(0.01, huepf(q))), (x) => x); this.teil.weich.stups(0, 0, 0.9); klang('plopp'); return e; }
  // ——— Finger ———
  treffer(e) { const t = this.teil; if (!t) return null; const h = this.strahlAuf(e, [t.netz])[0]; if (!h) return null; const i = t.weich.naechster(t.g.worldToLocal(h.point.clone())), a = t.weich.ruhe; return { ort: new THREE.Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]), genau: t.g.worldToLocal(h.point.clone()) }; }
  runter(e) {
    this.finger = (this.finger || 0) + 1; this.zugNr = Date.now() % 1e7; const s = this.schritt;
    if (s === 'typ' && this.probe) { const h = this.strahlAuf(e, this.probe.map((t) => t.netz))[0]; if (h) this.waehle(this.probe.find((t) => t.netz === h.object).wahl); return; }
    if (this.halt) { this.halt.an = true; return; }
    if (this.topf) { this.topf.an = true; return; }
    if (s === 'faerben') { this.ruehrt = null; this.bewegt(e); return; }
    if (s === 'deko') { const h = this.strahlAuf(e, this.teil.dekos.filter((d) => !d.geo).map((d) => d.m))[0]; if (h && !this.modus) { this.zug = { e: h.object.userData.deko, id: e.pointerId }; return; } }
    const t = this.treffer(e); if (!t) { this.dreh = { x: e.clientX, r: this.teil?.g.rotation.y || 0 }; return; }
    if (s === 'farbe' && this.pinsel) { this.malt = true; this.male(t.genau); return; }
    if (s === 'fuellen') { this.fuelle(this.gewaehlt, t.ort); return; }
    if (s === 'deko' && this.modus?.art === 'sosse') { this.spritzt = { art: 'sosse', farbe: this.modus.farbe, punkte: [t.ort.toArray()] }; this.spur = []; this.tupf(t.ort); return; }
    if (s === 'deko' && this.modus?.art === 'streu') { this.streuselDrauf(t.ort); return; }
    if (this.teil) this.teil.weich.stups((Math.random() - 0.5) * 1.5, (Math.random() - 0.5), 1.8);
  }
  tupf(p) { const m = new THREE.Mesh(kugelGeo, new THREE.MeshStandardMaterial({ color: this.spritzt.farbe, roughness: 0.25 })); m.scale.setScalar(0.064); m.position.copy(p); m.position.y += 0.025; this.teil.g.add(m); this.spur.push(m); }
  streuselDrauf(p) { const pk = []; for (let i = 0; i < 12; i++) { const w = i * 2.4, q = 0.3 * Math.sqrt((i + 0.3) / 12), o = this.oben(p.x + Math.cos(w) * q, p.z + Math.sin(w) * q); pk.push([+o.x.toFixed(3), +o.y.toFixed(3), +o.z.toFixed(3), i % 7]); } const d = { art: 'streu', punkte: pk }; if (this.r.deko.length > 40) return; this.r.deko.push(d); this.teil.dekoDrauf(d); this.funken.los(this.teil.g.localToWorld(p.clone()), 8, 0.3); this.teil.weich.stups(0, 0, 0.7); }
  bewegt(e) {
    if (this.ausLeiste && e.pointerId === this.ausLeiste.id && e.clientY < this.ausLeiste.y - 55) { const a = this.ausLeiste; this.ausLeiste = null; const t = this.treffer(e), d = this.dekoNeu(a.art, t ? t.ort : this.oben(0, 0)); if (d) { this.zug = { e: d, id: e.pointerId }; this.modus = null; this.ausLeisteFertig = true; } }
    const s = this.schritt;
    if (this.zug && this.zug.id === e.pointerId) { const t = this.treffer(e); this.zug.weg = !t; if (t) { this.zug.e.d.p = t.ort.toArray().map((v) => +v.toFixed(3)); this.teil.dekoOrt(this.zug.e); this.zug.e.m.visible = true; } return; }
    if (!this.finger) return;
    if (s === 'faerben' && this.spiegel) { const p = this.aufEbene(e, this.g.position.y + this.spiegel.position.y); if (!p) return; const x = (p.x - this.g.position.x) / this.rad / 2 + 0.5, y = (p.z - this.g.position.z) / this.rad / 2 + 0.5, r = Math.hypot(x - 0.5, y - 0.5), k = r > 0.45 ? 0.45 / r : 1, X = 0.5 + (x - 0.5) * k, Y = 0.5 + (y - 0.5) * k; if (this.ruehrt) this.suppe.ruehre(X, Y, X - this.ruehrt[0], Y - this.ruehrt[1]); this.ruehrt = [X, Y]; this.loeffel.position.set((X - 0.5) * 2 * this.rad, this.spiegel.position.y - 0.02, (Y - 0.5) * 2 * this.rad); this.loeffel.rotation.set(0.15, 0, -0.35); this.wellen = Math.max(this.wellen, 0.35); return; }
    if (this.malt) { const t = this.treffer(e); if (t) this.male(t.genau); return; }
    if (this.spritzt) { const t = this.treffer(e), l = this.spritzt.punkte.at(-1); if (t && this.spritzt.punkte.length < 90 && Math.hypot(t.ort.x - l[0], t.ort.y - l[1], t.ort.z - l[2]) > 0.07) { this.spritzt.punkte.push(t.ort.toArray().map((v) => +v.toFixed(3))); this.tupf(t.ort); } return; }
    if (this.dreh && this.teil) this.teil.g.rotation.y = this.dreh.r + (e.clientX - this.dreh.x) * 0.009;
  }
  hoch(e) { this.finger = Math.max(0, (this.finger || 0) - 1); if (this.halt) this.halt.an = false; if (this.topf) this.topf.an = false; this.ausLeiste = null; if (this.ausLeisteFertig) setTimeout(() => { this.ausLeisteFertig = false; }, 60); if (this.zug) { if (this.zug.weg) { this.teil.dekoWeg(this.zug.e); klang('weg'); } this.zug = null; } this.malt = false; this.dreh = null; this.ruehrt = null; if (this.spritzt) { this.spur.forEach((m) => m.removeFromParent()); this.r.deko.push(this.spritzt); this.teil.dekoDrauf(this.spritzt); this.spritzt = null; } void e; }
  tick(dt, zeit) {
    if (this.halt) { const h = this.halt, v = h.tue(dt, !!h.an); document.getElementById('halten').style.setProperty('--v', v); document.getElementById('halten').className = h.an ? 'an' : 'an puls'; if (v >= 1) { this.halt = null; document.getElementById('halten').className = ''; h.ende(); } } else document.getElementById('halten').className = '';
    this.wachsTick(dt); this.teil?.schritt(dt); if (this.probe) this.probe.forEach((t, i) => { t.g.rotation.y = Math.sin(zeit * 0.9 + i) * 0.35; });
    for (const q of [...this.regen]) { q.warte -= dt; if (q.warte > 0) continue; q.m.visible = true; q.v += 4.5 * dt; q.m.position.y -= q.v * dt; if (q.m.position.y < (this.schuessel ? this.spiegel.position.y : 0) + 0.005) { this.g.remove(q.m); q.m.material.dispose(); this.regen.splice(this.regen.indexOf(q), 1); this.wellen = Math.max(this.wellen, 0.5); q.unten?.(); } }
    if (this.schuessel) { this.suppe.schritt(); this.stand += (this.standZiel - this.stand) * Math.min(1, dt * 8); this.standSetzen(); this.wellen *= Math.exp(-dt * 1.7); const p = this.spiegel.geometry.attributes.position, k = this.klump || 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), rand = 1 - r ** 4; p.setY(i, rand * (0.012 * this.wellen * Math.sin(r * 15 - zeit * 10) + k * 0.022 * (Math.sin(x * 9 + 1) * Math.cos(z * 8) + 0.6 * Math.sin(x * 17 + z * 13)))); } p.needsUpdate = true; this.spiegel.geometry.computeVertexNormals(); const a = this.suppe.a, c = ((N / 2) * N + 6) * 3; this.bauch.material.color.setRGB(a[c], a[c + 1], a[c + 2], THREE.SRGBColorSpace); }
  }
}
const C2 = new THREE.Color(), kugelGeo = new THREE.SphereGeometry(1, 14, 10), broesel = new THREE.DodecahedronGeometry(1, 0);
void gemischt;
