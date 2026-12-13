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

  /* Back to top */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('a[href="#top"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });
  });

  /* Footer year */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
