import * as THREE from 'three';
import { umgebung, Funken, leinwand, fleck } from './bauen.js';
import { weihnachtszimmer, geschenk, ORT, REGAL, platzOrt } from './raum.js';
import { Teil, regalTeil } from './teil.js';
import { Labor } from './labor.js';
import { laden, daten, sichern, freierPlatz } from './speicher.js';
import { lauf, laufSchritt, sanft, huepf } from './lauf.js';
import { ui, knopf } from './ui.js';
import { klang } from './klang.js';

const frag = new URLSearchParams(location.search), V = new THREE.Vector3();
await Promise.all([laden(), ...['600 40px Fredoka', '700 40px Fredoka', '400 40px Pacifico'].map((f) => document.fonts.load(f, 'Lottis Lab').catch(() => {}))]);

const buehne = document.getElementById('buehne');
const renderer = new THREE.WebGLRenderer({ canvas: buehne, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.localClippingEnabled = true;
const szene = new THREE.Scene(); szene.environment = umgebung(renderer);
const kam = new THREE.PerspectiveCamera(36, 1, 0.05, 90);
const zimmer = weihnachtszimmer(szene), funken = new Funken(szene), funkenGeschenk = funken;
const stunde = () => { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return frag.get('licht') === 'abend' ? 1 : frag.get('licht') === 'tag' ? 0 : h >= 16.5 || h < 7 ? 1 : 0; };
let abend = stunde(); zimmer.setzeAbend(abend); setInterval(() => { const a = stunde(); if (a !== abend) { abend = a; zimmer.setzeAbend(a); } }, 60000);

// ——— Kamera: jede Ansicht sagt nur, was ins Bild passen muss ———
const T = ORT.tisch, P = ORT.spiel;
const ANSICHT = {
  geschenk: { z: [0, 1.0, 60], r: [0.25, 0.42, 1], b: 3.0, h: 3.5 },
  diorama: { z: [0, 0.95, 0], r: [1, 0.78, 1], b: 9.4, h: 8.3 },
  regal: { z: [ORT.regal.x, 1.99, -2.7], r: [0, 0.03, 1], b: 3.3, h: 2.75 },
  wahl: { z: [T.x, 1.22, T.z - 0.6], r: [0, 0.5, 1], b: 3.1, h: 2.5 },
  werk: { z: [T.x + 0.68, T.y + 0.06, T.z + 0.08], r: [0, 0.95, 1], b: 1.15, h: 1.05 },
  schuessel: { z: [T.x - 0.68, T.y + 0.1, T.z + 0.08], r: [0, 1.15, 1], b: 1.25, h: 1.18 },
  spiel: { z: [P.x, P.y + 0.12, P.z], r: [0.8, 0.68, 0.5], b: 1.75, h: 1.5 },
};
let ansicht = 'diorama', schwenk = 0; const blick = { p: new THREE.Vector3(), z: new THREE.Vector3() };
function stelle(name) { const a = ANSICHT[name], z = new THREE.Vector3(...a.z), t = Math.tan((kam.fov * Math.PI) / 360), d = Math.max(a.h / (2 * t), a.b / (2 * t * kam.aspect)); return { z, p: z.clone().addScaledVector(new THREE.Vector3(...a.r).normalize(), d) }; }
let fahrt = 0;
async function fahre(name, dauer = 1.6) { const nr = ++fahrt, a = { p: blick.p.clone(), z: blick.z.clone() }; ansicht = name; await lauf(dauer, (t) => { if (nr !== fahrt) return; const e = stelle(name); blick.p.lerpVectors(a.p, e.p, t); blick.z.lerpVectors(a.z, e.z, t); }, sanft); }
function springe(name) { ansicht = name; Object.assign(blick, stelle(name)); }
let dichte = Math.min(devicePixelRatio || 1, 1.75), stufe = 0;
function groesse() { const w = innerWidth, h = innerHeight; kam.aspect = w / h; kam.updateProjectionMatrix(); renderer.setPixelRatio(dichte); renderer.setSize(w, h, false); if (blick.p.lengthSq()) Object.assign(blick, stelle(ansicht)); }
addEventListener('resize', groesse); groesse();
const ray = new THREE.Raycaster(), M2 = new THREE.Vector2();
const strahl = (e) => { ray.setFromCamera(M2.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), kam); return ray; };
const strahlAuf = (e, l, tief = false) => strahl(e).intersectObjects(l, tief);
const aufEbene = (e, y) => strahl(e).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());

// ——— Regal ———
let zustand = 'start', seite = 0, gewaehlt = null, regalGr = new THREE.Group(); szene.add(regalGr); const teile = new Map();
const plus = (() => { const t = leinwand(160, 160, (c) => { c.shadowColor = 'rgba(214,95,146,.5)'; c.shadowBlur = 14; c.fillStyle = '#fff'; c.beginPath(); c.arc(80, 80, 60, 0, 7); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#ff7fb0'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(80, 52); c.lineTo(80, 108); c.moveTo(52, 80); c.lineTo(108, 80); c.stroke(); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); m.renderOrder = 8; regalGr.add(m); return m; })();
function schild(name) { const t = leinwand(512, 128, (c) => { c.fillStyle = '#fffafc'; c.beginPath(); c.roundRect(6, 6, 500, 116, 56); c.fill(); c.lineWidth = 7; c.strokeStyle = '#ffb3cf'; c.stroke(); c.fillStyle = '#c4588a'; c.font = '600 66px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 256, 68, 450); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.position.set(0, -0.045, 0.31); return m; }
function regalTeilBauen(r) { const h = new THREE.Group(), k = regalTeil(r); k.scale.setScalar(r.art === 'slime' ? 0.27 : 0.29); h.add(k); h.userData = { r, k }; if (r.name) h.add(schild(r.name)); regalGr.add(h); teile.set(r.id, h); return h; }
const seiten = () => Math.floor(Math.max(freierPlatz(), ...daten.teile.map((t) => t.platz)) / 12) + 1;
function regalZeigen() { for (const [id, h] of teile) if (!daten.teile.some((t) => t.id === id)) { h.removeFromParent(); h.userData.k.userData.teil.weg(); teile.delete(id); }
  for (const r of daten.teile) { const da = Math.floor(r.platz / 12) === seite; let h = teile.get(r.id); if (!h && da) h = regalTeilBauen(r); if (h) { h.visible = da; h.position.copy(platzOrt(r.platz)); } }
  const f = freierPlatz(); plus.visible = Math.floor(f / 12) === seite; plus.position.copy(platzOrt(f)).add(V.set(0, 0.25, 0.1)); ui.punkte(zustand === 'regal' ? seiten() : 0, seite); schattenNeu(3); }
function neuBauen(r) { const h = teile.get(r.id); if (h) { h.removeFromParent(); h.userData.k.userData.teil.weg(); teile.delete(r.id); } }
let schattenN = 6; const schattenNeu = (n = 2) => { schattenN = Math.max(schattenN, n); };
function abwaehlen() { if (!gewaehlt) return; const h = gewaehlt; gewaehlt = null; ui.aktionen(); const z = platzOrt(h.userData.r.platz), a = h.position.clone(); lauf(0.3, (t) => { h.position.lerpVectors(a, z, t); h.scale.setScalar(1.25 - 0.25 * t); }).then(() => schattenNeu()); }
function waehle(h) { if (gewaehlt === h) { spielen(h.userData.r); return; } abwaehlen(); gewaehlt = h; klang('tipp'); const r = h.userData.r, a = h.position.clone(), z = platzOrt(r.platz).add(V.set(0, 0.05, 0.5)); lauf(0.4, (t) => { h.position.lerpVectors(a, z, Math.min(1, t)); h.scale.setScalar(1 + 0.25 * t); }, huepf).then(() => schattenNeu());
  ui.aktionen(knopf('weg', 'Löschen', async () => { if (!(await ui.frage('weg'))) return; abwaehlen(); funken.los(h.position.clone().add(V.set(0, 0.2, 0.1)), 22, 0.5); daten.teile = daten.teile.filter((t) => t !== r); sichern(); seite = Math.min(seite, seiten() - 1); regalZeigen(); }, 'hell'), knopf('name', 'Namen geben', async () => { const n = await ui.name(r.name || ''); if (n === null) return; r.name = n; sichern(); abwaehlen(); neuBauen(r); regalZeigen(); }, 'hell'), knopf('pinsel', 'Dekorieren', async () => { abwaehlen(); zustand = 'labor'; ui.leer(); ui.punkte(0); await labor.bearbeite(r); }, 'hell'), knopf('spielen', 'Spielen', () => spielen(r), 'gross puls')); }
async function zumRegal(dauer = 1.6) { zustand = 'fahrt'; ui.leer(); ui.punkte(0); regalZeigen(); await fahre('regal', dauer); zustand = 'regal'; regalZeigen(); }
async function neu() { abwaehlen(); klang('knopf'); zustand = 'fahrt'; ui.leer(); ui.punkte(0); await fahre('wahl', 1.5); zustand = 'wahl'; ui.links(knopf('regal', 'Zurück zum Regal', () => zumRegal(), 'hell'));
  ui.leiste([{ bild: labor.bild('w-slime', () => new Teil({ id: 'q', art: 'slime', typ: 'cloud', farbe: '#ffb3cf', farbe2: '#fff', marmor: 0.3, deko: [] }, { lebendig: true }).g), name: 'Slime machen', tipp: () => inLabor('slime') }, { bild: labor.bild('w-squishy', () => new Teil({ id: 'q', art: 'squishy', typ: 'massiv', form: 'hase', farbe: '#e6d5ff', deko: [] }, { fein: 40 }).g), name: 'Squishy machen', tipp: () => inLabor('squishy') }]); document.getElementById('leiste').classList.add('gross'); }
function inLabor(s) { if (zustand !== 'wahl') return; zustand = 'labor'; klang('knopf'); labor.start(s); }
async function fertig(r, alt, ort) { // fliegt ins Regal
  if (alt) { const i = daten.teile.findIndex((t) => t.id === alt); r.platz = daten.teile[i].platz; daten.teile[i] = r; neuBauen(r); } else { r.platz = freierPlatz(); daten.teile.push(r); } sichern(); seite = Math.floor(r.platz / 12); zustand = 'fahrt'; regalZeigen(); const h = teile.get(r.id), z = platzOrt(r.platz); h.position.copy(ort); h.scale.setScalar(1.3); plus.visible = false; ui.leer(); const f = fahre('regal', 2);
  await lauf(1.9, (t) => { h.position.lerpVectors(ort, z, t); h.position.y += Math.sin(t * Math.PI) * 0.5; h.position.z += Math.sin(t * Math.PI) * 0.35; h.scale.setScalar(1.3 - 0.3 * t); h.rotation.y = (1 - t) * 5; schattenNeu(1); }, sanft, 0.1); await f; h.position.copy(z); h.rotation.y = 0; funken.los(z.clone().add(V.set(0, 0.25, 0.25)), 40, 0.6); klang('insRegal'); zustand = 'regal'; regalZeigen(); lauf(0.5, (t) => { const s = Math.sin(t * Math.PI * 3) * (1 - t) * 0.12; h.scale.set(1 + s, 1 - s, 1 + s); }); }
const labor = new Labor({ szene, renderer, funken, zeug: zimmer.zeug, fahre, strahlAuf, aufEbene, zumRegal, fertig });

// ——— Spielen ———
let spiel = null; const spielGr = new THREE.Group(); spielGr.position.copy(P); szene.add(spielGr); const spielSchatten = fleck(0.62, 0.56); spielSchatten.position.y = 0.004; spielSchatten.visible = false; spielGr.add(spielSchatten);
async function spielen(r) { abwaehlen(); zustand = 'fahrt'; ui.leer(); ui.punkte(0); klang('knopf'); spiel?.weg(); spiel = new Teil(r, { lebendig: true, fein: stufe > 2 ? 36 : 48 }); spiel.geo.boundingSphere.radius = 8; const s = r.art === 'slime' ? 0.4 : r.form === 'butter' || r.form === 'erdnuss' ? 0.42 : 0.38; spiel.g.scale.setScalar(s); spiel.g.rotation.y = 0.86; spielGr.add(spiel.g); spielSchatten.visible = true; spielSchatten.position.set(0, 0.004, 0); spiel.onBroesel = (o) => { const p = spiel.geo.attributes.position; funken.los(spiel.g.localToWorld(new THREE.Vector3().fromBufferAttribute(p, o.i)), 9, 0.32, ['#ffd1e0', '#bfe3ff', '#d9c2ff'], 0.022); klang('broesel'); };
  spiel.onRiss = (n) => { klang('riss', n); schattenNeu(1); };
  const h = teile.get(r.id); if (h) h.visible = false; const f = fahre('spiel', 1.9); spiel.g.position.y = 1.2; await lauf(0.55, (t) => { spiel.g.position.y = 1.1 * (1 - t * t); }, (x) => x, 1.1); spiel.weich.stups(0, 0, 4.5); klang('platsch'); await f; zustand = 'spiel'; ui.links(knopf('regal', 'Zurück zum Regal', async () => { await zumRegal(); spiel?.weg(); spiel = null; spielSchatten.visible = false; }, 'hell')); }
const zeiger = new Map();
function druck(e) { const h = strahlAuf(e, [spiel.netz])[0]; if (!h) { zeiger.set(e.pointerId, { dreh: e.clientX, r: spiel.g.rotation.y }); return; }
  const lokal = spiel.g.worldToLocal(h.point.clone()), dreh = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -spiel.g.rotation.y), n = h.face.normal.clone(), d = ray.ray.direction.clone().applyQuaternion(dreh).multiplyScalar(0.35).addScaledVector(n, -0.55).add(V.set(0, -0.6, 0)).normalize();
  spiel.weich.druecke(e.pointerId, lokal, d); zeiger.set(e.pointerId, { eb: new THREE.Plane().setFromNormalAndCoplanarPoint(kam.getWorldDirection(new THREE.Vector3()), h.point), a: h.point.clone(), dreh2: dreh, e }); klang('druck'); }
function zieh(e) { const z = zeiger.get(e.pointerId); if (!z || !spiel) return; if (z.dreh !== undefined) { spiel.g.rotation.y = z.r + (e.clientX - z.dreh) * 0.008; return; } z.e = e; z.neu = true; }
function zugRechnen() { for (const [id, z] of zeiger) { if (!z.neu || !spiel) continue; z.neu = false; const p = strahl(z.e).ray.intersectPlane(z.eb, new THREE.Vector3()); if (!p) continue; const u = p.sub(z.a).applyQuaternion(z.dreh2).divideScalar(spiel.g.scale.x), g = spiel.weich.g; if (spiel.r.art === 'slime' && u.length() > g.dehn * 0.95) { const h = strahlAuf(z.e, [spiel.netz])[0]; if (h) { spiel.weich.rutsche(id, spiel.g.worldToLocal(h.point.clone())); z.a.copy(h.point); z.eb.constant = -z.eb.normal.dot(h.point); spiel.weich.finger.get(id)?.zug.multiplyScalar(0.25); u.set(0, 0, 0); } } spiel.weich.ziehe(id, u); } }

// ——— Finger überall ———
let tipp = null;
buehne.addEventListener('pointerdown', (e) => { e.preventDefault(); try { buehne.setPointerCapture(e.pointerId); } catch { /* egal */ }
  if (zustand === 'labor') return labor.runter(e); if (zustand === 'spiel') return druck(e);
  tipp = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; if (zustand === 'regal') { const h = strahlAuf(e, [...teile.values()].filter((t) => t.visible), true)[0]; let o = h?.object; while (o && !o.userData.r) o = o.parent; tipp.h = o || null; } });
addEventListener('pointermove', (e) => { if (zustand === 'labor') return labor.bewegt(e); if (zustand === 'spiel') return zieh(e); if (!tipp || tipp.id !== e.pointerId || zustand !== 'regal') return; const w = Math.hypot(e.clientX - tipp.x, e.clientY - tipp.y); if (w > 16 && tipp.h && !tipp.zieht) { if (gewaehlt) abwaehlen(); tipp.zieht = true; } if (tipp.zieht) { const p = strahl(e).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -(REGAL.z + 0.45)), new THREE.Vector3()); if (p) { tipp.h.position.set(p.x, p.y - 0.2, p.z); schattenNeu(1); } } });
const hoch = (e) => { if (zustand === 'labor') labor.hoch(e); if (zeiger.has(e.pointerId)) { zeiger.delete(e.pointerId); spiel?.weich.los(e.pointerId); return; } if (!tipp || tipp.id !== e.pointerId) return; const t = tipp; tipp = null; const dx = e.clientX - t.x, weg = Math.hypot(dx, e.clientY - t.y);
  if (zustand === 'geschenk') return auspacken(); if (zustand === 'diorama') return hinein(); if (zustand === 'wahl') { const p = aufEbene(e, T.y + 0.1); if (p && Math.abs(p.z - T.z) < 0.8 && Math.abs(p.x - T.x) < 1.5) inLabor(p.x < T.x ? 'slime' : 'squishy'); return; } if (zustand !== 'regal') return;
  if (t.zieht) { const p = t.h.position; let b = 0, bd = 9; for (let i = 0; i < 12; i++) { const o = platzOrt(i), d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; b = i; } } const r = t.h.userData.r, ziel = seite * 12 + b, da = daten.teile.find((x) => x.platz === ziel && x !== r); if (da) da.platz = r.platz; r.platz = ziel; sichern(); const a = p.clone(), h = t.h; regalZeigen(); const o = h.position.clone(); lauf(0.3, (q) => h.position.lerpVectors(a, o, q)).then(() => schattenNeu()); klang('plopp'); return; }
  if (!t.h && Math.abs(dx) > 60) { const s = Math.max(0, Math.min(seiten() - 1, seite - Math.sign(dx))); if (s !== seite) { abwaehlen(); seite = s; regalZeigen(); lauf(0.35, (q) => { regalGr.position.x = -Math.sign(dx) * (1 - q) * -0.6; }); } return; }
  if (weg > 24) return; if (t.h) return waehle(t.h); if (plus.visible && strahlAuf(e, [plus]).length) return neu(); abwaehlen(); };
addEventListener('pointerup', hoch); addEventListener('pointercancel', hoch); addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('gesturestart', (e) => e.preventDefault());
addEventListener('blur', () => { for (const id of zeiger.keys()) spiel?.weich.los(id); zeiger.clear(); });

// ——— Anfang ———
let pack = null;
async function auspacken() { zustand = 'fahrt'; klang('auspacken'); const { deckel, anh, kiste, g } = pack; await lauf(0.5, (t) => { const s = Math.sin(t * Math.PI * 5) * 0.05 * (1 - t); kiste.rotation.z = deckel.rotation.z = s; }); lauf(0.9, (t) => { deckel.position.y = 1.2 + t * 3; deckel.position.x = t * 1.5; deckel.rotation.z = -t * 1.8; anh.material.opacity = 1 - t; }); const o = new THREE.Vector3(0, 1.3, 60); funkenGeschenk.los(o, 90, 1.7, undefined, 0.05); await lauf(0.6, () => {}); funkenGeschenk.los(o, 60, 1.4, undefined, 0.05); const w = document.getElementById('weiss'); await lauf(0.9, (t) => { w.style.opacity = t; const e = stelle('geschenk'); blick.p.lerpVectors(e.p, o, t * 0.75); }); szene.remove(g); pack = null; daten.geschenkOffen = true; sichern(); springe('diorama'); zustand = 'diorama'; await lauf(1, (t) => { w.style.opacity = 1 - t; }); }
async function hinein() { zustand = 'fahrt'; klang('hinein'); schwenk = 0; await zumRegal(3.2); }

let last = performance.now(), zeit = 0, bild = 0, summe = 0, zahl = 0;
function takt(jetzt) {
  requestAnimationFrame(takt); const roh = (jetzt - last) / 1000; last = jetzt; const dt = Math.min(roh, 0.05); zeit += dt; bild++;
  laufSchritt(dt); if (zustand === 'labor') labor.tick(dt, zeit); if (spiel) { zugRechnen(); spiel.schritt(dt); if (spiel.r.typ === 'taba') { const p = spiel.g.position; for (const f of spiel.weich.finger.values()) { V.copy(f.zug).applyAxisAngle(new THREE.Vector3(0, 1, 0), spiel.g.rotation.y); p.x += V.x * dt * 0.9; p.z += V.z * dt * 0.9; } const l = Math.hypot(p.x, p.z); if (l > 0.26) { p.x *= 0.26 / l; p.z *= 0.26 / l; } spielSchatten.position.set(p.x, 0.004, p.z); } } funken.schritt(dt); zimmer.schritt(zeit, kam, bild);
  if (pack && zustand === 'geschenk') { pack.g.rotation.y = Math.sin(zeit * 0.8) * 0.09; pack.deckel.rotation.z = Math.max(0, Math.sin(zeit * 2.4)) ** 12 * 0.05; }
  if (plus.visible) plus.scale.setScalar(1 + Math.sin(zeit * 3) * 0.05); if (gewaehlt) gewaehlt.userData.k.rotation.y = Math.sin(zeit * 1.3) * 0.35;
  kam.position.copy(blick.p); if (zustand === 'diorama') { schwenk += dt; const c = Math.sin(schwenk * 0.35) * 0.12, x = blick.p.x - blick.z.x, z = blick.p.z - blick.z.z; kam.position.x = blick.z.x + x * Math.cos(c) - z * Math.sin(c); kam.position.z = blick.z.z + x * Math.sin(c) + z * Math.cos(c); } kam.lookAt(blick.z);
  if (schattenN > 0 || ((zustand === 'spiel' || zustand === 'labor' || zustand === 'fahrt') && bild % (stufe > 1 ? 4 : stufe ? 2 : 1) === 0)) { renderer.shadowMap.needsUpdate = true; if (schattenN) schattenN--; }
  renderer.render(szene, kam);
  if (roh < 0.25 && !document.hidden) { summe += roh; if (++zahl >= 45) { const m = summe / zahl; summe = zahl = 0; if (m > 0.0235 && bild > 90 && stufe < 5) { stufe++; dichte = Math.max(0.75, dichte * 0.84); if (stufe === 2) { zimmer.sonne.shadow.mapSize.set(1024, 1024); zimmer.sonne.shadow.map?.dispose(); zimmer.sonne.shadow.map = null; schattenNeu(); } if (stufe === 3) zimmer.sparen(); groesse(); } } }
}
if (!daten.geschenkOffen || frag.has('geschenk')) { pack = geschenk(szene); springe('geschenk'); zustand = 'geschenk'; } else { springe('diorama'); zustand = 'diorama'; }
if (frag.has('direkt')) { springe('regal'); zustand = 'regal'; }
const z0 = zustand; zustand = 'fahrt'; regalZeigen(); zustand = z0; regalZeigen(); requestAnimationFrame(takt); document.getElementById('laden').classList.add('weg'); document.body.dataset.bereit = '1';
if (frag.has('test')) window.lab = { get zustand() { return zustand; }, get spiel() { return spiel; }, get stufe() { return stufe; }, labor, daten, teile, renderer, kam, platzOrt, plus, zimmer, spielen, neu, zumRegal };
if ('serviceWorker' in navigator && !frag.has('test')) navigator.serviceWorker.register('./sw.js').catch(() => {});
