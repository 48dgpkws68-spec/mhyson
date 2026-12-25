import { maakWerkboek } from './werkboek.mjs';
import { opstellen, werkboekInvoer } from './plan.mjs';
import { laadXlsx } from './opslag.mjs';
import T from './prijzen.mjs';
import { fase } from './instellingen.mjs';
export async function werkboek(s, nu = new Date()) {
  const X = await laadXlsx(), u = opstellen(s, T, nu), wb = maakWerkboek(X, werkboekInvoer(s, u, T, nu));
  if (u.open.length) X.utils.sheet_add_aoa(wb.Sheets.Onderdelen, [[], ['Nog uit te zoeken, hiervoor is nog geen bedrag ingevuld:'], ...u.open.map(o => [o])], { origin: -1 });
  if (fase === 'proef') for (const n of wb.SheetNames) X.utils.sheet_add_aoa(wb.Sheets[n], [[], ['Proefversie van VvE Kenner']], { origin: -1 });
  return { X, wb, naam: `onderhoudsplan-${u.eerste}-${u.laatste}.xlsx` };
}
export async function bewaarExcel(s, nu) { const { X, wb, naam } = await werkboek(s, nu); X.writeFile(wb, naam); }
