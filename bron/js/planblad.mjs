// Het volledige plan als bladen op A4. Op de telefoon lopen de bladen gewoon door, op papier zijn het echte bladen met een nummer.
import { lees, schrijf, tel, samenInBeeld } from './opslag.mjs';
import { opstellen, naamVve, datumTekst, bedragTekst, MINDAK, MINGOOT } from './plan.mjs';
import * as W from './weergave.mjs';
import T from './prijzen.mjs';
import { MAXMARGE } from './meting.mjs';
import { fase, naam } from './instellingen.mjs';
const $ = q => document.querySelector(q), esc = W.esc, doel = $('#bladen');
let s = lees(), foto = '', nu = s?.datum ? new Date(s.datum) : new Date();

const NAMEN = { plat: 'Plat dak', schuin: 'Schuin dak', gevel: 'Gevel, alle buitenmuren', goot: 'Dakgoot', goothoogte: 'Hoogte tot de goot', bouwjaar: 'Bouwjaar', appartementen: 'Appartementen' };
const EEN = { plat: 'm²', schuin: 'm²', gevel: 'm²', goot: 'meter', goothoogte: 'meter' };
const dl = r => `<dl class="feiten">${r.map(([a, b, c]) => `<div${c ? ' class="groot"' : ''}><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const staat = r => r.id === 'eigen' ? 'opgegeven door de VvE' : r.geschat ? 'geschat' : r.nooit ? 'gerekend vanaf het bouwjaar' : r.elke ? 'uit de laatste beurt' : 'zelf gekozen';

function blokken(u) {
  const vve = esc(naamVve(s)), m = s.maten, gemeten = (s.panden || []).filter(p => p.gemeten), marge = Math.max(0, ...gemeten.map(p => p.marge || 0));
  const niet = [...W.NIET]; if (!(m.goot >= MINGOOT)) niet.push('regenpijpen en randen van een plat dak zonder dakgoot'); if (m.plat > 0 && m.plat < MINDAK) niet.push('een plat dakje van minder dan 5 m²'); if (s.schilderwerk?.samen === false) niet.push('schilderwerk aan kozijnen, omdat de VvE dat niet samen betaalt'); if (s.gevel?.baksteen === false) niet.push('onderhoud aan de gevel, omdat die niet van baksteen met voegen is');
  const rijen = u.plan.regels.map(r => { const p = T.regels.find(x => x.naam === r.naam);
    return `<tr><th scope="row">${esc(r.naam)}</th><td data-kop="Hoeveelheid">${r.hoeveel ? W.eenheid(r) : 'per keer'}</td><td data-kop="Laagste en hoogste prijs">${r.laag ? `${W.euro(r.laag)} en ${W.euro(r.hoog)}` : 'eigen bedrag'}</td><td data-kop="Bedrag per keer"><b>${W.euro(r.bedrag)}</b></td><td data-kop="Jaren">${r.jaren.length ? W.lijst(r.jaren.map(String)) : `na ${u.laatste}`}<small>${staat(r)}</small></td><td data-kop="Bron">${p ? [...new Set(p.bronnen.map(b => b.naam.split(',')[0]))].join(', ') : 'opgave VvE'}</td></tr>`; });
  const gebruikt = new Set(u.plan.regels.map(r => r.naam)), bron = T.regels.filter(r => gebruikt.has(r.naam)).flatMap(r => r.bronnen.map((b, i) => `<tr>${i ? '<td class="zelfde"></td>' : `<th scope="row">${esc(r.naam)}</th>`}<td data-kop="Bron">${esc(b.naam)}</td><td data-kop="Datum" class="vast">${datumTekst(new Date(b.datum + 'T12:00'))}</td><td data-kop="Wat er staat">${esc(bedragTekst(b.tekst))}</td></tr>`));
  const leeg = u.plan.regels.filter(r => !r.jaren.length).map(r => esc(r.naam).toLowerCase());
  return [
    { nieuw: 1, klas: 'voorblad', html: `<div class="vb-kop"><p>Onderhoudsplan</p><h1>${vve}</h1><p class="vb-adres">${esc(s.adres || '')}</p></div>${foto ? `<img class="vb-foto" src="${foto}" alt="Het pand in 3D met een rolmaat">` : `<div class="vb-foto vb-maten">${dl(['plat', 'schuin', 'gevel', 'goot'].filter(k => +m[k]).map(k => [NAMEN[k], `${W.maat(m[k])} ${EEN[k]}`, 1]))}</div>`}<div class="vb-voet"><p class="vb-jaren">${u.eerste} tot en met ${u.laatste}</p><p>${datumTekst(nu)}</p><p>Opgesteld door het bestuur van de VvE met de rekenhulp van ${naam}.</p></div>` },
    { nieuw: 1, html: `<h2>Samenvatting</h2><p class="kern">De VvE heeft <b>${W.euro(u.inleg)}</b> per jaar nodig. Dat is ${W.perAppartement(u)}.</p>` },
    { html: dl([['Alle kosten in dertig jaar', W.euro(u.plan.totaal)], ['Kosten gelijk verdeeld per jaar', W.euro(u.gelijk)], ['Bij de laagste en hoogste prijzen', `${W.euro(u.laag.perJaarGelijk)} en ${W.euro(u.hoog.perJaarGelijk)} per jaar`], ['Nu in het reservefonds', W.euro(u.saldo) + (u.saldoLeeg ? '<small>niet ingevuld, gerekend met een leeg reservefonds</small>' : '')], ['Grootste tekort bij gelijke verdeling', u.tekortJaar ? `${W.euro(u.tekort)} in ${u.tekortJaar}` : 'geen'], ['Inleg zonder tekort', `${W.euro(u.zonder)} per jaar`], ['Alleen tien jaar vooruit gekeken', `${W.euro(u.tien.perJaarGelijk)} per jaar`]]) },
    { html: `<h3>Dertig jaar in één blik</h3>${W.tijdlijn(u)}${u.keuze === 'gelijk' && u.tekortJaar ? W.tekortTekst(u) : ''}` },
    { html: `<h3>Twee routes</h3>${W.route(u)}${W.nuTekst(u)}` },
    { nieuw: 1, html: `<h2>Het gebouw</h2><p>${gemeten.length ? `De maten komen uit een landelijke meting vanuit de lucht${gemeten[0].meetjaar ? ` van ${[...new Set(gemeten.map(p => p.meetjaar))].join(' en ')}` : ''}.${marge ? marge > MAXMARGE ? ` Het model wijkt gemiddeld ${W.maat(marge, 1)} meter af van de gemeten punten. Dat is veel. Meet het dak en de gevel daarom na voordat de vergadering dit plan vaststelt.` : ` Bij dit pand wijkt het model gemiddeld ${W.maat(marge * 100)} centimeter af van de gemeten punten.` : ''}` : 'De VvE heeft de maten zelf ingevuld.'}</p>` + dl(Object.keys(NAMEN).filter(k => +m[k]).map(k => [NAMEN[k], `${k === 'bouwjaar' ? m[k] : W.maat(m[k], k === 'goothoogte' && m[k] % 1 ? 1 : 0)}${EEN[k] ? ' ' + EEN[k] : ''}${gemeten.length && s.aangepast?.includes(k) ? '<small>aangepast door de VvE</small>' : ''}`]).concat([['Ramen en deuren in de gevel', `${W.maat(u.openingen * 100)} procent`], ...(u.hoeveel.regenpijp ? [['Regenpijpen', String(s.goot?.regenpijpen ?? 2)]] : [])])) },
    { html: '<h2>De werkzaamheden</h2><p>Het bedrag is het gemiddelde van de laagste en de hoogste prijs die wij vonden, keer de hoeveelheid. Staat er geschat, dan volgt het jaar uit de staat van nu. Kijk daar elk jaar naar.</p>' },
    { tabel: ['kaartjes smal', '<tr><th scope="col">Onderdeel</th><th scope="col">Hoeveelheid</th><th scope="col">Laagste en hoogste prijs</th><th scope="col">Bedrag per keer</th><th scope="col">Jaren</th><th scope="col">Bron</th></tr>', rijen] },
    ...(leeg.length ? [{ html: `<p>${leeg[0][0].toUpperCase() + W.lijst(leeg).slice(1)}: de volgende beurt valt na ${u.laatste}. Die kosten zitten dus niet in dit plan.</p>` }] : []),
    { nieuw: 1, html: `<h2>Overzicht per jaar</h2>${W.perJaarTabel(u)}` },
    { nieuw: 1, html: `<h2>Verdeling per appartement</h2>${!u.breuk && u.app > 12 ? `<p>Alle ${u.app} appartementen betalen evenveel.${new Set(u.bedragen).size > 1 ? ' Het verschil van een cent komt door het afronden.' : ''}</p>` : ''}` },
    { tabel: W.verdeelTabel(u) },
    { html: `<h2>Nog uit te zoeken</h2>${u.open.length ? `<p>Voor deze onderdelen heeft de VvE nog geen bedrag. Vraag een vakman om een prijs.</p>${W.openLijst(u)}` : '<p>Alle gekozen onderdelen hebben een bedrag.</p>'}` },
    { html: `<h3>Wat niet in dit plan zit</h3><ul>${niet.map(x => `<li>${x}</li>`).join('')}</ul><p>Dit plan komt uit een rekenhulp. Er is niemand langs geweest. Vraag een bouwkundige bij scheuren, verzakking, lekkage of asbest.</p>` },
    { html: `<h2>Besluit voor de vergadering</h2><p>Deze tekst kan de vergadering van eigenaars overnemen in de notulen. Het plan telt pas als de vergadering het vaststelt.</p>${W.besluit(s, u, nu)}` },
    { nieuw: 1, html: `<h2>Rekenwijze</h2><ul><li>Bedragen zijn inclusief btw en in prijzen van december 2026, zonder prijsstijging. Laat de bijdrage elk jaar meestijgen.</li><li>Is de laatste beurt bekend, dan telt daar de levensduur bij op. Anders: goed is nog 75 procent van de levensduur, redelijk nog 40 procent en slecht betekent het eerste jaar.</li><li>Regenpijpen gaan net zo lang mee als de goot. Dat is een eigen aanname.</li><li>De steiger hoort bij het voegwerk.</li></ul>` },
    { html: '<h2>Bronnen van de prijzen</h2>' },
    { tabel: ['kaartjes smal bronnen', '<tr><th scope="col">Onderdeel</th><th scope="col">Bron</th><th scope="col">Datum</th><th scope="col">Wat er staat</th></tr>', bron] },
    { html: `<p class="klein">${W.BRONNEN}</p>` },
  ];
}

function verdeelOverBladen(bl) {
  document.body.classList.add('meet'); doel.classList.add('meten'); doel.innerHTML = ''; const px = doel.getBoundingClientRect().width / 182, max = 247 * px; let blad, vak;
  const nieuw = klas => { blad = document.createElement('section'); blad.className = 'blad ' + (klas || ''); blad.innerHTML = `<div class="blad-in"></div><footer><span>${esc(naamVve(s))}</span>${fase === 'proef' ? '<b>Proefversie</b>' : ''}<span class="nr"></span></footer>`; vak = blad.firstElementChild; doel.append(blad); };
  const past = () => vak.getBoundingClientRect().height <= max;
  for (const b of bl) { if (b.nieuw || !blad) nieuw(b.klas);
    if (b.html) { const d = document.createElement('div'); d.className = 'stuk'; d.innerHTML = b.html; vak.append(d); if (!past() && vak.children.length > 1) { nieuw(); vak.append(d); } continue; }
    const [klas, kop, rijen] = b.tabel, begin = () => { const t = document.createElement('table'); t.className = klas; t.innerHTML = `<thead>${kop}</thead><tbody></tbody>`; vak.append(t); return t; }; let t = begin();
    for (const r of rijen) { t.tBodies[0].insertAdjacentHTML('beforeend', r); if (!past()) { const tr = t.tBodies[0].lastElementChild; tr.remove(); if (!t.tBodies[0].children.length) t.remove(); const kopje = !t.isConnected && vak.lastElementChild; nieuw(); if (kopje?.querySelector?.('h2')) vak.append(kopje); t = begin(); t.tBodies[0].append(tr); } } }
  const n = doel.children.length; [...doel.children].forEach((x, i) => { x.querySelector('.nr').textContent = `Blad ${i + 1} van ${n}`; }); doel.classList.remove('meten'); document.body.classList.remove('meet'); doel.dataset.bladen = n;
}
async function maakFoto() {
  const m = samenInBeeld(s.panden || []); if (!m.vlakken.length) return '';
  const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:-3000px;top:0;width:900px;height:760px'; document.body.append(d);
  try { const { start } = await import('./gebouw3d.mjs'), b = await start(d, { stil: true }); if (!b) return ''; b.toon(m); const f = b.foto(1500, 1270); b.stop(); return f; } catch { return ''; } finally { d.remove(); }
}
async function maak() { document.title = `Onderhoudsplan | ${naam}`; verdeelOverBladen(blokken(opstellen(s, T, nu))); }

const mag = s?.maten?.appartementen && (fase === 'proef' || s.besteld);
if (!mag) { $('#plan-leeg').hidden = false; document.body.dataset.klaar = 'leeg'; }
else {
  $('#plan-balk').hidden = false; const v = $('#vve'), a = $('#plan-adres'); v.value = naamVve(s); a.value = s.adres || ''; let k;
  const wijzig = () => { clearTimeout(k); k = setTimeout(() => { s.vve = v.value; s.adres = a.value; schrijf(s); maak(); }, 350); }; v.addEventListener('input', wijzig); a.addEventListener('input', wijzig);
  await document.fonts.ready; await document.fonts.load('850 40px Archivo').catch(() => 0); await maak(); foto = await maakFoto(); await maak(); document.body.dataset.klaar = 'ja';
  $('#bewaar').addEventListener('click', () => { document.title = `onderhoudsplan-${opstellen(s, T, nu).eerste}`; print(); });
  $('#excel').addEventListener('click', async () => { const m = $('#plan-melding'); m.textContent = 'De Excel wordt gemaakt.'; try { const { bewaarExcel } = await import('./excel.mjs'); await bewaarExcel(s, nu); m.textContent = 'De Excel staat bij uw downloads.'; tel('plan-excel', { fase }); } catch { m.textContent = 'De Excel laden lukt nu niet. Controleer uw verbinding en probeer het opnieuw.'; } });
}
