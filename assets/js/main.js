/* Naghfir Institute — interaksi landing page */
(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Tahun berjalan di footer */
  $$('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* Header: latar & tinggi saat halaman digulir */
  const header = $('[data-header]');
  const setHeaderState = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 16);
  };
  setHeaderState();
  window.addEventListener('scroll', setHeaderState, { passive: true });

  /* Menu seluler: drawer, kunci scroll, focus trap, Esc, dan inert */
  const navToggle = $('[data-nav-toggle]');
  const menu = $('[data-mobile-menu]');
  const closeBtn = $('[data-menu-close]');
  const pageRegions = $$('.site-header, main, .site-footer');
  const MOBILE_BREAKPOINT = 960;
  let lastFocused = null;

  const focusablesInMenu = () =>
    $$('a[href], button:not([disabled])', menu).filter((el) => el.getClientRects().length > 0);

  const openMenu = () => {
    if (!menu || !navToggle) return;
    lastFocused = document.activeElement;
    menu.removeAttribute('inert');
    menu.setAttribute('aria-hidden', 'false');
    menu.classList.add('is-open');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Tutup menu navigasi');
    document.body.classList.add('menu-open');
    pageRegions.forEach((region) => {
      region.setAttribute('inert', '');
    });
    window.requestAnimationFrame(() => {
      if (closeBtn) closeBtn.focus();
      else focusablesInMenu()[0]?.focus();
    });
  };

  const closeMenu = ({ returnFocus = true } = {}) => {
    if (!menu || !navToggle) return;
    const wasOpen = menu.classList.contains('is-open');
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    menu.setAttribute('inert', '');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Buka menu navigasi');
    document.body.classList.remove('menu-open');
    pageRegions.forEach((region) => {
      region.removeAttribute('inert');
    });
    if (wasOpen && returnFocus) {
      const target = lastFocused && document.contains(lastFocused) ? lastFocused : navToggle;
      window.requestAnimationFrame(() => target.focus());
    }
  };

  if (navToggle && menu) {
    navToggle.addEventListener('click', () => {
      if (menu.classList.contains('is-open')) closeMenu();
      else openMenu();
    });

    if (closeBtn) closeBtn.addEventListener('click', () => closeMenu());

    $$('a[href]', menu).forEach((link) => {
      link.addEventListener('click', () => closeMenu());
    });

    document.addEventListener('keydown', (event) => {
      if (!menu.classList.contains('is-open')) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
        return;
      }

      if (event.key !== 'Tab') return;
      const focusables = focusablesInMenu();
      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !menu.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !menu.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= MOBILE_BREAKPOINT && menu.classList.contains('is-open')) {
        closeMenu({ returnFocus: false });
      }
    });
  }

  /* Scrollspy: tandai tautan navigasi yang sedang aktif */
  const navLinks = $$('[data-nav-desktop] a[href^="#"]:not(.btn)');
  const sections = $$('main section[id]');

  if (navLinks.length && sections.length) {
    let spyTicking = false;

    const updateActiveNav = () => {
      const marker = window.innerHeight * 0.42;
      const current = sections.find((section) => {
        const rect = section.getBoundingClientRect();
        return rect.top <= marker && rect.bottom > marker;
      });

      navLinks.forEach((link) => {
        const isActive = Boolean(current) && link.getAttribute('href') === `#${current.id}`;
        if (isActive) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };

    const requestSpyUpdate = () => {
      if (spyTicking) return;
      spyTicking = true;
      window.requestAnimationFrame(() => {
        updateActiveNav();
        spyTicking = false;
      });
    };

    updateActiveNav();
    window.addEventListener('scroll', requestSpyUpdate, { passive: true });
    window.addEventListener('resize', requestSpyUpdate);
  }

  /* Galeri: pratinjau foto dalam dialog */
  const lightbox = $('[data-lightbox-dialog]');
  const lightboxTriggers = $$('[data-lightbox]');

  if (lightbox && lightboxTriggers.length && typeof lightbox.showModal === 'function') {
    const lightboxImg = $('[data-lightbox-img]', lightbox);
    const lightboxCaption = $('[data-lightbox-caption]', lightbox);
    const lightboxCount = $('[data-lightbox-count]', lightbox);
    const lightboxClose = $('[data-lightbox-close]', lightbox);
    let lightboxIndex = 0;

    const renderLightbox = (index) => {
      lightboxIndex = (index + lightboxTriggers.length) % lightboxTriggers.length;
      const trigger = lightboxTriggers[lightboxIndex];
      const thumb = $('img', trigger);

      if (lightboxImg) {
        lightboxImg.src = trigger.getAttribute('data-lightbox');
        lightboxImg.alt = thumb ? thumb.alt : '';
      }
      if (lightboxCaption) {
        lightboxCaption.textContent = trigger.getAttribute('data-caption') || (thumb ? thumb.alt : '');
      }
      if (lightboxCount) {
        lightboxCount.textContent = `${lightboxIndex + 1} / ${lightboxTriggers.length}`;
      }
    };

    lightboxTriggers.forEach((trigger, index) => {
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        renderLightbox(index);
        document.body.classList.add('lightbox-open');
        lightbox.showModal();
        lightboxClose?.focus();
      });
    });

    lightboxClose?.addEventListener('click', () => lightbox.close());

    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) lightbox.close();
    });

    lightbox.addEventListener('close', () => {
      document.body.classList.remove('lightbox-open');
      const trigger = lightboxTriggers[lightboxIndex];
      if (trigger) trigger.focus();
    });

    lightbox.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        const focusables = $$('button', lightbox).filter((el) => el.getClientRects().length > 0);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (event.shiftKey && (active === first || !lightbox.contains(active))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (active === last || !lightbox.contains(active))) {
          event.preventDefault();
          first.focus();
        }
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderLightbox(lightboxIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderLightbox(lightboxIndex + 1);
      }
    });

    $('[data-lightbox-prev]', lightbox)?.addEventListener('click', () => renderLightbox(lightboxIndex - 1));
    $('[data-lightbox-next]', lightbox)?.addEventListener('click', () => renderLightbox(lightboxIndex + 1));
  }

  /* Reveal saat elemen masuk viewport */
  const revealItems = $$('[data-reveal]');
  if (!revealItems.length) return;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-in'));
  } else {
    const revealer = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    revealItems.forEach((el) => revealer.observe(el));
  }
})();
