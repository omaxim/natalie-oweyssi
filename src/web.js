(() => {
  const $$ = (s, e = document) => [...e.querySelectorAll(s)], klid = matchMedia('(prefers-reduced-motion: reduce)');

  // PALETY: výběr barev nahoře; drží se, dokud je karta otevřená (nasazení před vykreslením dělá <head>)
  const html = document.documentElement, barvy = $$('.palety button');
  const oznac = k => barvy.forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  if (barvy.length) {
    const vychozi = barvy.find(b => b.getAttribute('aria-pressed') === 'true').dataset.k;
    if (!barvy.some(b => b.dataset.k === html.dataset.paleta)) html.dataset.paleta = vychozi;
    oznac(html.dataset.paleta); const lista = barvy[0].parentNode, b0 = barvy.find(b => b.dataset.k === html.dataset.paleta); if (b0.offsetLeft + b0.offsetWidth > lista.clientWidth) lista.scrollLeft = b0.offsetLeft - 20;
    barvy.forEach(b => b.addEventListener('click', () => {
      const zmen = () => { html.dataset.paleta = b.dataset.k; oznac(b.dataset.k); }; try { sessionStorage.paleta = b.dataset.k; } catch {}
      document.startViewTransition && !klid.matches ? document.startViewTransition(zmen) : zmen();
    }));
  }

  // LOGO: O je oko. Lehce se kouká za myší, každých pár sekund mrkne a jednou za 7–11 s předvede nějaký kousek. Laser spustí:
  // doscrollování úplně nahoru (pokaždé), ťuknutí do prázdna (střelí tam), třesení myší (dvě rány) a dlouho nehybná myš.
  const logo = document.querySelector('.logo');
  if (logo) {
    const ceka = ms => new Promise(r => setTimeout(r, ms)), O = logo.querySelector('.prstenec svg'), z = logo.querySelector('.zornice');
    let hraje = false, mys = null, n = 0, pohyb = 0, rana = -1e9, nudi = true, dole = false, posledni = null, otocky = [], ox = 0, smer = 0;
    const trik = async (c, ms) => { if (hraje || klid.matches) return; hraje = true; logo.classList.add(c); await ceka(ms); logo.classList.remove(c); hraje = false; };
    // krajní poloha zorničky daným směrem (spočítaná v src/pismo.mjs), aby se nikdy nedotkla okraje oka
    const dosah = (z?.style.getPropertyValue('--dosah') || '0 0').split(',').map(p => p.trim().split(' ').map(Number));
    const kam = (dx, dy, em) => { const q = (Math.atan2(dy, dx) / (2 * Math.PI) + 1) % 1 * dosah.length, i = Math.floor(q) % dosah.length, f = q - Math.floor(q), a = dosah[i], b = dosah[(i + 1) % dosah.length]; return [0, 1].map(n => (a[n] + (b[n] - a[n]) * f) * em / 1000); };
    const velikost = () => parseFloat(getComputedStyle(logo).fontSize);
    // lehké sledování myši: nejvýš 12x za sekundu se nastaví cíl, plynulý přechod k němu udělá CSS
    let mira = null, kdy = 0;
    const sleduj = () => {
      if (hraje || klid.matches || !O) return; if (!mys) { z.style.transform = ''; return; }
      const t = performance.now(); if (!mira || t - mira.t > 1000) { const r = O.getBoundingClientRect(); mira = { t, x: r.left + r.width / 2, y: r.top + r.height / 2, em: velikost() }; }
      if (mira.y < 0) return;
      const dx = mys.x - mira.x, dy = mys.y - mira.y, k = .8 * Math.min(1, Math.hypot(dx, dy) / 120), [x, y] = kam(dx, dy, mira.em); z.style.transform = `translate(${(x * k).toFixed(2)}px,${(y * k).toFixed(2)}px)`;
    };
    // výstřel: oko se podívá na cíl, zčervená a střelí. cil = pevný bod, jinak myš; ran = kolik výstřelů.
    // Smyčka běží jen při výstřelu a rozměry měří jednou.
    const strel = async ({ cil = null, ran = 1 } = {}) => {
      const r = O?.getBoundingClientRect(); if (hraje || klid.matches || document.hidden || !r || r.bottom < 0 || !(cil ?? mys)) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, em = velikost(), plna = Math.hypot(innerWidth, innerHeight), y0 = scrollY;
      if (Math.hypot((cil ?? mys).x - cx, (cil ?? mys).y - cy) < 90) return; hraje = true;
      let px = 0, py = 0, bezi = true, laser = null, start = 0, pred = performance.now(), m = cil ?? mys;
      const krok = t => {
        if (!bezi) return; const dt = Math.min(50, Math.max(0, t - pred)), k = 1 - Math.exp(-dt / 60); pred = t; m = cil ?? mys ?? m;
        const [tx, ty] = kam(m.x - cx, m.y - cy, em); px += (tx - px) * k; py += (ty - py) * k; z.style.transform = `translate(${px.toFixed(2)}px,${py.toFixed(2)}px)`;
        if (laser) {
          const q = Math.max(0, t - start) / 420, a = Math.min(1, q / .3), o = Math.min(1, Math.max(0, (q - .55) / .45)), x = cx + px, y = cy + py, L = Math.hypot(m.x - x, m.y - y), u = Math.atan2(m.y - y, m.x - x), [i, b] = laser.children, v = Math.min(1, Math.max(0, (q - .28) / 1.1));
          i.style.transform = `translate(${x + Math.cos(u) * L * o}px,${y + Math.sin(u) * L * o}px) rotate(${u}rad) scaleX(${Math.max(0, L * (a - o)) / plna})`;
          b.style.transform = `translate(${m.x}px,${m.y}px) rotate(${v * 90}deg) scale(${Math.sin(v * Math.PI) * 1.1})`;
        }
        requestAnimationFrame(krok);
      };
      z.style.transition = 'none'; requestAnimationFrame(krok); await ceka(240); logo.classList.add('l-pali'); await ceka(220);
      if (Math.abs(scrollY - y0) < 4) {
        const l = document.createElement('div'); l.className = 'laser'; l.style.setProperty('--plna', plna + 'px'); l.innerHTML = '<i></i><b></b>'; l.setAttribute('aria-hidden', 'true'); document.body.append(l);
        for (let j = 0; j < ran; j++) { start = performance.now(); laser = l; await ceka(j < ran - 1 ? 480 : 600); }
        laser = null; l.remove(); rana = performance.now();
      }
      logo.classList.remove('l-pali'); logo.classList.add('l-mrk'); await ceka(120); logo.classList.remove('l-mrk'); bezi = false; z.style.transition = ''; hraje = false; mira = null; sleduj();
    };
    const odpocal = ms => performance.now() - rana > ms;   // ať to není moc

    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const t = performance.now(), dx = e.clientX - ox; pohyb = t; nudi = false; if (mys) { mys.x = e.clientX; mys.y = e.clientY; } else mys = { x: e.clientX, y: e.clientY };
      if (t - kdy > 80) { kdy = t; setTimeout(sleduj, 80); }
      if (Math.abs(dx) > 24) {   // třesení: pět obratů do stran během 0,9 s
        if (smer && Math.sign(dx) !== smer) { otocky.push(t); if (otocky.length > 5) otocky.shift(); if (otocky.length === 5 && t - otocky[0] < 900 && odpocal(6000)) { otocky = []; strel({ ran: 2 }); } }
        smer = Math.sign(dx); ox = e.clientX;
      }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mys = null; sleduj(); });
    // nehybná myš: jednou za každou pauzu
    setInterval(() => { if (!nudi && mys && !hraje && performance.now() - pohyb > 6000) { nudi = true; if (odpocal(15000)) strel(); } }, 1000);
// zpátky nahoře: když zrovna běží jiný kousek, počká se na něj. Bez myši se střílí tam, kde byl naposled prst.
    addEventListener('pointerdown', e => { posledni = { x: e.clientX, y: e.clientY }; }, { passive: true });
    const nahore = async () => { await ceka(120); while (hraje) await ceka(120); if (scrollY < 4) strel({ cil: mys ? null : posledni ?? { x: innerWidth * .6, y: innerHeight * .6 } }); };
    addEventListener('scroll', () => { const y = scrollY; if (y > 50) dole = true; else if (dole && y < 2) { dole = false; nahore(); } }, { passive: true });
    addEventListener('click', e => { if (e.detail && !e.defaultPrevented && !e.target.closest('a,button,dialog,.palety') && !String(getSelection()) && odpocal(900)) strel({ cil: { x: e.clientX, y: e.clientY } }); });

    // mrkání: každé 3–7 s, občas dvakrát po sobě
    const mrk = async () => {
      if (!document.hidden && !hraje && !klid.matches && scrollY < 80) for (let i = Math.random() < .25 ? 2 : 1; i--;) { logo.classList.add('l-mrk'); await ceka(130); logo.classList.remove('l-mrk'); await ceka(170); }
      setTimeout(mrk, 3000 + Math.random() * 4000);
    };
    setTimeout(mrk, 1500);
    const PORADI = [() => trik('l-skok', 850), () => trik('l-pohled', 2600), () => trik('l-kolo', 3300), () => trik('l-vlna', 1400), () => trik('l-pohled', 2600), () => trik('l-slunce', 2200)];
    const dal = () => { if (!document.hidden && scrollY < 80) PORADI[n++ % PORADI.length](); setTimeout(dal, 7000 + Math.random() * 4000); };
    setTimeout(dal, 5000);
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
