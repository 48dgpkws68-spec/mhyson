// VvE Kenner, het plan als Excel met echte formules, zodat de VvE bedragen en jaren zelf kan aanpassen.
// XLSX is SheetJS mini 0.18.5 van cdnjs, pas laden bij de klik:
// https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.mini.min.js
const r2 = n => Math.round(n * 100) / 100;

export function maakWerkboek(XLSX, { vve = '', adres = '', datum, plan, saldo = 0, saldoLeeg = false, inleg, herbouwwaarde = 0, namen = [], delen = [], bronnen = [] }) {
  const wb = XLSX.utils.book_new(), geld = '#,##0.00';
  const eind = plan.regels.length + 1, jaren = plan.perJaar.length, laatste = jaren + 1;
  const f = (formule, v, z) => ({ t: 'n', f: formule, v: r2(v), ...(z ? { z } : {}) });
  const g = v => ({ t: 'n', v: r2(v), z: geld });
  const blad = (naam, rijen, breed) => {
    const s = XLSX.utils.aoa_to_sheet(rijen);
    s['!cols'] = breed.map(wch => ({ wch }));
    XLSX.utils.book_append_sheet(wb, s, naam);
  };

  let stand = saldo, laag = Infinity;
  const standen = plan.perJaar.map(k => { stand += inleg - k; laag = Math.min(laag, stand); return stand; });

  blad('Samenvatting', [
    ['Onderhoudsplan', `${plan.eerste} tot en met ${plan.laatste}`],
    ['VvE', vve],
    ['Adres', adres],
    ['Gemaakt op', datum],
    ['Alle kosten samen', f(`SUM('Per jaar'!B2:B${laatste})`, plan.totaal, geld)],
    ['Gelijk verdeeld per jaar', f(`B5/${jaren}`, plan.perJaarGelijk, geld)],
    [saldoLeeg ? 'Reservefonds, niet ingevuld, vul het hier in' : 'Nu in het reservefonds', g(saldo)],
    ['Inleg per jaar, pas dit gerust aan', g(inleg)],
    ['Laagste stand in deze jaren', f(`MIN('Per jaar'!D2:D${laatste})`, laag, geld)],
    ['Herbouwwaarde volgens de polis', herbouwwaarde ? g(herbouwwaarde) : { t: 's', v: 'vul hier in, staat op de opstalpolis', z: geld }],
    ['Route van 0,5 procent, per jaar', { ...(herbouwwaarde ? { t: 'n', v: r2(herbouwwaarde * .005) } : { t: 's', v: 'vul eerst de herbouwwaarde in' }), f: 'IF(ISNUMBER(B10),B10*0.005,"vul eerst de herbouwwaarde in")', z: geld }],
    ['Prijzen', 'van nu, inclusief btw, zonder prijsstijging'],
  ], [44, 44]);

  blad('Onderdelen', [
    ['Onderdeel', 'Hoeveelheid', 'Eenheid', 'Prijs per eenheid', 'Bedrag per keer', 'Eerste jaar', 'Elke hoeveel jaar', 'Toelichting'],
    ...plan.regels.map((r, i) => {
      const q = r.hoeveel || 1;
      const uitleg = r.id === 'eigen' ? 'eigen bedrag van de VvE'
        : !r.jaren[0] ? 'valt na de laatste jaren van dit plan'
        : r.geschat ? 'jaar geschat op de staat van nu' : r.nooit ? 'nog nooit gedaan, gerekend vanaf het bouwjaar' : 'jaar volgt uit de laatste beurt';
      return [r.naam, r2(q), r.eenheid || 'keer', g(r.bedrag / q), f(`B${i + 2}*D${i + 2}`, r.bedrag, geld),
        r.jaren[0] || plan.laatste + 1, r.elke || 99, uitleg];
    }),
  ], [44, 13, 14, 18, 17, 12, 18, 40]);

  const F = `Onderdelen!$F$2:$F$${eind}`, G = `Onderdelen!$G$2:$G$${eind}`, E = `Onderdelen!$E$2:$E$${eind}`;
  blad('Per jaar', [
    ['Jaar', 'Kosten', 'Inleg', 'Stand aan het eind'],
    ...plan.perJaar.map((k, i) => {
      const r = i + 2;
      return [plan.eerste + i,
        f(`SUMPRODUCT((${F}<=A${r})*(MOD(A${r}-${F},${G})=0)*${E})`, k, geld),
        f('Samenvatting!$B$8', inleg, geld),
        f(i ? `D${r - 1}+C${r}-B${r}` : `Samenvatting!$B$7+C${r}-B${r}`, standen[i], geld)];
    }),
  ], [10, 16, 16, 20]);

  const som = delen.reduce((a, b) => a + b, 0) || 1;
  blad('Verdeling', [
    ['Appartement', 'Breukdeel', 'Per maand'],
    ...delen.map((d, i) => [namen[i] || `Appartement ${i + 1}`, d,
      f(`ROUND(Samenvatting!$B$8*B${i + 2}/SUM(B$2:B$${delen.length + 1})/12,2)`, inleg * d / som / 12, geld)]),
  ], [28, 12, 14]);

  blad('Bronnen', [['Onderdeel', 'Bron', 'Datum', 'Wat er staat', 'Adres'], ...bronnen], [40, 28, 12, 60, 70]);
  return wb;
}
