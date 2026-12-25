// VvE Kenner, meting van een gebouw op adres. Werkt in de browser en in node 18+. Geen sleutel nodig, alle drie de diensten staan aanroepen vanaf elke site toe.
// Bronnen: PDOK Locatieserver (adres), Basisregistratie Adressen en Gebouwen via PDOK (pand), 3D BAG van tudelft3d en 3DGI (CC BY 4.0, vermelding met link verplicht).
const PDOK = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1';
const BAG = 'https://service.pdok.nl/kadaster/bag/wfs/v2_0';
const DRIED = 'https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.';
export const MAXMARGE = 1;   // meter
export class Meetfout extends Error { constructor(code, tekst) { super(tekst); this.code = code; } }

async function haal(url, ms = 12000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal });
    if (r.status === 404) throw new Meetfout('geen-model', 'niet gevonden');
    if (!r.ok) throw new Meetfout('dienst', 'status ' + r.status); return await r.json();
  } catch (e) { if (e instanceof Meetfout) throw e; throw new Meetfout('dienst', e.name === 'AbortError' ? 'duurde te lang' : 'geen verbinding'); } finally { clearTimeout(t); }
}
// Adres intypen. Roep pas aan vanaf 4 tekens en met 250 ms rust tussen de toetsen.
export const suggesties = async q => (await haal(`${PDOK}/suggest?q=${encodeURIComponent(q)}&fq=type:adres&rows=6`)).response.docs.map(d => ({ id: d.id, naam: d.weergavenaam }));
export const adres = async id => { const d = (await haal(`${PDOK}/lookup?id=${encodeURIComponent(id)}`)).response.docs[0]; if (!d) throw new Meetfout('geen-adres', 'adres onbekend');
  return { naam: d.weergavenaam, vbo: d.adresseerbaarobject_id, plaats: d.woonplaatsnaam }; };
const filter = (v, w) => `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0"><fes:PropertyIsEqualTo><fes:ValueReference>${v}</fes:ValueReference><fes:Literal>${w}</fes:Literal></fes:PropertyIsEqualTo></fes:Filter>`;
const wfs = (laag, v, w) => haal(`${BAG}?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:${laag}&outputFormat=application/json&srsName=EPSG:28992&count=5&filter=${encodeURIComponent(filter(v, w))}`);
export async function pandVan(vbo) {
  if (!/^\d{16}$/.test(vbo || '')) throw new Meetfout('geen-adres', 'adres zonder gebouw');
  const f = (await wfs('verblijfsobject', 'identificatie', vbo)).features; if (!f.length) throw new Meetfout('geen-pand', 'geen gebouw bij dit adres');
  const p = f[0].properties, g = (await wfs('pand', 'identificatie', p.pandidentificatie)).features[0]?.properties || {};
  return { pand: p.pandidentificatie, meerPanden: new Set(f.map(a => a.properties.pandidentificatie)).size > 1, doel: p.gebruiksdoel, bouwjaar: p.bouwjaar, adressen: g.aantal_verblijfsobjecten || 1 };
}
function vlak(ring) { let x = 0, y = 0, z = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
  const L = Math.hypot(x, y, z) || 1; return { opp: L / 2, n: [x / L, y / L, z / L] }; }
// Goot: de onderranden van alle schuine dakvlakken. Hoogte: de middelste goothoogte, gewogen naar lengte.
export function gootVan(vlakken, maaiveld) { let lengte = 0; const h = [];
  for (const w of vlakken) { if (w.soort !== 'RoofSurface' || !(w.helling > 10)) continue; const r = w.ringen[0], laag = Math.min(...r.map(p => p[2]));
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (a[2] < laag + .35 && b[2] < laag + .35) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > .8) { lengte += d; h.push([laag - maaiveld, d]); } } } }
  h.sort((a, b) => a[0] - b[0]); let c = 0, hoogte = null; for (const [x, d] of h) { c += d; if (c >= lengte / 2) { hoogte = x; break; } } return { lengte, hoogte }; }
export async function gebouw(pand) {
  const d = await haal(DRIED + pand, 20000), s = d.metadata.transform, f = d.feature, punten = f.vertices.map(p => p.map((c, i) => c * s.scale[i] + s.translate[i]));
  const co = Object.values(f.CityObjects), a = co.find(o => o.attributes)?.attributes || {}, vlakken = [];
  for (const o of co) for (const g of o.geometry || []) { if (String(g.lod) !== '2.2') continue;
    g.boundaries.forEach((schil, i) => schil.forEach((zijde, j) => { const sem = g.semantics.surfaces[g.semantics.values[i][j]] || {}, ringen = zijde.map(r => r.map(k => punten[k])), b = vlak(ringen[0]);
      let opp = b.opp; for (const r of ringen.slice(1)) opp -= vlak(r).opp;
      vlakken.push({ soort: sem.type, buiten: sem.on_footprint_edge !== false, opp, helling: sem.b3_hellingshoek, richting: sem.b3_azimut, ringen }); })); }
  if (!vlakken.length) throw new Meetfout('geen-model', 'geen 3D-model');
  const dak = vlakken.filter(w => w.soort === 'RoofSurface'), som = l => l.reduce((t, w) => t + w.opp, 0), g = gootVan(vlakken, a.b3_h_maaiveld);
  const totaal = som(dak), plat = som(dak.filter(w => !(w.helling > 10))), grond = a.b3_opp_grond;
  // Klopt de meting? Het dak hoort bij de grond te passen, de bron mag het model niet zelf afkeuren en het model mag hooguit een meter afwijken van de gemeten punten.
  const verhouding = totaal / grond, betrouwbaar = a.b3_kwaliteitsindicator !== false && verhouding > .7 && verhouding < 2.6 && a.b3_opp_buitenmuur > 10 && !(a.b3_rmse_lod22 > MAXMARGE);
  return { dak: totaal, plat, schuin: totaal - plat, gevel: a.b3_opp_buitenmuur, gedeeld: a.b3_opp_scheidingsmuur, grond, hoogte: a.b3_h_dak_max - a.b3_h_maaiveld, goot: g.lengte, goothoogte: g.hoogte,
    marge: a.b3_rmse_lod22, meetjaar: a.b3_pw_datum, betrouwbaar, vlakken };
}
// Alles achter elkaar. Bij code geen-pand, geen-model of dienst: laat de bezoeker de maten zelf invullen en ga gewoon door.
export async function meet(id) { const a = await adres(id), p = await pandVan(a.vbo); try { return { ...a, ...p, ...(await gebouw(p.pand)) }; } catch (e) { e.deels = { ...a, ...p }; throw e; } }
// Voor het voorbeeld op de site: maten zonder adres en zonder landelijke coördinaten.
export function anoniem(m) { const p = m.vlakken.flatMap(v => v.ringen.flat()), mx = i => (Math.min(...p.map(q => q[i])) + Math.max(...p.map(q => q[i]))) / 2, x = mx(0), y = mx(1), z = Math.min(...p.map(q => q[2])); const r = c => Math.round(c * 100) / 100;
  const { vlakken, naam, vbo, pand, plaats, ...rest } = m; return { ...rest, vlakken: vlakken.map(v => ({ ...v, opp: r(v.opp), ringen: v.ringen.map(g => g.map(q => [r(q[0] - x), r(q[1] - y), r(q[2] - z)])) })) }; }
