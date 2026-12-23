// Sanfte Bewegungen
const laeufe = new Set();
export const weichRein = (t) => t * t * (3 - 2 * t);
export const sanft = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const huepf = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
export const lauf = (dauer, fn, kurve = weichRein, warte = 0) => new Promise((ok) => laeufe.add({ t: -warte, dauer, fn, kurve, ok }));
export function laufSchritt(dt) { for (const l of [...laeufe]) { l.t += dt; if (l.t < 0) continue; const p = Math.min(1, l.t / l.dauer); let kaputt = false; try { l.fn(l.kurve(p)); } catch (e) { kaputt = true; console.error(e); } /* ein Fehler darf nie das Bild einfrieren */ if (p >= 1 || kaputt) { laeufe.delete(l); l.ok(); } } }
