// VvE Kenner, van antwoorden naar een volledig plan. Zuiver: zonder scherm en zonder netwerk.
// Dezelfde functie maakt de uitkomst op het scherm, het plan op papier, de Excel en de voorbeeldpagina.
import { hoeveelheden, maakPlan, spaarpot, inlegZonderTekort, halfProcent, verdeel, kies, eerstePlanjaar } from './rekenkern.mjs';

export const MINDAK = 5, MINGOOT = 1;
export const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
export const EXTRA = [
  ['trappenhuis', 'Trappenhuis schilderen of opknappen'], ['balkons', 'Balkons herstellen'], ['intercom', 'Intercom en deurbellen'],
  ['riolering', 'Riolering en standleidingen'], ['lift', 'Lift'], ['ketel', 'Gezamenlijke ketel'], ['verlichting', 'Verlichting van gang en portiek'],
  ['berging', 'Bergingen en schuur'], ['schoorsteen', 'Schoorsteen'], ['dakkapel', 'Dakkapel'], ['fundering', 'Fundering'],
];

const getal = v => Number.isFinite(+v) && +v > 0 ? +v : 0;

// Een antwoord over de staat omzetten naar wat de rekenkern verwacht.
export function staatVan(a, bouwjaar) {
  if (!a) return {};
  if (a.nooit && bouwjaar) return { laatst: +bouwjaar, nooit: true };
  if (a.laatst) return { laatst: +a.laatst };
  return { staat: a.staat || 'redelijk' };
}

export function regelsVan(T, s) {
  const gootSoort = s.goot?.soort === 'kunststof' ? 'kunststof' : 'zink', goot = kies(T, 'goot', gootSoort);
  return [
    kies(T, 'platdak', s.platdak?.soort === 'epdm' ? 'epdm' : 'bitumen'),
    kies(T, 'schuindak', s.schuindak?.soort === 'keramisch' ? 'keramisch' : 'beton'),
    goot,
    { ...kies(T, 'regenpijp'), cyclus: goot.cyclus },          // regenpijpen gaan net zo lang mee als de goot, eigen aanname
    kies(T, 'voegwerk'), kies(T, 'steiger'), kies(T, 'schilderwerk'), kies(T, 'gevelreiniging'),
  ];
}

export function opstellen(s, T, nu = new Date()) {
  const m = s.maten, eerste = eerstePlanjaar(nu), app = Math.max(1, Math.round(getal(m.appartementen)));
  const plat = getal(m.plat) >= MINDAK ? getal(m.plat) : 0, schuin = getal(m.schuin) >= MINDAK ? getal(m.schuin) : 0, goot = getal(m.goot) >= MINGOOT ? getal(m.goot) : 0;
  const hoeveel = hoeveelheden({ plat, schuin, gevel: getal(m.gevel), goot, goothoogte: getal(m.goothoogte), regenpijpen: goot ? s.goot?.regenpijpen ?? 2 : 0,
    openingen: s.gevel?.openingen ?? .25, baksteen: s.gevel?.baksteen !== false, houtwerk: s.schilderwerk?.samen !== false, appartementen: app });
  const st = k => staatVan(s[k], m.bouwjaar), antwoorden = { platdak: st('platdak'), schuindak: st('schuindak'), goot: st('goot'), regenpijp: st('goot'), voegwerk: st('voegwerk'), schilderwerk: st('schilderwerk') };
  if (s.reiniging?.aan && s.reiniging.jaar) antwoorden.gevelreiniging = { jaar: +s.reiniging.jaar };
  const extra = (s.extra || []).filter(e => e.aan !== false), eigen = extra.filter(e => getal(e.bedrag)).map(e => ({ naam: e.naam, bedrag: getal(e.bedrag), jaar: +e.jaar || eerste, elke: getal(e.elke) }));
  const open = extra.filter(e => !getal(e.bedrag)).map(e => e.naam); if (s.reiniging?.aan && !s.reiniging.jaar) open.push('Gevel reinigen');
  const basis = { regels: regelsVan(T, s), hoeveel, antwoorden, eigen, eerste };
  const plan = maakPlan(basis), laag = maakPlan({ ...basis, prijs: 'laag' }), hoog = maakPlan({ ...basis, prijs: 'hoog' }), tien = maakPlan({ ...basis, jaren: 10 });
  const saldo = getal(s.geld?.saldo), herbouw = getal(s.geld?.herbouw), nuInleg = s.geld?.maand === '' || s.geld?.maand == null ? null : getal(s.geld.maand) * 12;
  const gelijk = plan.perJaarGelijk, pot = spaarpot(plan.perJaar, gelijk, saldo, eerste), zonder = Math.max(gelijk, inlegZonderTekort(plan.perJaar, saldo));
  const keuze = pot.tekortJaar && s.keuze === 'zonder' ? 'zonder' : 'gelijk', inleg = keuze === 'zonder' ? zonder : gelijk, gekozen = spaarpot(plan.perJaar, inleg, saldo, eerste);
  const breuk = s.verdeling?.soort === 'breuk', delen = breuk ? Array.from({ length: app }, (_, i) => getal(s.verdeling.delen?.[i])) : Array(app).fill(1);
  const veilig = delen.some(d => d) ? delen : Array(app).fill(1), bedragen = verdeel(inleg, veilig);
  let nuUitkomst = null;
  if (nuInleg !== null) { const p = spaarpot(plan.perJaar, nuInleg, saldo, eerste); nuUitkomst = { inleg: nuInleg, genoeg: p.tekort < 30, teWeinig: Math.max(0, inlegZonderTekort(plan.perJaar, saldo) - nuInleg), onderGelijk: nuInleg < gelijk - .5 }; }
  return { eerste, laatste: plan.laatste, app, plan, laag, hoog, tien, saldo, herbouw, half: herbouw ? halfProcent(herbouw) : 0, gelijk, tekort: pot.tekort, tekortJaar: pot.tekortJaar, zonder,
    keuze, inleg, stand: gekozen.stand, laagste: gekozen.laagste, inlegTekortJaar: gekozen.tekortJaar, breuk, saldoLeeg: s.geld?.saldo === '' || s.geld?.saldo == null, delen: veilig, bedragen, open, nuUitkomst, hoeveel, openingen: s.gevel?.openingen ?? .25, leeg: plan.totaal === 0 };
}

export const naamVve = s => (s.vve || '').trim() || (s.adres ? 'VvE ' + s.adres.split(',')[0] : 'Uw VvE');
export const stortVanaf = (eerste, nu) => nu.getFullYear() < eerste ? `januari ${eerste}` : `${MAANDEN[(nu.getMonth() + 1) % 12]} ${nu.getMonth() === 11 ? nu.getFullYear() + 1 : nu.getFullYear()}`;
export const datumTekst = d => `${d.getDate()} ${MAANDEN[d.getMonth()]} ${d.getFullYear()}`;

export const bedragTekst = t => t.replace(/€(?=\d)/g, '€\u00a0');
// Alles wat werkboek.mjs nodig heeft.
export function werkboekInvoer(s, u, T, nu) {
  const gebruikt = new Set(u.plan.regels.map(r => r.naam));
  return { vve: naamVve(s), adres: s.adres || 'zelf ingevulde maten', datum: datumTekst(nu), plan: u.plan, saldo: u.saldo, saldoLeeg: u.saldoLeeg, inleg: Math.round(u.inleg * 100) / 100, herbouwwaarde: u.herbouw, delen: u.delen,
    bronnen: T.regels.filter(r => gebruikt.has(r.naam)).flatMap(r => r.bronnen.map(b => [r.naam, b.naam, b.datum, bedragTekst(b.tekst), b.url])) };
}
