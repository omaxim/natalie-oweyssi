// Titulky a logo. Písmo se volí v web.json ("pismo"), seznam písem je v src/pisma.json.
// Titulek je normální text ve webovém písmu, jen rozdělený na písmena, aby se mohl otáčet jako cedule na nádraží.
import fs from 'node:fs'; import opentype from 'opentype.js'; import { fileURLToPath } from 'node:url'; import { vrstvy } from './vrstvy.mjs';
const cesta = f => fileURLToPath(new URL(f, import.meta.url));
export const PISMA = JSON.parse(fs.readFileSync(cesta('./pisma.json'), 'utf8'));
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// text s pevnou mezerou za jednopísmennými předložkami a spojkami
export const odst = s => esc(s).replace(/(^|[\s(])([kosuvzaiKOSUVZAI]) /g, '$1$2&nbsp;');
const elipsa = (x, y, a, b) => { const k = .5523, f = n => n.toFixed(1); return `<path d="M${f(x - a)} ${f(y)}C${f(x - a)} ${f(y - b * k)} ${f(x - a * k)} ${f(y - b)} ${f(x)} ${f(y - b)}S${f(x + a)} ${f(y - b * k)} ${f(x + a)} ${f(y)}S${f(x + a * k)} ${f(y + b)} ${f(x)} ${f(y + b)}S${f(x - a)} ${f(y + b * k)} ${f(x - a)} ${f(y)}Z"/>`; };
// ozubené kolo: přesně kulaté a stejně vysoké jako O, aby se při otáčení nekývalo a nikam nepřesahovalo
const ozubene = (x, y, R, n = 9) => {
  const b = (r, u) => `${(x + r * Math.cos(u)).toFixed(1)} ${(y + r * Math.sin(u)).toFixed(1)}`, d = Math.PI / n, r = R * .78;
  const obvod = Array.from({ length: n }, (_, k) => { const u = k * 2 * d; return `${k ? 'L' : 'M'}${b(r, u - d * .58)}L${b(R, u - d * .36)}L${b(R, u + d * .36)}L${b(r, u + d * .58)}L${b(r, u + d)}`; }).join('') + 'Z';
  const dira = Array.from({ length: 24 }, (_, k) => `${k ? 'L' : 'M'}${b(R * .4, -k * Math.PI / 12)}`).join('') + 'Z';
  return `<path fill-rule="evenodd" d="${obvod}${dira}"/>`;
};
const OKO = .56, ZORNICE = .27, MEZERA = .15;   // oko v O: poloviční výška, velikost zorničky a nejmenší mezera kolem ní, v násobku poloměru O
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
        x += p.k; const d = p.g.getPath(0, 0, 1000).toPathData(1), o = `<g transform="translate(${x.toFixed(1)} 0)"><g class="p${herec && i ? ' za' : ''}" style="--i:${od++};transform-origin:${Math.round(p.w / 2)}px 0px">${herec && !i ? herecO(p.g, d) : `<path d="${d}"/>`}</g></g>`; x += p.w; return o;
      }).join('');
      const W = Math.ceil(x);   // písmena i části O jsou vrstvy, stejně jako postavy
      return `<span class="slovo" style="width:${W / 1000}em" aria-hidden="true">${vrstvy(`<svg viewBox="0 -900 ${W} 1150">${g}</svg>`, 'logo').html}</span>`;
    }).join(' ');
  }
  // body na k-té čáře obrysu písmene
  function kontura(g, k) {
    const cary = []; let x = 0, y = 0;
    for (const c of g.getPath(0, 0, 1000).commands) {
      if (c.type === 'M') cary.push([]); if (c.type === 'Z') continue;
      const P = [[x, y], ...(c.x1 != null ? [[c.x1, c.y1]] : []), ...(c.x2 != null ? [[c.x2, c.y2]] : []), [c.x, c.y]];
      if (c.type !== 'M') for (let i = 1; i <= 24; i++) { let q = P; while (q.length > 1) q = q.slice(1).map((b, j) => [q[j][0] + (b[0] - q[j][0]) * i / 24, q[j][1] + (b[1] - q[j][1]) * i / 24]); cary.at(-1).push(q[0]); }
      x = c.x; y = c.y;
    }
    return cary[k];
  }
  // O je v klidu obyčejné písmeno. Když se překulí na bok, jeho vlastní otvor leží vodorovně: trochu se rozevře, přibude zornička a je z něj oko.
  // Otvor je nakreslený jako samostatná vrstva (belmo) na plném tvaru, aby se mohl rozevřít i zavřít.
  function oko(g, d) {
    const b = g.getBoundingBox(), R = (b.x2 - b.x1) / 2 * S, cary = d.split(/(?=M)/).filter(Boolean), sirka = c => { const x = c.match(/-?\d+(?:\.\d+)?/g).map(Number).filter((_, i) => !(i % 2)); return Math.max(...x) - Math.min(...x); };
    const poradi = cary.map((c, i) => [sirka(c), i]).sort((p, q) => p[0] - q[0]).map(p => p[1]), k = poradi[0], body = kontura(g, k), mez = n => [Math.min(...body.map(p => p[n])), Math.max(...body.map(p => p[n]))];
    const cx = (mez(0)[0] + mez(0)[1]) / 2, cy = (mez(1)[0] + mez(1)[1]) / 2, o = body.map(p => [p[0] - cx, p[1] - cy]);
    // náklon otvoru ve stupních (osa písma) a rozevření, aby oko mělo hezký tvar v každém písmu
    const xx = o.reduce((a, p) => a + p[0] * p[0], 0), yy = o.reduce((a, p) => a + p[1] * p[1], 0), xy = o.reduce((a, p) => a + p[0] * p[1], 0), naklon = yy / xx > 1.3 ? Math.atan2(2 * xy, yy - xx) / 2 * -180 / Math.PI : 0;
    const toc = ([x, y], u) => { const c = Math.cos(u * Math.PI / 180), s = Math.sin(u * Math.PI / 180); return [x * c - y * s, x * s + y * c]; }, rovne = o.map(p => toc(p, -naklon)), rozevri = R * OKO / Math.max(...rovne.map(p => Math.abs(p[0])));
    const okraj = rovne.map(p => toc([p[0] * rozevri, p[1]], naklon)), z = R * ZORNICE;
    // kam až smí zornička ve 24 směrech, aby se nikdy nedotkla okraje: zbude aspoň MEZERA
    const volno = (x, y) => Math.min(...okraj.map(p => Math.hypot(p[0] - x, p[1] - y))) >= z + R * MEZERA;
    const dosah = Array.from({ length: 24 }, (_, i) => { const u = i * Math.PI / 12; let t = 0; while (t < R && volno((t + 2) * Math.cos(u), (t + 2) * Math.sin(u))) t += 2; return [Math.round(t * Math.cos(u)), Math.round(t * Math.sin(u))]; });
    const bok = -90 - naklon, n = x => +x.toFixed(2);
    return { cx, cy, telo: cary[poradi.at(-1)], belmo: cary[k], bok: n(bok), zornice: elipsa(cx, cy, z, z), styl: `--naklon:${n(naklon)}deg;--bok:${n(bok)}deg;--rozevri:${n(rozevri)};--dosah:${dosah.map(p => p.join(' ')).join(',')}`,
      otevrene: `<path transform="translate(${n(cx)} ${n(cy)}) rotate(${n(naklon)}) scale(${n(rozevri)} 1) rotate(${n(-naklon)}) translate(${n(-cx)} ${n(-cy)})" d="${cary[k]}"/>` };
  }
  function herecO(g, d) {
    const o = oko(g, d);
    const b = g.getBoundingBox(), cx = Math.round((b.x1 + b.x2) / 2 * S), cy = Math.round(-(b.y1 + b.y2) / 2 * S), R = (b.x2 - b.x1) / 2 * S, V = (b.y2 - b.y1) / 2 * S, stred = `style="transform-origin:${cx}px ${cy}px"`;
    const kolem = (n, f) => Array.from({ length: n }, (_, k) => { const u = k * 2 * Math.PI / n, e = 1 / Math.hypot(Math.sin(u) / R, Math.cos(u) / V); return f((k * 360 / n).toFixed(1), Math.round(e)); }).join('');
    return `<g class="herec" style="${o.styl};transform-origin:${cx}px ${Math.round(cy + V)}px"><g class="tocna" ${stred}>`
      + `<g class="zuby" ${stred}>${ozubene(cx, cy, V)}</g><g class="prstenec" ${stred}><path d="${o.telo}"/></g>`
      + `<g class="oko"><g class="belmo" style="transform-origin:${o.cx}px ${o.cy}px"><path d="${o.belmo}"/></g><g class="zornice"><g class="tecka" style="transform-origin:${o.cx}px ${o.cy}px">${o.zornice}</g></g></g></g>`
      + `<g class="paprsky">${kolem(10, (u, r) => `<g transform="rotate(${u} ${cx} ${cy})"><g class="paprsek" ${stred}><path d="M${cx - 20} ${cy - r - 45}l6 -120h28l6 120Z"/></g></g>`)}</g></g>`;
  }
  // text jako křivky (pro obrázky ke sdílení); oko = O v posledním slově se dívá
  function krivky(text, sOkem) {
    let x = 0; const p = sazba(text), o = sOkem ? text.lastIndexOf(' ') + 1 : -1, poz = p.map(a => { x += a.k; const t = x; x += a.w; return t; });
    return { w: x, svg: (papir, barva) => p.map((a, i) => {
      const d = a.g.getPath(0, 0, 1000).toPathData(1), b = a.g.getBoundingBox(); if (i !== o) return `<g transform="translate(${poz[i].toFixed(1)} 0)"><path d="${d}"/></g>`;
      const q = oko(a.g, d); return `<g transform="translate(${poz[i].toFixed(1)} 0) rotate(${q.bok} ${(b.x1 + b.x2) / 2 * S} ${-(b.y1 + b.y2) / 2 * S})"><path d="${q.telo}"/><g fill="${papir}">${q.otevrene}</g><g fill="#e0182d">${q.zornice}</g></g>`;
    }).join('') };
  }
  return { titulek, logo, krivky, znak: z => { const g = font.charToGlyph(z), b = g.getBoundingBox(); return { d: g.getPath(0, 0, 1000).toPathData(1), b: [b.x1 * S, -b.y2 * S, b.x2 * S, -b.y1 * S] }; } };
}
