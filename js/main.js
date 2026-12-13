(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const getMaxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);

  /* Natural multi-depth organic shape field on canvas */
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = 1;

  /* Deterministic PRNG + Golden-ratio quasi-random scatter for organic, non-clumping layout */
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const SHAPE_COUNT = 88;
  const PHI = 0.61803398875;
  const shapes = [];

  for (let i = 0; i < SHAPE_COUNT; i++) {
    /* Quasi-random 2D distribution with slight organic jitter */
    const ux = ((i * PHI) % 1 + (rand() - 0.5) * 0.08 + 1) % 1;
    const uy = (((i + 0.5) / SHAPE_COUNT) + (rand() - 0.5) * 0.06 + 1) % 1;

    /* Natural power-law size distribution: many small seeds/pebbles, some medium stones, few soft anchors */
    const tier = rand();
    const radius = tier < 0.56
      ? 4 + rand() * 10
      : tier < 0.88
        ? 15 + rand() * 24
        : 44 + rand() * 48;

    /* Depth plane determines parallax speed & softness */
    const depth = tier < 0.56 ? 0.12 + rand() * 0.1 : tier < 0.88 ? 0.22 + rand() * 0.14 : 0.34 + rand() * 0.14;
    const kind = i % 5; /* 0: organic pebble, 1: soft capsule, 2: botanical oval, 3: hollow ring, 4: rounded stone */
    const greenTint = i % 2 === 0;
    const baseAlpha = tier < 0.56 ? 0.042 + rand() * 0.025 : tier < 0.88 ? 0.036 + rand() * 0.022 : 0.028 + rand() * 0.018;

    /* Precompute smooth organic pebble contour vertices */
    const lobesA = 0.1 + rand() * 0.12;
    const lobesB = 0.06 + rand() * 0.09;
    const phaseA = rand() * Math.PI * 2;
    const phaseB = rand() * Math.PI * 2;
    const stretch = 0.76 + rand() * 0.42;
    const pts = [];
    const steps = 18;
    for (let s = 0; s < steps; s++) {
      const a = (s / steps) * Math.PI * 2;
      const r = radius * (1 + lobesA * Math.sin(2 * a + phaseA) + lobesB * Math.cos(3 * a + phaseB));
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * stretch });
    }

    shapes.push({
      ux,
      uy,
      radius,
      depth,
      kind,
      greenTint,
      baseAlpha,
      rot0: rand() * Math.PI * 2,
      rotSpeed: (rand() - 0.5) * 0.0014,
      swayAmp: 10 + rand() * 28,
      swayFreq: 0.0007 + rand() * 0.0011,
      swayPhase: rand() * Math.PI * 2,
      pts
    });
  }

  const drawSmoothClosed = (pts) => {
    const len = pts.length;
    const mx0 = (pts[len - 1].x + pts[0].x) * 0.5;
    const my0 = (pts[len - 1].y + pts[0].y) * 0.5;
    ctx.beginPath();
    ctx.moveTo(mx0, my0);
    for (let i = 0; i < len; i++) {
      const p = pts[i];
      const next = pts[(i + 1) % len];
      ctx.quadraticCurveTo(p.x, p.y, (p.x + next.x) * 0.5, (p.y + next.y) * 0.5);
    }
    ctx.closePath();
  };

  const renderBg = (scrollY) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, vw, vh);
    const isDark = root.classList.contains('dark');
    const margin = 130;
    const spanX = vw + margin * 2;
    const spanY = vh + margin * 2;

    for (let i = 0; i < shapes.length; i++) {
      const s = shapes[i];
      const sway = Math.sin(scrollY * s.swayFreq + s.swayPhase) * s.swayAmp;
      const x = ((s.ux * spanX + sway) % spanX + spanX) % spanX - margin;
      const y = ((s.uy * spanY - scrollY * s.depth) % spanY + spanY) % spanY - margin;
      const rot = s.rot0 + scrollY * s.rotSpeed;

      const alpha = isDark ? s.baseAlpha * 1.18 : s.baseAlpha;
      const color = isDark
        ? (s.greenTint ? `rgba(107, 191, 142, ${alpha.toFixed(4)})` : `rgba(242, 242, 242, ${(alpha * 0.72).toFixed(4)})`)
        : (s.greenTint ? `rgba(31, 77, 54, ${alpha.toFixed(4)})` : `rgba(20, 24, 21, ${(alpha * 0.65).toFixed(4)})`);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      if (s.kind === 0 || s.kind === 4) {
        drawSmoothClosed(s.pts);
        ctx.fillStyle = color;
        ctx.fill();
      } else if (s.kind === 1) {
        const w = s.radius * 1.65;
        const h = s.radius * 0.82;
        ctx.beginPath();
        ctx.roundRect(-w * 0.5, -h * 0.5, w, h, h * 0.5);
        ctx.fillStyle = color;
        ctx.fill();
      } else if (s.kind === 2) {
        ctx.beginPath();
        ctx.ellipse(0, 0, s.radius * 1.15, s.radius * 0.68, 0, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * 0.8, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.2, s.radius * 0.16);
        ctx.stroke();
      }

      ctx.restore();
    }
  };

  const resizeCanvas = () => {
    if (!canvas || !ctx) return;
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderBg(window.scrollY);
  };

  /* Theme toggle (defaults to white) */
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
      renderBg(window.scrollY);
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

  /* Inertial smooth scroll + background updates */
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
    resizeCanvas();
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

  resizeCanvas();

  /* Footer year */
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
