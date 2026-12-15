// Postava z postavy/*.svg → vrstvy HTML. Každá pohyblivá skupina <g class="…"> je samostatný <div>,
// takže ji hýbe grafická karta: pohyb je plynulý a procesor skoro nic nedělá. SVG se píše pořád stejně.
const ARG = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, Z: 0 };
const nas = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const bod = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
function matice(s = '') {
  let m = [1, 0, 0, 1, 0, 0];
  for (const [, f, a] of s.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [x = 0, y, z] = a.split(/[\s,]+/).filter(Boolean).map(Number), r = x * Math.PI / 180;
    if (f === 'translate') m = nas(m, [1, 0, 0, 1, x, y ?? 0]);
    else if (f === 'scale') m = nas(m, [x, 0, 0, y ?? x, 0, 0]);
    else if (f === 'rotate') { if (y != null) m = nas(m, [1, 0, 0, 1, y, z]); m = nas(m, [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]); if (y != null) m = nas(m, [1, 0, 0, 1, -y, -z]); }
    else throw new Error(`Postava: transform "${f}" neumím, použijte translate, scale nebo rotate.`);
  }
  return m;
}
function obrys(d, m, b) {
  let x = 0, y = 0, sx = 0, sy = 0;
  for (const [, c, t] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const C = c.toUpperCase(), rel = c !== C, n = (t.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number), k = ARG[C];
    if (k === undefined) throw new Error(`Postava: příkaz "${c}" v cestě neumím. Převeďte oblouky na křivky.`);
    if (C === 'Z') { x = sx; y = sy; continue; }
    for (let i = 0; i + k <= n.length; i += k) {
      const ox = rel ? x : 0, oy = rel ? y : 0, p = n.slice(i, i + k);
      if (C === 'H') x = p[0] + ox; else if (C === 'V') y = p[0] + oy;
      else { for (let q = 0; q < k; q += 2) pridej(p[q] + ox, p[q + 1] + oy); x = p[k - 2] + ox; y = p[k - 1] + oy; }
      pridej(x, y); if (C === 'M' && !i) { sx = x; sy = y; }
    }
  }
  function pridej(X, Y) { const [a, e] = bod(m, X, Y); if (a < b[0]) b[0] = a; if (e < b[1]) b[1] = e; if (a > b[2]) b[2] = a; if (e > b[3]) b[3] = e; }
}
const at = (s, n) => s.match(new RegExp(`\\s${n}="([^"]*)"`))?.[1];
const c = (n, d = 3) => +n.toFixed(d);

export function vrstvy(svg, jmeno = '') {
  const [vx, vy, vw, vh] = at(svg.match(/<svg[^>]*>/)[0], 'viewBox').split(/[\s,]+/).map(Number), pravidlo = at(svg.match(/<svg[^>]*>/)[0], 'fill-rule');
  const zas = []; let out = '', sada = [];
  const ted = () => zas.at(-1) ?? { m: [1, 0, 0, 1, 0, 0], a: '' };
  const vypis = () => {   // nashromážděné cesty → jedno oříznuté SVG
    if (!sada.length) return; const b = [1e9, 1e9, -1e9, -1e9]; for (const p of sada) obrys(p.d, p.m, b);
    const [x, y, X, Y] = [Math.floor(b[0] - 2), Math.floor(b[1] - 2), Math.ceil(b[2] + 2), Math.ceil(b[3] + 2)], w = X - x, h = Y - y;
    out += `<svg viewBox="${x} ${y} ${w} ${h}"${pravidlo ? ` fill-rule="${pravidlo}"` : ''} style="left:${c((x - vx) / vw * 100)}%;top:${c((y - vy) / vh * 100)}%;width:${c(w / vw * 100)}%;height:${c(h / vh * 100)}%">${sada.map(p => `<path${p.a} d="${p.d}"/>`).join('')}</svg>`; sada = [];
  };
  const pocatek = (s = '', m) => {   // transform-origin v procentech, vlastní proměnné (--i) beze změny
    const st = s.match(/--[\w-]+:[^;]+/g) ?? [], o = s.match(/transform-origin:\s*([-\d.]+)(?:px)?\s+([-\d.]+)/);
    if (o) { const [x, y] = bod(m, +o[1], +o[2]); st.push(`transform-origin:${c((x - vx) / vw * 100)}% ${c((y - vy) / vh * 100)}%`); }
    return st.length ? ` style="${st.join(';')}"` : '';
  };
  const telo = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<!--[\s\S]*?-->/g, '');
  for (const [tag] of telo.matchAll(/<[^>]+>/g)) {
    if (tag.startsWith('</g')) { const z = zas.pop(); if (z.div) { vypis(); out += '</div>'; } }
    else if (tag.startsWith('<g')) {
      const m = nas(ted().m, matice(at(tag, 'transform'))), tr = at(tag, 'class'), f = at(tag, 'fill');
      if (tr) { vypis(); out += `<div class="${tr}"${pocatek(at(tag, 'style'), m)}>`; }
      zas.push({ m, div: !!tr, a: f ? ` fill="${f}"` : ted().a });
    } else if (tag.startsWith('<path')) {
      const m = nas(ted().m, matice(at(tag, 'transform'))), d = at(tag, 'd'), tr = at(tag, 'class'); if (!d) continue;
      const a = (at(tag, 'fill') ? ` fill="${at(tag, 'fill')}"` : ted().a) + (at(tag, 'fill-rule') ? ` fill-rule="${at(tag, 'fill-rule')}"` : '') + (m.some((x, i) => x !== [1, 0, 0, 1, 0, 0][i]) ? ` transform="matrix(${m.map(x => c(x, 4)).join(' ')})"` : '');
      if (tr) { vypis(); out += `<div class="${tr}">`; sada.push({ d, m, a }); vypis(); out += '</div>'; } else sada.push({ d, m, a });
    } else if (!tag.startsWith('</')) throw new Error(`postavy/${jmeno}.svg: prvek ${tag.slice(0, 20)} neumím, převeďte ho na <path>.`);
  }
  vypis(); return { html: out, pomer: c(vw / vh, 4) };
}
