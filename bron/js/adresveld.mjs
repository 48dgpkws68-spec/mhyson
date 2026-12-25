// Het adresveld: voorstellen vanaf 4 tekens, te bedienen met pijltjes, Enter en Escape.
import { suggesties } from './meting.mjs';
import { lees, schrijf, tel } from './opslag.mjs';
import { esc } from './weergave.mjs';
let nr = 0;
export function maakAdresveld(form, kies) {
  const inp = form.querySelector('input'), ul = form.querySelector('[role=listbox]'), meld = form.querySelector('.adres-melding'), id = `voorstel${++nr}`;
  let items = [], actief = -1, klok = 0, beurt = 0, gekozen = null;
  const zeg = (t, zelf) => { meld.textContent = t; form.classList.toggle('wil-zelf', !!zelf); };
  const sluit = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); actief = -1; };
  const zet = i => { actief = i; [...ul.children].forEach((li, k) => li.setAttribute('aria-selected', k === i)); if (i >= 0) { inp.setAttribute('aria-activedescendant', `${id}-${i}`); ul.children[i].scrollIntoView({ block: 'nearest' }); } else inp.removeAttribute('aria-activedescendant'); };
  const pak = i => { gekozen = items[i]; inp.value = gekozen.naam; sluit(); zeg(''); tel('adres-gekozen'); kies(gekozen); };
  async function zoek() {
    const q = inp.value.trim(), b = ++beurt; if (q.length < 4) { items = []; sluit(); return; }
    try { const l = await suggesties(q); if (b !== beurt) return; items = l;
      if (!l.length) { sluit(); zeg('Geen adres gevonden. Typ de straat, het huisnummer en de plaats.', true); return; }
      ul.innerHTML = l.map((x, i) => `<li role="option" id="${id}-${i}" aria-selected="false">${esc(x.naam)}</li>`).join(''); ul.hidden = false; inp.setAttribute('aria-expanded', 'true'); actief = -1; zeg('');
    } catch { if (b !== beurt) return; items = []; sluit(); zeg('De landelijke dienst geeft nu geen antwoord. Probeer het opnieuw of vul de maten zelf in.', true); }
  }
  inp.addEventListener('input', () => { gekozen = null; clearTimeout(klok); klok = setTimeout(zoek, 250); });
  if (inp.value.trim().length >= 4 && document.activeElement === inp) klok = setTimeout(zoek, 50);   // er is al getypt voordat dit bestand er was
  inp.addEventListener('focus', () => { if (items.length && !gekozen) { ul.hidden = false; inp.setAttribute('aria-expanded', 'true'); } });
  inp.addEventListener('keydown', e => {
    if (e.key === 'Escape') return sluit(); if (ul.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); zet((actief + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length); }
    else if (e.key === 'Enter' && actief >= 0) { e.preventDefault(); pak(actief); }
    else if (e.key === 'Tab') sluit();
  });
  ul.addEventListener('pointerdown', e => e.preventDefault());
  ul.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pak([...ul.children].indexOf(li)); });
  document.addEventListener('click', e => { if (!form.contains(e.target)) sluit(); });
  form.addEventListener('submit', async e => { e.preventDefault(); if (gekozen) return kies(gekozen); clearTimeout(klok);
    if (inp.value.trim().length < 4) { zeg('Typ de straat, het huisnummer en de plaats.'); inp.focus(); return; }
    await zoek(); if (items.length === 1) pak(0); else if (items.length) { zeg('Kies uw adres uit de lijst.'); inp.focus(); } });
}
// Op elke pagina behalve home: adres onthouden en naar de rekenhulp.
export function opstart(form) {
  const naarHome = start => { schrijf({ ...(lees() || {}), start }); location.href = '/'; };
  maakAdresveld(form, a => naarHome({ id: a.id, naam: a.naam, nieuw: true }));
  form.querySelector('[data-zelf]')?.addEventListener('click', () => naarHome({ zelf: true, nieuw: true }));
}
