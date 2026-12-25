// VvE Kenner, de uitkomst als HTML. Gebruikt door de rekenhulp, het plan op papier en (tijdens het bouwen) de voorbeeldpagina.
import { datumTekst, stortVanaf, naamVve } from './plan.mjs';
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nb = '\u00a0', lok = (n, d) => (Math.abs(n) < .005 ? 0 : n).toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });
export const euro = n => { const r = Math.round(n); return (r < 0 ? '-' : '') + '€' + nb + lok(Math.abs(r), 0); };
export const cent = n => '€' + nb + lok(n, 2);
export const maat = (n, d = 0) => lok(n, d);
export const eenheid = r => r.eenheid === 'appartement' ? (Math.round(r.hoeveel) === 1 ? '1 appartement' : `${maat(r.hoeveel)} appartementen`) : `${maat(r.hoeveel)}${nb}${r.eenheid}`;
export const lijst = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l.at(-1);
const uniek = l => [...new Set(l)];

export const perAppartement = u => { const a = Math.min(...u.bedragen), b = Math.max(...u.bedragen); return u.breuk && b - a > .015 ? `tussen ${cent(a)} en ${cent(b)} per appartement per maand` : `${cent(b)} per appartement per maand`; };

// De tijdlijn: een rolmaat van dertig jaar met een blok op elk jaar waarin werk valt.
export function tijdlijn(u) {
  const top = Math.max(1, ...u.plan.perJaar);
  const li = u.plan.perJaar.map((k, i) => { const j = u.eerste + i, werk = u.plan.regels.filter(r => r.jaren.includes(j)).map(r => r.naam), rood = u.stand[i] < -.5;
    return `<li class="${k ? 'werk' : 'rust'}${rood ? ' rood' : ''}" style="--h:${(k / top).toFixed(3)}">${k ? `<span class="blok"></span><span class="bedrag">${maat(Math.round(k))}</span><span class="wat">${esc(werk.join(', '))}</span>` : ''}<span class="jaar"><i>${String(j).slice(0, 2)}</i>${String(j).slice(2)}</span></li>`; }).join('');
  return `<figure class="tijdlijn"><ol>${li}</ol><figcaption>Bedragen in euro. Een blok is een jaar waarin werk valt.${u.stand.some(x => x < -.5) ? ' <span class="roodtekst">Een rood jaartal betekent: te weinig geld in kas.</span>' : ''}</figcaption></figure>`;
}

const jarenTekst = (r, u) => r.jaren.length ? lijst(r.jaren.map(String)) : `na ${u.laatste}`;
const staatTekst = r => r.id === 'eigen' ? 'eigen bedrag van de VvE' : r.geschat ? 'geschat' : r.nooit ? 'gerekend vanaf het bouwjaar' : r.elke ? 'uit de laatste beurt' : 'zelf gekozen';

export function onderdelen(u, T) {
  const rij = r => { const p = T.regels.find(x => x.naam === r.naam), bron = p ? uniek(p.bronnen.map(b => b.naam.split(',')[0])).join(', ') : 'opgave van de VvE';
    return `<tr><th scope="row">${esc(r.naam)}</th><td data-kop="Hoeveelheid">${r.hoeveel ? eenheid(r) : 'per keer'}</td><td data-kop="Laagste tot hoogste prijs">${r.laag ? `${euro(r.laag)} tot ${euro(r.hoog)}` : 'eigen bedrag'}</td><td data-kop="Bedrag per keer"><b>${euro(r.bedrag)}</b></td><td data-kop="Jaar">${jarenTekst(r, u)}<small>${staatTekst(r)}</small></td><td data-kop="Bron">${esc(bron)}</td></tr>`; };
  return `<table class="kaartjes"><thead><tr><th scope="col">Onderdeel</th><th scope="col">Hoeveelheid</th><th scope="col">Laagste tot hoogste prijs</th><th scope="col">Bedrag per keer</th><th scope="col">Jaar</th><th scope="col">Bron</th></tr></thead><tbody>${u.plan.regels.map(rij).join('')}</tbody></table>`;
}

export function perJaarTabel(u) {
  return `<table class="cijfers"><thead><tr><th scope="col">Jaar</th><th scope="col">Kosten</th><th scope="col">Inleg</th><th scope="col">Stand eind van het jaar</th></tr></thead><tbody>${u.plan.perJaar.map((k, i) => `<tr class="${k ? 'werk' : ''}"><th scope="row">${u.eerste + i}</th><td>${k ? euro(k) : '€' + nb + '0'}</td><td>${euro(u.inleg)}</td><td class="${u.stand[i] < -.5 ? 'min' : ''}">${euro(u.stand[i])}</td></tr>`).join('')}</tbody></table>`;
}

export function verdeling(u) {
  const som = u.delen.reduce((a, b) => a + b, 0);
  return `<table class="cijfers"><thead><tr><th scope="col">Appartement</th><th scope="col">Aandeel</th><th scope="col">Per maand</th><th scope="col">Per jaar</th></tr></thead><tbody>${u.delen.map((d, i) => `<tr><th scope="row">Appartement ${i + 1}</th><td>${maat(d, d % 1 ? 2 : 0)} van ${maat(som, som % 1 ? 2 : 0)}</td><td>${cent(u.bedragen[i])}</td><td>${cent(u.bedragen[i] * 12)}</td></tr>`).join('')}</tbody></table>`;
}

// Bij gelijke delen en meer dan twaalf appartementen is een regel per appartement zinloos: dan staan gelijke bedragen samen op een regel.
export function verdeelTabel(u) {
  const som = u.delen.reduce((a, b) => a + b, 0), g = [];
  u.delen.forEach((d, i) => { const v = g.at(-1); if (!u.breuk && u.app > 12 && v && v.b === u.bedragen[i]) v.tot = i + 1; else g.push({ van: i + 1, tot: i + 1, d, b: u.bedragen[i] }); });
  return ['cijfers', '<tr><th scope="col">Appartement</th><th scope="col">Aandeel</th><th scope="col">Per maand</th><th scope="col">Per jaar</th></tr>',
    g.map(x => `<tr><th scope="row">Appartement ${x.van}${x.tot > x.van ? ` tot en met ${x.tot}` : ''}</th><td>${x.tot > x.van ? 'elk ' : ''}${maat(x.d, x.d % 1 ? 2 : 0)} van ${maat(som, som % 1 ? 2 : 0)}</td><td>${cent(x.b)}</td><td>${cent(x.b * 12)}</td></tr>`)];
}

export function besluit(s, u, nu) {
  return `<blockquote class="besluit"><p>De vergadering van eigenaars van ${esc(naamVve(s))} stelt het onderhoudsplan ${u.eerste} tot en met ${u.laatste} van ${datumTekst(nu)} vast. De eigenaars storten vanaf ${stortVanaf(u.eerste, nu)} samen ${euro(u.inleg)} per jaar in het reservefonds, verdeeld volgens ${u.breuk ? 'de breukdelen in de splitsingsakte' : 'gelijke delen'}. De vergadering bekijkt het plan elk jaar en stelt uiterlijk in ${nu.getFullYear() + 5} een nieuw plan vast.</p>
<dl class="stemmen"><div><dt>Aantal stemmen voor</dt><dd></dd></div><div><dt>Tegen</dt><dd></dd></div><div><dt>Datum</dt><dd></dd></div><div class="breed"><dt>Handtekening voorzitter</dt><dd></dd></div></dl></blockquote>`;
}

export function route(u) {
  if (!u.half) return '<p>Zonder onderhoudsplan geldt elk jaar minstens 0,5 procent van de herbouwwaarde. Die waarde staat op de polis van de opstalverzekering.</p>';
  const hoger = u.gelijk > u.half;
  return `<p>Zonder onderhoudsplan geldt 0,5 procent van de herbouwwaarde. Dat is voor uw pand <b>${euro(u.half)} per jaar</b>. ${hoger ? 'Volgens dit plan is er meer nodig dan dat. Met alleen 0,5 procent spaart u dus te weinig voor het werk dat eraan komt.' : 'Met een plan mag het lager, zodra de vergadering het vaststelt en alle gezamenlijke delen erin staan.'}</p>`;
}

export function tekortTekst(u) {
  return u.tekortJaar ? `<p class="let"><b>Let op ${u.tekortJaar}.</b> Dan komt u ${euro(u.tekort)} tekort, omdat het grote werk eerder komt dan het spaargeld. Met ${euro(u.zonder)} per jaar komt u nooit tekort. Een eenmalige extra storting van ${euro(u.tekort)} kan ook.</p>` : '<p class="goed">U komt in deze dertig jaar nooit tekort.</p>';
}
export function nuTekst(u) {
  const n = u.nuUitkomst; if (!n) return '';
  if (!n.genoeg) return `<p>U spaart nu ${euro(n.inleg)} per jaar. Dat is ${euro(n.teWeinig)} te weinig om nooit tekort te komen.</p>`;
  return `<p>U spaart nu ${euro(n.inleg)} per jaar. Dat is genoeg.${n.onderGelijk ? ` Let wel: de wet gaat bij een onderhoudsplan uit van kosten die gelijk over de jaren zijn verdeeld. Dat is ${euro(u.gelijk)} per jaar.` : ''}</p>`;
}
export function openLijst(u) { return u.open.length ? `<ul class="open">${u.open.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''; }

export const NIET = ['de binnenkant van het pand en de fundering', 'scheuren, lekkages, houtrot en asbest', 'balkons, dakkapellen en schoorstenen, tenzij u ze zelf hebt toegevoegd', 'prijsstijgingen: alle bedragen zijn in prijzen van nu'];

// Korte vermelding voor onder het pand op een telefoon. De hele tekst staat onderaan hetzelfde scherm.
export const BRONKORT = `© <a href="https://docs.3dbag.nl/en/copyright" rel="noopener">3DBAG by tudelft3d and 3DGI</a> (CC BY 4.0), Kadaster`;
export const BRONNEN = `Gebouwmodel: © <a href="https://docs.3dbag.nl/en/copyright" rel="noopener">3DBAG by tudelft3d and 3DGI</a> (CC BY 4.0). Wij hebben de vlakken opgeteld, de lengte van de goot afgeleid en het pand gedraaid weergegeven. Adres en gebouw: Basisregistratie Adressen en Gebouwen, Kadaster, via PDOK.`;
