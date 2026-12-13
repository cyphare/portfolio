/* =========================================================
   Arnold G. B. Situmorang — Portfolio interactions
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ACCENT = [198, 244, 50];

  const FINE_POINTER_SCROLL = !reduceMotion && finePointer;
  const getMaxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);

  /* ---------- Nav: scrolled state + progress bar + inertial smooth scroll ---------- */
  const nav = document.getElementById('nav');
  const progress = document.querySelector('.nav__progress');
  const getScrollPad = () => (nav ? nav.getBoundingClientRect().height + 12 : 84);
  const updateNavScroll = (y) => {
    if (nav) nav.classList.toggle('is-scrolled', y > 12);
    const max = getMaxScroll();
    if (progress) progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  };

  let currentY = window.scrollY;
  let targetY = currentY;
  let scrollLoopRunning = false;
  let lastScrollTime = 0;
  let scrollTicking = false;

  const scrollTick = (now) => {
    const dt = Math.min(0.05, (now - lastScrollTime) / 1000 || 0.016);
    lastScrollTime = now;
    const max = getMaxScroll();
    targetY = Math.max(0, Math.min(max, targetY));
    const diff = targetY - currentY;

    if (Math.abs(diff) > 0.35) {
      currentY += diff * (1 - Math.exp(-11 * dt));
      window.scrollTo(0, currentY);
      updateNavScroll(currentY);
      requestAnimationFrame(scrollTick);
    } else {
      currentY = targetY;
      window.scrollTo(0, currentY);
      updateNavScroll(currentY);
      scrollLoopRunning = false;
    }
  };

  const startScrollLoop = () => {
    if (scrollLoopRunning) return;
    scrollLoopRunning = true;
    lastScrollTime = performance.now();
    requestAnimationFrame(scrollTick);
  };

  const scrollToY = (dest) => {
    const clamped = Math.max(0, Math.min(getMaxScroll(), dest));
    if (FINE_POINTER_SCROLL) {
      targetY = clamped;
      startScrollLoop();
    } else {
      window.scrollTo({ top: clamped, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  };

  const onScroll = () => {
    if (scrollLoopRunning) return;
    currentY = targetY = window.scrollY;
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      updateNavScroll(window.scrollY);
      scrollTicking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    targetY = Math.max(0, Math.min(getMaxScroll(), targetY));
    updateNavScroll(window.scrollY);
  }, { passive: true });
  updateNavScroll(window.scrollY);

  if (FINE_POINTER_SCROLL) {
    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented || root.classList.contains('menu-open')) return;
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 36
        : e.deltaMode === 2 ? e.deltaY * window.innerHeight
        : e.deltaY;
      targetY = Math.max(0, Math.min(getMaxScroll(), targetY + delta));
      startScrollLoop();
    }, { passive: false });

    const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
    window.addEventListener('keydown', (e) => {
      if (!scrollKeys.has(e.key)) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      scrollLoopRunning = false;
    });
  }

  /* ---------- Nav: active section ---------- */
  const navLinks = new Map(
    [...document.querySelectorAll('.nav__links a')].map((a) => [a.getAttribute('href').slice(1), a])
  );
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((a) => {
            a.classList.remove('is-active');
            a.removeAttribute('aria-current');
          });
          const link = navLinks.get(entry.target.id);
          if (link) {
            link.classList.add('is-active');
            link.setAttribute('aria-current', 'true');
          }
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    document.querySelectorAll('main section[id]').forEach((s) => spy.observe(s));
  }

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('menu');
  const toggleLabel = toggle.querySelector('.nav__toggle-label');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggleLabel.textContent = open ? 'Close' : 'Menu';
    menu.classList.toggle('is-open', open);
    root.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => {
    if (e.matches) setMenu(false);
  });

  /* ---------- Local time in Yogyakarta ---------- */
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    try {
      const fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const tick = () => { clock.textContent = `${fmt.format(new Date())} WIB`; };
      tick();
      setInterval(tick, 10000);
    } catch (_) { /* keep static fallback text */ }
  }

  /* ---------- Hero: interactive dot field ---------- */
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.hero__canvas');
  if (hero && canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, gap = 28;
    let dots = new Float32Array(0);
    let buf = new Float32Array(0);
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false, strength: 0 };
    const ripples = [];
    let running = false;
    let visible = true;
    let raf = 0;
    const t0 = performance.now();
    let rect = canvas.getBoundingClientRect();

    const resize = () => {
      rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = w < 640 ? 22 : 28;
      const cols = Math.ceil(w / gap) + 1;
      const rows = Math.ceil(h / gap) + 1;
      const offX = (w - (cols - 1) * gap) / 2;
      const offY = (h - (rows - 1) * gap) / 2;
      dots = new Float32Array(cols * rows * 2);
      buf = new Float32Array(cols * rows * 4);
      let i = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          dots[i++] = offX + c * gap;
          dots[i++] = offY + r * gap;
        }
      }
      if (!pointer.x && !pointer.y) {
        pointer.x = w * 0.68;
        pointer.y = h * 0.42;
      }
      if (!running) draw(performance.now());
    };

    const draw = (now) => {
      const t = (now - t0) / 1000;

      if (!reduceMotion) {
        if (pointer.active) {
          pointer.strength += (1 - pointer.strength) * 0.08;
          pointer.x += (pointer.tx - pointer.x) * 0.14;
          pointer.y += (pointer.ty - pointer.y) * 0.14;
        } else {
          // Idle: a soft "lens" drifts on its own (also what touch users see)
          const ix = w * (0.66 + 0.2 * Math.sin(t * 0.31));
          const iy = h * (0.44 + 0.22 * Math.sin(t * 0.47 + 1.3));
          pointer.x += (ix - pointer.x) * 0.025;
          pointer.y += (iy - pointer.y) * 0.025;
          pointer.strength += (0.6 - pointer.strength) * 0.03;
        }
      } else {
        pointer.strength = 0.6;
      }

      for (let k = ripples.length - 1; k >= 0; k--) {
        ripples[k].age = (now - ripples[k].start) / 1000;
        if (ripples[k].age > 2.4) ripples.splice(k, 1);
      }

      ctx.clearRect(0, 0, w, h);
      const R = Math.max(150, Math.min(240, w * 0.16));
      const R2 = R * R;
      const px = pointer.x, py = pointer.y, s = pointer.strength;
      let n = 0;

      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < dots.length; i += 2) {
        const ox = dots[i], oy = dots[i + 1];
        let x = ox, y = oy, infl = 0;
        const dx = ox - px, dy = oy - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 0.001;
          let f = 1 - d / R;
          f = f * f * (3 - 2 * f);
          infl = f * s;
          const push = infl * 16;
          x += (dx / d) * push;
          y += (dy / d) * push;
        }
        let rip = 0;
        for (let k = 0; k < ripples.length; k++) {
          const rp = ripples[k];
          const rx = ox - rp.x, ry = oy - rp.y;
          const band = Math.abs(Math.sqrt(rx * rx + ry * ry) - rp.age * 560);
          if (band < 70) rip = Math.max(rip, (1 - band / 70) * (1 - rp.age / 2.4));
        }
        const wave = 0.5 + 0.5 * Math.sin(ox * 0.011 + t * 0.8) * Math.cos(oy * 0.013 - t * 0.6);
        const glow = Math.min(1, Math.max(infl, rip));
        const base = 0.05 + wave * 0.13;
        const size = 1.2 + glow * 1.5;

        ctx.globalAlpha = base * (1 - glow);
        ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);

        if (glow > 0.01) {
          buf[n++] = x; buf[n++] = y; buf[n++] = size; buf[n++] = 0.15 + glow * 0.85;
        }
      }

      ctx.fillStyle = `rgb(${ACCENT[0]}, ${ACCENT[1]}, ${ACCENT[2]})`;
      for (let j = 0; j < n; j += 4) {
        const sz = buf[j + 2];
        ctx.globalAlpha = buf[j + 3] * Math.min(1, (buf[j + 3] - 0.15) * 4);
        ctx.fillRect(buf[j] - sz / 2, buf[j + 1] - sz / 2, sz, sz);
      }
      ctx.globalAlpha = 1;

      if (running) raf = requestAnimationFrame(draw);
    };

    const start = () => {
      if (running || reduceMotion || !visible) return;
      running = true;
      raf = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const localPoint = (e) => {
      rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    hero.addEventListener('pointermove', (e) => {
      const p = localPoint(e);
      pointer.tx = p.x;
      pointer.ty = p.y;
      if (!pointer.active && e.pointerType === 'mouse') {
        pointer.active = true;
      }
      if (reduceMotion) {
        pointer.x = p.x;
        pointer.y = p.y;
        draw(performance.now());
      }
    });
    hero.addEventListener('pointerleave', () => { pointer.active = false; });
    hero.addEventListener('pointerdown', (e) => {
      if (reduceMotion) return;
      const p = localPoint(e);
      ripples.push({ x: p.x, y: p.y, start: performance.now(), age: 0 });
      if (ripples.length > 4) ripples.shift();
    });

    if ('ResizeObserver' in window) {
      let resizeRaf = 0;
      new ResizeObserver(() => {
        cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(resize);
      }).observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) start(); else stop();
      }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop(); else start();
    });

    resize();
    start();
  }

  /* ---------- Hero: scramble text ---------- */
  const scrambleEl = document.querySelector('[data-scramble]');
  if (scrambleEl && !reduceMotion) {
    let words = [];
    try { words = JSON.parse(scrambleEl.dataset.scramble); } catch (_) { words = []; }
    const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%*+=/_';
    const escape = (str) => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const randomGlyph = () => glyphs[Math.floor(Math.random() * glyphs.length)];

    const scrambleTo = (next) => new Promise((resolve) => {
      const prev = scrambleEl.textContent;
      const len = Math.max(prev.length, next.length);
      const queue = [];
      for (let i = 0; i < len; i++) {
        const startFrame = Math.floor(Math.random() * 18);
        queue.push({ from: prev[i] || '', to: next[i] || '', start: startFrame, end: startFrame + 8 + Math.floor(Math.random() * 18), ch: '' });
      }
      let frame = 0;
      const step = () => {
        let out = '';
        let done = 0;
        for (const q of queue) {
          if (frame >= q.end) {
            done++;
            out += escape(q.to);
          } else if (frame >= q.start) {
            if (!q.ch || Math.random() < 0.3) q.ch = randomGlyph();
            out += `<span class="scramble__glyph">${q.ch}</span>`;
          } else {
            out += escape(q.from);
          }
        }
        scrambleEl.innerHTML = out;
        if (done === queue.length) resolve();
        else { frame++; requestAnimationFrame(step); }
      };
      step();
    });

    if (words.length > 1) {
      let index = 0;
      const cycle = () => {
        index = (index + 1) % words.length;
        scrambleTo(words[index]).then(() => setTimeout(cycle, 2400));
      };
      setTimeout(cycle, 2600);
    }
  }

  /* ---------- Count-up stats ---------- */
  const counters = document.querySelectorAll('[data-count]');
  const formatNumber = new Intl.NumberFormat('en-US');
  const runCount = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (reduceMotion || !Number.isFinite(target)) return;
    const duration = 1600;
    const begin = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - begin) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = formatNumber.format(Math.round(target * eased)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0' + suffix;
    setTimeout(() => requestAnimationFrame(step), 850);
  };
  counters.forEach(runCount);

  /* ---------- Reveal on scroll + in-view animation toggling ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const revealIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealIO.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    revealEls.forEach((el) => revealIO.observe(el));

    const viewIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('in-view', entry.isIntersecting));
    });
    document.querySelectorAll('.card').forEach((card) => viewIO.observe(card));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
    document.querySelectorAll('.card').forEach((card) => card.classList.add('in-view'));
  }

  /* ---------- Spotlight hover on cards ---------- */
  document.querySelectorAll('[data-spotlight]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${x * 0.22}px, ${y * 0.32}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Experience: show more / less ---------- */
  const xpList = document.getElementById('xp-list');
  const xpToggle = document.querySelector('.xp__toggle');
  if (xpList && xpToggle) {
    const total = xpList.querySelectorAll('.xp__item').length;
    const extra = xpList.querySelectorAll('[data-extra]').length;
    const label = xpToggle.querySelector('.xp__toggle-label');
    if (extra > 0) {
      xpToggle.hidden = false;
      label.textContent = `Show all ${total} roles`;
      xpToggle.addEventListener('click', () => {
        const expanded = xpList.classList.toggle('is-expanded');
        xpToggle.setAttribute('aria-expanded', String(expanded));
        label.textContent = expanded ? 'Show fewer roles' : `Show all ${total} roles`;
        if (!expanded) {
          if (FINE_POINTER_SCROLL) {
            const rect = xpToggle.getBoundingClientRect();
            scrollToY(rect.top + window.scrollY - (window.innerHeight - rect.height) / 2);
          } else {
            xpToggle.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
          }
        }
      });
    }
  }

  /* ---------- Portrait: show photo if present, else monogram ---------- */
  const portrait = document.querySelector('.portrait');
  const portraitImg = portrait && portrait.querySelector('img');
  if (portraitImg) {
    const ok = () => portrait.classList.add('has-photo');
    const fail = () => portrait.classList.add('is-fallback');
    if (portraitImg.complete) {
      if (portraitImg.naturalWidth > 0) ok(); else fail();
    } else {
      portraitImg.addEventListener('load', ok, { once: true });
      portraitImg.addEventListener('error', fail, { once: true });
    }
  }

  /* ---------- Copy email ---------- */
  const live = document.querySelector('[data-live]');
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const labelEl = btn.querySelector('[data-copy-label]');
    const original = labelEl ? labelEl.textContent : '';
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
      const message = copied ? 'Copied!' : 'Copy failed';
      if (labelEl) labelEl.textContent = message;
      if (live) live.textContent = copied ? 'Email address copied to clipboard' : 'Could not copy the email address';
      setTimeout(() => { if (labelEl) labelEl.textContent = original; }, 1800);
    });
  });

  /* ---------- Smooth anchor scrolling (including #top) ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const destEl = href === '#top' ? null : document.querySelector(href);
      if (href !== '#top' && !destEl) return;

      e.preventDefault();
      const dest = href === '#top'
        ? 0
        : destEl.getBoundingClientRect().top + window.scrollY - getScrollPad();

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

      scrollToY(dest);
    });
  });

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
