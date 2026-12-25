import { halfProcent } from './rekenkern.mjs';
import { getal, tel } from './opslag.mjs';
import { euro, cent } from './weergave.mjs';
const f = document.querySelector('[data-reservefonds]'), uit = f.querySelector('output'); let geteld = false;
function reken() {
  const h = getal(f.herbouw.value), a = getal(f.app.value), p = getal(f.plan.value);
  if (!h || !a) { uit.innerHTML = '<p>Vul de herbouwwaarde en het aantal appartementen in.</p>'; return; }
  const j = halfProcent(h), rij = (naam, n, laagst) => `<tr${laagst ? ' class="laagst"' : ''}><th scope="row">${naam}</th><td>${euro(n)}</td><td>${cent(n / 12 / a)}</td></tr>`;
  uit.innerHTML = `<table class="cijfers"><thead><tr><th scope="col">Route</th><th scope="col">Per jaar</th><th scope="col">Per appartement per maand</th></tr></thead><tbody>${rij('0,5 procent van de herbouwwaarde', j, p && j <= p)}${p ? rij('Volgens uw onderhoudsplan', p, p < j) : ''}</tbody></table>`
    + (p ? `<p><b>${p < j ? 'Uw onderhoudsplan is de lagere route.' : p > j ? 'De route van 0,5 procent is lager.' : 'Beide routes zijn gelijk.'}</b> ${p < j ? 'Dat mag, zolang het plan geldig is en door de vergadering is vastgesteld.' : p > j ? `Volgens uw plan is er wel ${euro(p - j)} per jaar meer nodig voor het werk dat eraan komt.` : ''}</p>` : '<p>Weet u nog niet wat een onderhoudsplan zou zeggen? Vul hieronder het adres in, dan ziet u het gratis.</p>');
  if (!geteld) { geteld = true; tel('reservefonds'); }
}
f.addEventListener('input', reken); f.addEventListener('submit', e => { e.preventDefault(); reken(); });
