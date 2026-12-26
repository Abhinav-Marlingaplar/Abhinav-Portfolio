(() => {
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');
  const indicator = menu.querySelector('.nav-indicator');
  const navLinks = [...menu.querySelectorAll('.nav-link')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const desktopNav = window.matchMedia('(min-width: 861px)');
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  const animate = Boolean(gsap && ST && !reduceMotion);

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ─── Marquee: duplicate the track once for a seamless loop ─── */
  const track = document.querySelector('.marquee-track');
  if (track) {
    [...track.children].forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.append(clone);
    });
  }

  /* ─── Smooth scrolling (Lenis) wired into ScrollTrigger ─── */
  let lenis = null;
  if (animate) {
    gsap.registerPlugin(ST);
    if (window.Lenis) {
      lenis = new window.Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
      lenis.on('scroll', ST.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }

  /* ─── Header state and scroll progress ─── */
  const progress = document.querySelector('.scroll-progress');
  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    if (!animate && progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ─── Mobile menu ─── */
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('nav-open', open);
    document.body.classList.toggle('no-scroll', open);
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open && animate) {
      gsap.to(header, { yPercent: 0, duration: 0.3, overwrite: 'auto' });
      gsap.fromTo(menu.querySelectorAll('.nav-link, .nav-cta'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out', stagger: 0.04, delay: 0.05, clearProps: 'transform,opacity,visibility' });
    }
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });

  /* ─── Sliding active-section indicator ─── */
  let activeLink = null;
  const moveIndicator = (instant) => {
    if (!indicator) return;
    if (!activeLink || !desktopNav.matches) { indicator.style.opacity = '0'; return; }
    const props = { x: activeLink.offsetLeft - 4, width: activeLink.offsetWidth, opacity: 1 };
    if (animate && !instant) gsap.to(indicator, { ...props, duration: 0.6, ease: 'expo.out', overwrite: true });
    else Object.assign(indicator.style, { transform: `translateX(${props.x}px)`, width: `${props.width}px`, opacity: '1' });
  };
  const setActive = (id) => {
    activeLink = navLinks.find((a) => a.hash === `#${id}`) || null;
    navLinks.forEach((a) => {
      const on = a === activeLink;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
    moveIndicator(false);
  };
  desktopNav.addEventListener('change', (e) => { if (e.matches) setMenu(false); moveIndicator(true); });
  window.addEventListener('resize', () => moveIndicator(true), { passive: true });

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section[id]').forEach((s) => sectionObserver.observe(s));
  }

  /* ─── In-page navigation ─── */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    const target = hash.length > 1 && document.querySelector(hash);
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    const toTop = hash === '#main' || hash === '#home';
    if (lenis) lenis.scrollTo(toTop ? 0 : target, { offset: toTop ? 0 : -24, duration: 1.4 });
    else (toTop ? document.body : target).scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', toTop ? location.pathname : hash);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ─── Copy email ─── */
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const label = btn.querySelector('.copy-label');
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.classList.add('is-copied'); label.textContent = 'Copied';
      } catch { label.textContent = btn.dataset.copy; }
      setTimeout(() => { btn.classList.remove('is-copied'); label.textContent = 'Copy email'; }, 2200);
    });
  });

  /* ─── Pointer effects: card spotlight + ambient cursor glow ─── */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ─── Hero constellation canvas ─── */
  const canvas = document.querySelector('.hero-canvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const mouse = { x: -9999, y: -9999 };
    let w = 0, h = 0, dpr = 1, nodes = [], running = false, raf = 0;
    const colors = ['180,169,255', '76,201,240', '255,255,255'];
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.round((w * h) / 15000));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.4 + 0.6,
        c: colors[Math.random() < 0.55 ? 2 : Math.random() < 0.5 ? 0 : 1],
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const max = 130;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        if (!reduceMotion) {
          const dx = a.x - mouse.x, dy = a.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 22000) { const f = (1 - d2 / 22000) * 0.6; a.x += dx * f * 0.02; a.y += dy * f * 0.02; }
          a.x += a.vx; a.y += a.vy;
          if (a.x < -10) a.x = w + 10; else if (a.x > w + 10) a.x = -10;
          if (a.y < -10) a.y = h + 10; else if (a.y > h + 10) a.y = -10;
        }
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < max) {
            ctx.strokeStyle = `rgba(160,150,255,${(1 - d / max) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(${a.c},0.75)`;
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
    };
    const loop = () => { draw(); raf = requestAnimationFrame(loop); };
    const start = () => { if (!running && !reduceMotion) { running = true; loop(); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    resize(); draw();
    window.addEventListener('resize', () => { resize(); draw(); }, { passive: true });
    const hero = document.querySelector('.hero');
    hero.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(hero);
    } else start();
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  }

  /* ─── Static fallback ─── */
  if (!animate) {
    root.classList.remove('anim-pending');
    return;
  }

  /* ════════════════════════ GSAP motion ════════════════════════ */
  const ease = 'expo.out';

  if (progress) gsap.to(progress, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  if (finePointer) {
    root.classList.add('has-pointer');
    const glow = document.querySelector('.cursor-glow');
    const gx = gsap.quickTo(glow, 'x', { duration: 0.9, ease: 'power3.out' });
    const gy = gsap.quickTo(glow, 'y', { duration: 0.9, ease: 'power3.out' });
    window.addEventListener('pointermove', (e) => { gx(e.clientX); gy(e.clientY); }, { passive: true });
  }

  const splitWords = (el, outerCls = 'w', innerCls = 'w-i') => {
    const wrap = (text) => {
      const frag = document.createDocumentFragment();
      text.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const outer = document.createElement('span');
        outer.className = outerCls;
        if (innerCls) {
          const inner = document.createElement('span');
          inner.className = innerCls; inner.textContent = part;
          outer.append(inner);
        } else outer.textContent = part;
        frag.append(outer);
      });
      return frag;
    };
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === 3) node.replaceWith(wrap(node.textContent));
      else if (node.nodeType === 1 && node.tagName !== 'BR') splitWords(node, outerCls, innerCls);
    });
  };

  /* Hero entrance */
  const intro = gsap.timeline({ defaults: { ease, duration: 1.2 }, delay: 0.1 });
  intro
    .from(header, { y: -30, autoAlpha: 0, duration: 1 })
    .from('.announce', { y: 16, autoAlpha: 0, scale: 0.96 }, 0.1)
    .from('.ht-word', { y: 50, autoAlpha: 0, filter: 'blur(14px)', duration: 1.3, stagger: 0.07 }, 0.2)
    .from('.hero-lede', { y: 24, autoAlpha: 0, filter: 'blur(6px)' }, 0.65)
    .from('.hero-actions > *', { y: 18, autoAlpha: 0, stagger: 0.08 }, 0.8)
    .from('.hero-socials', { y: 14, autoAlpha: 0 }, 0.92);
  root.classList.remove('anim-pending');

  gsap.to('.hero-inner', { y: -80, autoAlpha: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '45% top', scrub: true } });
  gsap.to('.hero-grid, .hero-canvas', { y: 120, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* Ambient aurora drift and parallax */
  gsap.to('.aurora-a', { y: () => window.innerHeight * 0.5, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1.2, invalidateOnRefresh: true } });
  gsap.to('.aurora-b', { y: () => -window.innerHeight * 0.4, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1.2, invalidateOnRefresh: true } });
  gsap.utils.toArray('.aurora').forEach((el, i) => {
    gsap.to(el, { xPercent: i % 2 ? -10 : 10, scale: 1.12, duration: 12 + i * 4, ease: 'sine.inOut', repeat: -1, yoyo: true });
  });

  /* Section headings: eyebrow, masked words, then extras */
  document.querySelectorAll('.section-title').forEach((t) => splitWords(t));
  gsap.utils.toArray('.section-head').forEach((head) => {
    const tl = gsap.timeline({ defaults: { ease, duration: 1.1 }, scrollTrigger: { trigger: head, start: 'top 82%', once: true } });
    tl.from(head.querySelector('.eyebrow'), { y: 14, autoAlpha: 0, scale: 0.95, duration: 0.9 })
      .from(head.querySelectorAll('.section-title .w-i'), { yPercent: 115, duration: 1.2, stagger: 0.045 }, '<0.1');
    const extras = head.querySelectorAll('.section-intro, [data-reveal]');
    if (extras.length) tl.from(extras, { y: 24, autoAlpha: 0, stagger: 0.1 }, '<0.35');
  });
  gsap.utils.toArray('.skills-also').forEach((el) => gsap.from(el, { y: 20, autoAlpha: 0, duration: 1, ease, scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));

  /* About statement: words light up as you scroll through it */
  document.querySelectorAll('[data-scrub-text]').forEach((el) => {
    splitWords(el, 'sw', null);
    gsap.fromTo(el.querySelectorAll('.sw'), { opacity: 0.16 }, {
      opacity: 1, ease: 'none', stagger: 0.05,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
  });

  /* Cards: batched, staggered reveals */
  const cards = gsap.utils.toArray('[data-card]');
  gsap.set(cards, { y: 60, autoAlpha: 0 });
  ST.batch(cards, {
    start: 'top 90%', once: true,
    onEnter: (batch) => gsap.to(batch, { y: 0, autoAlpha: 1, duration: 1.2, ease, stagger: 0.12, overwrite: true }),
  });

  /* Bento: cost bars grow */
  gsap.from('.cost-bars i', { scaleY: 0, duration: 1.2, ease, stagger: 0.07, scrollTrigger: { trigger: '.b-cost', start: 'top 85%', once: true } });

  /* Experience timeline draws with scroll */
  gsap.from('.timeline-progress', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 60%', scrub: 0.6 } });
  gsap.utils.toArray('.role-metrics').forEach((m) => gsap.from(m.children, { y: 16, autoAlpha: 0, duration: 0.9, ease, stagger: 0.08, scrollTrigger: { trigger: m, start: 'top 90%', once: true } }));
  gsap.to('.exp-bg', { y: -120, ease: 'none', scrollTrigger: { trigger: '.section-exp', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* Projects: stacking cards (desktop) */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1041px)', () => {
    const stackCards = gsap.utils.toArray('.stack-card');
    stackCards.forEach((card, i) => {
      gsap.from(card, { y: 80, autoAlpha: 0, duration: 1.2, ease, scrollTrigger: { trigger: card, start: 'top 92%', once: true } });
      const next = stackCards[i + 1];
      if (!next) return;
      // Dim with an overlay's opacity instead of filter: brightness(), which forces a full repaint every frame
      const dim = document.createElement('div');
      dim.className = 'sc-dim';
      dim.setAttribute('aria-hidden', 'true');
      card.appendChild(dim);
      const st = { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true };
      gsap.to(card, { scale: 0.93, ease: 'none', force3D: true, scrollTrigger: st });
      gsap.to(dim, { opacity: 0.5, ease: 'none', scrollTrigger: st });
    });
  });
  mm.add('(max-width: 1040px)', () => {
    gsap.utils.toArray('.stack-card').forEach((card) => gsap.from(card, { y: 60, autoAlpha: 0, duration: 1.1, ease, scrollTrigger: { trigger: card, start: 'top 90%', once: true } }));
  });
  gsap.utils.toArray('.sc-visual .mock').forEach((m) => {
    gsap.fromTo(m, { y: 40 }, { y: -20, ease: 'none', scrollTrigger: { trigger: m.closest('.stack-card'), start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.from('.sr-stream p, .sr-q, .sr-a', { x: -20, autoAlpha: 0, duration: 0.8, ease, stagger: 0.12, delay: 0.3, scrollTrigger: { trigger: '#p-streamrag', start: 'top 85%', once: true } });
  gsap.from('.m-bar i', { width: 0, duration: 1.4, ease, stagger: 0.12, delay: 0.4, scrollTrigger: { trigger: '#p-nlp', start: 'top 85%', once: true } });

  /* Skills: logos pop in per card */
  gsap.utils.toArray('.skill-card').forEach((card) => {
    gsap.from(card.querySelectorAll('.tech li'), { y: 12, autoAlpha: 0, scale: 0.9, duration: 0.7, ease: 'back.out(1.6)', stagger: 0.05, scrollTrigger: { trigger: card, start: 'top 85%', once: true } });
  });

  /* CGPA ring and counter */
  const gpaRing = document.querySelector('.gpa-progress');
  const gpaNum = document.querySelector('.gpa-num');
  if (gpaRing && gpaNum) {
    const target = parseFloat(gpaNum.textContent);
    const counter = { v: 0 };
    gpaNum.textContent = '0.00';
    const st = { trigger: '.edu', start: 'top 75%', once: true };
    gsap.from(gpaRing, { strokeDashoffset: 326.73, duration: 2.2, ease: 'power3.out', scrollTrigger: st });
    gsap.to(counter, { v: target, duration: 2.2, ease: 'power3.out', scrollTrigger: { ...st }, onUpdate: () => { gpaNum.textContent = counter.v.toFixed(2); } });
  }

  /* Contact panel expands into view */
  gsap.fromTo('.contact-panel', { scale: 0.9, borderRadius: 60 }, { scale: 1, borderRadius: 36, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 30%', scrub: true } });
  gsap.fromTo('.contact-art', { yPercent: 18 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.contact-beam', { scaleY: 0, transformOrigin: 'top', duration: 1.6, ease, scrollTrigger: { trigger: '.contact-panel', start: 'top 70%', once: true } });

  /* Footer wordmark rises */
  gsap.from('.footer-word span', { yPercent: 60, autoAlpha: 0, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: '.site-footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* Auto-hiding header: hide on scroll down, reveal on scroll up */
  let headerHidden = false;
  const showHeader = (show) => {
    if (headerHidden === !show) return;
    headerHidden = !show;
    gsap.to(header, { yPercent: show ? 0 : -160, duration: show ? 0.6 : 0.45, ease: show ? 'expo.out' : 'power2.in', overwrite: 'auto' });
  };
  ST.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      if (header.classList.contains('nav-open')) return;
      showHeader(!(self.direction === 1 && self.scroll() > window.innerHeight * 0.8));
    },
  });
  header.addEventListener('focusin', () => showHeader(true));

  if (finePointer) {
    /* Magnetic buttons */
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.22);
        yTo((e.clientY - r.top - r.height / 2) * 0.3);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });

    /* Gentle lift on cards */
    document.querySelectorAll('.role-card, .bento-card, .skill-card').forEach((card) => {
      card.addEventListener('pointerenter', () => gsap.to(card, { y: -4, duration: 0.6, ease: 'power3.out', overwrite: 'auto' }));
      card.addEventListener('pointerleave', () => gsap.to(card, { y: 0, duration: 0.7, ease: 'power3.out', overwrite: 'auto' }));
    });
  }

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { ST.refresh(); moveIndicator(true); });
  window.addEventListener('load', () => ST.refresh());
})();
