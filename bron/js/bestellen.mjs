// Bestellen op factuur. Wordt alleen gebouwd in fase verkoop. Pas na een duidelijk ja van de ontvanger gaat het plan open.
import { lees, schrijf, tel } from './opslag.mjs';
import { opstellen, naamVve } from './plan.mjs';
import { euro, esc, perAppartement } from './weergave.mjs';
import T from './prijzen.mjs';
import { formulier, mail, prijs, naam, fase } from './instellingen.mjs';
const $ = q => document.querySelector(q), s = lees(), heeft = !!s?.maten?.appartementen;

const f = $('#bestelformulier');
if (f && !heeft) $('#bestel-leeg').hidden = false;
if (f && heeft) {
  const u = opstellen(s, T, new Date()); $('#bestel-blok').hidden = false; tel('bestel-open');
  $('#bestel-pand').innerHTML = `${s.adres ? `<b>${esc(s.adres)}</b><br>` : ''}Uw VvE heeft ${euro(u.inleg)} per jaar nodig. Dat is ${perAppartement(u)}.`;
  if (s.vve) f.vve.value = naamVve(s);
  // De ontvanger bewaart per veld 3.000 tekens. Het 3D-model hoeft niet mee, dat staat bij 3D BAG.
  const antwoorden = () => { const t = JSON.stringify({ ...s, panden: (s.panden || []).map(({ vlakken, ...p }) => p) }); return Object.fromEntries((t.match(/[\s\S]{1,2800}/g) || []).slice(0, 8).map((d, i) => [`antwoorden ${i + 1}`, d])); };
  const velden = () => ({ formulier: 'onderhoudsplan', vve: f.vve.value.trim(), naam: f.naam.value.trim(), email: f.email.value.trim(), factuuradres: f.factuuradres.value.trim(), prijs: `${prijs} euro inclusief btw`, akkoord: 'ja', ...antwoorden() });
  const fout = (tekst, veld) => { $('#bestel-fout').textContent = tekst; for (const i of f.querySelectorAll('[aria-invalid]')) i.removeAttribute('aria-invalid'); if (veld) { veld.setAttribute('aria-invalid', 'true'); veld.focus(); } };
  f.addEventListener('submit', async e => {
    e.preventDefault(); $('#bestel-mis').hidden = true;
    for (const [n, t] of [['vve', 'Vul de naam van de VvE in.'], ['naam', 'Vul uw naam in.'], ['email', 'Vul een geldig e-mailadres in.'], ['factuuradres', 'Vul het factuuradres in.']]) if (!f[n].value.trim() || !f[n].checkValidity()) return fout(t, f[n]);
    if (!f.akkoord.checked) return fout('Zet een vinkje bij de voorwaarden.', f.akkoord);
    fout(''); const k = $('#bestel-knop'), tekst = k.textContent; k.disabled = true; k.textContent = 'Uw bestelling wordt verstuurd';
    const stop = new AbortController(), klok = setTimeout(() => stop.abort(), 20000);
    try {
      const r = await fetch(formulier, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams({ ...velden(), _honey: f._honey.value }), signal: stop.signal });
      const j = await r.json(); if (!r.ok || String(j.success) !== 'true') throw new Error('niet bevestigd');
      schrijf({ ...s, vve: f.vve.value.trim(), besteld: true }); tel('bestel-gelukt'); setTimeout(() => location.assign('/bedankt/'), 300);
    } catch { tel('bestel-mislukt'); k.disabled = false; k.textContent = tekst; $('#bestel-mis').hidden = false; $('#bestel-mail').focus(); }
    finally { clearTimeout(klok); }
  });
  $('#bestel-mail').addEventListener('click', () => { const v = velden();
    location.href = `mailto:${mail}?subject=${encodeURIComponent('Onderhoudsplan bestellen')}&body=${encodeURIComponent(`Goedendag,\n\nWij bestellen het volledige onderhoudsplan van ${naam} voor € ${prijs} inclusief btw, op factuur.\n\nNaam van de VvE: ${v.vve}\nNaam: ${v.naam}\nE-mailadres: ${v.email}\nFactuuradres: ${v.factuuradres}\nPand: ${s.adres || 'maten zelf ingevuld'}\n\nIk bestel namens de VvE en ga akkoord met de voorwaarden.`)}`; });
}

if ($('#klaar-knoppen')) {
  if (!heeft || !s.besteld) $('#klaar-leeg').hidden = false;
  else { $('#klaar-knoppen').hidden = false; const m = $('#klaar-melding');
    $('#klaar-excel').addEventListener('click', async () => { m.textContent = 'De Excel wordt gemaakt.'; try { const { bewaarExcel } = await import('./excel.mjs'); await bewaarExcel(s, s.datum ? new Date(s.datum) : new Date()); m.textContent = 'De Excel staat bij uw downloads.'; tel('plan-excel', { fase }); } catch { m.textContent = 'De Excel laden lukt nu niet. Controleer uw verbinding en probeer het opnieuw.'; } }); }
}
