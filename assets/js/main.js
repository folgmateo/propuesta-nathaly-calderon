/* Nathaly Calderón Professional Beauty · propuesta v2.
   GSAP + ScrollTrigger + Lenis (solo escritorio con puntero fino). Un único ticker: gsap.ticker.
   La escena WebGL (scene.js + three.js) se carga de forma diferida al acercarse a #servicios. */
(function () {
  'use strict';

  var html = document.documentElement;
  html.setAttribute('data-app', 'on');

  /* ---------- Menú móvil (aria-expanded, Esc) ---------- */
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

  /* ---------- Cabecera: transparente sobre secciones oscuras, sólida sobre las claras ---------- */
  var head = document.querySelector('.site-head');
  var darkUnder = new Set();
  var headIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) darkUnder.add(en.target); else darkUnder.delete(en.target); });
    head.classList.toggle('is-solid', darkUnder.size === 0);
  }, { rootMargin: '-20px 0px -' + (window.innerHeight - 44) + 'px 0px' });
  document.querySelectorAll('.hero, .orbit, .academy, .site-foot').forEach(function (el) { headIO.observe(el); });

  /* ---------- WhatsApp flotante: oculto con el hero, el CTA de contacto o el pie ---------- */
  var fab = document.querySelector('.wa-float');
  var blockers = new Set();
  var fabIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) blockers.add(en.target); else blockers.delete(en.target); });
    fab.classList.toggle('is-on', blockers.size === 0);
  });
  document.querySelectorAll('.hero, .visit-cta, .site-foot').forEach(function (el) { fabIO.observe(el); });

  if (!window.gsap || !window.ScrollTrigger) { html.classList.remove('fx'); return; }
  if (!html.classList.contains('fx')) return; // reduced-motion: sin WebGL, sin pin ni scrub; todo visible

  gsap.registerPlugin(ScrollTrigger);
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var mobile = matchMedia('(max-width: 900px), (pointer: coarse)').matches;

  if (fine && window.Lenis) {
    var lenis = new Lenis({ autoRaf: false, lerp: 0.1, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
  }
  gsap.ticker.lagSmoothing(0);

  /* ---------- 1. Hero: entrada tras el preloader, capas de profundidad ---------- */
  var intro = gsap.timeline({ delay: 0.8, defaults: { ease: 'expo.out' } });
  intro.fromTo('.hero-img', { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'power3.out' }, 0)
    .to('.brand-line', { opacity: 1, duration: 0.9 }, 0.05)
    .to('.hero-title .line>span', { y: 0, duration: 1.25, stagger: 0.1 }, 0.1)
    .fromTo('.hero-mono', { opacity: 0, scale: 0.94, rotation: -4 }, { opacity: 0.75, scale: 1, rotation: 0, duration: 2, transformOrigin: '60% 50%' }, 0.2)
    .to('.hero-lead, .hero-actions', { opacity: 1, duration: 0.9, stagger: 0.08 }, 0.55);

  gsap.to('.hero-img', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-mono', { yPercent: -28, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  if (fine) {
    var imgX = gsap.quickTo('.hero-img', 'x', { duration: 1.2, ease: 'power3' });
    var imgY = gsap.quickTo('.hero-img', 'y', { duration: 1.2, ease: 'power3' });
    var monoX = gsap.quickTo('.hero-mono', 'x', { duration: 1.4, ease: 'power3' });
    var monoY = gsap.quickTo('.hero-mono', 'y', { duration: 1.4, ease: 'power3' });
    document.querySelector('.hero').addEventListener('pointermove', function (e) {
      var nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      imgX(nx * -18); imgY(ny * -12); monoX(nx * 34); monoY(ny * 22);
    });
  }

  /* ---------- 2. Estudio: tarjetas en distintas profundidades + inclinación 3D al puntero ---------- */
  gsap.utils.toArray('.card3d').forEach(function (card) {
    gsap.fromTo(card, { yPercent: -parseFloat(card.dataset.speed) }, {
      yPercent: parseFloat(card.dataset.speed), ease: 'none',
      scrollTrigger: { trigger: '.studio', start: 'top bottom', end: 'bottom top', scrub: true }
    });
    if (!fine) return;
    var inner = card.querySelector('.card3d-in');
    var rx = gsap.quickTo(inner, 'rotationX', { duration: 0.8, ease: 'power3' });
    var ry = gsap.quickTo(inner, 'rotationY', { duration: 0.8, ease: 'power3' });
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 10);
      rx(((e.clientY - r.top) / r.height - 0.5) * -8);
    });
    card.addEventListener('pointerleave', function () { rx(0); ry(0); });
  });

  /* ---------- 3. Marquee ---------- */
  gsap.fromTo('.marquee-track', { xPercent: 0 }, { xPercent: -28, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- 4. Galería orbital 360° ---------- */
  var orbit = document.querySelector('.orbit');
  var canvas = orbit.querySelector('.orbit-canvas');
  var arts = gsap.utils.toArray('.svc');
  var idx = gsap.utils.toArray('.orbit-index li');
  var bar = orbit.querySelector('.orbit-progress span');
  var active = -1;
  var scene = null;
  var cssRing = null;
  var progress = 0;

  // Ángulo de cámara (grados) por progreso: reposa en cada servicio. 360° completos de -6° a 354°.
  var KEYS = [[0, -6], [0.1, 0], [0.3, 80], [0.5, 160], [0.7, 240], [0.9, 320], [1, 354]];
  function angleAt(p) {
    p = Math.min(1, Math.max(0, p));
    for (var i = 1; i < KEYS.length; i++) {
      if (p <= KEYS[i][0]) {
        var t = (p - KEYS[i - 1][0]) / (KEYS[i][0] - KEYS[i - 1][0]);
        t = Math.min(1, Math.max(0, (t - 0.3) / 0.4)); // la cámara se detiene un tramo en cada servicio
        t = t * t * (3 - 2 * t);
        return KEYS[i - 1][1] + (KEYS[i][1] - KEYS[i - 1][1]) * t;
      }
    }
    return 354;
  }

  // Paneles del anillo: 5 servicios (cerca) intercalados con 4 imágenes en segundo plano (lejos).
  var full = !mobile;
  var ej = 'assets/img/ej/';
  var PANELS = [
    { src: full ? ej + 'cejas-1152.webp' : ej + 'cejas-640.webp', aspect: 4 / 3, angle: 0, radius: 5, y: 0, h: 2.1 },
    { src: full ? ej + 'estudio-1280.webp' : ej + 'estudio-640.webp', aspect: 16 / 9, angle: 40, radius: 6.9, y: 1.2, h: 1.45 },
    { src: full ? ej + 'hilo-1152.webp' : ej + 'hilo-640.webp', aspect: 4 / 3, angle: 80, radius: 5, y: -0.1, h: 2.1 },
    { src: full ? ej + 'herramientas-864.webp' : ej + 'herramientas-640.webp', aspect: 3 / 4, angle: 120, radius: 6.7, y: -0.85, h: 2.1 },
    { src: full ? ej + 'microblading-1152.webp' : ej + 'microblading-640.webp', aspect: 4 / 3, angle: 160, radius: 5, y: 0.1, h: 2.1 },
    { src: 'assets/img/cejas-antes-despues.webp', aspect: 9 / 16, angle: 200, radius: 6.9, y: 0.75, h: 2.5 },
    { src: full ? ej + 'pestanas-1152.webp' : ej + 'pestanas-640.webp', aspect: 4 / 3, angle: 240, radius: 5, y: -0.05, h: 2.1 },
    { src: full ? ej + 'academia-1280.webp' : ej + 'academia-640.webp', aspect: 16 / 9, angle: 280, radius: 6.8, y: -0.95, h: 1.4 },
    { src: full ? ej + 'maquillaje-864.webp' : ej + 'maquillaje-640.webp', aspect: 3 / 4, angle: 320, radius: 5, y: 0.1, h: 2.5 }
  ];

  function setActive(i) {
    if (i === active) return;
    active = i;
    arts.forEach(function (a, k) { a.classList.toggle('is-on', k === i); });
    idx.forEach(function (li, k) { li.classList.toggle('is-on', k === i); });
  }
  setActive(0);
  // Los artículos ocultos no deben recibir foco por teclado; al recibirlo, se lleva el scroll a su servicio.
  arts.forEach(function (a, k) {
    a.addEventListener('focusin', function () {
      if (k === active) return;
      var st = orbitST;
      var y = st.start + (st.end - st.start) * ((k + 0.5) / 5);
      if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
    });
  });

  var orbitST = ScrollTrigger.create({
    trigger: orbit, start: 'top top', end: 'bottom bottom',
    onUpdate: function (self) {
      progress = self.progress;
      setActive(Math.min(4, Math.floor(progress * 5)));
      bar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
      var a = angleAt(progress);
      if (scene) scene.setAngle(a);
      if (cssRing) cssRing.style.transform = 'rotateY(' + (-a).toFixed(2) + 'deg)';
    }
  });

  // Solo se renderiza mientras la sección está en pantalla.
  var onScreen = false;
  new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; }).observe(orbit);
  gsap.ticker.add(function (t) { if (scene && onScreen) scene.frame(t * 1000); });

  if (fine) {
    orbit.addEventListener('pointermove', function (e) {
      if (scene) scene.setPointer(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    });
  }

  function buildCssRing() {
    html.classList.add('no-gl');
    var holder = orbit.querySelector('.orbit-ring');
    var ring = document.createElement('div');
    ring.className = 'ring';
    var unit = mobile ? 60 : 92; // px por unidad de la escena
    PANELS.forEach(function (p) {
      var f = document.createElement('div');
      f.className = 'face';
      f.style.transform = 'rotateY(' + p.angle + 'deg) translateZ(' + Math.round(p.radius * unit) + 'px) translateY(' + Math.round(-p.y * unit) + 'px)';
      var img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.src = p.src.replace(/-(1152|1280|864)\.webp$/, '-640.webp');
      f.appendChild(img);
      ring.appendChild(f);
    });
    holder.appendChild(ring);
    cssRing = ring;
    ring.style.transform = 'rotateY(' + (-angleAt(progress)) + 'deg)';
  }

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  var started = false;
  function startScene() {
    if (started) return;
    started = true;
    if (!hasWebGL()) { buildCssRing(); return; }
    import('./scene.js').then(function (m) {
      scene = m.createOrbit({ canvas: canvas, panels: PANELS, mobile: mobile });
      scene.jump(angleAt(progress));
      window.addEventListener('pagehide', function () { scene.dispose(); scene = null; }, { once: true });
    }).catch(function () { buildCssRing(); });
  }
  var lazyIO = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) { lazyIO.disconnect(); startScene(); }
  }, { rootMargin: '120% 0px' });
  lazyIO.observe(orbit);

  /* ---------- 5. Trabajo real: revelado por máscara + parallax ---------- */
  gsap.fromTo('.frame-mask', { scaleY: 1 }, { scaleY: 0, ease: 'none', scrollTrigger: { trigger: '.real-figure', start: 'top 85%', end: 'top 25%', scrub: 0.6 } });
  gsap.fromTo('.frame-img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.real', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- 6. Academia: imagen en profundidad + línea que se dibuja ---------- */
  gsap.fromTo('.academy-img', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.academy', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.to('.rule', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.academy-card', start: 'top 80%', end: 'top 40%', scrub: 0.6 } });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
