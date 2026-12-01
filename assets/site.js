/* Iksong Kim · Portfolio v3
   GSAP 3.13 + ScrollTrigger + SplitText + Lenis (local vendor files) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = matchMedia('(hover: hover) and (pointer: fine)');
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const motion = hasGSAP && !mqReduce.matches;
  const fine = mqFine.matches;
  let lenis = null;

  root.classList.add('js');
  if (motion) root.classList.add('motion');
  if (fine) root.classList.add('fine');

  /* ---------- mobile menu ---------- */
  const menu = $('.menu');
  const setMenu = open => { menu.setAttribute('aria-expanded', String(open)); menu.textContent = open ? '닫기' : '목차'; };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  $('#navlinks').addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- videos: lazy src, play in view ---------- */
  const manual = new WeakSet();
  const playV = v => { if (!v.getAttribute('src')) v.src = v.dataset.src; v.muted = true; const p = v.play(); if (p) p.catch(() => {}); };
  const vio = new IntersectionObserver(entries => entries.forEach(en => {
    const v = en.target;
    if (en.isIntersecting && !manual.has(v) && !document.hidden) playV(v); else v.pause();
  }), { threshold: .2 });
  $$('video[data-src]').forEach(v => {
    vio.observe(v);
    if (v.closest('.hero-bg')) return;
    v.addEventListener('click', () => { if (v.paused) { manual.delete(v); playV(v); } else { manual.add(v); v.pause(); } });
  });

  /* ---------- community tabs ---------- */
  const tabs = $$('.tab'), panels = $$('.panel');
  const show = n => { tabs.forEach((t, i) => t.setAttribute('aria-selected', String(i === n))); panels.forEach((p, i) => { p.hidden = i !== n; }); if (hasGSAP && motion) gsap.fromTo(panels[n], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, ease: 'power3.out' }); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(i));
    t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && t.getAttribute('aria-selected') !== 'true') show(i); });
    t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length; tabs[n].focus(); show(n); } });
  });

  /* ---------- tooltip for chart marks ---------- */
  const tip = $('.tip');
  const placeTip = e => { const w = tip.offsetWidth, h = tip.offsetHeight; let x = e.clientX + 14, y = e.clientY - h - 14; if (x + w > innerWidth - 8) x = e.clientX - w - 14; if (y < 72) y = e.clientY + 18; tip.style.transform = `translate(${x}px,${y}px)`; };
  $$('[data-tip]').forEach(el => {
    el.addEventListener('pointerenter', e => { tip.textContent = el.dataset.tip; tip.classList.add('on'); placeTip(e); });
    el.addEventListener('pointermove', placeTip);
    el.addEventListener('pointerleave', () => tip.classList.remove('on'));
  });

  /* ---------- lightbox: roadmap slides ---------- */
  const lbItems = $$('[data-lb]');
  if (lbItems.length) {
    const lb = document.createElement('div');
    lb.className = 'lb'; lb.hidden = true;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', '슬라이드 크게 보기');
    lb.innerHTML = '<button type="button" class="lb-x caption">닫기 ✕</button><button type="button" class="lb-nav lb-prev" aria-label="이전 슬라이드">←</button><figure class="lb-fig"><figcaption class="caption"></figcaption></figure><button type="button" class="lb-nav lb-next" aria-label="다음 슬라이드">→</button>';
    document.body.append(lb);
    const cap = $('figcaption', lb); let img = null;
    let cur = 0, back = null;
    const set = i => {
      cur = (i + lbItems.length) % lbItems.length;
      const a = lbItems[cur], t = $('img', a);
      if (!img) { img = document.createElement('img'); cap.before(img); }
      img.src = a.getAttribute('href'); img.alt = t ? t.alt : '';
      cap.textContent = `${cur + 1} / ${lbItems.length} · ${$('.caption', a).textContent.replace(/^\d+/, '')}`;
    };
    const open = i => { back = document.activeElement; set(i); lb.hidden = false; requestAnimationFrame(() => lb.classList.add('on')); root.classList.add('lb-open'); if (lenis) lenis.stop(); $('.lb-x', lb).focus(); };
    const close = () => { lb.classList.remove('on'); root.classList.remove('lb-open'); if (lenis) lenis.start(); setTimeout(() => { lb.hidden = true; }, 250); if (back) back.focus(); };
    lbItems.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); open(i); }));
    $('.lb-x', lb).addEventListener('click', close);
    $('.lb-prev', lb).addEventListener('click', e => { e.stopPropagation(); set(cur - 1); });
    $('.lb-next', lb).addEventListener('click', e => { e.stopPropagation(); set(cur + 1); });
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') set(cur + 1);
      else if (e.key === 'ArrowLeft') set(cur - 1);
    });
  }

  /* ---------- diagram connectors (elbow routing) ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const drawLinks = () => {
    $$('.dg[data-links]').forEach((dg, di) => {
      let svg = $('svg.links', dg);
      if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'links'); svg.setAttribute('aria-hidden', 'true'); dg.prepend(svg); }
      if (getComputedStyle(svg).display === 'none') return;
      const box = dg.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      const mid = `ah${di}`;
      svg.innerHTML = `<defs><marker id="${mid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#f28a4e" stroke="none"/></marker></defs>`;
      const rect = id => { const el = dg.querySelector('#' + id); const r = el.getBoundingClientRect(); return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, cx: r.left - box.left + r.width / 2, cy: r.top - box.top + r.height / 2 }; };
      const pt = tok => {
        const [ids, side] = tok.split('.');
        if (ids.includes('+')) { const [a, b] = ids.split('+').map(rect); return { x: (a.r + b.l) / 2, y: side === 'b' ? Math.max(a.b, b.b) : Math.min(a.t, b.t), side, plain: true }; }
        const r = rect(ids);
        return side === 'l' ? { x: r.l, y: r.cy, side } : side === 'r' ? { x: r.r, y: r.cy, side } : side === 't' ? { x: r.cx, y: r.t, side } : { x: r.cx, y: r.b, side };
      };
      const V = sd => sd === 't' || sd === 'b';
      dg.dataset.links.split(',').forEach(spec => {
        const [ab, label] = spec.split(':'); const [a, b] = ab.split('>');
        const S = pt(a), E = pt(b);
        let d, lx, ly, anchor = 'middle';
        if (V(S.side) && V(E.side)) { const my = (S.y + E.y) / 2; d = `M${S.x},${S.y} L${S.x},${my} L${E.x},${my} L${E.x},${E.y}`; lx = S.x - 10; ly = (S.y + my) / 2 + 4; anchor = 'end'; }
        else if (!V(S.side) && !V(E.side)) {
          if (Math.abs(S.y - E.y) < 2) { d = `M${S.x},${S.y} L${E.x},${E.y}`; lx = (S.x + E.x) / 2; ly = S.y - 10; }
          else { const mx = (S.x + E.x) / 2; d = `M${S.x},${S.y} L${mx},${S.y} L${mx},${E.y} L${E.x},${E.y}`; lx = (S.x + mx) / 2; ly = S.y - 10; }
        }
        else if (V(S.side)) { d = `M${S.x},${S.y} L${S.x},${E.y} L${E.x},${E.y}`; lx = S.x - 10; ly = (S.y + E.y) / 2 + 4; anchor = 'end'; }
        else { d = `M${S.x},${S.y} L${E.x},${S.y} L${E.x},${E.y}`; lx = (S.x + E.x) / 2; ly = S.y - 10; }
        const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d);
        if (E.plain) p.setAttribute('class', 'plain'); else p.setAttribute('marker-end', `url(#${mid})`);
        svg.append(p);
        if (label) { const t = document.createElementNS(NS, 'text'); t.setAttribute('x', lx); t.setAttribute('y', ly); t.setAttribute('text-anchor', anchor); t.textContent = label; svg.append(t); }
      });
    });
  };
  drawLinks();
  let dlT; addEventListener('resize', () => { clearTimeout(dlT); dlT = setTimeout(drawLinks, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawLinks);
  addEventListener('load', drawLinks);

  if (!hasGSAP) { $$('.rv').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; }); return; }

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  /* ---------- smooth scroll ---------- */
  if (motion && window.Lenis) {
    lenis = new Lenis({ lerp: .1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const goTo = target => {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -64, duration: 1.4 });
    else el.scrollIntoView({ behavior: mqReduce.matches ? 'auto' : 'smooth' });
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const h = a.getAttribute('href'); if (h.length < 2) return;
    const el = $(h); if (!el) return;
    e.preventDefault(); goTo(el); history.replaceState(null, '', h);
  }));
  $$('[data-go]').forEach(el => el.addEventListener('click', () => goTo(el.dataset.go)));

  /* ---------- header progress + current section ---------- */
  const bar = $('.progress i');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => gsap.set(bar, { scaleX: s.progress }) });
  const links = $$('.navlinks a');
  const setCurrent = id => links.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  $$('main > section[id]').forEach(sec => ScrollTrigger.create({ trigger: sec, start: 'top 45%', end: 'bottom 45%', refreshPriority: -1, onToggle: s => { if (s.isActive) setCurrent(sec.id); } }));

  /* ---------- count-up ---------- */
  const fmt = (v, dec) => dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
  $$('[data-count]').forEach(el => {
    const end = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10);
    if (!motion) { el.textContent = fmt(end, dec); return; }
    const o = { v: 0 }; el.textContent = fmt(0, dec);
    gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v, dec); }, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  /* ---------- roadmap: today marker, future = TBD ---------- */
  const road = $('.road-line');
  if (road) {
    const now = new Date(), pad = n => String(n).padStart(2, '0');
    const key = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const items = $$('li', road);
    let last = -1;
    for (let i = 0; i < items.length; i++) { const d = items[i].dataset.date; if (d && d <= key) last = i; else break; }
    items.forEach((li, i) => { if (i <= last) li.classList.add('done'); else { li.classList.add('tbd'); $('span', li).textContent = 'TBD'; } });
    const t = document.createElement('li');
    t.className = 'today';
    t.setAttribute('aria-label', `오늘 ${now.getMonth() + 1}월 ${now.getDate()}일`);
    t.innerHTML = `<span class="caption">오늘 · ${pad(now.getMonth() + 1)}.${pad(now.getDate())}</span>`;
    if (last >= 0) items[last].after(t); else road.prepend(t);
    const setDone = () => road.style.setProperty('--done', (t.offsetLeft + 6) + 'px');
    setDone(); addEventListener('resize', setDone);
  }

  if (!motion) { root.classList.add('no-pin'); return; }

  /* ---------- hero ---------- */
  gsap.from('.hero-title .line > span', { yPercent: 110, duration: 1.2, ease: 'power4.out', stagger: .14, delay: .15 });
  gsap.from('.hero-bg', { opacity: 0, duration: 1.2, ease: 'power2.out' });
  gsap.to('.hero-inner', { yPercent: -12, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center center', end: 'bottom top', scrub: true } });

  /* ---------- section headings: word mask reveal ---------- */
  const splitHeadings = () => {
    if (!window.SplitText) return;
    $$('.split').forEach(h => {
      const st = new SplitText(h, { type: 'words', mask: 'words', wordsClass: 'w' });
      gsap.from(st.words, { yPercent: 115, duration: 1, ease: 'power4.out', stagger: .045, scrollTrigger: { trigger: h, start: 'top 86%', once: true } });
    });
  };

  /* ---------- generic reveal ---------- */
  ScrollTrigger.batch('.rv', { start: 'top 90%', once: true, onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .07, overwrite: true }) });

  /* ---------- career line ---------- */
  if ($('.cline')) gsap.from('.seg', { opacity: 0, duration: 1, ease: 'power2.out', stagger: .12, scrollTrigger: { trigger: '.cline', start: 'top 80%', once: true } });
  if ($('.seg-wm')) gsap.from('.seg-wm', { xPercent: -12, opacity: 0, duration: 1.4, ease: 'power3.out', stagger: .12, scrollTrigger: { trigger: '.cline', start: 'top 80%', once: true } });

  /* ---------- diagrams: animate connectors ---------- */
  $$('.dg[data-links]').forEach(dg => {
    ScrollTrigger.create({ trigger: dg, start: 'top 82%', once: true, onEnter: () => {
      const paths = $$('svg.links path', dg);
      paths.forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
      if (paths.length) gsap.to(paths, { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut', stagger: .12, onComplete: () => paths.forEach(p => { p.style.strokeDasharray = ''; }) });
      gsap.from($$('.node', dg), { opacity: 0, y: 10, duration: .6, stagger: .06, ease: 'power2.out' });
    } });
  });


  /* ---------- months: pinned horizontal (only when it fits the screen) ---------- */
  const fill = $('.m-fill'), ticks = $$('.m-ticks li');
  const setTick = p => { gsap.set(fill, { scaleX: .1 + .9 * p }); const n = Math.min(ticks.length - 1, Math.round(p * (ticks.length - 1))); ticks.forEach((t, i) => t.classList.toggle('on', i <= n)); };
  const mPin = $('.m-pin'), mTrack = $('.m-track'), mVp = $('.m-viewport');
  let mTween = null, mMode = '';
  const onNativeScroll = () => { const max = mVp.scrollWidth - mVp.clientWidth; setTick(max > 0 ? mVp.scrollLeft / max : 0); };
  const setupMonths = () => {
    // measure natural (unpinned) height
    const mHead = $('.m-head');
    const need = mHead.offsetHeight + 32 + mVp.offsetHeight + 64 + 24;
    const canPin = innerWidth > 860 && innerHeight >= need;
    const mode = canPin ? 'pin' : 'native';
    if (mode === mMode) { if (mode === 'pin') root.classList.add('pin-on'); return; }
    if (mTween) { mTween.scrollTrigger && mTween.scrollTrigger.kill(true); mTween.kill(); mTween = null; gsap.set(mTrack, { clearProps: 'transform' }); }
    mVp.removeEventListener('scroll', onNativeScroll);
    mMode = mode;
    if (mode === 'pin') {
      root.classList.add('pin-on'); root.classList.remove('no-pin');
      const dist = () => Math.max(0, mTrack.scrollWidth - mVp.clientWidth);
      mTween = gsap.to(mTrack, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: mPin, start: 'top 64px', end: () => '+=' + dist(), pin: true, scrub: .8, invalidateOnRefresh: true, onUpdate: st => setTick(st.progress) }
      });
    } else {
      root.classList.add('no-pin'); root.classList.remove('pin-on');
      mVp.addEventListener('scroll', onNativeScroll, { passive: true }); onNativeScroll();
    }
    ScrollTrigger.sort(); ScrollTrigger.refresh();
  };
  setupMonths();
  let mRT; addEventListener('resize', () => { clearTimeout(mRT); mRT = setTimeout(setupMonths, 200); });
  gsap.from('.m-card', { opacity: 0, duration: .9, ease: 'power2.out', stagger: .06, scrollTrigger: { trigger: '.months', start: 'top 70%', once: true } });

  /* ---------- judgment flow + roadmap ---------- */
  // flow: the line is drawn by scroll, like a bullet leaving the pistol
  const rail = $('.flow-rail');
  if (rail && getComputedStyle(rail).display !== 'none') {
    const flow = $('.flow'), steps = $$('.flow-step', flow).slice(1);
    const fill = $('.fr-fill', rail), bullet = $('.fr-bullet', rail), gun = $('.fr-gun', rail);
    root.classList.add('flow-anim');
    let hx = [], fired = false;
    const measure = () => { const r0 = rail.getBoundingClientRect(); hx = steps.map(st => st.getBoundingClientRect().left - r0.left + 7); };
    measure(); addEventListener('resize', measure);
    const recoil = () => {
      rail.classList.remove('flash'); void rail.offsetWidth; rail.classList.add('flash');
      gsap.fromTo(gun, { x: -5, rotation: -7 }, { x: 0, rotation: 0, transformOrigin: '30% 80%', duration: .6, ease: 'elastic.out(1,.45)' });
    };
    const render = p => {
      const start = fill.offsetLeft, len = rail.clientWidth - start, bx = start + len * p;
      gsap.set(fill, { scaleX: p });
      gsap.set(bullet, { x: len * p, autoAlpha: p > .002 && p < .995 ? 1 : 0 });
      steps.forEach((st, i) => st.classList.toggle('hit', bx >= hx[i]));
      if (p > .002 && !fired) { fired = true; recoil(); }
      if (p <= .002) fired = false;
    };
    render(0);
    const prog = { p: 0 };
    gsap.to(prog, { p: 1, ease: 'none', onUpdate: () => render(prog.p), scrollTrigger: { trigger: flow, start: 'top 82%', end: 'top 36%', scrub: .6, onRefresh: () => { measure(); render(prog.p); } } });
  }
  if ($('.road-line')) gsap.fromTo('.road-line', { '--road': 0 }, { '--road': 1, duration: 1.6, ease: 'power3.inOut', scrollTrigger: { trigger: '.road', start: 'top 80%', once: true } });

  /* ---------- charts ---------- */
  $$('.cols').forEach(c => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: c, start: 'top 82%', once: true } });
    tl.from($$('i', c), { scaleY: 0, duration: 1.1, ease: 'power3.out', stagger: .12 })
      .from($$('.v', c), { opacity: 0, y: 8, duration: .5, stagger: .12 }, '-=.7');
  });
  $$('.bars').forEach(b => {
    gsap.from($$('.track i', b), { scaleX: 0, duration: 1.1, ease: 'power3.out', stagger: .15, scrollTrigger: { trigger: b, start: 'top 85%', once: true } });
  });
  /* ---------- charts: fill / grow on scroll ---------- */
  const onView = (el, fn, start = 'top 85%') => ScrollTrigger.create({ trigger: el, start, once: true, onEnter: fn });
  const growX = (els, trig, opt = {}) => { if (!els.length) return; gsap.set(els, { transformOrigin: '0 50%' }); gsap.from(els, { scaleX: 0, duration: 1.1, ease: 'power3.out', stagger: .1, ...opt, scrollTrigger: { trigger: trig, start: 'top 85%', once: true } }); };
  const countUp = (el, end, suf, dur = 1.3) => { const o = { v: 0 }; el.textContent = '0' + suf; gsap.to(o, { v: end, duration: dur, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v) + suf; } }); };
  // PT1 vs PT3 tiles
  $$('.vs-tile').forEach((t, i) => {
    growX($$('.vs-bars i', t), t, { delay: i * .06 });
    const chip = $('.vs-chip', t);
    if (chip) gsap.from(chip, { opacity: 0, scale: .7, transformOrigin: '0% 50%', duration: .6, delay: .5 + i * .06, ease: 'power3.out', scrollTrigger: { trigger: t, start: 'top 85%', once: true } });
  });
  // cohort compare bars + heatmap wave
  $$('.cmp').forEach(c => growX($$('.cmp-track i', c), c, { stagger: .2 }));
  $$('.hm-grid').forEach(g => {
    const cells = $$('.hm-cell', g);
    gsap.from(cells, { opacity: 0, scale: .55, duration: .5, ease: 'back.out(1.6)', stagger: { each: .014, from: 'start' }, scrollTrigger: { trigger: g, start: 'top 85%', once: true } });
  });
  // rings: draw arcs, count centre value
  const arc = (c, delay) => {
    const [len, circ] = (c.getAttribute('stroke-dasharray') || '0 0').split(/\s+/).map(Number);
    if (!circ) return;
    c.setAttribute('stroke-dasharray', `0 ${circ}`); c.style.opacity = 0;
    return () => { const o = { v: 0 }; gsap.to(o, { v: len, duration: 1.3, delay, ease: 'power3.out', onStart: () => { c.style.opacity = 1; }, onUpdate: () => c.setAttribute('stroke-dasharray', `${o.v} ${circ}`) }); };
  };
  $$('.rg-item').forEach((it, i) => {
    const d = (i % 4) * .08;
    const runs = [arc($('.rg-a', it), d), arc($('.rg-b', it), d + .25)].filter(Boolean);
    const v = $('.rg-v', it), m = v && v.textContent.match(/(\d+)(%?)/);
    onView(it, () => { runs.forEach(f => f()); if (m) gsap.delayedCall(d + .25, () => countUp(v, +m[1], m[2])); });
  });
  // donut: segments sweep in order
  $$('.dn-svg').forEach(svg => {
    const segs = $$('.dn-seg', svg).map((c, i) => arc(c, i * .35)).filter(Boolean);
    onView(svg, () => segs.forEach(f => f()));
  });
  if ($('.chain')) gsap.from('.chain li', { opacity: 0, x: -10, duration: .5, stagger: .06, ease: 'power2.out', scrollTrigger: { trigger: '.chain', start: 'top 85%', once: true } });
  if ($('.swap')) gsap.from('.swap .stat:not(.dim)', { scale: .6, opacity: 0, duration: .8, ease: 'back.out(2)', scrollTrigger: { trigger: '.swap', start: 'top 85%', once: true } });

  /* ---------- case steps: highlight nearest to centre ---------- */
  const stories = $$('.case-story').map(el => ({ el, steps: $$('.step', el) }));
  const markSteps = () => {
    const c = innerHeight * .5;
    stories.forEach(({ el, steps }) => {
      const b = el.getBoundingClientRect();
      if (b.bottom < 0 || b.top > innerHeight) return;
      let best = steps[0], d = Infinity;
      steps.forEach(s => { const r = s.getBoundingClientRect(); const dd = Math.abs(r.top + Math.min(r.height, 160) / 2 - c); if (dd < d) { d = dd; best = s; } });
      steps.forEach(s => s.classList.toggle('is-on', s === best));
    });
  };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: markSteps });
  markSteps();

  /* ---------- pointer-only layers ---------- */
  if (fine) {
    // cursor
    const dot = $('.cursor-dot'), ring = $('.cursor-ring'), rl = $('.label', ring);
    const dx = gsap.quickTo(dot, 'x', { duration: .08 }), dy = gsap.quickTo(dot, 'y', { duration: .08 });
    const rx = gsap.quickTo(ring, 'x', { duration: .4, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .4, ease: 'power3' });
    addEventListener('mousemove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('mouseover', e => {
      const inTop = !!e.target.closest('.top');
      dot.style.opacity = ring.style.opacity = inTop ? '0' : '';
      if (inTop) { ring.classList.remove('big'); rl.textContent = ''; return; }
      const t = e.target.closest('[data-cursor], .film, a, button');
      if (!t) { ring.classList.remove('big'); rl.textContent = ''; return; }
      if (t.matches('[data-cursor]')) { ring.classList.add('big'); rl.textContent = t.dataset.cursor; }
      else if (t.matches('.film')) { const v = $('video', t); ring.classList.add('big'); rl.textContent = v && !v.paused ? '정지' : '재생'; }
      else { ring.classList.remove('big'); rl.textContent = ''; }
    });
    document.addEventListener('mouseleave', () => ring.classList.add('hide'));
    document.addEventListener('mouseenter', () => ring.classList.remove('hide'));

    // floating preview (hero keywords + skills)
    const pv = $('.preview'), pin = $('.pv-inner');
    const px = gsap.quickTo(pv, 'x', { duration: .6, ease: 'power3' }), py = gsap.quickTo(pv, 'y', { duration: .6, ease: 'power3' });
    const pr = gsap.quickTo(pin, 'rotation', { duration: .5, ease: 'power3' });
    let lastX = 0, active = false;
    const fillPv = el => {
      pin.innerHTML = '';
      if (el.dataset.tpl) { const tpl = document.getElementById(el.dataset.tpl); if (tpl) pin.append(tpl.content.cloneNode(true)); }
      else if (el.dataset.img) {
        const img = new Image(); img.src = el.dataset.img; img.alt = ''; pin.append(img);
        if (el.dataset.cap) { const c = document.createElement('p'); c.className = 'caption pv-cap'; c.textContent = el.dataset.cap; pin.append(c); }
      }
    };
    const place = (x, y, now) => {
      const w = pv.offsetWidth || 320, h = pv.offsetHeight || 200;
      let nx = x + 32, ny = y + 28;
      if (nx + w > innerWidth - 16) nx = x - w - 32;
      if (ny + h > innerHeight - 16) ny = innerHeight - h - 16;
      if (now) gsap.set(pv, { x: nx, y: ny }); else { px(nx); py(ny); }
    };
    // show only when the pointer itself moves onto an item, never when the page scrolls under a resting cursor
    let lastScroll = 0, hoverEl = null, px0 = -1, py0 = -1;
    addEventListener('mousemove', e => { px0 = e.clientX; py0 = e.clientY; });
    const hidePv = () => { if (!active) return; active = false; hoverEl = null; gsap.to(pv, { autoAlpha: 0, duration: .15 }); pr(0); };
    const showPv = (el, e) => { hoverEl = el; fillPv(el); active = true; place(e.clientX, e.clientY, true); gsap.to(pv, { autoAlpha: 1, duration: .25 }); gsap.fromTo(pin, { scale: .86 }, { scale: 1, duration: .5, ease: 'power3.out' }); };
    addEventListener('scroll', () => { lastScroll = performance.now(); hidePv(); }, { passive: true });
    if (lenis) lenis.on('scroll', () => { lastScroll = performance.now(); hidePv(); });
    $$('[data-tpl], [data-img]').filter(el => !el.matches('template')).forEach(el => {
      el.addEventListener('mousemove', e => { const moved = Math.abs(e.clientX - px0) + Math.abs(e.clientY - py0) > 1; if (hoverEl !== el && moved && performance.now() - lastScroll > 180) showPv(el, e); });
      el.addEventListener('mouseleave', () => { if (hoverEl === el) hidePv(); });
    });
    addEventListener('mousemove', e => {
      if (!active) { lastX = e.clientX; return; }
      place(e.clientX, e.clientY, false);
      const vx = e.clientX - lastX; lastX = e.clientX;
      pr(gsap.utils.clamp(-9, 9, vx * .4));
    });

    // magnetic
    $$('.magnet').forEach(el => {
      el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(); gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .12, y: (e.clientY - r.top - r.height / 2) * .3, duration: .5, ease: 'power3.out' }); });
      el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1,.4)' }));
    });
  }

  /* ---------- fonts / images → refresh ---------- */
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(() => { splitHeadings(); ScrollTrigger.sort(); ScrollTrigger.refresh(); });
  addEventListener('load', () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); });
})();
