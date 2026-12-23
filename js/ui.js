// Runde Knöpfe und die Leiste unten. Fast ohne Text: Bilder und Formen erklären alles.
const S = (p) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
export const ZEICHEN = {
  regal: S('<rect x="8" y="7" width="32" height="34" rx="5"/><path d="M8 24h32"/><circle cx="18" cy="17" r="2.5" fill="currentColor"/><circle cx="29" cy="17" r="2.5" fill="currentColor"/><circle cx="24" cy="34" r="2.5" fill="currentColor"/>'),
  weiter: S('<path d="M10 24h27M26 12l12 12-12 12"/>'), fertig: S('<path d="M9 26l10 10 20-24"/>'), nein: S('<path d="M12 12l24 24M36 12L12 36"/>'),
  spielen: S('<path d="M24 41V19a4 4 0 0 1 8 0v11l7 2c3 1 4 3 3 6l-2 6"/><path d="M24 30l-5-4c-4-3-8 1-5 5l8 11"/><path d="M28 8V5M18 12l-2-2M38 12l2-2"/>'),
  name: S('<path d="M8 40l3-11L31 9a5 5 0 0 1 8 8L19 37z"/><path d="M27 13l8 8"/>'),
  pinsel: S('<path d="M39 7L22 25M22 25c-6-3-11 1-11 7 0 4-3 6-5 6 7 5 19 3 20-6 0-3-1-5-4-7z"/>'),
  weg: S('<path d="M9 14h30M19 14V8h10v6M13 14l2 27h18l2-27M21 22v11M27 22v11"/>'),
  glitzer: S('<path d="M20 8l4 11 11 4-11 4-4 11-4-11-11-4 11-4z"/><path d="M38 6v8M34 10h8M39 33v7M35.500 36.500h7"/>'),
  zurueck: S('<path d="M14 9L6 18l8 9"/><path d="M7 18h20a12 12 0 0 1 0 23H17"/>'),
};
const el = (id) => document.getElementById(id);
export function knopf(zeichen, name, fn, klasse = '') { const b = document.createElement('button'); b.className = 'rund ' + klasse; b.innerHTML = ZEICHEN[zeichen]; b.setAttribute('aria-label', name); b.addEventListener('click', (e) => { e.stopPropagation(); fn(e); }); return b; }
export const ui = {
  leer() { for (const i of ['links', 'rechts', 'leiste', 'aktionen', 'oben']) { el(i).replaceChildren(); } el('leiste').className = ''; },
  links(...k) { el('links').replaceChildren(...k); }, rechts(...k) { el('rechts').replaceChildren(...k); }, aktionen(...k) { el('aktionen').replaceChildren(...k); }, oben(...k) { el('oben').replaceChildren(...k); },
  /** Auswahl-Leiste: [{bild|farbe, name, an, tipp, start}] */
  leiste(liste) { const L = el('leiste'); L.className = liste.length ? 'an' : ''; L.replaceChildren(...liste.map((x) => { const b = document.createElement('button'); b.className = 'wahl' + (x.farbe ? ' farbe' : '') + (x.an ? ' an' : '') + (x.puls ? ' puls' : ''); b.setAttribute('aria-label', x.name); if (x.farbe) b.style.setProperty('--f', x.farbe); if (x.bild) { const i = new Image(); i.src = x.bild; i.alt = ''; i.draggable = false; b.append(i); } if (x.start) b.addEventListener('pointerdown', (e) => x.start(e, b)); b.addEventListener('click', () => { if (x.waehlt) { L.querySelectorAll('.wahl.an').forEach((k) => k.classList.remove('an')); b.classList.add('an'); } x.tipp?.(b); }); return b; })); L.scrollLeft = 0; },
  frage(bild) { return new Promise((ok) => { const d = el('frage'); d.replaceChildren(); const k = document.createElement('div'); k.className = 'karte'; if (bild) { const z = document.createElement('div'); z.className = 'zeichen'; z.innerHTML = ZEICHEN[bild]; k.append(z); } const zu = (w) => { d.classList.remove('an'); ok(w); }, r = document.createElement('div'); r.className = 'reihe'; r.append(knopf('nein', 'Nein', () => zu(false), 'hell'), knopf('fertig', 'Ja', () => zu(true))); k.append(r); d.append(k); d.classList.add('an'); }); },
  name(alt) { return new Promise((ok) => { const d = el('frage'); d.replaceChildren(); const k = document.createElement('form'); k.className = 'karte'; const i = document.createElement('input'); i.maxLength = 14; i.value = alt; i.setAttribute('aria-label', 'Name'); i.autocomplete = 'off'; const zu = (w) => { i.blur(); d.classList.remove('an'); ok(w); }; k.addEventListener('submit', (e) => { e.preventDefault(); zu(i.value.trim()); }); const r = document.createElement('div'); r.className = 'reihe'; r.append(knopf('nein', 'Abbrechen', (e) => { e.preventDefault(); zu(null); }, 'hell'), knopf('fertig', 'Speichern', (e) => { e.preventDefault(); zu(i.value.trim()); })); k.append(i, r); d.append(k); d.classList.add('an'); i.focus(); }); },
  punkte(n, an) { const p = el('punkte'); p.replaceChildren(...(n > 1 ? Array.from({ length: n }, (_, i) => { const s = document.createElement('i'); if (i === an) s.className = 'an'; return s; }) : [])); },
};
