/* Dreamy Decor — ndërveprimet e faqes */
(() => {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* Navigimi */
  const nav = document.querySelector('[data-nav]');
  const toggle = document.querySelector('[data-menu-toggle]');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 30);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
  }
  if (toggle && nav) {
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', (e) => { if (!nav.contains(e.target)) setOpen(false); });
  }

  /* Pjerrja 3D e kartave (vetëm me mi) */
  if (fine && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      const target = el.querySelector('.card__media') || el;
      const max = Number(el.dataset.tiltMax || 10);
      let raf = 0;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          target.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateZ(0)`;
          target.style.setProperty('--gx', `${x * 100}%`);
          target.style.setProperty('--gy', `${y * 100}%`);
        });
      });
      el.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        target.style.transform = '';
      });
    });
  }

  /* Galeria e produktit */
  const main = document.querySelector('[data-gallery-main]');
  document.querySelectorAll('[data-gallery-thumb]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!main || main.src.endsWith(btn.dataset.galleryThumb)) return;
      document.querySelectorAll('[data-gallery-thumb]').forEach((b) => b.classList.toggle('is-on', b === btn));
      main.classList.add('is-fading');
      setTimeout(() => {
        main.src = btn.dataset.galleryThumb;
        main.onload = () => main.classList.remove('is-fading');
      }, reduce ? 0 : 200);
    });
  });

  /* Renditja dërgohet sapo ndryshon */
  document.querySelectorAll('[data-autosubmit]').forEach((s) => s.addEventListener('change', () => s.form.submit()));

  /* Validim i lehtë i formularit të kontaktit */
  document.querySelectorAll('form[data-validate]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      let ok = true;
      form.querySelectorAll('[required]').forEach((f) => {
        const bad = !f.value.trim();
        f.classList.toggle('is-invalid', bad);
        if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) e.preventDefault();
    });
    form.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
  });

  /* Seksionet shfaqen butë kur hyjnë në ekran */
  const revealables = document.querySelectorAll('.section-head, .rooms__grid, .story__inner, .steps__list, .cta__inner');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    revealables.forEach((el) => { el.setAttribute('data-reveal', ''); io.observe(el); });
  }
})();
