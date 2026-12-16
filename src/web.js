(() => {
  const $ = s => document.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], klid = matchMedia('(prefers-reduced-motion: reduce)');

  // PALETY: nahoře je jich vždy právě tolik, kolik se vejde. Za hotovými (src/palety.json) pokračují vymyšlené (src/generator.mjs).
  // Volba drží, dokud je karta otevřená; nasazení před vykreslením dělá <head>.
  const html = document.documentElement, lista = $('.palety');
  if (lista) {
    const { D, vymysli, vzorek, pravidla } = PALETY, tlacitka = $$('button', lista), hotove = tlacitka.length;
    const cislo = k => /^g[1-9]\d{0,5}$/.test(k) ? hotove - 1 + +k.slice(1) : tlacitka.findIndex((b, i) => i < hotove && b.dataset.k === k);
    const tlacitko = i => tlacitka[i] ??= (() => {
      const n = i - hotove + 1, b = document.createElement('button'); b.type = 'button'; b.dataset.k = 'g' + n; b.title = `${lista.dataset.nazev} ${i + 1}`; b.setAttribute('aria-label', b.title);
      b.append(...vzorek(vymysli(n, D), D).map(x => { const e = document.createElement('b'); e.style.background = x; return e; })); return b;
    })();
    let vybrana = -1, kolik = 0;
    const nasad = i => {
      const k = tlacitko(i).dataset.k; let css = '';
      if (i >= hotove) { const s = document.getElementById('paleta') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'paleta' })); css = pravidla(k, vymysli(i - hotove + 1, D), D); if (s.textContent !== css) s.textContent = css; }
      html.dataset.paleta = k; vybrana = i; tlacitka.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); return css;
    };
    // zvolená je vidět vždy: když se okno zúží a nevešla by se, vezme si poslední místo
    const rozmisti = () => {
      const s = getComputedStyle(lista).gridTemplateColumns.split(' ').length, rada = Array.from({ length: s }, (_, i) => i); if (vybrana >= s) rada[s - 1] = vybrana;
      const ted = rada.map(tlacitko); ted.forEach((b, i) => b.setAttribute('aria-pressed', rada[i] === vybrana)); if (kolik !== s || ted.some((b, i) => lista.children[i] !== b)) lista.replaceChildren(...ted); kolik = s;
    };
    const i0 = cislo(html.dataset.paleta); nasad(i0 < 0 ? cislo(lista.dataset.vychozi) : i0); rozmisti(); new ResizeObserver(rozmisti).observe(lista);
    lista.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const i = tlacitka.indexOf(b);
      const zmen = () => { const css = nasad(i); try { sessionStorage.paleta = b.dataset.k; sessionStorage.paletaCss = css; } catch {} };
      document.startViewTransition && !klid.matches ? document.startViewTransition(zmen) : zmen();
    });
  }

  // LOGO: O je v klidu písmeno. Jednou za 7–11 s předvede kousek; nejčastěji se překulí na bok a je z něj oko.
  // Laser spustí: doscrollování úplně nahoru (pokaždé), ťuknutí do prázdna (střelí tam), třesení myší (dvě rány) a dlouho nehybná myš.
  const logo = document.querySelector('.logo');
  if (logo) {
    const ceka = ms => new Promise(r => setTimeout(r, ms)), O = logo.querySelector('.prstenec svg'), z = logo.querySelector('.zornice');
    let hraje = false, mys = null, n = 0, pohyb = 0, rana = -1e9, nudi = true, dole = false, posledni = null, otocky = [], ox = 0, smer = 0;
    const trik = async (c, ms) => { if (hraje || klid.matches) return; hraje = true; logo.classList.add(c); await ceka(ms); logo.classList.remove(c); hraje = false; };
    // oko: překulit, rozhlédnout se za myší (nebo zleva doprava), případně se pohoupat nebo vystřelit, mrknout a zpátky.
    // cil = pevný bod místo myši, ran = kolik výstřelů. Smyčka běží jen po tu dobu.
    const styl = n => parseFloat(getComputedStyle(logo.querySelector('.herec')).getPropertyValue(n)), mrk = async () => { logo.classList.add('l-mrk'); await ceka(120); logo.classList.remove('l-mrk'); await ceka(180); };
    const oko = async ({ cil = null, ran = 0, houpat = false } = {}) => {
      const r = O?.getBoundingClientRect(); if (hraje || klid.matches || document.hidden || !r || r.bottom < 0) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2; let m = cil ?? mys;
      if (ran && (!m || Math.hypot(m.x - cx, m.y - cy) < 90)) return; hraje = true;
      const em = parseFloat(getComputedStyle(logo).fontSize), bok = styl('--bok') * Math.PI / 180, plna = Math.hypot(innerWidth, innerHeight), T = logo.querySelector('.tecka svg');   // paprsek začíná vždy ve skutečné poloze tečky
      // krajní polohy zorničky ve 24 směrech (spočítané v src/pismo.mjs), aby se nikdy nedotkla okraje; souřadnice jsou v ležícím O
      const dosah = getComputedStyle(logo.querySelector('.herec')).getPropertyValue('--dosah').split(',').map(p => p.trim().split(' ').map(Number)), D = dosah.length;
      const kam = (dx, dy) => { const q = ((Math.atan2(dy, dx) - bok) / (2 * Math.PI) % 1 + 1) % 1 * D, i = Math.floor(q) % D, f = q - Math.floor(q), a = dosah[i], b = dosah[(i + 1) % D]; return [0, 1].map(n => (a[n] + (b[n] - a[n]) * f) * em / 1000); };
      let px = 0, py = 0, bezi = true, laser = null, start = 0, pred = performance.now(); const t0 = pred;
      const krok = t => {
        if (!bezi) return; const dt = Math.min(50, Math.max(0, t - pred)), k = 1 - Math.exp(-dt / (ran ? 60 : 130)); pred = t; m = cil ?? mys ?? (ran ? m : null);
        let tx, ty; if (m) { const s = Math.min(1, Math.hypot(m.x - cx, m.y - cy) / 90); [tx, ty] = kam(m.x - cx, m.y - cy).map(v => v * s); } else { const w = Math.sin((t - t0) / 480); [tx, ty] = kam(w, 0).map(v => v * Math.abs(w)); }
        px += (tx - px) * k; py += (ty - py) * k; z.style.transform = `translate(${px.toFixed(2)}px,${py.toFixed(2)}px)`;
        if (laser && m) {
          const q = Math.max(0, t - start) / 420, a = Math.min(1, q / .3), o = Math.min(1, Math.max(0, (q - .55) / .45)), e = T.getBoundingClientRect(), sx = scrollX, sy = scrollY, x = e.left + e.width / 2 + sx, y = e.top + e.height / 2 + sy, X = m.x + sx, Y = m.y + sy, L = Math.hypot(X - x, Y - y), u = Math.atan2(Y - y, X - x), [i, b] = laser.children, v = Math.min(1, Math.max(0, (q - .28) / 1.1));
          i.style.transform = `translate(${x + Math.cos(u) * L * o}px,${y + Math.sin(u) * L * o}px) rotate(${u}rad) scaleX(${Math.max(0, L * (a - o)) / plna})`;
          b.style.transform = `translate(${X}px,${Y}px) rotate(${v * 90}deg) scale(${Math.sin(v * Math.PI) * 1.1})`;
        }
        requestAnimationFrame(krok);
      };
      logo.classList.add('l-oko'); requestAnimationFrame(krok); await ceka(960); logo.classList.add('l-hotovo');
      if (ran) {
        logo.classList.add('l-pali'); await ceka(220);
        if (T.getBoundingClientRect().top > 0) {
          const l = document.createElement('div'); l.className = 'laser'; l.style.setProperty('--plna', plna + 'px'); l.innerHTML = '<i></i><b></b>'; l.setAttribute('aria-hidden', 'true'); document.body.append(l);
          for (let j = 0; j < ran; j++) { start = performance.now(); laser = l; await ceka(j < ran - 1 ? 480 : 600); }
          laser = null; l.remove(); rana = performance.now();
        }
        logo.classList.remove('l-pali'); await ceka(150);
      } else if (houpat) { logo.classList.add('l-houpe'); await ceka(1500); mrk(); await ceka(1500); logo.classList.remove('l-houpe'); }
      else { await ceka(900); await mrk(); await ceka(800); }
      await mrk(); logo.classList.remove('l-hotovo', 'l-oko'); await ceka(180); bezi = false; z.style.transform = ''; await ceka(750); hraje = false;
    };
    const strel = o => oko({ ran: 1, ...o });
    const odpocal = ms => performance.now() - rana > ms;   // ať to není moc

    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const t = performance.now(), dx = e.clientX - ox; pohyb = t; nudi = false; if (mys) { mys.x = e.clientX; mys.y = e.clientY; } else mys = { x: e.clientX, y: e.clientY };
      if (Math.abs(dx) > 24) {   // třesení: pět obratů do stran během 0,9 s
        if (smer && Math.sign(dx) !== smer) { otocky.push(t); if (otocky.length > 5) otocky.shift(); if (otocky.length === 5 && t - otocky[0] < 900 && odpocal(6000)) { otocky = []; strel({ ran: 2 }); } }
        smer = Math.sign(dx); ox = e.clientX;
      }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mys = null; });
    // nehybná myš: jednou za každou pauzu
    setInterval(() => { if (!nudi && mys && !hraje && performance.now() - pohyb > 6000) { nudi = true; if (odpocal(15000)) strel(); } }, 1000);
// zpátky nahoře: když zrovna běží jiný kousek, počká se na něj. Bez myši se střílí tam, kde byl naposled prst.
    addEventListener('pointerdown', e => { posledni = { x: e.clientX, y: e.clientY }; }, { passive: true });
    const nahore = async () => {
      if (cekaRana) return; cekaRana = true; await ceka(120); while (hraje) await ceka(120); cekaRana = false; if (scrollY > 3) return;
      const r = O.getBoundingClientRect(), blizko = mys && Math.hypot(mys.x - r.left, mys.y - r.top) < 130;
      strel({ cil: mys && !blizko ? null : !mys && posledni || { x: innerWidth * .6, y: innerHeight * .6 } });
    };
    let cekaRana = false, posun = 0, tah = 0;
    addEventListener('scroll', () => { const y = scrollY; posun = performance.now(); if (y > 16) dole = true; else if (dole && y < 2) { dole = false; nahore(); } }, { passive: true });
    // když už nahoře jsme a někdo dál točí kolečkem nahoru (na velké obrazovce není kam posouvat)
    addEventListener('wheel', e => { const t = performance.now(); if (scrollY > 1 || e.deltaY >= 0) { tah = 0; return; } if (t - posun > 900 && (tah -= e.deltaY) > 80 && odpocal(4000)) { tah = 0; nahore(); } }, { passive: true });
    addEventListener('click', e => { if (e.detail && !e.defaultPrevented && !e.target.closest('a,button,dialog,.palety') && !String(getSelection()) && odpocal(900)) strel({ cil: { x: e.clientX, y: e.clientY } }); });

    const PORADI = [() => oko({ houpat: true }), () => trik('l-skok', 850), () => trik('l-kolo', 3300), () => oko(), () => trik('l-vlna', 1400), () => oko({ houpat: true }), () => trik('l-slunce', 2200)];
    const dal = () => { if (!document.hidden && scrollY < 80) PORADI[n++ % PORADI.length](); setTimeout(dal, 7000 + Math.random() * 4000); };
    setTimeout(dal, 2500);
    logo.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') trik('l-skok', 850); });
    let dotyk = false; logo.addEventListener('pointerdown', e => { dotyk = e.pointerType === 'touch'; });
    logo.addEventListener('click', e => { if (dotyk && !klid.matches && !hraje) { e.preventDefault(); trik('l-skok', 850); setTimeout(() => { location.href = logo.href; }, 620); } });
  }

  // POSTAVY: hýbou se, jen když jsou vidět a karta je aktivní
  const vidi = new Set(), io = new IntersectionObserver(z => z.forEach(({ target: t, isIntersecting: i }) => { i ? vidi.add(t) : vidi.delete(t); t.classList.toggle('hraje', i && !document.hidden); }));
  $$('.postava').forEach(p => io.observe(p));
  document.addEventListener('visibilitychange', () => vidi.forEach(p => p.classList.toggle('hraje', !document.hidden)));

  // postavy na obálkách se stáhnou, až když se k nim blížíme
  const sklad = new IntersectionObserver(z => z.forEach(({ target: t, isIntersecting: i }) => {
    if (!i) return; sklad.unobserve(t);
    fetch(t.dataset.p).then(r => r.ok ? r.text() : Promise.reject()).then(h => { t.innerHTML = h; }).catch(() => { t.outerHTML = t.nextElementSibling?.textContent ?? ''; });
  }), { rootMargin: '600px' });
  $$('.postava[data-p]').forEach(p => sklad.observe(p));

  // HARMONIKA: myš otevře najetím, klávesnice fokusem, dotyk prvním ťuknutím (druhé vede na projekt)
  const h = document.querySelector('.harmonika');
  if (h) {
    const pruhy = $$('.pruh', h), uzke = matchMedia('(max-width: 820px)');
    const otevri = p => { if (!p.classList.contains('otevreny')) pruhy.forEach(q => q.classList.toggle('otevreny', q === p)); };
    const mira = () => { const u = h.clientWidth / (pruhy.length + 7.5); if (uzke.matches) { h.style.removeProperty('--u'); h.style.removeProperty('--maly'); } else { h.style.setProperty('--u', u.toFixed(3) + 'px'); h.style.setProperty('--maly', ((u - 16) / (u * 8.5 * .58)).toFixed(3)); } };
    mira(); addEventListener('resize', mira);
    let cekani, tuk = null;
    pruhy.forEach(p => {
      p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !uzke.matches) { clearTimeout(cekani); cekani = setTimeout(otevri, 70, p); } });
      p.addEventListener('pointerleave', () => clearTimeout(cekani));
      p.addEventListener('pointerdown', () => { tuk = p.classList.contains('otevreny') ? null : p; });
      p.addEventListener('focusin', () => { if (p.querySelector('.cil').matches(':focus-visible')) otevri(p); });
      p.querySelector('.cil').addEventListener('click', e => { if (tuk === p && e.detail) { e.preventDefault(); clearTimeout(cekani); otevri(p); if (uzke.matches) setTimeout(() => p.scrollIntoView({ block: 'nearest', behavior: klid.matches ? 'auto' : 'smooth' }), 520); } tuk = null; });
    });
  }

  // LUPA
  const l = document.querySelector('.lupa'), s = $$('.snimek');
  if (l && s.length) {
    if (s.length < 2) l.querySelectorAll('.pred,.po').forEach(b => { b.hidden = true; });
    const im = l.querySelector('img'), po = l.querySelector('p'); let k = 0, x0 = null;
    const ukaz = i => { k = (i + s.length) % s.length; const a = s[k]; im.src = a.href; im.alt = a.querySelector('img').alt; po.textContent = [a.dataset.popis, s.length > 1 && `${k + 1} / ${s.length}`].filter(Boolean).join(', '); new Image().src = s[(k + 1) % s.length].href; };
    s.forEach((a, i) => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); ukaz(i); l.showModal(); }));
    l.querySelector('.zavrit').onclick = () => l.close(); l.querySelector('.pred').onclick = () => ukaz(k - 1); l.querySelector('.po').onclick = () => ukaz(k + 1);
    l.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') ukaz(k - 1); if (e.key === 'ArrowRight') ukaz(k + 1); });
    l.addEventListener('click', e => { if (e.target === l) l.close(); });
    l.addEventListener('pointerdown', e => { x0 = e.clientX; }); l.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 60) ukaz(k + (e.clientX < x0 ? 1 : -1)); x0 = null; });
    l.addEventListener('close', () => { im.removeAttribute('src'); s[k].focus(); });
  }
})();
