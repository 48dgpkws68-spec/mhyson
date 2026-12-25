// Klein beetje leven op elke pagina: adresveld, rolmaten die uitschuiven, het pand in 3D en getallen die oplopen.
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

// Een stap in de rekenhulp is geen verstuurd formulier. De gedeelde teller telt elke submit, daarom vangen wij hem hier eerder op en gaat hij als 'stap' verder.
addEventListener('submit', e => { if (!e.target.matches?.('[data-adresveld], [data-reservefonds], #rekenhulp')) return; e.preventDefault(); e.stopImmediatePropagation(); e.target.dispatchEvent(new Event('stap', { cancelable: true })); }, true);

const zie = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); zie.unobserve(e.target); } }), { threshold: .15 });
document.querySelectorAll('.rolmaat, .tijdlijn').forEach(e => zie.observe(e));

document.querySelectorAll('[data-optellen]').forEach(e => { if (rustig) return; const eind = e.textContent, d = (eind.split(',')[1] || '').length, n = parseFloat(eind.replace(/\./g, '').replace(',', '.'));
  const o = new IntersectionObserver(([x]) => { if (!x.isIntersecting) return; o.disconnect(); const t0 = performance.now();
    const f = t => { const g = Math.min(1, (t - t0) / 1100), k = n * (1 - (1 - g) ** 3); e.textContent = g < 1 ? k.toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d }) : eind; if (g < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); o.observe(e); });

// Menu op de telefoon sluit als u ernaast tikt of Escape drukt.
const menu = document.querySelector('details.menu');
if (menu) { document.addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } }); }

const pand = document.querySelector('[data-voorbeeldpand]');
if (pand) { const o = new IntersectionObserver(async ([e]) => { if (!e.isIntersecting) return; o.disconnect(); const plaat = pand.innerHTML;
    try { const [{ start }, m] = await Promise.all([import('./gebouw3d.mjs'), fetch('/js/voorbeeld-pand.json').then(r => r.json())]); await document.fonts.load('800 25px Archivo').catch(() => 0);
      const d = await start(pand); if (d) d.toon(m); else pand.innerHTML = plaat; } catch { pand.innerHTML = plaat; } pand.classList.add('klaar'); });
  const begin = () => o.observe(pand); 'requestIdleCallback' in window ? requestIdleCallback(begin, { timeout: 800 }) : setTimeout(begin, 200); }

const velden = document.querySelectorAll('form[data-adresveld]');
if (document.getElementById('hulp')) import('./rekenhulp.mjs').then(m => m.begin(velden));
else if (velden.length) import('./adresveld.mjs').then(m => velden.forEach(m.opstart));
if (document.querySelector('[data-reservefonds]')) import('./reservefonds.mjs');
document.querySelectorAll('a[data-meet]').forEach(a => a.addEventListener('click', () => import('./opslag.mjs').then(m => m.tel(a.dataset.meet, { pagina: location.pathname }))));
