import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
// node test-werkboek.mjs <uitvoer.xlsx> <volledig pad van xlsx.mini.min.cjs>, daarna python3 controle-werkboek.py <uitvoer.xlsx>
const D = fileURLToPath(new URL('./', import.meta.url)), uit = process.argv[2];
if (!uit || !process.argv[3]) { console.log('Geef het pad van het Excel-bestand en dat van xlsx.mini.min.cjs mee.'); process.exit(1); }
const { maakWerkboek } = await import('../js/werkboek.mjs');
const k = await import('../js/rekenkern.mjs');
const T = JSON.parse(fs.readFileSync(D + '../prijzen.json'));
const m = JSON.parse(fs.readFileSync(D + '../voorbeeld-pand.json'));
const XLSX = createRequire(import.meta.url)(process.argv[3]);
const h = k.hoeveelheden({ ...m, openingen: 0.25, appartementen: 4, regenpijpen: 2 });
const regels = [k.kies(T, 'platdak', 'bitumen'), k.kies(T, 'schuindak', 'keramisch'), k.kies(T, 'goot', 'zink'), k.kies(T, 'regenpijp'), k.kies(T, 'voegwerk'), k.kies(T, 'steiger'), k.kies(T, 'schilderwerk')];
const antwoorden = { platdak: { laatst: 2008 }, schuindak: { staat: 'redelijk' }, goot: { laatst: 2001 }, regenpijp: { laatst: 2001 }, voegwerk: { staat: 'redelijk' }, schilderwerk: { laatst: 2022 } };
const eigen = [{ naam: 'Trappenhuis schilderen', bedrag: 1800, jaar: 2030, elke: 10 }];
const basis = { regels, hoeveel: h, antwoorden, eigen, eerste: 2027 };
const p = k.maakPlan(basis), saldo = 6000;
const s = k.spaarpot(p.perJaar, p.perJaarGelijk, saldo, 2027), nt = k.inlegZonderTekort(p.perJaar, saldo);
console.log('hoeveelheden', JSON.stringify(Object.fromEntries(Object.entries(h).map(([a, b]) => [a, +b.toFixed(1)]))));
for (const r of p.regels) console.log(r.naam, '|', Math.round(r.bedrag), '|', r.jaren.join(' '));
const l = k.maakPlan({ ...basis, prijs: 'laag' }), hg = k.maakPlan({ ...basis, prijs: 'hoog' }), t = k.maakPlan({ ...basis, jaren: 10 });
console.log({ totaal: p.totaal, perJaar: p.perJaarGelijk, laag: l.perJaarGelijk, hoog: hg.perJaarGelijk, tien: t.perJaarGelijk, tekort: s.tekort, tekortJaar: s.tekortJaar, zonderTekort: nt, perMaand: k.verdeel(p.perJaarGelijk, [1, 1, 1, 1]) });
const bronnen = regels.flatMap(r => r.bronnen.map(b => [r.naam, b.naam, b.datum, b.tekst, b.url]));
const wb = maakWerkboek(XLSX, { vve: 'Voorbeeld-VvE', adres: 'Voorbeeld', datum: '25 december 2026', plan: p, saldo, inleg: p.perJaarGelijk, herbouwwaarde: 900000, delen: [1, 1, 1, 1], bronnen });
fs.writeFileSync(uit, Buffer.from(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })));
console.log('geschreven', uit);
