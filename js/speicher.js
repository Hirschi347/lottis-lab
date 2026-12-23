// Sammlung speichern: Datenbank des Browsers, dazu eine Kopie im einfachen Speicher als Rettungsnetz.
const NAME = 'lottis-lab', KOPIE = 'lottisLab';
const oeffne = () => new Promise((ok, nein) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('daten'); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
const START = () => ({ version: 1, stand: 0, geschenkOffen: false, teile: [
  { id: 'start-butter', art: 'squishy', typ: 'massiv', form: 'butter', farbe: '#ffe08a', aufdruck: 'BUTTER', deko: [], name: '', platz: 0 },
  { id: 'start-cloud', art: 'slime', typ: 'cloud', farbe: '#ffb3cf', farbe2: '#ffe3ee', marmor: 0.35, deko: [], name: '', platz: 1 },
] });
export let daten = START();
export async function laden() {
  let a = null, b = null;
  try { const db = await oeffne(); a = await new Promise((ok, nein) => { const r = db.transaction('daten').objectStore('daten').get('alles'); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); }); db.close(); } catch { /* dann eben die Kopie */ }
  try { b = JSON.parse(localStorage.getItem(KOPIE)); } catch { /* egal */ }
  const neu = [a, b].filter((x) => x && Array.isArray(x.teile)).sort((x, y) => (y.stand || 0) - (x.stand || 0))[0];
  if (neu) daten = { ...START(), ...neu };
  navigator.storage?.persist?.().catch(() => {});
  return daten;
}
let kette = Promise.resolve();
export function sichern() {
  daten.stand = Date.now(); const s = JSON.stringify(daten);
  try { localStorage.setItem(KOPIE, s); } catch { /* voll: Datenbank reicht */ }
  kette = kette.then(async () => { const db = await oeffne(); await new Promise((ok, nein) => { const t = db.transaction('daten', 'readwrite'); t.objectStore('daten').put(JSON.parse(s), 'alles'); t.oncomplete = ok; t.onerror = () => nein(t.error); }); db.close(); }).catch(() => {});
  return kette;
}
export const freierPlatz = () => { const b = new Set(daten.teile.map((t) => t.platz)); let i = 0; while (b.has(i)) i++; return i; };
