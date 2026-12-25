// De rekenhulp: van adres naar bedrag, scherm voor scherm.
import { meet } from './meting.mjs';
import { lees, schrijf, wis, tel, getal, toonGetal, samenInBeeld } from './opslag.mjs';
import { maakAdresveld } from './adresveld.mjs';
import { opstellen, EXTRA, MINDAK, MINGOOT } from './plan.mjs';
import { eerstePlanjaar } from './rekenkern.mjs';
import * as W from './weergave.mjs';
import T from './prijzen.mjs';
import { fase, prijs } from './instellingen.mjs';
import { icoon } from './iconen.mjs';

const $ = (q, el = document) => el.querySelector(q), esc = W.esc;
const thuis = $('#thuis'), hulp = $('#hulp'), nu = new Date(), dit = nu.getFullYear(), eerste = eerstePlanjaar(nu);
const vraag = $('.hulp-vraag', hulp), breed = $('.hulp-breed', hulp), toneel = $('.toneel', hulp), lint = $('.voortgang .lint', hulp), telt = $('.voortgang-tekst', hulp);
let s = null, stap = null, beeld = null, beeldBezig = null, voegToe = false, veldnr = 0;
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

const leeg = () => ({ v: 1, panden: [], maten: { plat: null, schuin: null, gevel: null, goot: null, goothoogte: null, appartementen: null, bouwjaar: null }, adres: '', aangepast: [], melding: '' });
const bewaar = () => schrijf(s);

/* ---------- beeld ---------- */
const TONEELTEKST = [['plat', 'plat dak', 'm²'], ['schuin', 'schuin dak', 'm²'], ['gevel', 'gevel', 'm²'], ['goot', 'dakgoot', 'm']];
function toonMaten() { const r = TONEELTEKST.filter(([k]) => s.maten[k] != null && s.maten[k] !== ''); toneel.innerHTML = r.length ? `<dl class="toneel-maten">${r.map(([k, n, e]) => `<div><dt>${n}</dt><dd>${W.maat(s.maten[k])} ${e}</dd></div>`).join('')}</dl>` : `<div class="toneel-maten leeg">${icoon('huis')}<p>Uw eigen maten verschijnen hier.</p></div>`; }
async function toonPand() {
  const m = samenInBeeld(s.panden || []); hulp.classList.toggle('zonder-model', !m.vlakken.length);
  if (!m.vlakken.length) { beeld?.stop(); beeld = null; toonMaten(); return; }
  if (!beeld) { beeldBezig ||= import('./gebouw3d.mjs').then(async g => { await document.fonts.load('800 25px Archivo').catch(() => 0); return g.start(toneel); }).catch(() => null); const b = await beeldBezig; beeldBezig = null; beeld = b; }
  if (!beeld) { hulp.classList.add('zonder-model'); toonMaten(); return; }
  try { beeld.toon(m); licht(); } catch { beeld.stop(); beeld = null; toonMaten(); }
}
function licht() { beeld?.licht(stap?.licht || ''); }

/* ---------- stappen ---------- */
const jaarStap = (id, kop, nr, licht) => ({ id: id + '-jaar', nr, licht, kop: 'In welk jaar is dit voor het laatst gedaan?', boven: kop, maak: () => jaarVraag(id), lees: () => jaarLees(id) });
const SOORT = {
  platdak: { bitumen: ['Bitumen', 'zwarte banen'], epdm: ['EPDM', 'één glad rubberen vel'], onbekend: ['Weet ik niet', 'wij rekenen met bitumen'] },
  schuindak: { beton: ['Beton', 'mat en iets grover'], keramisch: ['Keramisch', 'gebakken klei'], onbekend: ['Weet ik niet', 'wij rekenen met beton'] },
  goot: { zink: ['Zink', 'grijs metaal'], kunststof: ['Kunststof', 'vaak wit, grijs of bruin'] },
};
const keuze = (naam, w, kopje, uitleg, aan, extra = '') => `<label class="keuze"><input type="radio" name="${naam}" value="${w}"${aan ? ' checked' : ''}><span class="keuze-vlak">${extra}<span><b>${kopje}</b>${uitleg ? `<small>${uitleg}</small>` : ''}</span></span></label>`;
const soortVraag = id => `<fieldset class="keuzes"><legend class="weg">Kies wat past</legend>${Object.entries(SOORT[id]).map(([k, [a, b]]) => keuze('soort', k, a, b, s[id]?.soort === k)).join('')}</fieldset>`;
const gekozen = n => $(`input[name="${n}"]:checked`, vraag)?.value;
const veld = (naam, label, waarde, o = {}) => { const id = `veld${++veldnr}`; return `<div class="veld${o.klas ? ' ' + o.klas : ''}"><label for="${id}">${label}</label><div class="veld-in">${o.voor ? `<span>${o.voor}</span>` : ''}<input id="${id}" name="${naam}" type="text" inputmode="${o.heel ? 'numeric' : 'decimal'}" autocomplete="off" value="${esc(waarde ?? '')}"${o.hulp ? ` aria-describedby="${id}h"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}>${o.na ? `<span>${o.na}</span>` : ''}</div>${o.hulp ? `<small id="${id}h">${o.hulp}</small>` : ''}</div>`; };

function stappen() {
  const m = s.maten, l = [{ id: 'controle', kop: s.panden.length ? 'Klopt dit pand?' : 'Vul de maten van het pand in', maak: controle, lees: () => controleLees() }]; let nr = 0; const S = (o, telmee = true) => { if (telmee) nr++; l.push({ ...o, nr }); };
  if (+m.plat >= MINDAK) { S({ id: 'platdak', kop: 'Wat ligt er op het platte dak?', licht: 'plat', maak: () => soortVraag('platdak'), lees: () => soortLees('platdak') }); S(jaarStap('platdak', 'Plat dak vernieuwen', nr, 'plat'), false); }
  if (+m.schuin >= MINDAK) { S({ id: 'schuindak', kop: 'Welke dakpannen liggen er?', licht: 'schuin', maak: () => soortVraag('schuindak'), lees: () => soortLees('schuindak') }); S(jaarStap('schuindak', 'Dakpannen vernieuwen', nr, 'schuin'), false); }
  if (+m.goot >= MINGOOT) { S({ id: 'goot', kop: 'Waar is de dakgoot van?', licht: 'goot', maak: () => soortVraag('goot') + teller('regenpijpen', 'Hoeveel regenpijpen zijn er?', s.goot?.regenpijpen ?? 2, 0, 12), lees: gootLees }); S(jaarStap('goot', 'Dakgoot vervangen', nr, 'goot'), false); }
  S({ id: 'gevel', kop: 'Is de gevel van baksteen met voegen?', licht: 'gevel', maak: gevel, lees: gevelLees });
  if (s.gevel?.baksteen !== false) S(jaarStap('voegwerk', 'Voegwerk van de gevel', nr, 'gevel'), false);
  S({ id: 'schilderwerk', kop: 'Schildert de VvE de houten kozijnen en deuren buiten?', licht: 'gevel', maak: schilder, lees: schilderLees });
  if (s.schilderwerk?.samen !== false) S(jaarStap('schilderwerk', 'Buitenschilderwerk', nr, 'gevel'), false);
  S({ id: 'extra', kop: 'Wat is er nog meer van de VvE samen?', maak: extra, lees: extraLees });
  S({ id: 'geld', kop: 'Hoe staat de VvE ervoor?', maak: geld, lees: geldLees });
  S({ id: 'verdeling', kop: 'Hoe verdeelt u de kosten?', maak: verdeling, lees: verdelingLees });
  l.push({ id: 'uitkomst', maak: () => '', lees: () => '' }); l.aantal = nr; return l;
}

/* controle */
const MELDING = {
  'geen-pand': 'Bij dit adres staat geen gebouw in de landelijke registratie. Vul de maten zelf in.',
  'geen-model': 'Dit pand is nog niet in 3D gemeten, meestal omdat het nieuw is. Vul de maten zelf in.',
  dienst: 'De landelijke dienst geeft nu geen antwoord. Probeer het opnieuw of vul de maten zelf in.',
  twijfel: 'Deze meting past niet goed bij het pand. Loop de maten na.', dubbel: 'Dit pand staat er al bij.', vier: 'U kunt hooguit vier panden samenvoegen.',
};
function controle() {
  const m = s.maten, gemeten = s.panden.some(p => p.gemeten), v = (k, l, e, o) => veld(k, l, toonGetal(m[k], k === 'goothoogte' ? 1 : 0), { na: e, ...o });
  const melding = MELDING[s.melding], een = gemeten && s.panden.length === 1 && s.panden[0].adressen === 1;
  return `${s.adres ? `<p class="hulp-adres">${esc(s.adres)}${s.panden.length > 1 ? ` <span>en ${s.panden.length - 1} ander${s.panden.length > 2 ? 'e panden' : ' pand'}</span>` : ''}</p>` : ''}
  ${melding ? `<div class="melding"><p>${melding}</p>${s.melding === 'dienst' && s.start?.id ? '<button type="button" class="knop licht" data-doe="opnieuw">Probeer opnieuw</button>' : ''}</div>` : ''}
  <p>${gemeten ? (s.melding === 'twijfel' ? 'Pas aan wat niet klopt. Meet de gevel per kant: breedte maal hoogte.' : 'Dit is gemeten. Klopt een getal niet, pas het dan aan.') : 'Vul in wat u weet. Meet de gevel per kant: breedte maal hoogte. Wat er niet is, laat u leeg.'}</p>
  <div class="velden">${v('plat', 'Plat dak', 'm²')}${v('schuin', 'Schuin dak', 'm²')}${v('gevel', 'Gevel', 'm²', { hulp: gemeten ? 'Alleen buitenmuren, inclusief ramen' : 'Alle buitenmuren samen, inclusief ramen' })}${v('goot', 'Dakgoot', 'm')}${v('goothoogte', 'Hoogte tot de goot', 'm')}${v('bouwjaar', 'Bouwjaar', '', { heel: true, max: 4, na: '' })}${v('appartementen', 'Aantal appartementen', '', { heel: true, max: 3, klas: 'heel', na: '', hulp: een ? 'Bij dit pand hoort één adres. Is het gesplitst, vul dan het aantal appartementen in.' : '' })}</div>
  <p class="melding veel" data-veel${+m.appartementen > 12 ? '' : ' hidden'}>Boven de twaalf appartementen is er vaak ook een lift of een gezamenlijke ketel. De berekening werkt, maar laat een bouwkundige het plan nalopen.</p>
  ${s.panden.length && s.panden.length < 4 ? `<div class="erbij"><button type="button" class="tekstknop" data-doe="erbij" aria-expanded="false">Nog een pand toevoegen</button><div class="erbij-veld" hidden></div></div>` : ''}`;
}
function controleLees(soepel) {
  const m = { ...s.maten }, fout = [];
  for (const k of ['plat', 'schuin', 'gevel', 'goot', 'goothoogte', 'bouwjaar', 'appartementen']) { const i = vraag.elements[k], n = getal(i.value); if (Number.isNaN(n)) { fout.push([i, 'Dit is geen getal. Vul alleen cijfers in.']); continue; }
    if (i.value !== toonGetal(s.maten[k], k === 'goothoogte' ? 1 : 0)) { m[k] = n; if (!s.aangepast.includes(k)) s.aangepast.push(k); } }
  if (!fout.length) { if (soepel) { /* tweede pand volgt nog */ } else if (!(m.appartementen >= 2)) fout.push([vraag.elements.appartementen, 'Vul het aantal appartementen in. Een VvE heeft er minstens twee.']); else if (m.appartementen > 200) fout.push([vraag.elements.appartementen, 'Deze rekenhulp gaat tot 200 appartementen.']);
    if (m.bouwjaar && (m.bouwjaar < 1000 || m.bouwjaar > dit)) fout.push([vraag.elements.bouwjaar, 'Vul een jaar in dat al geweest is.']);
    if (!m.gevel && !(m.plat >= MINDAK) && !(m.schuin >= MINDAK)) fout.push([vraag.elements.gevel, 'Vul minstens het dak of de gevel in.']);
    if (m.goot >= MINGOOT && !m.goothoogte) fout.push([vraag.elements.goothoogte, 'Vul de hoogte tot de goot in. Een verdieping is ongeveer 3 meter.']); }
  if (fout.length) return fout[0]; if (m.appartementen) m.appartementen = Math.round(m.appartementen); s.maten = m; s.melding = ''; return null;
}
/* onderdelen */
const soortLees = id => { const v = gekozen('soort'); if (!v) return [$('input[name=soort]', vraag), 'Kies wat het beste past.']; s[id] = { ...s[id], soort: v }; };
const teller = (naam, label, w, min, max) => `<div class="teller"><label for="t-${naam}">${label}</label><div><button type="button" data-min="${naam}" aria-label="Eentje minder">${icoon('min')}</button><input id="t-${naam}" name="${naam}" inputmode="numeric" maxlength="2" value="${w}" data-laag="${min}" data-hoog="${max}"><button type="button" data-plus="${naam}" aria-label="Eentje meer">${icoon('plus')}</button></div></div>`;
const gootLees = () => { const f = soortLees('goot'); if (f) return f; const i = vraag.elements.regenpijpen, n = getal(i.value); if (n == null || Number.isNaN(n) || n > 12) return [i, 'Vul een aantal van 0 tot en met 12 in.']; s.goot.regenpijpen = Math.round(n); };
const STAATUITLEG = [['goed', 'Goed', 'geen schade te zien, geen lekkage'], ['redelijk', 'Redelijk', 'hier en daar slijtage, nog dicht'], ['slecht', 'Slecht', 'lekt, laat los of is al eens gerepareerd']];
function jaarVraag(id) {
  const a = s[id] || {}, by = s.maten.bouwjaar;
  return `<div class="jaarrij">${veld('jaar', 'Jaar', a.laatst || '', { heel: true, max: 4 })}<span class="of">of</span><div class="jaarknoppen">${by ? `<button type="button" class="schakel" data-doe="nooit" aria-pressed="${!!a.nooit}">Nog nooit</button>` : ''}<button type="button" class="schakel" data-doe="weetniet" aria-pressed="${!!a.staat}">Weet ik niet</button></div></div>
  <p class="nooit-uitleg"${a.nooit ? '' : ' hidden'}>Dan rekenen wij vanaf het bouwjaar ${by || ''}.</p>
  <fieldset class="keuzes staat"${a.staat ? '' : ' hidden'}><legend>Hoe ziet het er nu uit?</legend>${STAATUITLEG.map(([k, x, y]) => keuze('staat', k, x, y, a.staat === k)).join('')}</fieldset>`;
}
function jaarLees(id) {
  const i = vraag.elements.jaar, { laatst, nooit, staat, ...rest } = s[id] || {}, druk = n => $(`[data-doe=${n}]`, vraag)?.getAttribute('aria-pressed') === 'true';
  if (druk('nooit')) { s[id] = { ...rest, nooit: true }; return; }
  if (druk('weetniet')) { const v = gekozen('staat'); if (!v) return [$('input[name=staat]', vraag), 'Kies goed, redelijk of slecht.']; s[id] = { ...rest, staat: v }; return; }
  const n = getal(i.value); if (n == null) return [i, 'Vul een jaar in of kies Weet ik niet.']; if (!(n >= 1850 && n <= dit && n % 1 === 0)) return [i, `Vul een jaar in van 1850 tot en met ${dit}.`]; s[id] = { ...rest, laatst: n };
}
const raamtekening = n => { let r = ''; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const b = 5 + n * 14, h = 6 + n * 18; r += `<rect x="${(10 + x * 16 - b / 2).toFixed(1)}" y="${(11 + y * 17 - h / 2).toFixed(1)}" width="${b.toFixed(1)}" height="${h.toFixed(1)}"/>`; } return `<svg class="geveltje" viewBox="0 0 52 58" aria-hidden="true"><path d="M1 1h50v56H1z"/>${r}</svg>`; };
const gevel = () => `<fieldset class="keuzes twee"><legend class="weg">Baksteen met voegen</legend>${keuze('baksteen', 'ja', 'Ja', '', s.gevel ? s.gevel.baksteen !== false : false)}${keuze('baksteen', 'nee', 'Nee', 'stuc, hout of platen', s.gevel?.baksteen === false)}</fieldset>
  <fieldset class="keuzes drie"><legend>Hoeveel van de gevel is raam of deur?</legend>${[.15, .25, .35].map(n => keuze('openingen', n, `${n * 100} procent`, '', (s.gevel?.openingen ?? .25) === n, raamtekening(n))).join('')}</fieldset>`;
const gevelLees = () => { const b = gekozen('baksteen'); if (!b) return [$('input[name=baksteen]', vraag), 'Kies ja of nee.']; s.gevel = { baksteen: b === 'ja', openingen: +gekozen('openingen') }; };
const schilder = () => `<fieldset class="keuzes"><legend class="weg">Schilderwerk</legend>${keuze('samen', 'ja', 'Ja, samen', '', s.schilderwerk?.samen === true)}${keuze('samen', 'nee', 'Nee', 'kunststof of iedereen doet het zelf', s.schilderwerk?.samen === false)}</fieldset>`;
const schilderLees = () => { const b = gekozen('samen'); if (!b) return [$('input[name=samen]', vraag), 'Kies ja of nee.']; s.schilderwerk = { ...s.schilderwerk, samen: b === 'ja' }; };
function extra() {
  const rij = (id, naam) => { const e = (s.extra || []).find(x => x.id === id), aan = !!e?.aan;
    return `<div class="extra"><label class="vink"><input type="checkbox" name="x-${id}"${aan ? ' checked' : ''}>${icoon(id)}<span>${naam}</span></label><div class="velden drie"${aan ? '' : ' hidden'}>${veld(`b-${id}`, 'Bedrag', toonGetal(e?.bedrag, 0), { voor: '€' })}${veld(`j-${id}`, 'Eerste jaar', e?.jaar || eerste, { heel: true, max: 4 })}${veld(`e-${id}`, 'Elke hoeveel jaar', e?.elke || '', { heel: true, max: 2, hulp: 'Leeg is één keer' })}</div></div>`; };
  return `<p>Hier rekenen wij zelf geen bedrag voor, omdat de prijzen te ver uiteenlopen. Vraag een vakman om een prijs en vul die in. Zonder bedrag komt het in het plan onder Nog uit te zoeken.</p>
  <div class="extras">${EXTRA.map(([id, n]) => rij(id, n)).join('')}<div class="extra"><label class="vink"><input type="checkbox" name="x-reiniging"${s.reiniging?.aan ? ' checked' : ''}>${icoon('reiniging')}<span>Gevel reinigen</span></label><div class="velden drie"${s.reiniging?.aan ? '' : ' hidden'}>${veld('j-reiniging', 'In welk jaar', s.reiniging?.jaar || eerste, { heel: true, max: 4, hulp: 'Het bedrag rekenen wij uit' })}</div></div></div>`;
}
function extraLees() {
  const uit = [], el = vraag.elements;
  const jaar = i => { const n = getal(i.value); return n >= eerste && n <= eerste + 60 ? n : null; };
  for (const [id, naam] of EXTRA) { if (!el[`x-${id}`].checked) continue; const b = getal(el[`b-${id}`].value), e = getal(el[`e-${id}`].value), j = jaar(el[`j-${id}`]);
    if (Number.isNaN(b)) return [el[`b-${id}`], 'Dit is geen bedrag. Vul alleen cijfers in of laat het leeg.']; if (!j) return [el[`j-${id}`], `Vul een jaar in vanaf ${eerste}.`]; if (Number.isNaN(e)) return [el[`e-${id}`], 'Vul een aantal jaren in of laat het leeg.'];
    uit.push({ id, naam, aan: true, bedrag: b || '', jaar: j, elke: e || '' }); }
  if (el['x-reiniging'].checked) { const j = jaar(el['j-reiniging']); if (!j) return [el['j-reiniging'], `Vul een jaar in vanaf ${eerste}.`]; s.reiniging = { aan: true, jaar: j }; } else s.reiniging = { aan: false };
  s.extra = uit;
}
const geld = () => `<p>Weet u iets niet, laat het dan leeg.</p><div class="velden een">${veld('saldo', 'Nu in het reservefonds', toonGetal(s.geld?.saldo, 2), { voor: '€' })}${veld('maand', 'Inleg van iedereen samen, per maand', toonGetal(s.geld?.maand, 2), { voor: '€' })}${veld('herbouw', 'Herbouwwaarde van het pand', toonGetal(s.geld?.herbouw, 0), { voor: '€', hulp: 'Staat op de polis van de opstalverzekering' })}</div>`;
function geldLees() { const g = {}; for (const k of ['saldo', 'maand', 'herbouw']) { const i = vraag.elements[k], n = getal(i.value); if (Number.isNaN(n)) return [i, 'Dit is geen bedrag. Vul alleen cijfers in of laat het leeg.']; g[k] = n ?? ''; } s.geld = g; }
const verdeling = () => { const b = s.verdeling?.soort === 'breuk', n = s.maten.appartementen;
  return `<fieldset class="keuzes"><legend class="weg">Verdeling</legend>${keuze('soort', 'gelijk', 'Iedereen evenveel', '', !b)}${keuze('soort', 'breuk', 'Volgens de breukdelen', 'die staan in de splitsingsakte', b)}</fieldset><div class="velden breuken"${b ? '' : ' hidden'}>${Array.from({ length: n }, (_, i) => veld(`d${i}`, `Appartement ${i + 1}`, toonGetal(s.verdeling?.delen?.[i], 3))).join('')}</div>`; };
function verdelingLees() { if (gekozen('soort') !== 'breuk') { s.verdeling = { ...s.verdeling, soort: 'gelijk' }; return; } const d = []; for (let i = 0; i < s.maten.appartementen; i++) { const v = vraag.elements[`d${i}`], n = getal(v.value); if (!n) return [v, 'Vul bij elk appartement een breukdeel in.']; d.push(n); } s.verdeling = { soort: 'breuk', delen: d }; }

/* ---------- uitkomst ---------- */
function uitkomst() {
  const u = opstellen(s, T, nu), breedTeVeel = u.app > 12;
  if (u.leeg) { vraag.innerHTML = `<h2 tabindex="-1">Er valt nog niets te berekenen</h2><p>Met deze antwoorden is er geen onderdeel dat de VvE samen betaalt.${u.open.length ? ' U koos wel onderdelen zonder bedrag. Vraag daar een prijs voor aan een vakman.' : ''}</p>${knoppen(false)}`; breed.innerHTML = W.openLijst(u); return; }
  vraag.innerHTML = `<p class="boven">Uitkomst${s.adres ? `<span> voor ${esc(s.adres.split(',')[0])}</span>` : ''}</p>
  <h2 tabindex="-1" class="uitkomst">Uw VvE heeft <strong>${W.euro(u.inleg)}</strong> per jaar nodig</h2>
  <p class="per-app">${W.perAppartement(u)}</p>
  <p>Afhankelijk van de prijs van de vakman ligt het tussen ${W.euro(u.laag.perJaarGelijk)} en ${W.euro(u.hoog.perJaarGelijk)} per jaar.</p>
  ${W.tekortTekst(u)}${W.nuTekst(u)}
  ${u.tekortJaar ? `<fieldset class="keuzes bedragkeuze"><legend>Met welk bedrag maken wij het plan?</legend>${keuze('bedrag', 'gelijk', `${W.euro(u.gelijk)} per jaar`, `kosten gelijk verdeeld, met een tekort in ${u.tekortJaar}`, u.keuze === 'gelijk')}${keuze('bedrag', 'zonder', `${W.euro(u.zonder)} per jaar`, 'nooit tekort in deze dertig jaar', u.keuze === 'zonder')}</fieldset>` : ''}
  ${W.route(u)}
  <div class="knoppenrij">${doeknoppen(breedTeVeel)}</div><p class="excel-melding" role="status"></p>
  <button type="button" class="tekstknop" data-doe="terug">Terug naar de vragen</button>`;
  breed.innerHTML = `<section><h3>Dertig jaar in één blik</h3>${W.tijdlijn(u)}</section>
  <section><h3>Waar het geld naartoe gaat</h3>${W.onderdelen(u, T)}<p class="klein">Kijkt u maar tien jaar vooruit, dan komt u uit op ${W.euro(u.tien.perJaarGelijk)} per jaar. Alle bedragen zijn inclusief btw en in prijzen van nu.${s.geld?.saldo ? '' : ' Wij rekenden met een leeg reservefonds.'}</p></section>
  ${u.open.length ? `<section><h3>Nog uit te zoeken</h3><p>Voor deze onderdelen is nog geen bedrag ingevuld. Ze zitten dus niet in het bedrag hierboven.</p>${W.openLijst(u)}</section>` : ''}
  ${breedTeVeel ? '<section><p class="melding">Boven de twaalf appartementen is er vaak ook een lift of een gezamenlijke ketel. De berekening werkt, maar laat een bouwkundige het plan nalopen.</p></section>' : ''}`;
  requestAnimationFrame(() => breed.querySelectorAll('.tijdlijn').forEach(e => e.classList.add('in')));
}
const doeknoppen = teVeel => fase === 'verkoop' && !s?.besteld ? (teVeel ? '' : `<a class="knop" href="/bestellen/">Bestel het volledige plan, € ${prijs}</a>`) : '<a class="knop" href="/plan/" data-doe="plan">Open het volledige plan</a><button type="button" class="knop licht" data-doe="excel">Download als Excel</button>';
const knoppen = (verder, tekst = 'Verder') => `<div class="hulp-knoppen"><button type="button" class="knop licht" data-doe="terug">${stap.id === 'controle' ? 'Ander adres' : 'Terug'}</button>${verder ? `<button class="knop">${tekst}</button>` : ''}</div>`;

/* ---------- tonen en lopen ---------- */
const groep = n => n <= 2 ? '2' : n <= 5 ? '3-5' : n <= 12 ? '6-12' : 'meer';
function toon(id, { geschiedenis = true, scroll = true } = {}) {
  const l = stappen(); let i = l.findIndex(x => x.id === id); if (i < 0) i = 0; stap = l[i]; s.stap = stap.id; bewaar();
  thuis.hidden = true; hulp.hidden = false; document.body.classList.add('in-hulp'); hulp.classList.toggle('klaar', stap.id === 'uitkomst'); hulp.dataset.stap = stap.id;
  if (geschiedenis && history.state?.stap !== stap.id) history.pushState({ stap: stap.id }, '');
  lint.style.transform = `translateX(${(stap.id === 'uitkomst' ? 0 : -100 + (i + .4) / (l.length - 1) * 100).toFixed(1)}%)`;
  telt.textContent = stap.id === 'uitkomst' ? 'Klaar' : stap.id === 'controle' ? (s.panden.length ? `Eerst het pand, daarna ${l.aantal} vragen` : 'Eerst de maten') : `Vraag ${stap.nr} van ${l.aantal}`;
  if (stap.id === 'uitkomst') uitkomst();
  else { breed.innerHTML = ''; vraag.innerHTML = `<div class="hulp-inhoud">${stap.boven ? `<p class="boven">${stap.boven}</p>` : ''}<h2 tabindex="-1">${stap.kop}</h2>${stap.maak()}<p class="fout" role="alert"></p></div>${knoppen(true, stap.id === 'controle' ? (s.panden.length ? 'Ja, dit klopt' : 'Verder') : l[i + 1].id === 'uitkomst' ? 'Toon de uitkomst' : 'Verder')}`; }
  licht(); if (scroll) { scrollTo(0, Math.max(0, hulp.getBoundingClientRect().top + scrollY)); $('h2', vraag)?.focus({ preventScroll: true }); }
}
function naarHuis(geschiedenis = true) { thuis.hidden = false; hulp.hidden = true; document.body.classList.remove('in-hulp'); if (geschiedenis) history.pushState({}, ''); scrollTo(0, 0); verderKnop(); }
function fout([el, tekst]) { const f = $('.fout', vraag); f.textContent = tekst; vraag.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid')); if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); const w = el.closest('.veld, .teller, .keuzes'); (w || el).after(f); } }
function verder() { const f = stap.lees(); if (f) return fout(f); if (stap.nr) tel('vraag', { nummer: stap.nr }); const l = stappen(), i = l.findIndex(x => x.id === stap.id), v = l[i + 1].id; if (stap.id === 'controle') toonPandAlsNodig(); toon(v); if (v === 'uitkomst') tel('uitkomst', { groep: groep(s.maten.appartementen) }); }
const toonPandAlsNodig = () => { if (!beeld) toonMaten(); };
function terug() { const l = stappen(), i = l.findIndex(x => x.id === stap.id); if (i <= 0) { s.start = null; naarHuis(); thuis.querySelector('input')?.focus(); return; } toon(l[i - 1].id); }

/* ---------- meten ---------- */
async function start(a, erbij = false) {
  const oud = s; if (!erbij) { s = leeg(); s.start = a; if (oud?.vve) s.vve = oud.vve; }
  stap = { id: 'laden' }; thuis.hidden = true; hulp.hidden = false; document.body.classList.add('in-hulp'); hulp.classList.remove('klaar'); breed.innerHTML = ''; hulp.dataset.stap = 'laden';
  if (a.zelf) { await toonPand(); toon('controle'); return; }
  s.start = a; telt.textContent = 'Uw pand'; vraag.innerHTML = `<div class="hulp-inhoud" role="status"><h2 tabindex="-1">Wij halen de maten op.</h2><p>${esc(a.naam)}</p><div class="meten"><span></span></div></div>`; if (!erbij) { toneel.innerHTML = ''; beeld?.stop(); beeld = null; } scrollTo(0, hulp.offsetTop); let uitslag = 'goed', r = null;
  try { r = await meet(a.id); if (!r.betrouwbaar) uitslag = 'twijfel'; } catch (e) { uitslag = e.code === 'geen-model' ? 'geen-model' : e.code === 'dienst' ? 'dienst' : 'geen-pand'; r = e.deels || null; }
  tel('meting', { uitkomst: uitslag }); const m = s.maten; if (!erbij) s.adres = a.naam;
  const plus = (k, n) => { if (Number.isFinite(n)) m[k] = Math.round(((m[k] || 0) + n) * 100) / 100; };
  if (r?.vlakken) {
    if (s.panden.some(p => p.id === r.pand)) s.melding = 'dubbel';
    else { const rond = c => Math.round(c * 100) / 100; s.melding = uitslag === 'twijfel' ? 'twijfel' : '';
      const nul = s.nul ||= [r.vlakken[0].ringen[0][0][0], r.vlakken[0].ringen[0][0][1]].map(Math.round);
      s.panden.push({ id: r.pand, naam: a.naam, gemeten: true, adressen: r.adressen, bouwjaar: r.bouwjaar, marge: r.marge, meetjaar: r.meetjaar, hoogte: r.hoogte, betrouwbaar: r.betrouwbaar, vlakken: r.vlakken.map(v => ({ soort: v.soort, buiten: v.buiten, helling: v.helling && Math.round(v.helling), ringen: v.ringen.map(g => g.map(p => [rond(p[0] - nul[0]), rond(p[1] - nul[1]), rond(p[2])])) })) });
      for (const k of ['plat', 'schuin', 'gevel', 'goot']) plus(k, r[k]); if (r.goothoogte) m.goothoogte = Math.max(m.goothoogte || 0, Math.round(r.goothoogte * 10) / 10);
      plus('appartementen', r.adressen); m.bouwjaar ||= r.bouwjaar; if (s.panden.some(p => p.betrouwbaar === false)) s.melding = 'twijfel'; }
  } else { s.melding = uitslag; if (r?.adressen && !erbij) { m.appartementen = r.adressen; m.bouwjaar = r.bouwjaar; } }
  await toonPand(); toon('controle', { geschiedenis: history.state?.stap !== 'controle' });
}

/* ---------- bediening ---------- */
vraag.addEventListener('stap', e => { e.preventDefault(); if (stap.id !== 'laden' && stap.id !== 'uitkomst') verder(); });
vraag.addEventListener('change', e => { const n = e.target.name;
  if (n?.startsWith('x-')) e.target.closest('.extra').querySelector('.velden').hidden = !e.target.checked;
  if (stap.id === 'verdeling' && n === 'soort') $('.breuken', vraag).hidden = gekozen('soort') !== 'breuk';
  if (n === 'bedrag') { s.keuze = gekozen('bedrag'); bewaar(); uitkomst(); $('input[name=bedrag]:checked', vraag).focus({ preventScroll: true }); }
  if (n === 'staat') $('.fout', vraag).textContent = ''; });
vraag.addEventListener('input', e => { if (e.target.name === 'jaar' && e.target.value) { vraag.querySelectorAll('.schakel').forEach(b => b.setAttribute('aria-pressed', 'false')); $('.staat', vraag).hidden = true; $('.nooit-uitleg', vraag).hidden = true; }
  if (e.target.name === 'appartementen') $('[data-veel]', vraag).hidden = !(getal(e.target.value) > 12); if (e.target.hasAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); $('.fout', vraag).textContent = ''; } });
hulp.addEventListener('click', async e => {
  const pm = e.target.closest('[data-min],[data-plus]'); if (pm) { const i = vraag.elements[pm.dataset.min || pm.dataset.plus]; i.value = Math.min(+i.dataset.hoog, Math.max(+i.dataset.laag, (getal(i.value) || 0) + (pm.dataset.plus ? 1 : -1))); return; }
  const d = e.target.closest('[data-doe]')?.dataset.doe; if (!d) return;
  if (d === 'terug') terug();
  if (d === 'nooit' || d === 'weetniet') { const b = e.target.closest('button'), aan = b.getAttribute('aria-pressed') !== 'true'; vraag.querySelectorAll('.schakel').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', aan); if (aan) vraag.elements.jaar.value = ''; $('.staat', vraag).hidden = !(aan && d === 'weetniet'); $('.nooit-uitleg', vraag).hidden = !(aan && d === 'nooit'); $('.fout', vraag).textContent = ''; if (aan && d === 'weetniet') $('.staat', vraag).scrollIntoView({ block: 'nearest', behavior: rustig ? 'auto' : 'smooth' }); }
  if (d === 'opnieuw') start(s.start, s.panden.length > 0);
  if (d === 'erbij') { const k = e.target.closest('button'), v = $('.erbij-veld', vraag); v.hidden = !v.hidden; k.setAttribute('aria-expanded', !v.hidden); if (!v.hidden) { v.innerHTML = ''; v.append(document.getElementById('erbij-sjabloon').content.cloneNode(true)); maakErbij(v); v.querySelector('input').focus(); } }
  if (d === 'wis') { wis(); s = null; beeld?.stop(); beeld = null; naarHuis(); }
  if (d === 'plan') tel('plan-open', { fase });
  if (d === 'excel') { const m = $('.excel-melding', hulp); m.textContent = 'De Excel wordt gemaakt.'; try { const { bewaarExcel } = await import('./excel.mjs'); await bewaarExcel(s, nu); m.textContent = 'De Excel staat bij uw downloads.'; tel('plan-excel', { fase }); } catch { m.textContent = 'De Excel laden lukt nu niet. Controleer uw verbinding en probeer het opnieuw.'; } }
});
// Een formulier in een formulier mag niet, daarom is dit een los blok met dezelfde werking.
function maakErbij(v) {
  const f = v.firstElementChild, zend = () => f.dispatchEvent(new Event('stap', { cancelable: true }));
  maakAdresveld(f, a => { const g = controleLees(true); if (g) return fout(g); start({ id: a.id, naam: a.naam }, true); });
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.defaultPrevented) { e.preventDefault(); zend(); } }); $('[data-voegtoe]', f).addEventListener('click', zend);
}

function verderKnop() { const o = lees(); document.querySelectorAll('.verder-gaan').forEach(b => { b.hidden = !(o?.maten?.appartementen && o.stap); }); }
export function begin(velden) {
  velden.forEach(f => { maakAdresveld(f, a => start({ id: a.id, naam: a.naam })); f.querySelector('[data-zelf]')?.addEventListener('click', () => start({ zelf: true })); f.querySelector('.verder-gaan')?.addEventListener('click', () => { s = lees(); toon(s.stap); toonPand(); }); });
  addEventListener('popstate', e => { if (e.state?.stap && (s ||= lees())?.maten) toon(e.state.stap, { geschiedenis: false }); else if (!hulp.hidden) naarHuis(false); });
  const o = lees(); verderKnop();
  if (o?.start?.nieuw) { const { nieuw, ...a } = o.start; schrijf({ ...o, start: a }); s = o; start(a); return; }
  if (history.state?.stap && o?.maten) { s = o; toon(s.stap || history.state.stap, { geschiedenis: false, scroll: false }); toonPand(); }
}
