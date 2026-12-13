(() => {
  'use strict';

  /* Theme toggle (defaults to white) */
  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const syncTheme = () => {
    const isDark = root.classList.contains('dark');
    if (themeToggle) {
      const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0E0E0E' : '#FFFFFF');
    }
  };
  syncTheme();
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      root.classList.toggle('dark');
      const isDark = root.classList.contains('dark');
      try { localStorage.setItem('arnold_v2_theme', isDark ? 'dark' : 'light'); } catch (_) {}
      syncTheme();
    });
  }

  /* Mobile menu toggle */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuToggle && mobileNav) {
    const setOpen = (open) => {
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.textContent = open ? 'Close' : 'Menu';
      mobileNav.hidden = !open;
    };
    menuToggle.addEventListener('click', () => {
      setOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileNav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => setOpen(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileNav.hidden) {
        setOpen(false);
        menuToggle.focus();
      }
    });
    window.matchMedia('(min-width: 821px)').addEventListener('change', (e) => {
      if (e.matches) setOpen(false);
    });
  }

  /* Experience: show all 18 roles toggle */
  const xpList = document.getElementById('xp-list');
  const xpToggle = document.querySelector('.xp-toggle');
  if (xpList && xpToggle) {
    const total = xpList.querySelectorAll('.xp-item').length;
    xpToggle.textContent = `Show all ${total} roles`;
    xpToggle.addEventListener('click', () => {
      const expanded = xpList.classList.toggle('is-expanded');
      xpToggle.setAttribute('aria-expanded', String(expanded));
      xpToggle.textContent = expanded ? 'Show fewer roles' : `Show all ${total} roles`;
    });
  }

  /* Copy email */
  const live = document.querySelector('[data-live]');
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const orig = btn.textContent;
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      let copied = false;
      try {
        await navigator.clipboard.writeText(value);
        copied = true;
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { copied = document.execCommand('copy'); } catch (__) { copied = false; }
        ta.remove();
      }
      btn.textContent = copied ? 'Copied' : 'Copy failed';
      if (live) live.textContent = copied ? 'Email address copied to clipboard' : 'Could not copy email address';
      setTimeout(() => { btn.textContent = orig; }, 1800);
    });
  });

  /* Scroll-reactive vector background + inertial smooth scroll */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const waves = [...document.querySelectorAll('#bg-waves .bg-wave')];
  const orbit = document.getElementById('bg-orbit');
  const getMaxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);

  const renderBg = (scrollY) => {
    if (!waves.length && !orbit) return;
    const max = getMaxScroll();
    const p = max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0;

    for (let i = 0; i < waves.length; i++) {
      const ptsX = [];
      const ptsY = [];
      for (let k = 0; k <= 8; k++) {
        const x = -80 + k * 200;
        const slope = (k - 4) * (18 - p * 44);
        const y = 175 + i * 108 + slope
          + Math.sin(k * 0.72 + p * Math.PI * 2.6 + i * 0.55) * (34 + Math.sin(p * Math.PI) * 26)
          + Math.cos(k * 0.38 - p * Math.PI * 1.8 - i * 0.35) * 20;
        ptsX.push(x);
        ptsY.push(y);
      }
      let d = `M ${ptsX[0]} ${ptsY[0].toFixed(1)}`;
      for (let k = 1; k < ptsX.length - 1; k++) {
        const mx = (ptsX[k] + ptsX[k + 1]) / 2;
        const my = (ptsY[k] + ptsY[k + 1]) / 2;
        d += ` Q ${ptsX[k]} ${ptsY[k].toFixed(1)}, ${mx} ${my.toFixed(1)}`;
      }
      const last = ptsX.length - 1;
      d += ` T ${ptsX[last]} ${ptsY[last].toFixed(1)}`;
      waves[i].setAttribute('d', d);
    }

    if (orbit) {
      const ox = (1130 - Math.sin(p * Math.PI) * 140).toFixed(1);
      const oy = (240 + p * 430).toFixed(1);
      const rot = (p * 195).toFixed(2);
      const sc = (1 + Math.sin(p * Math.PI) * 0.12).toFixed(3);
      orbit.setAttribute('transform', `translate(${ox} ${oy}) rotate(${rot}) scale(${sc})`);
    }
  };

  let currentY = window.scrollY;
  let targetY = currentY;
  let running = false;
  let lastTime = 0;
  let bgRaf = 0;

  const tick = (now) => {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    const max = getMaxScroll();
    targetY = Math.max(0, Math.min(max, targetY));
    const diff = targetY - currentY;

    if (Math.abs(diff) > 0.35) {
      currentY += diff * (1 - Math.exp(-11 * dt));
      window.scrollTo(0, currentY);
      renderBg(currentY);
      requestAnimationFrame(tick);
    } else {
      currentY = targetY;
      window.scrollTo(0, currentY);
      renderBg(currentY);
      running = false;
    }
  };

  const startLoop = () => {
    if (running) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(tick);
  };

  if (!reduceMotion && finePointer) {
    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 36
        : e.deltaMode === 2 ? e.deltaY * window.innerHeight
        : e.deltaY;
      targetY = Math.max(0, Math.min(getMaxScroll(), targetY + delta));
      startLoop();
    }, { passive: false });

    const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
    window.addEventListener('keydown', (e) => {
      if (!scrollKeys.has(e.key)) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      running = false;
    });
  }

  window.addEventListener('scroll', () => {
    if (running) return;
    currentY = targetY = window.scrollY;
    if (reduceMotion) return;
    if (!bgRaf) {
      bgRaf = requestAnimationFrame(() => {
        bgRaf = 0;
        renderBg(window.scrollY);
      });
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    targetY = Math.max(0, Math.min(getMaxScroll(), targetY));
    renderBg(window.scrollY);
  }, { passive: true });

  /* Smooth anchor scrolling (including #top) */
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const destEl = href === '#top' ? null : document.querySelector(href);
      if (href !== '#top' && !destEl) return;

      e.preventDefault();
      const dest = href === '#top'
        ? 0
        : Math.max(0, Math.min(getMaxScroll(), destEl.getBoundingClientRect().top + window.scrollY - 84));

      if (href === '#top') {
        if (window.location.hash) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else {
        history.pushState(null, '', href);
      }

      if (destEl && href === '#main') {
        destEl.setAttribute('tabindex', '-1');
        destEl.focus({ preventScroll: true });
      }

      if (!reduceMotion && finePointer) {
        targetY = dest;
        startLoop();
      } else {
        window.scrollTo({ top: dest, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
  });

  renderBg(window.scrollY);

  /* Footer year */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
