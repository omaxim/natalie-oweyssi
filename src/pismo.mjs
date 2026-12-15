// Titulky a logo. Písmo se volí v web.json ("pismo"), seznam písem je v src/pisma.json.
// Titulek je normální text ve webovém písmu, jen rozdělený na písmena, aby se mohl otáčet jako cedule na nádraží.
import fs from 'node:fs'; import opentype from 'opentype.js'; import { fileURLToPath } from 'node:url';
const cesta = f => fileURLToPath(new URL(f, import.meta.url));
export const PISMA = JSON.parse(fs.readFileSync(cesta('./pisma.json'), 'utf8'));
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// text s pevnou mezerou za jednopísmennými předložkami a spojkami
export const odst = s => esc(s).replace(/(^|[\s(])([kosuvzaiKOSUVZAI]) /g, '$1$2&nbsp;');
const PROSTRKANI = -12;   // tisíciny velikosti písma

// úsek src → CSS s @font-face a proměnnými
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212';
const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113';
export function pismoCss(k, kde = ':root') {
  const p = PISMA[k], rez = (rodina, vaha, soubor) => [['latin-ext', LATIN_EXT], ['latin', LATIN]].map(([s, u]) => `@font-face{font-family:"${rodina}";font-weight:${vaha};font-display:swap;src:url(f/${soubor}-${s}.woff2) format("woff2");unicode-range:${u}}`).join('\n');
  return `${rez(p.nazev, p.rozsah, k)}\n${p.text ? '' : rez('Alegreya Sans', 500, 'alegreya-500') + '\n' + rez('Alegreya Sans', 800, 'alegreya-800') + '\n'}${kde}{--titulky:"${p.nazev}";--vaha:${p.vaha};--meritko:${p.meritko ?? 1};--text:"${p.text ? p.nazev : 'Alegreya Sans'}";--textm:${p.text ? .91 : 1};--tucne:${p.text ? 700 : 800}}`;
}
export const pismoSoubory = k => [k, ...(PISMA[k].text ? [] : ['alegreya-500', 'alegreya-800'])].flatMap(s => [`${s}-latin.woff2`, `${s}-latin-ext.woff2`]);

export function pismo(k) {
  if (!PISMA[k]) throw new Error(`web.json: písmo "${k}" neznám. Na výběr je: ${Object.keys(PISMA).join(', ')}.`);
  const font = opentype.loadSync(cesta(`./fonts/${k}.ttf`)), S = 1000 / font.unitsPerEm;
  // písmena slova s vyrovnanými mezerami (kerning)
  const sazba = t => { const g = [...t].map(z => font.charToGlyph(z)); return g.map((x, i) => ({ z: [...t][i], g: x, w: x.advanceWidth * S, k: i ? font.getKerningValue(g[i - 1], x) * S + PROSTRKANI : 0 })); };

  function titulek(text, trida = '') {
    let n = 0, max = 0, predtim = 0;
    const slova = String(text).split(/\s+/).map((s, i, v) => {
      const p = sazba(s), w = p.reduce((a, x) => a + x.w + x.k, 0); predtim = i && v[i - 1].length < 2 ? predtim + 250 + w : w; max = Math.max(max, predtim);
      return `${i ? ' ' : ''}${s.length < 2 && v[i + 1] && !(i && v[i - 1].length < 2) ? '<span class="spolu">' : ''}<span class="slovo">${p.map(x => `<span class="p" data-z="${esc(x.z)}" style="--i:${n++}${Math.abs(x.k) > 1 ? `;margin-left:${(x.k / 1000).toFixed(3)}em` : ''}">${esc(x.z)}</span>`).join('')}</span>${i && v[i - 1].length < 2 && !(s.length < 2 && v[i + 1]) ? '</span>' : ''}`;
    });
    return `<span class="titulek ${trida}" style="--w:${(max / 1000).toFixed(2)}"><span class="cist">${esc(text)}</span><span aria-hidden="true">${slova.join('')}</span></span>`;
  }

  // logo: jméno v křivkách. O v příjmení je herec: skáče, je z něj ozubené kolo, slunce a oko, které střílí laser (logo.css, web.js)
  function logo(jmeno) {
    const slova = jmeno.split(/\s+/); let od = 0;
    return slova.map((s, si) => {
      let x = 0; const herec = si === slova.length - 1;
      const g = sazba(s).map((p, i) => {
        x += p.k; const d = p.g.getPath(0, 0, 1000).toPathData(1), o = `<g transform="translate(${x.toFixed(1)} 0)"><g class="p" style="--i:${od++}">${herec && !i ? herecO(p.g, d) : `<path d="${d}"/>`}</g></g>`; x += p.w; return o;
      }).join('');
      return `<svg class="slovo" viewBox="0 -900 ${Math.ceil(x)} 1150" style="width:${(x / 1000).toFixed(3)}em" aria-hidden="true">${g}</svg>`;
    }).join(' ');
  }
  function herecO(g, d) {
    const b = g.getBoundingBox(), cx = Math.round((b.x1 + b.x2) / 2 * S), cy = Math.round(-(b.y1 + b.y2) / 2 * S), R = (b.x2 - b.x1) / 2 * S, V = (b.y2 - b.y1) / 2 * S, stred = `style="transform-origin:${cx}px ${cy}px"`;
    const kolem = (n, f) => Array.from({ length: n }, (_, k) => { const u = k * 2 * Math.PI / n, e = 1 / Math.hypot(Math.sin(u) / R, Math.cos(u) / V); return f((k * 360 / n).toFixed(1), Math.round(e)); }).join('');
    return `<g class="herec" style="transform-origin:${cx}px ${Math.round(cy + V)}px"><g class="tocna" ${stred}>`
      + `<g class="zuby" ${stred}>${kolem(10, (u, r) => `<path transform="rotate(${u} ${cx} ${cy})" d="M${cx - 62} ${cy - r + 40}l17 -135h90l17 135Z"/>`)}</g><path class="prstenec" d="${d}"/></g>`
      + `<g class="paprsky">${kolem(10, (u, r) => `<g transform="rotate(${u} ${cx} ${cy})"><path ${stred} d="M${cx - 20} ${cy - r - 45}l6 -120h28l6 120Z"/></g>`)}</g>`
      + `<ellipse class="vicko" cx="${cx}" cy="${cy}" rx="${Math.round(R * .86)}" ry="${Math.round(V * .9)}"/><g class="oko" ${stred}><ellipse class="belmo" cx="${cx}" cy="${cy}" rx="${Math.round(R * .8)}" ry="${Math.round(V * .56)}"/><g class="zornice"><circle cx="${cx}" cy="${cy}" r="${Math.round(Math.min(R, V) * .4)}"/></g></g></g>`;
  }
  // text jako křivky (pro obrázky ke sdílení); oko = O v posledním slově se dívá
  function krivky(text, oko) {
    let x = 0; const p = sazba(text), o = oko ? text.lastIndexOf(' ') + 1 : -1, poz = p.map(a => { x += a.k; const t = x; x += a.w; return t; });
    return { w: x, svg: (papir, barva) => p.map((a, i) => {
      const b = a.g.getBoundingBox(), cx = (b.x1 + b.x2) / 2 * S, cy = -(b.y1 + b.y2) / 2 * S, R = (b.x2 - b.x1) / 2 * S, V = (b.y2 - b.y1) / 2 * S;
      return `<g transform="translate(${poz[i].toFixed(1)} 0)"><path d="${a.g.getPath(0, 0, 1000).toPathData(1)}"/>${i === o ? `<ellipse cx="${cx}" cy="${cy}" rx="${R * .86}" ry="${V * .9}" fill="${barva}"/><ellipse cx="${cx}" cy="${cy}" rx="${R * .8}" ry="${V * .56}" fill="${papir}"/><circle cx="${cx + R * .2}" cy="${cy + V * .12}" r="${Math.min(R, V) * .4}" fill="#e0182d"/>` : ''}</g>`;
    }).join('') };
  }
  return { titulek, logo, krivky, znak: z => { const g = font.charToGlyph(z), b = g.getBoundingBox(); return { d: g.getPath(0, 0, 1000).toPathData(1), b: [b.x1 * S, -b.y2 * S, b.x2 * S, -b.y1 * S] }; } };
}
