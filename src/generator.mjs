// Vymýšlí další palety podle pořadového čísla: stejné číslo = vždy stejná paleta. Běží při stavbě i v prohlížeči,
// proto tu nesmí být import. D = { papir, inkoust, projekty: [{ slug, barva, pismo, uvod, kresba: [barvy v postavě] }] }.
export const mista = (q, p) => { const z = q.projekty?.[p.slug] ?? {}, barva = z.barva ?? p.barva; return { barva, pismo: z.pismo ?? p.pismo, kresba: barva === p.barva ? z.kresba : { [p.barva]: barva, ...z.kresba } }; };   // místa v barvě pozadí se přebarví s ním
export const vzorek = (q, D) => [q.papir ?? D.papir, ...D.projekty.filter(p => p.uvod).map(p => mista(q, p).barva), q.voda ?? '#017960'];
export const pravidla = (k, q, D) => {
  const tady = `:root[data-paleta="${k}"]`;
  return [`${tady}{--papir:${q.papir ?? D.papir};--inkoust:${q.inkoust ?? D.inkoust};--voda:${q.voda ?? '#017960'}}`, ...D.projekty.flatMap(p => {
    const z = mista(q, p), kde = `${tady} [data-projekt="${p.slug}"]`;
    return [`${kde}{--barva:${z.barva}!important;--pismo:${z.pismo}!important}`, ...Object.entries(z.kresba ?? {}).map(([a, b]) => `${kde} .platno [fill="${a}"]{fill:${b}}`)];
  })].join('\n');
};
export const vymysli = (n, D) => {
  // barvy v OKLCH: světlost, sytost, odstín
  const lin = x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4, rgb = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  const zHex = h => {
    const [r, g, b] = rgb(h), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
  };
  const naHex = ([L, C, H]) => {
    for (; ; C = C < .004 ? 0 : C * .94) {
      const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
      const c = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
      if (!C || c.every(x => x > -.0005 && x < 1.0005)) return '#' + c.map(x => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055)).toString(16).padStart(2, '0'); }).join('');
    }
  };
  const jas = h => { const [r, g, b] = rgb(h); return .2126 * r + .7152 * g + .0722 * b; }, kontrast = (a, b) => { a = jas(a); b = jas(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  const mez = (x, a, b) => Math.min(b, Math.max(a, x)), uhel = (a, b) => Math.abs((a - b + 540) % 360 - 180);
  // posouvá světlost od pozadí, dokud není barva dost čitelná; nejdřív směrem, kterým už je
  const citelne = (c, poz, chci) => {
    const smer = c[0] >= zHex(poz)[0] ? 1 : -1; let nej = naHex(c);
    for (const s of [smer, -smer]) for (let L = c[0]; L >= 0 && L <= 1; L += s * .02) { const h = naHex([L, c[1], c[2]]), k = kontrast(h, poz); if (k >= chci) return h; if (k > kontrast(nej, poz)) nej = h; }
    const kraj = kontrast('#ffffff', poz) > kontrast('#000000', poz) ? '#ffffff' : '#000000'; return kontrast(nej, poz) >= chci ? nej : kraj;
  };
  let a = n * 2654435761 >>> 0; const nah = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // základní odstín se točí zlatým úhlem, takže sousední palety jsou vždy jiné; nálada a souzvuk se střídají
  const h0 = (n * 137.508 + 20) % 360, nalada = ['syta', 'tlumena', 'svetla', 'syta', 'nocni'][n % 5], posun = { syta: 0, tlumena: -.01, svetla: .16, nocni: -.17 }[nalada], sila = { syta: .145, tlumena: .075, svetla: .075, nocni: .085 }[nalada];
  const odstiny = [[0, 35, 180, 215], [0, 120, 240], [0, 30, 60, 200], [0, 150, 210], [0, 90, 180, 270]][Math.floor(nah() * 5)].map(x => (h0 + x + nah() * 14 - 7 + 360) % 360), noc = nalada === 'nocni';
  const tmava = [noc ? .2 : .27 + nah() * .05, .06, h0], svetla = [.91 + nah() * .045, .012 + nah() * .022, nah() < .6 ? 85 : h0];
  const papir = naHex(noc ? tmava : svetla), inkoust = naHex(noc ? svetla : tmava);
  const prirozena = h => .62 + .2 * Math.cos((h - 100) * Math.PI / 180);   // žlutá je hezká světlá, modrá tmavá
  const uzite = odstiny.map(() => 0); let minule = -1, pred = null;
  const projekty = Object.fromEntries(D.projekty.map(p => {
    const puv = zHex(p.barva); let L = mez(puv[0] + posun, noc ? .27 : .26, .9);
    const i = odstiny.map((h, i) => [Math.abs(L - prirozena(h)) * 1.3 + (i === minule ? .5 : 0) + uzite[i] * .16 + nah() * .12, i]).sort((x, y) => x[0] - y[0])[0][1]; uzite[i]++; minule = i;
    const H = odstiny[i], C = sila * (L < .35 ? .6 : 1) * (puv[1] < .035 ? .45 : .85 + nah() * .3);
    if (pred && Math.abs(L - pred[0]) < .07 && uhel(H, pred[2]) < 50) L = mez(L + (L > .6 ? -.1 : .1), .24, .92);
    pred = [L, C, H]; const barva = naHex(pred), skupiny = [], kresba = {};
    const jine = odstiny.filter(h => uhel(h, H) > 25);
    for (const f of p.kresba) if (f !== p.barva) {
      const o = zHex(f), chci = Math.min(2.6, Math.max(1.35, kontrast(f, p.barva) * .85));
      if (o[0] > .8 && o[1] < .05) kresba[f] = kontrast('#ffffff', barva) < 1.9 ? '#ffffff' : citelne([.94, .02, svetla[2]], barva, chci);   // na světlém pozadí čistě bílá, ne šedá
      else if (o[0] < .33) kresba[f] = citelne([noc ? .17 : tmava[0], .06, h0], barva, chci);
      else { let g = skupiny.findIndex(h => uhel(h, o[2]) < 22); if (g < 0) g = skupiny.push(o[2]) - 1; const h = jine[g % jine.length] ?? (H + 180) % 360; kresba[f] = citelne([mez(o[0] + posun / 2 + (prirozena(h) - prirozena(o[2])) * .35, .25, .92), Math.max(sila, .09) * Math.min(1.1, o[1] / .11), h], barva, chci); }
    }
    const [x, y] = [tmava, svetla].sort((x, y) => kontrast(naHex(y), barva) - kontrast(naHex(x), barva));
    return [p.slug, { barva, pismo: citelne(x, barva, 4.6), kresba }];
  }));
  const voda = citelne([noc ? .68 : .46, sila, odstiny[1]], papir, 4.6);
  return { papir, inkoust, voda, projekty };
};
