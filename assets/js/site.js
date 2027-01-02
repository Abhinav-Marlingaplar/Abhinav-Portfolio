(() => {
  const root = document.documentElement;
  const name = document.querySelector('.name');
  const brand = document.querySelector('.brand-name');
  const { gsap, ScrollTrigger: ST, Lenis } = window;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate = Boolean(gsap && ST && !reduceMotion);

  document.getElementById('year').textContent = new Date().getFullYear();

  /* The scroll position at which the hero name reaches the header brand */
  const dockAt = () => name.offsetTop - brand.getBoundingClientRect().top;
  const updateDock = () => root.classList.toggle('docked', window.scrollY >= dockAt());
  updateDock();
  window.addEventListener('scroll', updateDock, { passive: true });
  window.addEventListener('resize', updateDock, { passive: true });

  /* Split the name so letters near the pointer can pick up the accent */
  const text = name.firstElementChild;
  name.setAttribute('aria-label', text.textContent);
  text.setAttribute('aria-hidden', 'true');
  text.innerHTML = [...text.textContent].map((c) => (c === ' ' ? ' ' : `<i>${c}</i>`)).join('');
  const letters = [...text.children];
  if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const hero = document.querySelector('.hero');
    const tint = (x, y) => letters.forEach((l) => {
      const r = l.getBoundingClientRect();
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      l.style.setProperty('--near', `${Math.round(Math.max(0, 1 - d / 190) * 100)}%`);
    });
    hero.addEventListener('pointermove', (e) => tint(e.clientX, e.clientY), { passive: true });
    hero.addEventListener('pointerleave', () => tint(-9999, -9999));
  }

  let lenis = null;
  if (animate) {
    gsap.registerPlugin(ST);
    if (Lenis) {
      lenis = new Lenis({ lerp: 0.14 });
      lenis.on('scroll', ST.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }

  /* In-page navigation */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    const target = link && document.querySelector(link.hash);
    if (!target) return;
    e.preventDefault();
    const top = link.hash === '#main';
    const y = top ? 0 : target.getBoundingClientRect().top + window.scrollY - (target.id === 'contact' ? 0 : 16);
    if (lenis) lenis.scrollTo(y, { duration: 1.1 });
    else window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', top ? location.pathname : link.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* Current section in the nav */
  const links = [...document.querySelectorAll('.nav a')];
  const observer = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    const link = links.find((a) => a.hash === `#${target.id}`);
    if (isIntersecting) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -55% 0px' });
  links.forEach((a) => observer.observe(document.querySelector(a.hash)));

  /* Copy email */
  const copy = document.querySelector('[data-copy]');
  const label = copy.firstElementChild;
  let copyTimer;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); label.textContent = 'Copied'; }
    catch { label.textContent = 'Copy failed'; }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { label.textContent = 'Copy email'; }, 2000);
  });

  root.classList.remove('anim-pending');
  if (!animate) return;

  const ease = 'expo.out';

  /* Intro */
  gsap.from(text, { yPercent: 118, duration: 1.3, ease });
  gsap.fromTo(letters, { '--near': '100%' }, { '--near': '0%', duration: 0.5, stagger: 0.045, delay: 0.45, ease: 'none' });
  gsap.from('.hero-body > *', { y: 22, autoAlpha: 0, duration: 1.1, ease, stagger: 0.1, delay: 0.3 });
  gsap.from('.nav a, .header-inner > .button', { autoAlpha: 0, duration: 0.8, stagger: 0.05, delay: 0.35, clearProps: 'all' });

  /* Hero name shrinks into the header */
  const fontSize = (el) => parseFloat(getComputedStyle(el).fontSize);
  gsap.fromTo(name, { scale: 1, x: 0 }, {
    x: () => brand.getBoundingClientRect().left - name.offsetLeft,
    scale: () => fontSize(brand) / fontSize(name), ease: 'none',
    scrollTrigger: { start: 0, end: dockAt, scrub: true, invalidateOnRefresh: true },
  });

  /* Section titles rise, rules draw, content follows */
  gsap.utils.toArray('.section-title').forEach((t) => {
    gsap.from(t.firstElementChild, { yPercent: 105, duration: 1.1, ease, scrollTrigger: { trigger: t, start: 'top 90%', once: true } });
  });
  gsap.utils.toArray('.row').forEach((row) => {
    gsap.fromTo(row, { '--draw': 0 }, { '--draw': 1, duration: 1.4, ease, scrollTrigger: { trigger: row, start: 'top 92%', once: true } });
  });
  const items = gsap.utils.toArray('[data-reveal]');
  gsap.set(items, { y: 28, opacity: 0 });
  ST.batch(items, {
    start: 'top 92%', once: true,
    onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 1.1, ease, stagger: 0.07, clearProps: 'transform,opacity' }),
  });
  /* Keyboard users can reach content before it has scrolled into view */
  document.addEventListener('focusin', (e) => {
    const item = e.target.closest('[data-reveal]');
    if (item) gsap.to(item, { y: 0, opacity: 1, duration: 0.2, overwrite: true });
  });

  /* Key figures get highlighted as they come into view */
  gsap.utils.toArray('.points strong').forEach((el) => {
    gsap.fromTo(el, { '--mark': '0%' }, { '--mark': '100%', duration: 1, ease: 'power3.inOut', delay: 0.35, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });

  /* Each project recedes as the next one slides over it */
  const list = document.querySelector('.projects');
  const projects = [...list.children];
  /* Layout position, measured without the sticky offset */
  const naturalTop = (i) => projects.slice(0, i).reduce((y, p) => y + p.offsetHeight + parseFloat(getComputedStyle(list).rowGap), list.offsetTop);
  const stickyTop = (p) => parseFloat(getComputedStyle(p).top);
  const stacked = '(min-width: 960px) and (min-height: 680px)';
  gsap.matchMedia().add(stacked, () => {
    projects.slice(0, -1).forEach((p, i) => {
      gsap.fromTo(p.firstElementChild, { scale: 1, '--shade': 0 }, {
        scale: 0.95, '--shade': 0.6, ease: 'none',
        scrollTrigger: {
          start: () => naturalTop(i + 1) - stickyTop(p) - p.offsetHeight,
          end: () => naturalTop(i + 1) - stickyTop(projects[i + 1]),
          scrub: true, invalidateOnRefresh: true,
        },
      });
    });
  });
  /* Tabbing back to a covered project scrolls it into the open */
  list.addEventListener('focusin', (e) => {
    const i = projects.indexOf(e.target.closest('.project'));
    if (!window.matchMedia(stacked).matches || !e.target.matches(':focus-visible')) return;
    const y = naturalTop(i) - stickyTop(projects[i]);
    if (lenis) lenis.scrollTo(y, { duration: 0.6 }); else window.scrollTo(0, y);
  });

  /* Contact panel opens up to full width */
  gsap.fromTo('.contact-panel', { scale: 0.9 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 45%', scrub: 0.3 } });

  document.fonts?.ready.then(() => { ST.refresh(); updateDock(); });
  window.addEventListener('load', () => ST.refresh());
})();
