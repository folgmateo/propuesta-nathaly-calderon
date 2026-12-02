/* Nathaly Calderón Professional Beauty · propuesta. GSAP + ScrollTrigger + Lenis (Lenis solo en escritorio con puntero fino). */
(function () {
  'use strict';

  var html = document.documentElement;
  html.setAttribute('data-app', 'on');

  /* Menú móvil: aria-expanded y cierre con Esc. Va antes de GSAP para que funcione aunque falle. */
  var toggle = document.querySelector('.menu-toggle');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    if (open) menu.setAttribute('data-open', ''); else menu.removeAttribute('data-open');
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });

  /* WhatsApp flotante: oculto mientras se ve el hero, el CTA de contacto o el pie. */
  var fab = document.querySelector('.wa-float');
  var blockers = document.querySelectorAll('.hero, .visit-cta, .site-foot');
  var visible = new Set();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target); });
    fab.classList.toggle('is-on', visible.size === 0);
  });
  blockers.forEach(function (el) { io.observe(el); });

  if (!window.gsap || !window.ScrollTrigger) { html.classList.remove('fx'); return; }
  if (!html.classList.contains('fx')) return; // reduced-motion: todo queda en su estado final, sin Lenis ni pin

  gsap.registerPlugin(ScrollTrigger);
  var fine = matchMedia('(pointer: fine)').matches;

  if (fine && window.Lenis) {
    var lenis = new Lenis({ autoRaf: false, lerp: 0.1, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* 1. Hero: el monograma se ensambla por segmentos y el titular entra por líneas. */
  var segFrom = [
    { y: 80, rotation: -6 }, { x: -60, y: -40, rotation: 8 }, { y: -80, rotation: 6 },
    { x: 70, rotation: 24, scale: 0.85 }, { x: 70, rotation: -24, scale: 0.85 }
  ];
  var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  gsap.utils.toArray('.seg').forEach(function (seg, i) {
    tl.fromTo(seg, Object.assign({ opacity: 0, transformOrigin: '50% 50%' }, segFrom[i]),
      { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1, duration: 1.6 }, 0.1 + i * 0.12);
  });
  tl.fromTo('.mono-echo', { opacity: 0, x: -14, y: -14 }, { opacity: 1, x: 0, y: 0, duration: 1.8 }, 0.9)
    .to('.hero-title .line>span', { y: 0, duration: 1.2, stagger: 0.11 }, 0.25)
    .to('.brand-line', { opacity: 1, duration: 1 }, 0.2)
    .to('.hero-lead, .hero-actions', { opacity: 1, duration: 1, stagger: 0.1 }, 0.75);

  if (fine) {
    var mx = gsap.quickTo('.hero-mono', 'x', { duration: 1.2, ease: 'power3.out' });
    var my = gsap.quickTo('.hero-mono', 'y', { duration: 1.2, ease: 'power3.out' });
    document.querySelector('.hero').addEventListener('pointermove', function (e) {
      mx((e.clientX / innerWidth - 0.5) * 28);
      my((e.clientY / innerHeight - 0.5) * 20);
    });
  }
  gsap.to('.mono', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* 4. Marquee con scroll. */
  gsap.fromTo('.marquee-track', { xPercent: -4 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* 2. Escena protagonista: los servicios pasan en profundidad (solo escritorio). */
  var mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (min-height: 600px)', function () {
    var section = document.querySelector('.services');
    var panels = gsap.utils.toArray('.panel');
    var items = gsap.utils.toArray('.services-index li');
    var n = panels.length;
    section.classList.add('scene-on');
    gsap.set(panels, { z: -900, rotationX: 6, opacity: 0 });
    gsap.set(panels[0], { z: 0, rotationX: 0, opacity: 1 });
    var STEP = 1.6; // transición 1.15 + reposo
    var active = -1;
    function setActive(i) {
      if (i === active) return;
      active = i;
      panels.forEach(function (p, k) { p.classList.toggle('is-active', k === i); });
      items.forEach(function (li, k) { li.classList.toggle('is-active', k === i); });
    }
    setActive(0);
    var scene = gsap.timeline({
      defaults: { ease: 'none', duration: 1 },
      scrollTrigger: {
        trigger: section, pin: '.services-pin', start: 'top top',
        end: function () { return '+=' + innerHeight * n; },
        scrub: 0.6, invalidateOnRefresh: true,
        onUpdate: function (self) { setActive(Math.min(n - 1, Math.floor((self.animation.time() + 0.9) / STEP))); }
      }
    });
    /* Cada paso: el panel actual sale hacia la cámara, el siguiente llega desde el fondo y luego reposa. */
    for (var i = 1; i < n; i++) {
      var t0 = (i - 1) * STEP;
      scene.to(panels[i - 1], { z: 320, opacity: 0, rotationX: -4, duration: 0.6 }, t0)
        .to(panels[i], { z: 0, opacity: 1, rotationX: 0, duration: 0.9 }, t0 + 0.25);
    }
    scene.to({}, { duration: 0.5 });
    /* Teclado: al enfocar un enlace de un panel, lleva el scroll a ese panel. */
    panels.forEach(function (p, k) {
      p.addEventListener('focusin', function () {
        var st = scene.scrollTrigger;
        var y = st.start + (st.end - st.start) * (k ? ((k - 1) * STEP + 1.3) / scene.duration() : 0);
        if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
      });
    });
    return function () {
      section.classList.remove('scene-on');
      panels.forEach(function (p) { p.classList.remove('is-active'); });
      gsap.set(panels, { clearProps: 'all' });
    };
  });

  /* 3. Cejas: la máscara se desliza y la foto tiene un parallax leve. */
  gsap.to('.frame-mask', { yPercent: -101, ease: 'power2.inOut', scrollTrigger: { trigger: '.frame', start: 'top 82%', end: 'top 30%', scrub: 0.5 } });
  gsap.fromTo('.frame-img', { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.frame', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* 5. Academia: la línea se dibuja. */
  gsap.fromTo('.rule', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.academy', start: 'top 75%', end: 'top 35%', scrub: 0.5 } });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
