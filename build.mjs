// Postaví web do složky dist/. Spuštění: npm run build  (nebo npm run dev pro živý náhled)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import http from 'node:http';
import sharp from 'sharp';
import { PISMA, pismo, pismoCss, pismoSoubory, esc, odst } from './src/pismo.mjs';
import { sdileni } from './src/sdileni.mjs';
import { vrstvy } from './src/vrstvy.mjs';
import { mista, pravidla, vymysli, vzorek } from './src/generator.mjs';

const VEN = process.env.VEN || 'dist', SIRKY = [480, 1000, 1800], OBR = /\.(jpe?g|png|webp|avif|tiff?)$/i;
const T = {
  cs: { projekty: 'Projekty', omne: 'O mně', menu: 'Hlavní menu', vse: 'Všechny projekty', zobrazit: 'Prohlédnout', dalsi: 'Další projekt', s: 'Spolupráce', zavrit: 'Zavřít', predchozi: 'Předchozí', nasledujici: 'Další', jinak: 'English', kod: 'EN', domu: 'Domů', kontakt: 'Kontakt', preskocit: 'Přeskočit na obsah', nenalezeno: 'Tady nic není', zpet: 'Zpátky na začátek', obrazek: 'obrázek', rok: 'Rok', misto: 'Místo', role: 'Role', klient: 'Pro', zvetsit: 'Zvětšit', ilustrace: 'Ilustrace a obálka', edice: 'Edice', puvodni: 'Původní obálka', web: 'Web:', palety: 'Barvy webu', paleta: 'Paleta' },
  en: { projekty: 'Projects', omne: 'About', menu: 'Main menu', vse: 'All projects', zobrazit: 'View project', dalsi: 'Next project', s: 'With', zavrit: 'Close', predchozi: 'Previous', nasledujici: 'Next', jinak: 'Česky', kod: 'CZ', domu: 'Home', kontakt: 'Contact', preskocit: 'Skip to content', nenalezeno: 'Nothing here', zpet: 'Back to the start', obrazek: 'image', rok: 'Year', misto: 'Place', role: 'Role', klient: 'For', zvetsit: 'Enlarge', ilustrace: 'Illustration and cover', edice: 'Series', puvodni: 'Original cover', web: 'Website:', palety: 'Site colours', paleta: 'Palette' },
};
const cti = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { throw new Error(`Chyba v souboru ${f}: ${e.message}`); } };
const v = (x, j) => x == null ? '' : typeof x === 'object' && !Array.isArray(x) ? (x[j] ?? x.cs ?? x.en ?? '') : x;   // text v daném jazyce
const pis = (s, o) => { fs.mkdirSync(path.dirname(path.join(VEN, s)), { recursive: true }); fs.writeFileSync(path.join(VEN, s), o); };

async function obrazek(soubor) {
  const st = fs.statSync(soubor), id = crypto.createHash('sha1').update([soubor, st.size, crypto.createHash('sha1').update(fs.readFileSync(soubor)).digest('hex'), SIRKY, 2].join()).digest('hex').slice(0, 10), mf = `.cache/${id}.json`;
  if (!fs.existsSync(mf)) {
    const src = sharp(soubor, { limitInputPixels: false }).rotate(), { data, info } = await src.clone().flatten({ background: '#fff' }).toBuffer({ resolveWithObject: true });
    const w = info.width, h = info.height, sirky = [...new Set(SIRKY.map(s => Math.min(s, w)))];
    for (const s of sirky) await sharp(data).resize(s).webp({ quality: s > 1000 ? 80 : 76, effort: 5 }).toFile(`.cache/${id}-${s}.webp`);
    const [r, g, b] = await sharp(data).resize(1, 1).removeAlpha().raw().toBuffer();
    fs.writeFileSync(mf, JSON.stringify({ id, w, h, sirky, barva: '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('') }));
  }
  const m = cti(mf); fs.mkdirSync(`${VEN}/o`, { recursive: true });
  for (const s of m.sirky) fs.copyFileSync(`.cache/${id}-${s}.webp`, `${VEN}/o/${id}-${s}.webp`);
  return m;
}
async function davka(pole, f, n = 6) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < pole.length) { const k = i++; out[k] = await f(pole[k]); } })); return out; }

async function nactiProjekty() {
  const out = [];
  for (const slug of fs.readdirSync('projekty').sort()) {
    const dir = `projekty/${slug}`; if (!fs.existsSync(`${dir}/projekt.json`)) continue;
    const p = { barva: '#252350', pismo: '#ded6d3', poradi: 999, ...cti(`${dir}/projekt.json`), slug };
    if (p.koncept) continue;
    if (!v(p.nazev, 'cs')) throw new Error(`V ${dir}/projekt.json chybí "nazev".`);
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Složka "${slug}": používejte jen malá písmena bez háčků, číslice a pomlčky.`);
    if (p.postava && !fs.existsSync(`postavy/${p.postava}.svg`)) throw new Error(`${dir}: postava "${p.postava}" není ve složce postavy/.`);
    const casti = [['', dir], ...fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort().reverse().map(n => [n, `${dir}/${n}`])];
    p.galerie = [];
    for (const [klic, d] of casti) {
      const f = fs.readdirSync(d).filter(x => OBR.test(x)).sort((a, b) => a.localeCompare(b, 'cs', { numeric: true }));
      if (f.length) p.galerie.push({ klic, ...(p.casti?.[klic] ?? (klic ? { nazev: klic } : {})), obr: (await davka(f, x => obrazek(`${d}/${x}`))).map((m, i) => ({ ...m, soubor: f[i], popis: p.popisky?.[klic ? `${klic}/${f[i]}` : f[i]] })) });
    }
    p.obr = p.galerie.flatMap(g => g.obr); out.push(p);
    if (p.stranky) p.obr.forEach(o => {   // každý obrázek má vlastní stránku
      const n = o.popis && v(o.popis, 'cs'); if (!n?.trim()) throw new Error(`${dir}/projekt.json: obrázku ${o.soubor} chybí název v "popisky".`);
      const k = p.obalky?.[o.soubor] ?? {}; if (k.postava && !fs.existsSync(`postavy/${k.postava}.svg`)) throw new Error(`${dir}: postava "${k.postava}" není ve složce postavy/.`);
      Object.assign(o, { barva2: k.barva ?? o.barva, postava: k.postava, kraj: k.kraj ?? '', slug: o.soubor.replace(/^\d+-/, '').replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') }); o.pismo = k.pismo ?? citelna(o.barva2);
    });
  }
  return out.sort((a, b) => a.poradi - b.poradi || a.slug.localeCompare(b.slug));
}

const postavy = {};
const nactiPostavu = n => postavy[n] ??= (() => { const { html, pomer } = vrstvy(fs.readFileSync(`postavy/${n}.svg`, 'utf8'), n); return `<div class="platno" style="--pomer:${pomer}">${html}</div>`; })();
const postava = n => n ? `<div class="postava postava-${n}" aria-hidden="true">${nactiPostavu(n)}</div>` : '';
// barva textu, která je na daném pozadí lépe čitelná
const jas = h => { const [r, g, b] = [1, 3, 5].map(i => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const kontrast = (a, b) => { const [x, y] = [jas(a), jas(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const citelna = h => kontrast(h, '#ded6d3') >= 3 ? '#ded6d3' : kontrast(h, '#1b1938') >= 3 ? '#1b1938' : '#ffffff';

async function postav() {
  const t0 = Date.now(), web = cti('web.json'), adresa = (process.env.ADRESA || web.adresa || '').replace(/\/$/, '');
  fs.rmSync(VEN, { recursive: true, force: true }); fs.mkdirSync(VEN, { recursive: true }); fs.mkdirSync('.cache', { recursive: true });
  const P = await nactiProjekty(), uvod = P.filter(p => p.uvod), KLIC = web.pismo ?? 'fraunces', PALETY = cti('src/palety.json'), PALETA = web.paleta ?? Object.keys(PALETY)[0], F = pismo(KLIC), { titulek, logo, znak } = F, LOGO = logo(web.jmeno);
  // barvy projektů a jejich postav; z nich se v prohlížeči vymýšlejí další palety podle šířky okna
  const DATA = { papir: web.papir, inkoust: web.barva, projekty: [...P, { slug: 'o-mne', ...web.omne }].map(p => ({ slug: p.slug, barva: p.barva, pismo: p.pismo, uvod: !!p.uvod, kresba: p.postava ? [...new Set([...fs.readFileSync(`postavy/${p.postava}.svg`, 'utf8').matchAll(/fill="(#[0-9a-f]{6})"/g)].map(m => m[1]))] : [] })) };
  const VYBRANA = PALETY[PALETA] ?? (/^g\d+$/.test(PALETA) ? vymysli(+PALETA.slice(1), DATA) : null);
  if (!VYBRANA) throw new Error(`web.json: paletu "${PALETA}" neznám. Na výběr je: ${Object.keys(PALETY).join(', ')}, nebo vymyšlená g1, g2, g3…`);
  for (const k in postavy) delete postavy[k];
  for (const f of pismoSoubory(KLIC)) { fs.mkdirSync(`${VEN}/f`, { recursive: true }); fs.copyFileSync(`src/fonts/${f}`, `${VEN}/f/${f}`); }
  const paletyCss = Object.entries({ ...PALETY, [PALETA]: VYBRANA }).map(([k, q]) => pravidla(k, q, DATA)).join('\n');
  const css = pismoCss(KLIC) + '\n' + paletyCss + '\n' + ['zaklad', 'logo', 'postavy'].map(f => fs.readFileSync(`src/${f}.css`, 'utf8')).join('\n'), js = `(() => {\n${fs.readFileSync('src/generator.mjs', 'utf8').replace(/^export /gm, '')}\nwindow.PALETY = { D: ${JSON.stringify(DATA)}, vymysli, vzorek, pravidla };\n})();\n` + fs.readFileSync('src/web.js', 'utf8') + '\n' + fs.readFileSync('src/leith-mark.js', 'utf8');
  const ver = crypto.createHash('sha1').update(css + js).digest('hex').slice(0, 8); pis(`s-${ver}.css`, css); pis(`s-${ver}.js`, js);
  for (const p of P) Object.assign(p, mista(VYBRANA, p)); Object.assign(web, { papir: VYBRANA.papir ?? web.papir, barva: VYBRANA.inkoust ?? web.barva });   // zvolená paleta i pro náhledy
  const O = znak('O'), [ox, oy, oX, oY] = O.b, om = 50 / Math.max(oX - ox, oY - oy);
  pis('ikona.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${web.barva}"/><path fill="${web.papir}" transform="translate(${(32 - (ox + oX) / 2 * om).toFixed(2)} ${(32 - (oy + oY) / 2 * om).toFixed(2)}) scale(${om.toFixed(4)})" d="${O.d}"/></svg>`);
  // postavy z obálek zvlášť, stránka si je stahuje postupně
  for (const n of new Set(P.flatMap(p => p.obr.map(o => o.postava)).filter(Boolean))) pis(`p/${n}.html`, nactiPostavu(n));
  if (fs.existsSync('verejne')) fs.cpSync('verejne', VEN, { recursive: true });
  // náhledy pro sdílení odkazu
  const sd = sdileni(F, VEN), HLAVNI = await sd.hlavni(web, (web.sdileni ?? [web.omne.postava]).map(n => { const o = P.flatMap(p => [...p.obr.map(o => ({ postava: o.postava, barva: o.barva2 })), p]).find(x => x.postava === n); if (!o) throw new Error(`web.json: postavu "${n}" v "sdileni" nemá žádný projekt ani obálka.`); return o; }));
  const NAHLED = {};
  for (const j of ['cs', 'en']) for (const p of P) {
    NAHLED[`${j}p:${p.slug}`] = await sd.karta(p.slug, v(p.nazev, j), p, web.jmeno);
    if (p.stranky) await davka(p.obr, async o => { NAHLED[`${j}p:${p.slug}/${o.slug}`] = await sd.karta(o.slug, v(o.popis, j), { ...o, barva: o.barva2 }, web.jmeno); });
  }
  let stran = 0;

  for (const j of ['cs', 'en']) {
    const t = T[j], druhy = j === 'cs' ? 'en' : 'cs';
    const cesty = { cs: { domu: '', projekty: 'projekty/', omne: 'o-mne/' }, en: { domu: 'en/', projekty: 'en/projects/', omne: 'en/about/' } };
    const kam = (c, jj = j) => c.startsWith('p:') ? cesty[jj].projekty + c.slice(2) + '/' : cesty[jj][c];
    const strana = (c, { titul, popis, telo, barva = web.papir, trida = '' }) => {
      const tady = kam(c), K = '../'.repeat(tady.split('/').length - 1) || './', rel = x => K + x;
      const html = telo(rel), abs = x => adresa + '/' + x;
      pis(tady + 'index.html', `<!doctype html>
<html lang="${j}" data-paleta="${PALETA}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titul ? `${titul} – ${web.jmeno}` : web.jmeno)}</title>
<meta name="description" content="${esc(popis || v(web.popis, j))}">
<meta name="theme-color" content="${barva}">
<meta property="og:title" content="${esc(titul || web.jmeno)}"><meta property="og:description" content="${esc(popis || v(web.popis, j))}"><meta property="og:type" content="website">
${adresa ? `<link rel="canonical" href="${abs(tady)}"><link rel="alternate" hreflang="cs" href="${abs(kam(c, 'cs'))}"><link rel="alternate" hreflang="en" href="${abs(kam(c, 'en'))}"><meta property="og:url" content="${abs(tady)}"><meta property="og:image" content="${abs(NAHLED[j + c] ?? HLAVNI)}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="${rel('ikona.svg')}" type="image/svg+xml">
<link rel="preload" href="${rel(`f/${KLIC}-latin.woff2`)}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${rel(`s-${ver}.css`)}">
<script src="${rel(`s-${ver}.js`)}" defer></script>
<script>try{const s=sessionStorage,p=s.paleta,d=document;if(p){d.documentElement.dataset.paleta=p;if(p[0]==='g'&&s.paletaCss){const e=d.createElement('style');e.id='paleta';e.textContent=s.paletaCss;d.head.append(e)}}}catch{}</script>
<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"selector_matches":".snimek"}}]},"eagerness":"moderate"}]}</script>
</head>
<body class="${trida}">
<a class="preskocit" href="#obsah">${t.preskocit}</a>
<div class="palety" role="group" aria-label="${t.palety}" data-vychozi="${PALETA}" data-nazev="${t.paleta}">${Object.entries(PALETY).map(([k, q]) => `<button type="button" data-k="${k}" aria-pressed="${k === PALETA}" aria-label="${esc(v(q.nazev, j))}" title="${esc(v(q.nazev, j))}">${vzorek(q, DATA).map(x => `<b style="background:${x}"></b>`).join('')}</button>`).join('')}</div>
<header class="hlavicka">
<a class="logo" href="${rel(kam('domu'))}" aria-label="${esc(web.jmeno)}">${LOGO}</a>
<nav aria-label="${t.menu}"><a href="${rel(kam('projekty'))}"${c === 'projekty' ? ' aria-current="page"' : ''}>${t.projekty}</a><a href="${rel(kam('omne'))}"${c === 'omne' ? ' aria-current="page"' : ''}>${t.omne}</a><a class="jazyk" href="${rel(kam(c, druhy))}" hreflang="${druhy}" lang="${druhy}" aria-label="${t.jinak}">${t.kod}</a></nav>
</header>
<main id="obsah">${html}</main>
<footer class="paticka"><div class="more">${postava('lodky')}</div><div class="pata"><p>${esc(web.jmeno)}</p><p>${web.email ? `<a href="mailto:${esc(web.email)}">${esc(web.email)}</a>` : ''}${web.instagram ? `<a href="${esc(web.instagram)}" rel="me noopener">Instagram</a>` : ''}</p><a class="leith" href="https://www.leithresearch.org/" rel="noopener">${t.web} <span data-leith-mark>Leith Research</span></a></div></footer>
</body></html>`); stran++;
    };
    const img = (rel, o, sizes, alt = '', extra = 'loading="lazy"') => `<img src="${rel(`o/${o.id}-${o.sirky[Math.min(1, o.sirky.length - 1)]}.webp`)}" srcset="${o.sirky.map(s => `${rel(`o/${o.id}-${s}.webp`)} ${s}w`).join(', ')}" sizes="${sizes}" width="${o.w}" height="${o.h}" alt="${esc(alt)}" style="background:${o.barva}" decoding="async" ${extra}>`;
    const barvy = p => `style="--barva:${p.barva};--pismo:${p.pismo}" data-projekt="${p.slug}"`;
    const radek = p => [v(p.role, j), v(p.rok, j)].filter(Boolean).map(esc).join(', ');

    // barevné pole s postavou z obálky
    const pole = (rel, p, o, nad = '') => { const n = v(o.popis, j), im = img(rel, o, '(min-width:900px) 25vw, 50vw', n); return `<a class="obalka${n.length > 24 ? ' dlouhy' : ''}${o.kraj.split(' ').filter(Boolean).map(k => ' k-' + k).join('')}" style="--barva:${o.barva2};--pismo:${o.pismo}" href="${rel(kam(`p:${p.slug}/${o.slug}`))}">${nad ? `<span class="maly">${nad}</span>` : ''}<h2>${titulek(n)}</h2>${o.postava ? `<div class="postava postava-${o.postava}" data-p="${rel(`p/${o.postava}.html?${ver}`)}" aria-hidden="true"></div><noscript>${im}</noscript>` : im}</a>`; };

    strana('domu', { trida: 'uvod', telo: rel => `<h1 class="cist">${esc(web.jmeno)}</h1>
<div class="harmonika" style="--n:${uvod.length}">${uvod.map((p, i) => `<article class="pruh${i ? '' : ' otevreny'}" ${barvy(p).replace('style="', `style="--k:${i};`)}>
<div class="stitek" aria-hidden="true">${titulek(v(p.nazev, j))}</div>
<div class="vnitrek"><h2>${titulek(v(p.nazev, j))}</h2><p class="role">${radek(p)}</p>
${p.postava ? postava(p.postava) : p.obr[0] ? `<div class="postava foto">${img(rel, p.obr[0], '60vw')}</div>` : ''}
<div class="ukazky">${p.obr.slice(0, 4).map(o => img(rel, o, '200px')).join('')}</div></div>
<a class="cil" href="${rel(kam('p:' + p.slug))}"><span>${t.zobrazit}</span><span class="cist">: ${esc(v(p.nazev, j))}</span></a>
</article>`).join('')}</div>` });

    strana('projekty', { titul: t.projekty, telo: rel => `<h1 class="nadpis">${titulek(t.projekty)}</h1>
<ul class="dlazdice">${P.map(p => `<li ${barvy(p)}><a href="${rel(kam('p:' + p.slug))}">${p.postava ? postava(p.postava) : p.obr[0] ? `<div class="postava foto">${img(rel, p.obr[0], '(min-width:900px) 33vw, 100vw')}</div>` : ''}<h2>${titulek(v(p.nazev, j))}</h2><p>${radek(p)}</p></a></li>`).join('')}</ul>` });

    const lupa = n => `<dialog class="lupa" aria-label="${esc(n)}"><img alt=""><p></p><button class="zavrit" aria-label="${t.zavrit}">×</button><button class="pred" aria-label="${t.predchozi}">←</button><button class="po" aria-label="${t.nasledujici}">→</button></dialog>`;
    for (const p of P.filter(p => p.stranky)) p.obr.forEach((o, i) => {   // stránky jednotlivých obálek
      const n = v(o.popis, j), L = p.obr.length, edice = v(p.nazev, j);
      const udaje = [[t.role, esc(t.ilustrace)], [t.edice, `<a href="${'REL'}">${esc(edice)}</a>`], [t.klient, esc(v(p.klient, j))]].filter(x => x[1]);
      strana(`p:${p.slug}/${o.slug}`, { titul: n, popis: `${n}: ${t.ilustrace.toLowerCase()}, ${edice}${p.klient ? ', ' + v(p.klient, j) : ''}.`, barva: o.barva2, trida: 'projekt', telo: rel => `<div class="hero obal${o.kraj.split(' ').filter(Boolean).map(k => ' k-' + k).join('')}" style="--barva:${o.barva2};--pismo:${o.pismo}"><h1>${titulek(n)}</h1>${o.postava ? postava(o.postava) : `<div class="postava foto">${img(rel, o, '50vw', n, '')}</div>`}</div>
<div class="uvodnik"><a class="snimek original" href="${rel(`o/${o.id}-${o.sirky.at(-1)}.webp`)}" data-popis="${esc(n)}">${img(rel, o, '(min-width:820px) 52vw, 95vw', `${t.puvodni}: ${n}`)}</a>
<dl>${udaje.map(([a, b]) => `<div><dt>${a}</dt><dd>${b.replace('REL', rel(kam('p:' + p.slug)))}</dd></div>`).join('')}</dl></div>
${L > 2 ? `<nav class="sousede">${pole(rel, p, p.obr[(i + L - 1) % L], t.predchozi)}${pole(rel, p, p.obr[(i + 1) % L], t.nasledujici)}</nav>` : ''}${lupa(n)}` });
    });

    P.forEach((p, i) => {
      const dalsi = P[(i + 1) % P.length], nazev = v(p.nazev, j); let n = 0;
      const udaje = [[t.role, v(p.role, j)], [t.klient, v(p.klient, j)], [t.s, v(p.spoluprace, j)], [t.misto, v(p.misto, j)], [t.rok, v(p.rok, j)]].filter(x => x[1]);
      strana('p:' + p.slug, { titul: nazev, popis: [].concat(v(p.text, j))[0], barva: p.barva, trida: 'projekt', telo: rel => `<div class="hero" ${barvy(p)}><h1>${titulek(nazev)}</h1>${p.postava ? postava(p.postava) : p.obr[0] ? `<div class="postava foto">${img(rel, p.obr[0], '60vw', '', '')}</div>` : ''}</div>
<div class="uvodnik"><div class="text">${[].concat(v(p.text, j)).filter(Boolean).map(x => `<p>${odst(x)}</p>`).join('')}${(p.odkazy ?? []).map(o => `<p><a href="${esc(o.url)}" rel="noopener">${esc(v(o.text, j))}</a></p>`).join('')}</div>
<dl>${udaje.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>
${p.stranky ? `<div class="pole">${p.obr.map(o => pole(rel, p, o)).join('')}</div>` : p.galerie.map(g => `<section class="cast">${v(g.nazev, j) ? `<div class="casthlava"><h2>${titulek(v(g.nazev, j))}</h2>${v(g.text, j) ? `<p>${odst(v(g.text, j))}</p>` : ''}</div>` : ''}<div class="galerie ${p.mrizka === 'obalky' ? 'obalky' : ''}">${g.obr.map(o => { n++; const pop = v(o.popis, j), alt = pop || `${nazev}${v(g.nazev, j) ? ', ' + v(g.nazev, j) : ''}, ${t.obrazek} ${n}`; return `<a class="snimek" style="--p:${(o.w / o.h).toFixed(3)}" href="${rel(`o/${o.id}-${o.sirky.at(-1)}.webp`)}" data-popis="${esc(pop)}">${img(rel, o, p.mrizka === 'obalky' ? '(min-width:900px) 20vw, 45vw' : '(min-width:900px) 45vw, 95vw', alt)}</a>`; }).join('')}</div></section>`).join('')}
${p.foto ? `<p class="autori">${esc(v(p.foto, j))}</p>` : ''}
${lupa(nazev)}
${dalsi !== p ? `<a class="dalsi" ${barvy(dalsi)} href="${rel(kam('p:' + dalsi.slug))}"><span class="maly">${t.dalsi}</span>${titulek(v(dalsi.nazev, j))}${postava(dalsi.postava)}</a>` : ''}` });
    });

    const o = web.omne, s = o.seznam;
    strana('omne', { titul: t.omne, barva: o.barva, trida: 'omne', telo: () => `<div class="hero" ${barvy({ ...o, slug: 'o-mne' })}><h1>${titulek(t.omne)}</h1><div class="text">${[].concat(v(o.text, j)).map(x => `<p>${odst(x)}</p>`).join('')}${web.email ? `<p><a href="mailto:${esc(web.email)}">${esc(web.email)}</a></p>` : ''}${web.instagram ? `<p><a href="${esc(web.instagram)}" rel="me noopener">Instagram</a></p>` : ''}</div>${postava(o.postava)}</div>
${s?.polozky?.length ? `<section class="seznam"><h2>${titulek(v(s.nadpis, j))}</h2><p>${esc(v(s.uvod, j))}</p><ul>${s.polozky.map(x => `<li><span>${esc(x.rok)}</span><a href="${esc(x.url)}" rel="noopener">${esc(v(x.nazev, j))}</a></li>`).join('')}</ul></section>` : ''}` });

    if (j === 'cs') pis('404.html', `<!doctype html><html lang="cs" data-paleta="${PALETA}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404 – ${esc(web.jmeno)}</title><base href="${adresa ? new URL(adresa + '/').pathname : '/'}"><link rel="icon" href="ikona.svg"><link rel="stylesheet" href="s-${ver}.css"><script src="s-${ver}.js" defer></script></head><body><main><div class="hero ztraceno" style="--barva:#377a2f;--pismo:#ded6d3"><h1>${titulek(t.nenalezeno)}</h1>${postava('ovce')}<p class="text"><a href="./">${t.zpet} / ${T.en.zpet}</a></p></div></main></body></html>`);
  }
  if (process.argv.includes('--sleduj')) srovnani(web, ver);
  pis('.nojekyll', ''); if (adresa) pis('robots.txt', 'User-agent: *\nAllow: /\n');
  console.log(`Hotovo: ${P.length} projektů, ${P.reduce((a, p) => a + p.obr.length, 0)} obrázků, ${stran} stránek za ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

// http://localhost:4321/pisma/ – stejné logo a titulky ve všech písmech vedle sebe (jen v náhledu, nezveřejňuje se)
function srovnani(web, ver) {
  const U = [['#252350', '#ded6d3', 'vzducholod', 'Dobrodruh'], ['#c58c81', '#1b1938', 'rikki-tikki-tavi', 'Trosečníci z Vlaštovky']];
  for (const k in PISMA) for (const f of pismoSoubory(k)) { fs.mkdirSync(`${VEN}/f`, { recursive: true }); fs.copyFileSync(`src/fonts/${f}`, `${VEN}/f/${f}`); }
  const akt = web.pismo ?? 'fraunces';
  pis('pisma/index.html', `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Písma – srovnání</title><base href="../"><link rel="stylesheet" href="s-${ver}.css"><script src="s-${ver}.js" defer></script><style>
${Object.keys(PISMA).map(k => pismoCss(k, `.v-${k}`)).join('\n').replaceAll('url(f/', 'url(../f/')}
.varianta{font-family:var(--text),sans-serif;border-top:4px solid}.varianta .logo{font-size:calc(clamp(34px,6vw,92px)*var(--meritko));padding:26px var(--kraj) 10px}.varianta>p{padding:0 var(--kraj) 22px}.dve{display:grid;grid-template-columns:1fr 1fr}.dve a{position:relative;height:330px;background:var(--barva);color:var(--pismo);padding:26px var(--kraj);text-decoration:none;font-size:clamp(30px,5vw,78px);--vejde:44vw}.dve .postava{position:absolute;inset:38% 5% 6% 45%}</style></head><body>
${Object.entries(PISMA).map(([k, p]) => { const f = pismo(k); return `<section class="varianta v-${k}"><span class="logo">${f.logo(web.jmeno)}</span><p><b>${p.nazev}</b>${k === akt ? ' (teď na webu)' : ''}. Navrhuju architekturu a scénografii festivalů, interiéry, kreslím a dělám obálky audioknih. Ve web.json: "pismo": "${k}"</p><div class="dve">${U.map(([b, c, n, t]) => `<a class="dalsi-v dlazdice-v" style="--barva:${b};--pismo:${c}">${f.titulek(t)}${postava(n)}</a>`).join('')}</div></section>`; }).join('')}</body></html>`.replaceAll('url(../f/', 'url(f/'));
}

await postav();
if (process.argv.includes('--sleduj')) {
  const MIME = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
  http.createServer((q, r) => {
    let u = path.normalize(decodeURIComponent(q.url.split('?')[0])); if (u.endsWith('/')) u += 'index.html';
    let f = path.join(VEN, u); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { r.writeHead(302, { location: q.url + '/' }); return r.end(); }
    const ok = fs.existsSync(f); if (!ok) f = `${VEN}/404.html`;
    if (!fs.existsSync(f)) { r.writeHead(503); return r.end(); }
    r.writeHead(ok ? 200 : 404, { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(r);
  }).listen(process.env.PORT || 4321, '127.0.0.1', () => console.log(`Náhled: http://localhost:${process.env.PORT || 4321}`));
  let c, bezi = false; const znovu = () => { clearTimeout(c); c = setTimeout(async () => { if (bezi) return znovu(); bezi = true; try { await postav(); } catch (e) { console.error(e.message); } bezi = false; }, 400); };
  for (const d of ['projekty', 'postavy', 'src']) fs.watch(d, { recursive: true }, znovu); fs.watch('web.json', znovu);
}
