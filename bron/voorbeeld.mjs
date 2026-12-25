// Rekent het voorbeeld uit tijdens het bouwen en stopt als het bedrag niet klopt met de opdracht.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { opstellen } from './js/plan.mjs'; import * as W from './js/weergave.mjs';
const lees = n => JSON.parse(fs.readFileSync(new URL(n, import.meta.url))), T = lees('./prijzen.json'), p = lees('./voorbeeld-pand.json'), s = lees('./voorbeeld-invoer.json');
for (const k of ['plat', 'schuin', 'gevel', 'goot', 'goothoogte']) s.maten[k] = p[k];
const nu = new Date(s.datum + 'T12:00'), u = opstellen(s, T, nu), r = Math.round;
assert.deepEqual([r(u.plan.totaal), r(u.gelijk), r(u.laag.perJaarGelijk), r(u.hoog.perJaarGelijk), r(u.tekort), u.tekortJaar, r(u.zonder), r(u.tien.perJaarGelijk), r(u.half)], [51217, 1707, 1184, 2230, 6209, 2041, 2121, 2004, 4500]);
assert.deepEqual(u.bedragen, [35.57, 35.57, 35.57, 35.56]);
const eis = (a, b, c) => `<td data-kop="Laag">${a}</td><td data-kop="Midden">${b}</td><td data-kop="Hoog">${c}</td>`, per = x => x.eenheid === 'appartement' ? 'per appartement' : `per ${x.eenheid === 'm' ? 'meter' : 'm²'}`;
const duur = x => /^\d/.test(x.levensduur) ? x.levensduur : x.levensduur[0].toUpperCase() + x.levensduur.slice(1), datum = d => d.split('-').reverse().map(Number).join('-');
const tabel = bron => `<table class="kaartjes prijzen"><thead><tr><th scope="col">Onderdeel</th><th scope="col">Laag</th><th scope="col">Midden</th><th scope="col">Hoog</th><th scope="col">Gaat mee</th>${bron ? '<th scope="col">Bronnen</th>' : ''}</tr></thead><tbody>${T.regels.map(x => `<tr><th scope="row">${x.naam}<small>${per(x)}</small></th>${eis(W.euro(x.laag), ((x.laag + x.hoog) / 2) % 1 ? W.cent((x.laag + x.hoog) / 2) : W.euro((x.laag + x.hoog) / 2), W.euro(x.hoog))}<td data-kop="Gaat mee">${duur(x)}${x.cyclus && /^\d/.test(x.levensduur) ? `<small>wij rekenen met ${x.cyclus} jaar</small>` : ''}</td>${bron ? `<td data-kop="Bronnen"><ul class="bronlijst">${x.bronnen.map(b => `<li><a href="${b.url}" rel="noopener nofollow">${b.naam}</a>, ${datum(b.datum)}: ${b.tekst.replace(/€(\d)/g, '€ $1')}</li>`).join('')}</ul></td>` : ''}</tr>`).join('')}</tbody></table>`;
const m = [['Plat dak', p.plat, 'm²', 0], ['Schuin dak', p.schuin, 'm²', 0], ['Gevel', p.gevel, 'm²', 0], ['Dakgoot', p.goot, 'm', 0], ['Hoogte', p.hoogte, 'm', 1], ['Bouwjaar', p.bouwjaar, '', 0]];
const pandtekst = h => h.replaceAll('uw pand', 'dit pand').replaceAll('komt u ', 'komt deze VvE ').replaceAll('spaart u ', 'spaart de VvE ');
process.stdout.write(JSON.stringify({
  prijstabel: tabel(false), 'prijstabel-bronnen': tabel(true), 'vb.tijdlijn': W.tijdlijn(u), 'vb.onderdelen': W.onderdelen(u, T), 'vb.perjaar': W.perJaarTabel(u), 'vb.verdeling': W.verdeling(u), 'vb.besluit': W.besluit(s, u, nu),
  'vb.route': pandtekst(W.route(u)), 'vb.tekorttekst': pandtekst(W.tekortTekst(u)), 'vb.uitkomst': `<p class="reus"><span>€</span><b data-optellen>${W.maat(u.bedragen[0], 2)}</b><small>per appartement per maand, samen ${W.euro(u.gelijk)} per jaar</small></p>`,
  'vb.maten': `<dl class="feiten">${m.map(([a, b, c, d]) => `<div><dt>${a}</dt><dd>${a === 'Bouwjaar' ? b : W.maat(b, d)}${c ? ' ' + c : ''}</dd></div>`).join('')}</dl>`,
  'vb.jaar': W.euro(u.gelijk), 'vb.maand': W.maat(u.bedragen[0], 2), 'vb.maandheel': W.cent(u.bedragen[0]), 'vb.laag': W.euro(u.laag.perJaarGelijk), 'vb.hoog': W.euro(u.hoog.perJaarGelijk), 'vb.tekort': W.euro(u.tekort), 'vb.tekortJaar': String(u.tekortJaar), 'vb.zonder': W.euro(u.zonder),
}));
