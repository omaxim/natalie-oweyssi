(() => {
  const $$ = (s, e = document) => [...e.querySelectorAll(s)], klid = matchMedia('(prefers-reduced-motion: reduce)');

  // LOGO: O se každých 7–11 s předvede jinak. Oko sleduje myš a střelí po ní laserem.
  const logo = document.querySelector('.logo');
  if (logo) {
    let hraje = false, mys = null, n = 0;
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mys = { x: e.clientX, y: e.clientY }; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mys = null; });
    const ceka = ms => new Promise(r => setTimeout(r, ms));
    const trik = async (c, ms) => { if (hraje || klid.matches) return; hraje = true; logo.classList.add(c); await ceka(ms); logo.classList.remove(c); hraje = false; };
    const oko = async () => {
      if (hraje || klid.matches) return; hraje = true;
      const O = logo.querySelector('.prstenec'), z = logo.querySelector('.zornice'), r0 = O.getBoundingClientRect(), jed = 1000 / parseFloat(getComputedStyle(logo).fontSize);
      const rx = r0.width / 2 * jed * .36, ry = r0.height / 2 * jed * .16; let px = 0, py = 0, bezi = true, laser = null, start = 0; const t0 = performance.now();
      const krok = t => {
        if (!bezi) return; const r = O.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, s = t - t0;
        let dx, dy; if (mys) { dx = mys.x - cx; dy = mys.y - cy; } else { dx = Math.sin(s / 420); dy = 0; }
        const d = Math.hypot(dx, dy) || 1; px += (dx / d * rx * Math.min(1, mys ? d / 60 : 1) - px) * .14; py += (dy / d * ry - py) * .14;
        z.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
        if (laser && mys) {
          const q = (t - start) / 420, a = Math.min(1, q / .3), ocas = Math.max(0, (q - .55) / .45), x = cx + px / jed, y = cy + py / jed, L = Math.hypot(mys.x - x, mys.y - y), u = Math.atan2(mys.y - y, mys.x - x), [i, b] = laser.children, plna = i.offsetWidth;
          i.style.transform = `translate(${x + Math.cos(u) * L * Math.min(1, ocas)}px,${y + Math.sin(u) * L * Math.min(1, ocas)}px) rotate(${u}rad) scaleX(${Math.max(0, L * (a - Math.min(1, ocas)) / plna)})`;
          const k = Math.max(0, (q - .28) / 1.1); b.style.opacity = k > 0 && k < 1 ? 1 : 0; b.style.transform = `translate(${mys.x}px,${mys.y}px) rotate(${k * 90}deg) scale(${Math.sin(Math.min(1, k) * Math.PI) * 1.1})`;
          if (q > 1.4) { laser.remove(); laser = null; }
        }
        requestAnimationFrame(krok);
      };
      logo.classList.add('kouka'); requestAnimationFrame(krok); await ceka(1400);
      if (mys && r0.bottom > 0 && Math.hypot(mys.x - r0.left, mys.y - r0.top) > 90) {
        logo.classList.add('pali'); await ceka(380);
        laser = document.createElement('div'); laser.className = 'laser'; laser.innerHTML = '<i></i><b></b>'; laser.setAttribute('aria-hidden', 'true'); document.body.append(laser); start = performance.now();
        await ceka(640); laser?.remove(); laser = null; logo.classList.remove('pali');
      } else await ceka(700);
      logo.classList.add('mrk'); await ceka(110); logo.classList.remove('mrk'); await ceka(420); logo.classList.remove('kouka'); await ceka(300);
      bezi = false; z.style.transform = ''; hraje = false;
    };
    const PORADI = [oko, () => trik('skok', 850), () => trik('kolo', 2800), oko, () => trik('vlna', 1400), () => trik('slunce', 2200)];
    const dal = () => { if (!document.hidden && scrollY < 80) PORADI[n++ % PORADI.length](); setTimeout(dal, 7000 + Math.random() * 4000); };
    setTimeout(dal, 2000);
    logo.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') trik('skok', 850); });
    let dotyk = false; logo.addEventListener('pointerdown', e => { dotyk = e.pointerType === 'touch'; });
    logo.addEventListener('click', e => { if (dotyk && !klid.matches && !hraje) { e.preventDefault(); trik('skok', 850); setTimeout(() => { location.href = logo.href; }, 620); } });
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
    const mira = () => { const uzky = h.clientWidth / (pruhy.length + 7.5), s = Math.round(uzky * 8.5); if (uzke.matches) { h.style.removeProperty('--sirka'); h.style.removeProperty('--maly'); } else { h.style.setProperty('--sirka', s + 'px'); h.style.setProperty('--maly', ((uzky - 16) / (s * .58)).toFixed(3)); } };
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
