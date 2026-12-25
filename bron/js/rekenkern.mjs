// VvE Kenner, rekenkern. Zuivere functies zonder scherm en zonder netwerk, dus overal te testen.
// Alle bedragen inclusief btw en in prijzen van nu. Prijsstijging wordt niet meegerekend en dat staat ook zo in het plan.
export const JAREN = 30;
export const STAAT = { goed: 0.75, redelijk: 0.4, slecht: 0 };   // deel van de levensduur dat nog over is

// Een plan dat in oktober, november of december wordt gemaakt begint in het volgende jaar.
export const eerstePlanjaar = (d = new Date()) => d.getFullYear() + (d.getMonth() >= 9 ? 1 : 0);

// Hoeveelheden uit de meting en de antwoorden. gevelNetto trekt ramen en deuren af (aandeel is een zichtbaar en aanpasbaar antwoord).
export function hoeveelheden(m) {
  const gevelNetto = Math.max(0, m.gevel * (1 - (m.openingen ?? 0.25)));
  return { platdak: m.plat || 0, schuindak: m.schuin || 0, goot: m.goot || 0,
    regenpijp: (m.regenpijpen || 0) * (m.goothoogte || 0), voegwerk: m.baksteen === false ? 0 : gevelNetto,
    steiger: m.baksteen === false ? 0 : gevelNetto, schilderwerk: m.houtwerk === false ? 0 : (m.appartementen || 0),
    gevelreiniging: gevelNetto };
}

export function eersteBeurt(cyclus, antwoord, eerste) {
  if (antwoord?.jaar) return Math.max(eerste, antwoord.jaar);                       // zelf gekozen jaar
  if (antwoord?.laatst) return Math.max(eerste, antwoord.laatst + cyclus);          // laatste beurt bekend
  return eerste + Math.round(cyclus * (STAAT[antwoord?.staat] ?? STAAT.redelijk));  // geschat op de staat
}

// regels: gekozen prijsregels. antwoorden: per id {laatst} of {staat} of {jaar}. eigen: [{naam, bedrag, jaar, elke}].
export function maakPlan({ regels, hoeveel, antwoorden = {}, eigen = [], eerste, jaren = JAREN, prijs = 'midden' }) {
  const laatste = eerste + jaren - 1, perJaar = Array(jaren).fill(0), uit = [];
  const per = r => prijs === 'laag' ? r.laag : prijs === 'hoog' ? r.hoog : (r.laag + r.hoog) / 2;
  const zet = (naam, bedrag, j, elke, rest) => { const op = [];
    if (j) for (; j <= laatste; j += elke || jaren * 2) { op.push(j); perJaar[j - eerste] += bedrag; }
    uit.push({ naam, bedrag, jaren: op, ...rest }); };
  for (const r of regels) { const q = hoeveel[r.id]; if (!q) continue;
    const a = r.id === 'steiger' ? antwoorden.voegwerk : antwoorden[r.id];
    if (!r.cyclus && !a?.jaar) continue;                                             // alleen op verzoek
    zet(r.naam, q * per(r), eersteBeurt(r.cyclus, a, eerste), r.cyclus, { id: r.id, hoeveel: q, eenheid: r.eenheid, laag: q * r.laag, hoog: q * r.hoog, elke: r.cyclus, geschat: !a?.laatst && !a?.jaar, nooit: !!a?.nooit }); }
  for (const e of eigen) if (e.bedrag > 0) zet(e.naam, e.bedrag, Math.max(eerste, e.jaar || eerste), e.elke, { id: 'eigen', elke: e.elke || 0, geschat: false });
  const totaal = perJaar.reduce((a, b) => a + b, 0);
  return { eerste, laatste, regels: uit, perJaar, totaal, perJaarGelijk: totaal / jaren };
}

// Verloop van de spaarpot bij een vaste inleg per jaar.
export function spaarpot(perJaar, inleg, saldo, eerste) {
  let s = saldo, laagste = Infinity, jaar = null; const stand = perJaar.map((k, i) => { s += inleg - k; if (s < laagste) { laagste = s; jaar = eerste + i; } return s; });
  return { stand, laagste, tekort: Math.max(0, -laagste), tekortJaar: laagste < -0.005 ? jaar : null };
}
// Laagste vaste inleg per jaar waarbij de spaarpot nooit onder nul komt.
export function inlegZonderTekort(perJaar, saldo) { let c = 0, m = 0; perJaar.forEach((k, i) => { c += k; m = Math.max(m, (c - saldo) / (i + 1)); }); return m; }
export const halfProcent = herbouwwaarde => herbouwwaarde * 0.005;

// Verdeelt een jaarbedrag over de appartementen, per maand en op de cent. De som klopt altijd met het maandtotaal.
export function verdeel(perJaar, delen) {
  const cent = Math.round(perJaar / 12 * 100), som = delen.reduce((a, b) => a + b, 0), ruw = delen.map(d => cent * d / som), heel = ruw.map(Math.floor);
  let rest = cent - heel.reduce((a, b) => a + b, 0);
  ruw.map((r, i) => [r - heel[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0) { heel[i]++; rest--; } });
  return heel.map(c => c / 100);
}
export const kies = (tabel, id, soort) => tabel.regels.find(r => r.id === id && (!soort || r.soort === soort));
