(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const hero = $('#hero');

  /* ---------- ikonice: crtanje linija ---------- */
  $$('.ico > *').forEach((el) => el.setAttribute('pathLength', '1'));

  /* ---------- loader ---------- */
  const loader = $('#loader');
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    if (loader) {
      loader.classList.add('is-done');
      setTimeout(() => loader.classList.add('is-gone'), reduce ? 0 : 850);
    }
    root.classList.add('is-ready');
    runScene();
  };
  const minTime = reduce ? 0 : 1100;
  const t0 = performance.now();
  const whenLoaded = () => {
    const wait = Math.max(0, minTime - (performance.now() - t0));
    setTimeout(start, wait);
  };
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(whenLoaded);
  } else whenLoaded();
  setTimeout(start, 3000); // osigurač ako nešto zapne

  /* ---------- hero scena: kabl -> svetlo ---------- */
  const sw = $('#switch');
  let sceneRun = false, sceneVisible = false;
  let powerTimer = null;
  const POWER_MS = 900; // mora da odgovara --power u CSS-u
  // klik: ručica se prebaci odmah, struja putuje kablom POWER_MS, pa se sve upali u istom trenutku
  const setLight = (on) => {
    clearTimeout(powerTimer);
    sw.setAttribute('aria-pressed', String(on));
    hero.classList.add('is-wired');
    hero.classList.toggle('is-switched', on);
    if (!on) { hero.classList.remove('is-powering', 'is-lit'); return; }
    if (reduce) { hero.classList.add('is-lit'); return; }
    hero.classList.add('is-powering');
    powerTimer = setTimeout(() => {
      hero.classList.add('is-lit');
      hero.classList.remove('is-powering');
    }, POWER_MS);
  };
  function runScene() {
    if (sceneRun || !started || !sceneVisible) return;
    sceneRun = true;
    if (reduce) { hero.classList.add('is-wired'); return; }
    setTimeout(() => hero.classList.add('is-wired'), 500); // svetlo pali samo korisnik
  }
  new IntersectionObserver((entries, obs) => {
    if (entries[0].isIntersecting) { sceneVisible = true; obs.disconnect(); runScene(); }
  }, { threshold: 0.35 }).observe($('#scene'));
  const toggle = () => { hero.dataset.touched = '1'; setLight(sw.getAttribute('aria-pressed') !== 'true'); };
  sw.addEventListener('click', toggle);
  sw.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
  });

  /* ---------- reveal ---------- */
  // naslovi imaju clip-path pa ih posmatramo preko roditelja (clip-path skriva element od observera)
  const proxy = new Map();
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      (proxy.get(e.target) || [e.target]).forEach((el) => el.classList.add('is-in'));
      reveal.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  $$('.r').forEach((el) => {
    if (el.matches('.sec-title, .why__title')) {
      const p = el.parentElement;
      proxy.set(p, [...(proxy.get(p) || []), el]);
      reveal.observe(p);
    } else reveal.observe(el);
  });

  const ledObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-on'); ledObs.unobserve(e.target); }
    });
  });
  $$('.led').forEach((el) => ledObs.observe(el));

  /* ---------- header, mobilna traka, aktivni link ---------- */
  const header = $('.header');
  const callbar = $('.callbar');
  const navLinks = $$('.nav a[href^="#"]');
  const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  let lastY = window.scrollY, ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    // na telefonu header se sklanja pri skrolu nadole
    const small = window.innerWidth <= 760;
    if (small && !header.classList.contains('menu-open')) {
      header.classList.toggle('is-hidden', y > lastY && y > 300);
    } else header.classList.remove('is-hidden');
    lastY = y;
    if (callbar) callbar.classList.toggle('is-shown', y > window.innerHeight * 0.5);

    const mid = y + window.innerHeight * 0.35;
    let current = null;
    sections.forEach((s) => { if (s.offsetTop <= mid) current = s.id; });
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + current));

    updateCable();
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- kabl u "Kako radimo" ---------- */
  const steps = $('#steps');
  const cable = steps && $('.steps__cable', steps);
  const stepEls = steps ? $$('.step', steps) : [];
  function updateCable() {
    if (!steps) return;
    const r = cable.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (window.innerHeight * 0.6 - r.top) / r.height));
    cable.style.setProperty('--p', p.toFixed(4));
    const lineY = r.top + r.height * p;
    stepEls.forEach((s) => {
      const dot = $('.step__dot', s).getBoundingClientRect();
      s.classList.toggle('is-on', dot.top + 7 <= lineY + 1);
    });
  }

  /* ---------- mobilni meni ---------- */
  const burger = $('#burger');
  const nav = $('#nav');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Zatvori meni' : 'Otvori meni');
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('resize', () => { if (window.innerWidth > 1000) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false); });

  /* ---------- FAQ ---------- */
  const animate = (el, from, to, d, done) => {
    d.dataset.busy = '1';
    const a = el.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: 350, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
    a.onfinish = () => { if (done) done(); a.cancel(); delete d.dataset.busy; };
  };
  const closeD = (d) => { const b = $('.faq__a', d); animate(b, b.scrollHeight, 0, d, () => { d.open = false; }); };
  $$('.faq details').forEach((d) => {
    const body = $('.faq__a', d);
    $('summary', d).addEventListener('click', (e) => {
      if (reduce) return;
      e.preventDefault();
      if (d.dataset.busy) return;
      if (d.open) closeD(d);
      else {
        $$('.faq details[open]').forEach((o) => o !== d && closeD(o));
        d.open = true;
        animate(body, 0, body.scrollHeight, d);
      }
    });
  });

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
  onScroll();
})();

/* ---------- kvarovi: tabovi ---------- */
(() => {
  const tabs = [...document.querySelectorAll('.diag__tab')];
  if (!tabs.length) return;
  const PHONE = '381692126269';
  document.querySelectorAll('[data-wa]').forEach((a) => {
    a.href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(a.dataset.wa);
  });
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  const select = (i, focus) => {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
      panels[k].classList.toggle('is-enter', on);
    });
    if (empty) empty.hidden = true;
    if (focus) tabs[i].focus();
    // na telefonu prebaci pogled na odgovor
    if (window.innerWidth <= 1000) {
      const r = panels[i].getBoundingClientRect();
      if (r.top > window.innerHeight * 0.7 || r.top < 60) {
        window.scrollTo({ top: window.scrollY + r.top - 80, behavior: 'smooth' });
      }
    }
  };
  panels.forEach((p) => { p.hidden = true; });
  const empty = document.getElementById('diag-empty');
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i, false));
    t.addEventListener('keydown', (e) => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      if (e.key in keys) { e.preventDefault(); select((i + keys[e.key] + tabs.length) % tabs.length, true); }
      else if (e.key === 'Home') { e.preventDefault(); select(0, true); }
      else if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
    });
  });
})();

/* ---------- usluge: opis na dodir (samo telefon) ---------- */
(() => {
  const mq = window.matchMedia('(max-width: 760px)');
  const items = Array.from(document.querySelectorAll('.svc'));
  if (!items.length) return;
  const setup = () => {
    items.forEach((el) => {
      el.classList.remove('is-open');
      if (mq.matches) {
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-expanded', 'false');
      } else {
        el.removeAttribute('role'); el.removeAttribute('tabindex'); el.removeAttribute('aria-expanded');
      }
    });
  };
  const toggle = (el) => {
    if (!mq.matches) return;
    const open = !el.classList.contains('is-open');
    items.forEach((o) => { o.classList.remove('is-open'); if (mq.matches) o.setAttribute('aria-expanded', 'false'); });
    if (open) { el.classList.add('is-open'); el.setAttribute('aria-expanded', 'true'); }
  };
  items.forEach((el) => {
    el.addEventListener('click', () => toggle(el));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(el); }
    });
  });
  setup();
  (mq.addEventListener ? mq.addEventListener('change', setup) : mq.addListener(setup));
})();
