// Antwoorden staan alleen in de browser van de bezoeker, onder één sleutel.
const SLEUTEL = 'vvekenner-antwoorden';
let los = null;                                                   // als de browser opslag weigert, werkt de rekenhulp gewoon door
export function lees() { if (los) return los; try { return JSON.parse(localStorage.getItem(SLEUTEL)) || null; } catch { return null; } }
export function schrijf(s) {
  try { localStorage.setItem(SLEUTEL, JSON.stringify(s)); los = null; }
  catch { try { localStorage.setItem(SLEUTEL, JSON.stringify({ ...s, panden: (s.panden || []).map(p => ({ ...p, vlakken: [] })) })); los = s; } catch { los = s; } }
}
export function wis() { los = null; try { localStorage.removeItem(SLEUTEL); } catch { /* niets te wissen */ } }

// Teller. Er gaat nooit een adres, naam of bedrag mee.
export function tel(naam, gegevens) {
  let n = 0; const p = () => { if (window.umami?.track) { try { window.umami.track(naam, gegevens); } catch { /* teller weg, geen probleem */ } } else if (n++ < 40) setTimeout(p, 250); }; p();
}
// 1.250,50 en 1250.5 allebei goed lezen.
export function getal(t) {
  t = String(t ?? '').replace(/[\s€\u00a0]/g, ''); if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t); return Number.isFinite(n) && n >= 0 ? n : NaN;
}
export const toonGetal = (n, d = 1) => n == null || n === '' ? '' : Number(n).toLocaleString('nl-NL', { maximumFractionDigits: d, useGrouping: false });

// Meerdere panden samen in beeld. Liggen ze ver uit elkaar, dan zetten we ze naast elkaar.
export function samenInBeeld(panden) {
  const uit = []; let rechts = null, basis = null;
  for (const p of panden) { if (!p.vlakken?.length) continue;
    const q = p.vlakken.flatMap(v => v.ringen.flat()), lo = i => Math.min(...q.map(x => x[i])), hi = i => Math.max(...q.map(x => x[i])); let d = [0, 0, -lo(2)];
    if (basis) { const ver = Math.hypot((lo(0) + hi(0)) / 2 - basis[0], (lo(1) + hi(1)) / 2 - basis[1]); if (ver > 45) d = [rechts + 4 - lo(0), basis[1] - (lo(1) + hi(1)) / 2, -lo(2)]; } else basis = [(lo(0) + hi(0)) / 2, (lo(1) + hi(1)) / 2];
    rechts = Math.max(rechts ?? -Infinity, hi(0) + d[0]);
    uit.push(...p.vlakken.map(v => ({ ...v, ringen: v.ringen.map(r => r.map(x => [x[0] + d[0], x[1] + d[1], x[2] + d[2]])) }))); }
  return { vlakken: uit };
}

// SheetJS pas laden als iemand op de knop drukt.
let xlsx;
export function laadXlsx() {
  return xlsx ||= new Promise((ok, fout) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.mini.min.js';
    s.integrity = 'sha384-6fBkVFQw1YKyYpZpKf7bguegzeJqso45fTePEWGNuVaGy70fxEhICA/yswrPjW4+'; s.crossOrigin = 'anonymous'; s.referrerPolicy = 'no-referrer';
    s.onload = () => ok(window.XLSX); s.onerror = () => { xlsx = null; s.remove(); fout(new Error('Excel laden mislukt')); }; document.head.append(s); });
}
