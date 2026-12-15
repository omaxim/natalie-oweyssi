// Barevné palety (src/palety.json). Paleta mění barvy projektů, papír, písmo a vodu v patičce; obálky knih nechává být.
// Co v paletě chybí, zůstane podle projekt.json. "kresba" přebarví postavu: { "stará barva": "nová" }.
export const zPalety = (paleta, p) => { const z = paleta.projekty?.[p.slug] ?? {}; const barva = z.barva ?? p.barva; return { barva, pismo: z.pismo ?? p.pismo, kresba: barva === p.barva ? z.kresba : { [p.barva]: barva, ...z.kresba } }; };   // místa v barvě pozadí se přebarví s ním
export function paletaCss(palety, projekty, web) {
  const css = [], vzorky = {}, vse = [...projekty, { slug: 'o-mne', barva: web.omne.barva, pismo: web.omne.pismo }];
  for (const [k, q] of Object.entries(palety)) {
    const tady = `:root[data-paleta="${k}"]`, papir = q.papir ?? web.papir, inkoust = q.inkoust ?? web.barva, voda = q.voda ?? '#017960';
    css.push(`${tady}{--papir:${papir};--inkoust:${inkoust};--voda:${voda}}`);
    for (const p of vse) {
      const z = zPalety(q, p); css.push(`${tady} [data-projekt="${p.slug}"]{--barva:${z.barva}!important;--pismo:${z.pismo}!important}`);
      for (const [a, b] of Object.entries(z.kresba ?? {})) css.push(`${tady} [data-projekt="${p.slug}"] .platno [fill="${a}"]{fill:${b}}`);
    }
    vzorky[k] = { nazev: q.nazev, barvy: [papir, ...projekty.filter(p => p.uvod).map(p => zPalety(q, p).barva), voda] };
  }
  return { css: css.join('\n'), vzorky };
}
