// Draaien met: node test-rekenkern.mjs   Elk verwacht getal is met de hand uitgerekend.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { hoeveelheden, maakPlan, spaarpot, inlegZonderTekort, halfProcent, verdeel, kies, eersteBeurt, eerstePlanjaar } from '../js/rekenkern.mjs';
const T = JSON.parse(fs.readFileSync(new URL('../prijzen.json', import.meta.url))); const bij = (a, b, d = 0.005) => assert.ok(Math.abs(a - b) <= d, `${a} hoort ${b} te zijn`);
assert.equal(eerstePlanjaar(new Date(2026, 11, 25)), 2027); assert.equal(eerstePlanjaar(new Date(2027, 0, 5)), 2027); assert.equal(eerstePlanjaar(new Date(2027, 9, 1)), 2028);
assert.equal(eersteBeurt(25, { laatst: 2010 }, 2027), 2035); assert.equal(eersteBeurt(25, { laatst: 1990 }, 2027), 2027); assert.equal(eersteBeurt(25, { staat: 'goed' }, 2027), 2046); assert.equal(eersteBeurt(25, { staat: 'slecht' }, 2027), 2027);
// Pand: 100 m² plat dak, 200 m² gevel waarvan 25% open, 4 appartementen, geen goot.
const h = hoeveelheden({ plat: 100, schuin: 0, gevel: 200, openingen: 0.25, appartementen: 4 }); assert.equal(h.voegwerk, 150); assert.equal(h.schilderwerk, 4); assert.equal(h.regenpijp, 0);
const regels = [kies(T, 'platdak', 'bitumen'), kies(T, 'schuindak', 'beton'), kies(T, 'goot', 'zink'), kies(T, 'regenpijp'), kies(T, 'voegwerk'), kies(T, 'steiger'), kies(T, 'schilderwerk'), kies(T, 'gevelreiniging')];
const antwoorden = { platdak: { laatst: 2005 }, voegwerk: { staat: 'goed' }, schilderwerk: { laatst: 2024 } };
const p = maakPlan({ regels, hoeveel: h, antwoorden, eerste: 2027 });
// dak 100 x 67,50 = 6.750 in 2030 en 2055; voegwerk 150 x 46 = 6.900 en steiger 150 x 11 = 1.650 in 2027+26=2053; schilderwerk 4 x 1.450 = 5.800 in 2030, 2036, 2042, 2048, 2054
assert.deepEqual(p.regels.map(r => [r.id, r.jaren]), [['platdak', [2030, 2055]], ['voegwerk', [2053]], ['steiger', [2053]], ['schilderwerk', [2030, 2036, 2042, 2048, 2054]]]);
bij(p.totaal, 2 * 6750 + 6900 + 1650 + 5 * 5800); bij(p.perJaarGelijk, 51050 / 30); assert.equal(p.laatste, 2056);
// spaarpot met 5.000 euro: eind 2030 is er 5.000 + 4 x 1.701,67 = 11.806,67 min 12.550 = 743,33 tekort
const s = spaarpot(p.perJaar, p.perJaarGelijk, 5000, 2027); bij(s.stand[3], -743.33); bij(s.tekort, 743.33); assert.equal(s.tekortJaar, 2030);
// zonder tekort: 2030 vraagt (12.550 - 5.000) / 4 = 1.887,50 per jaar; later is per jaar minder nodig
bij(inlegZonderTekort(p.perJaar, 5000), 1887.5); assert.equal(spaarpot(p.perJaar, 1887.5, 5000, 2027).tekortJaar, null);
bij(halfProcent(900000), 4500);
const v = verdeel(1701.67, [1, 1, 1, 1]); bij(v.reduce((a, b) => a + b, 0), 141.81, 0.0001); assert.deepEqual(v, [35.46, 35.45, 35.45, 35.45]);
const w = verdeel(1200, [70, 70, 60, 50]); assert.deepEqual(w, [28, 28, 24, 20]);
const laag = maakPlan({ regels, hoeveel: h, antwoorden, eerste: 2027, prijs: 'laag' }), hoog = maakPlan({ regels, hoeveel: h, antwoorden, eerste: 2027, prijs: 'hoog' });
bij(laag.totaal, 2 * 4500 + 150 * 35 + 150 * 7 + 5 * 3600); bij(hoog.totaal, 2 * 9000 + 150 * 57 + 150 * 15 + 5 * 8000);
const tien = maakPlan({ regels, hoeveel: h, antwoorden, eerste: 2027, jaren: 10 }); bij(tien.totaal, 6750 + 2 * 5800); assert.equal(tien.laatste, 2036);
const met = maakPlan({ regels, hoeveel: h, antwoorden: { ...antwoorden, gevelreiniging: { jaar: 2029 } }, eigen: [{ naam: 'Trappenhuis schilderen', bedrag: 1200, jaar: 2031, elke: 10 }, { naam: 'Leeg', bedrag: 0 }], eerste: 2027 });
bij(met.totaal - p.totaal, 150 * 12 + 3 * 1200); assert.ok(!met.regels.some(r => r.naam === 'Leeg'));
assert.equal(maakPlan({ regels, hoeveel: { ...h, voegwerk: 0, steiger: 0 }, antwoorden, eerste: 2027 }).regels.some(r => r.id === 'steiger'), false);
console.log('alle rekenproeven goed; voorbeeld', { totaal: p.totaal, perJaar: +p.perJaarGelijk.toFixed(2), tekort: +s.tekort.toFixed(2), laag: laag.totaal / 30, hoog: hoog.totaal / 30 });
