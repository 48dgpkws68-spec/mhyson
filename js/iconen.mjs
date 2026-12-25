// Zelf getekend, 1,5 px lijn, zelfde stijl als het pand.
const P = {
  huis: 'M3 21V10l9-6 9 6v11zM9 21v-6h6v6', min: 'M6 12h12', plus: 'M6 12h12M12 6v12',
  trappenhuis: 'M3 20h5v-4h5v-4h5V8h3M3 14 14 4', balkons: 'M3 12h18v8H3zM7 12v8M11 12v8M15 12v8M7 12V4h10v8', intercom: 'M6 3h12v18H6zM9 7h6M9 10h6M9 13h6M12 17.5v.5',
  riolering: 'M4 3h5v7a3 3 0 0 0 3 3h3a5 5 0 0 1 5 5v3M4 3v7a8 8 0 0 0 8 8h3v3M3 3h7M14 21h7', lift: 'M4 3h16v18H4zM12 3v18M8 9l-1.5 2h3zM16 13l-1.5-2h3z', ketel: 'M6 3h12v14H6zM9 7h6M12 11v2M9 17v4M15 17v4',
  verlichting: 'M12 3v4M6 13a6 6 0 0 1 12 0zM9.5 13v2h5v-2M12 18v3M6 18l-1 2M18 18l1 2', berging: 'M3 21V9l9-5 9 5v12zM7 21v-9h10v9M7 15h10M7 18h10', schoorsteen: 'M8 21V7h8v14M6 7h12V4H6zM8 12h8M12 7v5M10 12v5M14 12v5M8 17h8',
  dakkapel: 'M2 19 12 5l10 14M8 19v-6l4-3 4 3v6M10 15h4', fundering: 'M2 8h20M5 8V3h14v5M6 8v13M12 8v13M18 8v13M4 21h4M10 21h4M16 21h4', reiniging: 'M4 3h10v18H4zM4 9h10M4 15h10M9 3v6M7 9v6M11 9v6M9 15v6M17 7h4M17 12h4M17 17h4',
  adres: 'M12 21s7-6 7-11.5A7 7 0 0 0 5 9.5C5 15 12 21 12 21zM9.5 9.5h5M12 7v5', vraag: 'M4 4h16v12H10l-4 4v-4H4zM8 9h8M8 12h5', bedrag: 'M4 6h16v12H4zM4 10h16M7 15h4',
};
export const icoon = n => `<svg class="icoon" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || P.huis}"/></svg>`;
