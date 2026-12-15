// Obrázky pro sdílení odkazu (zprávy, Facebook, Slack): 1200 × 630 px. Kreslí se samy z písma a postav.
import fs from 'node:fs'; import crypto from 'node:crypto'; import sharp from 'sharp';
const W = 1200, H = 630;
const nacti = n => { const s = fs.readFileSync(`postavy/${n}.svg`, 'utf8'), tag = s.match(/<svg[^>]*>/)[0]; return { vb: tag.match(/viewBox="([^"]*)"/)[1], fr: /fill-rule="evenodd"/.test(tag) ? ' fill-rule="evenodd"' : '', telo: s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') }; };
// postava do obdélníku; zarovnani jako v SVG (xMidYMid, xMinYMin…)
const postava = (n, x, y, w, h, zarovnani = 'xMidYMid', kresba = {}) => { const p = nacti(n); for (const [a, b] of Object.entries(kresba)) p.telo = p.telo.replaceAll(`fill="${a}"`, `fill="@${b}"`); p.telo = p.telo.replaceAll('fill="@', 'fill="'); return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${p.vb}" preserveAspectRatio="${zarovnani} meet"${p.fr}>${p.telo}</svg>`; };

export function sdileni(f, ven) {
  const uloz = async (nazev, telo) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${telo}</svg>`, h = crypto.createHash('sha1').update(svg).digest('hex').slice(0, 10), c = `.cache/sdileni-${h}.png`;
    if (!fs.existsSync(c)) await sharp(Buffer.from(svg)).png({ palette: true, colours: 64, dither: 0 }).toFile(c);
    fs.mkdirSync(`${ven}/sdileni`, { recursive: true }); const cil = `sdileni/${nazev}-${h}.png`; fs.copyFileSync(c, `${ven}/${cil}`); return cil;
  };
  // hlavní: jméno a pod ním barevné pruhy s postavami
  const hlavni = (web, pruhy) => {
    const t = f.krivky(web.jmeno, true), m = Math.min(1080 / t.w, .2), w = W / pruhy.length, y = 262;
    return uloz('web', `<rect width="${W}" height="${H}" fill="${web.papir}"/><g fill="${web.barva}" transform="translate(${(W - t.w * m) / 2} 178) scale(${m})">${t.svg(web.papir, web.barva)}</g>`
      + pruhy.map((p, i) => `<rect x="${i * w}" y="${y}" width="${w + 1}" height="${H - y}" fill="${p.barva}"/>${postava(p.postava, i * w + 20, y + 34, w - 40, H - y - 68, 'xMidYMid', p.kresba)}`).join(''));
  };
  // projekt nebo obálka: název a postava na její barvě
  const karta = (nazev, titul, { barva, pismo, postava: n, kraj = '', kresba }, jmeno) => {
    const vlevo = kraj.includes('vlevo'), dole = /dole|cely/.test(kraj), sloupec = n ? 560 : 1080, x = vlevo ? 620 : 56;
    const slova = titul.replace(/(^|\s)(\S) /g, '$1$2 ').split(' '); let vel = 118, radky;
    for (; ; vel -= 4) {
      radky = []; for (const s of slova) { const z = radky.length ? radky.at(-1) + ' ' + s : s; if (radky.length && f.krivky(z).w * vel / 1000 <= sloupec) radky[radky.length - 1] = z; else radky.push(s); }
      if (vel < 44 || (radky.every(r => f.krivky(r).w * vel / 1000 <= sloupec) && radky.length * vel * 1.06 < 450)) break;
    }
    const podpis = f.krivky(jmeno);
    return uloz(nazev, `<rect width="${W}" height="${H}" fill="${barva}"/>${n ? postava(n, vlevo ? 0 : 640, kraj.includes('nahore') ? 0 : 45, vlevo ? 570 : 515, dole ? H - 45 : kraj.includes('nahore') ? 560 : H - 90, (vlevo ? 'xMin' : 'xMid') + (kraj.includes('nahore') ? 'YMin' : dole ? 'YMax' : 'YMid'), kresba) : ''}<g fill="${pismo}">`
      + radky.map((r, i) => `<g transform="translate(${x} ${48 + vel * (.86 + i * 1.06)}) scale(${vel / 1000})">${f.krivky(r).svg()}</g>`).join('') + `<g transform="translate(${x} ${H - 56}) scale(.036)">${podpis.svg()}</g></g>`);
  };
  return { hlavni, karta };
}
