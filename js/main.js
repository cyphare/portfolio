/* =========================================================
   Arnold G. B. Situmorang — Portfolio interactions
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ACCENT = [198, 244, 50];

  /* ---------- Nav: scrolled state + progress bar ---------- */
  const nav = document.getElementById('nav');
  const progress = document.querySelector('.nav__progress');
  let scrollTicking = false;
  const onScroll = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      nav.classList.toggle('is-scrolled', y > 12);
      const max = root.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      scrollTicking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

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

  /* ---------- Hero: 3D geodesic polyhedron & multi-layer parallax ---------- */
  const hero = document.querySelector('.hero');
  const bgCanvas = document.querySelector('.hero__canvas');
  const stageEl = document.querySelector('.hero__stage');
  const stage3d = document.querySelector('.stage3d');
  const coreCanvas = document.querySelector('.stage3d__canvas');
  if (hero && bgCanvas && bgCanvas.getContext && coreCanvas && coreCanvas.getContext) {
    const bgCtx = bgCanvas.getContext('2d');
    const coreCtx = coreCanvas.getContext('2d');
    const glowA = hero.querySelector('.hero__glow--a');
    const glowB = hero.querySelector('.hero__glow--b');
    const heroCopy = hero.querySelector('.hero__copy');

    // Build 1-frequency subdivided icosahedron (42 vertices, 120 edges)
    const buildGeodesic = () => {
      const phi = (1 + Math.sqrt(5)) / 2;
      const base = [
        [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
        [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
        [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
      ].map(([x, y, z]) => {
        const l = Math.hypot(x, y, z);
        return [x / l, y / l, z / l];
      });
      const faces = [
        [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
        [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
        [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
        [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
      ];
      const verts = base.slice();
      const midCache = new Map();
      const midpoint = (a, b) => {
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        if (midCache.has(key)) return midCache.get(key);
        const va = verts[a], vb = verts[b];
        const mx = (va[0] + vb[0]) * 0.5;
        const my = (va[1] + vb[1]) * 0.5;
        const mz = (va[2] + vb[2]) * 0.5;
        const len = Math.hypot(mx, my, mz);
        const idx = verts.length;
        verts.push([mx / len, my / len, mz / len]);
        midCache.set(key, idx);
        return idx;
      };
      const edgeSet = new Set();
      const edges = [];
      const addEdge = (a, b) => {
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push([a, b]);
        }
      };
      for (const [a, b, c] of faces) {
        const ab = midpoint(a, b);
        const bc = midpoint(b, c);
        const ca = midpoint(c, a);
        const tris = [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]];
        for (const [t0, t1, t2] of tris) {
          addEdge(t0, t1);
          addEdge(t1, t2);
          addEdge(t2, t0);
        }
      }
      const adj = verts.map(() => []);
      edges.forEach(([a, b], idx) => {
        adj[a].push(idx);
        adj[b].push(idx);
      });
      return { verts, edges, adj };
    };

    const geo = buildGeodesic();
    const octVerts = [
      [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
    ];
    const octEdges = [
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [4, 3], [3, 5], [5, 2],
    ];

    const runners = Array.from({ length: 8 }, (_, idx) => ({
      edgeIdx: (idx * 15) % geo.edges.length,
      dir: idx % 2 === 0 ? 1 : -1,
      t: (idx * 0.13) % 1,
      speed: 0.48 + (idx % 4) * 0.14,
      cool: idx % 3 === 1,
    }));

    const depths = [0.25, 0.55, 1.0];
    const stars = Array.from({ length: 132 }, (_, idx) => ({
      ux: ((idx * 73 + 17) % 1000) / 1000,
      uy: ((idx * 197 + 43) % 1000) / 1000,
      depth: depths[idx % 3],
      accent: idx % 5 === 0,
      phase: idx * 0.61,
    }));

    const haloVerts = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      return [Math.cos(a), 0.22 * Math.sin(a * 2), Math.sin(a)];
    });

    const geoProjX = new Float32Array(geo.verts.length);
    const geoProjY = new Float32Array(geo.verts.length);
    const geoRotZ = new Float32Array(geo.verts.length);
    const octProjX = new Float32Array(octVerts.length);
    const octProjY = new Float32Array(octVerts.length);
    const octRotZ = new Float32Array(octVerts.length);
    const haloProjX = new Float32Array(haloVerts.length);
    const haloProjY = new Float32Array(haloVerts.length);
    const haloRotZ = new Float32Array(haloVerts.length);

    let bgW = 0, bgH = 0, bgDpr = 1;
    let cw = 280, ch = 280, coreDpr = 1;
    let heroRect = hero.getBoundingClientRect();

    let tx = 0, ty = 0, nx = 0, ny = 0;
    let pointerActive = false;
    let userYaw = 0, userPitch = 0, velYaw = 0, velPitch = 0;
    let dragging = false, dragDist = 0, lastX = 0, lastY = 0;
    let pulse = 0;
    let scrollY = window.scrollY;
    let running = false, visible = true, raf = 0;
    let lastTime = performance.now();
    const t0 = lastTime;

    const resize = () => {
      bgDpr = Math.min(window.devicePixelRatio || 1, 2);
      coreDpr = bgDpr;
      heroRect = hero.getBoundingClientRect();
      bgW = heroRect.width || window.innerWidth;
      bgH = heroRect.height || window.innerHeight;
      bgCanvas.width = Math.round(bgW * bgDpr);
      bgCanvas.height = Math.round(bgH * bgDpr);
      bgCtx.setTransform(bgDpr, 0, 0, bgDpr, 0, 0);

      const cRect = coreCanvas.getBoundingClientRect();
      cw = cRect.width || 280;
      ch = cRect.height || 280;
      coreCanvas.width = Math.round(cw * coreDpr);
      coreCanvas.height = Math.round(ch * coreDpr);
      coreCtx.setTransform(coreDpr, 0, 0, coreDpr, 0, 0);
      if (!running) draw(performance.now());
    };

    const projectSet = (verts, yaw, pitch, radius, fov, cx, cy, outX, outY, outZ) => {
      const cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const cpt = Math.cos(pitch), spt = Math.sin(pitch);
      for (let i = 0; i < verts.length; i++) {
        const v = verts[i];
        const x1 = v[0] * cyw - v[2] * syw;
        const z1 = v[0] * syw + v[2] * cyw;
        const y2 = v[1] * cpt - z1 * spt;
        const z2 = v[1] * spt + z1 * cpt;
        const scale = fov / (fov - z2 * radius);
        outX[i] = cx + x1 * radius * scale;
        outY[i] = cy + y2 * radius * scale;
        outZ[i] = z2;
      }
    };

    const draw = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = (now - t0) / 1000;

      if (!reduceMotion) {
        if (!pointerActive && !dragging) {
          tx = 0.28 * Math.sin(t * 0.45);
          ty = 0.22 * Math.cos(t * 0.33);
        }
        nx += (tx - nx) * 0.075;
        ny += (ty - ny) * 0.075;

        if (!dragging) {
          userYaw += velYaw;
          userPitch += velPitch;
          velYaw *= 0.94;
          velPitch *= 0.94;
        }
        pulse = Math.max(0, pulse - dt * 1.4);

        for (let r = 0; r < runners.length; r++) {
          const rn = runners[r];
          rn.t += rn.speed * rn.dir * dt;
          if (rn.t >= 1 || rn.t <= 0) {
            const edge = geo.edges[rn.edgeIdx];
            const node = rn.t >= 1 ? edge[1] : edge[0];
            const choices = geo.adj[node];
            const nextEdgeIdx = choices[(Math.floor(t * 17 + r * 5)) % choices.length];
            const nextEdge = geo.edges[nextEdgeIdx];
            rn.edgeIdx = nextEdgeIdx;
            if (nextEdge[0] === node) {
              rn.dir = 1;
              rn.t = 0.02;
            } else {
              rn.dir = -1;
              rn.t = 0.98;
            }
          }
        }
      } else {
        nx = 0.14;
        ny = -0.1;
      }

      const sy = Math.min(scrollY, bgH * 1.2);

      // 1. Deep 3-plane parallax star/dot matrix
      bgCtx.clearRect(0, 0, bgW, bgH);
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const px = ((st.ux * bgW - nx * 28 * st.depth) % bgW + bgW) % bgW;
        const py = ((st.uy * bgH - ny * 20 * st.depth - sy * 0.22 * st.depth) % bgH + bgH) % bgH;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 1.4 + st.phase);
        const alpha = (0.14 + st.depth * 0.32) * twinkle;
        const sz = 0.9 + st.depth * 1.35;
        if (st.accent) {
          bgCtx.fillStyle = st.depth > 0.6
            ? `rgba(198, 244, 50, ${Math.min(0.85, alpha * 1.35)})`
            : `rgba(56, 189, 248, ${Math.min(0.75, alpha * 1.2)})`;
        } else {
          bgCtx.fillStyle = `rgba(244, 244, 242, ${alpha})`;
        }
        bgCtx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
      }

      // 2. Central 3D Geodesic Sphere + Inner Octahedron
      coreCtx.clearRect(0, 0, cw, ch);
      const cx = cw * 0.5;
      const cy = ch * 0.5;
      const baseR = Math.min(cw, ch) * 0.35 + pulse * 10;
      const fov = 520;
      const yaw = (reduceMotion ? 0.35 : t * 0.32) + nx * 0.55 + userYaw + sy * 0.0018;
      const pitch = -0.22 + ny * 0.42 + userPitch + sy * 0.0014;

      const glowGrad = coreCtx.createRadialGradient(cx, cy, baseR * 0.08, cx, cy, baseR * 1.25);
      glowGrad.addColorStop(0, `rgba(198, 244, 50, ${(0.14 + pulse * 0.16).toFixed(3)})`);
      glowGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.06)');
      glowGrad.addColorStop(1, 'rgba(9, 9, 11, 0)');
      coreCtx.fillStyle = glowGrad;
      coreCtx.fillRect(0, 0, cw, ch);

      projectSet(geo.verts, yaw, pitch, baseR, fov, cx, cy, geoProjX, geoProjY, geoRotZ);
      projectSet(
        octVerts,
        -yaw * 1.35,
        -pitch * 1.15 + (reduceMotion ? 0 : t * 0.5),
        baseR * 0.44,
        fov,
        cx,
        cy,
        octProjX,
        octProjY,
        octRotZ
      );
      projectSet(
        haloVerts,
        yaw * -0.6,
        pitch * 0.7,
        baseR * 1.24,
        fov,
        cx,
        cy,
        haloProjX,
        haloProjY,
        haloRotZ
      );

      // Back edges
      coreCtx.lineWidth = 0.85;
      for (let i = 0; i < geo.edges.length; i++) {
        const [a, b] = geo.edges[i];
        const zMid = (geoRotZ[a] + geoRotZ[b]) * 0.5;
        if (zMid >= 0) continue;
        const alpha = Math.max(0.06, 0.17 + zMid * 0.12);
        coreCtx.strokeStyle = `rgba(166, 166, 173, ${alpha.toFixed(3)})`;
        coreCtx.beginPath();
        coreCtx.moveTo(geoProjX[a], geoProjY[a]);
        coreCtx.lineTo(geoProjX[b], geoProjY[b]);
        coreCtx.stroke();
      }

      // Inner counter-rotating cyan octahedron
      coreCtx.lineWidth = 1.2;
      for (let i = 0; i < octEdges.length; i++) {
        const [a, b] = octEdges[i];
        const zMid = (octRotZ[a] + octRotZ[b]) * 0.5;
        const alpha = 0.25 + (zMid + 1) * 0.26;
        coreCtx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        coreCtx.beginPath();
        coreCtx.moveTo(octProjX[a], octProjY[a]);
        coreCtx.lineTo(octProjX[b], octProjY[b]);
        coreCtx.stroke();
      }
      for (let i = 0; i < octVerts.length; i++) {
        coreCtx.fillStyle = `rgba(56, 189, 248, ${(0.45 + (octRotZ[i] + 1) * 0.25).toFixed(3)})`;
        coreCtx.beginPath();
        coreCtx.arc(octProjX[i], octProjY[i], 2.2, 0, Math.PI * 2);
        coreCtx.fill();
      }

      // Front geodesic edges
      coreCtx.lineWidth = 1.15;
      for (let i = 0; i < geo.edges.length; i++) {
        const [a, b] = geo.edges[i];
        const zMid = (geoRotZ[a] + geoRotZ[b]) * 0.5;
        if (zMid < 0) continue;
        const alpha = Math.min(0.88, 0.22 + zMid * 0.58 + pulse * 0.25);
        coreCtx.strokeStyle = `rgba(198, 244, 50, ${alpha.toFixed(3)})`;
        coreCtx.beginPath();
        coreCtx.moveTo(geoProjX[a], geoProjY[a]);
        coreCtx.lineTo(geoProjX[b], geoProjY[b]);
        coreCtx.stroke();
      }

      // Traveling telemetry sparks along geodesic edges
      for (let i = 0; i < runners.length; i++) {
        const rn = runners[i];
        const [a, b] = geo.edges[rn.edgeIdx];
        const x = geoProjX[a] + (geoProjX[b] - geoProjX[a]) * rn.t;
        const y = geoProjY[a] + (geoProjY[b] - geoProjY[a]) * rn.t;
        const z = geoRotZ[a] + (geoRotZ[b] - geoRotZ[a]) * rn.t;
        const alpha = Math.max(0.2, 0.45 + z * 0.5);
        coreCtx.fillStyle = rn.cool
          ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
          : `rgba(198, 244, 50, ${alpha.toFixed(3)})`;
        coreCtx.beginPath();
        coreCtx.arc(x, y, z > 0 ? 2.6 : 1.7, 0, Math.PI * 2);
        coreCtx.fill();
      }

      // Depth-scaled geodesic vertices
      for (let i = 0; i < geo.verts.length; i++) {
        const z = geoRotZ[i];
        if (z > 0.15) {
          coreCtx.fillStyle = z > 0.72 ? '#ffffff' : `rgba(198, 244, 50, ${(0.5 + z * 0.48).toFixed(3)})`;
          coreCtx.beginPath();
          coreCtx.arc(geoProjX[i], geoProjY[i], 1.5 + z * 1.4, 0, Math.PI * 2);
          coreCtx.fill();
        } else {
          coreCtx.fillStyle = 'rgba(166, 166, 173, 0.28)';
          coreCtx.fillRect(geoProjX[i] - 0.8, geoProjY[i] - 0.8, 1.6, 1.6);
        }
      }

      // Equatorial 3D halo ring dots
      for (let i = 0; i < haloVerts.length; i++) {
        const z = haloRotZ[i];
        const alpha = Math.max(0.14, 0.34 + z * 0.45);
        const r = z > 0 ? 1.85 : 1.15;
        coreCtx.fillStyle = i % 2 === 0
          ? `rgba(198, 244, 50, ${alpha.toFixed(3)})`
          : `rgba(56, 189, 248, ${(alpha * 0.9).toFixed(3)})`;
        coreCtx.beginPath();
        coreCtx.arc(haloProjX[i], haloProjY[i], r, 0, Math.PI * 2);
        coreCtx.fill();
      }

      // 3. Multi-layer DOM 3D & scroll parallax transforms
      if (glowA) glowA.style.transform = `translate3d(${(-nx * 30).toFixed(1)}px, ${(-ny * 22 + sy * 0.3).toFixed(1)}px, 0)`;
      if (glowB) glowB.style.transform = `translate3d(${(nx * 24).toFixed(1)}px, ${(ny * 18 + sy * 0.2).toFixed(1)}px, 0)`;
      if (heroCopy) heroCopy.style.transform = `translate3d(${(-nx * 8).toFixed(1)}px, ${(-ny * 5 - sy * 0.08).toFixed(1)}px, 0)`;
      if (stage3d) {
        stage3d.style.transform = `rotateX(${(-ny * 13 + sy * 0.022).toFixed(2)}deg) rotateY(${(nx * 16).toFixed(2)}deg) translate3d(${(nx * 14).toFixed(1)}px, ${(ny * 10 - sy * 0.16).toFixed(1)}px, 0)`;
      }

      if (running) raf = requestAnimationFrame(draw);
    };

    const start = () => {
      if (running || reduceMotion || !visible) return;
      running = true;
      lastTime = performance.now();
      raf = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    hero.addEventListener('pointermove', (e) => {
      heroRect = hero.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - heroRect.left) / (heroRect.width || 1)) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - heroRect.top) / (heroRect.height || 1)) * 2 - 1));
      if (!pointerActive && e.pointerType === 'mouse') pointerActive = true;
      if (reduceMotion) {
        nx = tx * 0.4;
        ny = ty * 0.4;
        draw(performance.now());
      }
    });
    hero.addEventListener('pointerleave', () => { pointerActive = false; });

    if (stageEl) {
      stageEl.addEventListener('pointerdown', (e) => {
        dragging = true;
        dragDist = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        stageEl.classList.add('is-dragging');
        if (stageEl.setPointerCapture) {
          try { stageEl.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });
      stageEl.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        dragDist += Math.hypot(dx, dy);
        velYaw = dx * 0.009;
        velPitch = dy * 0.009;
        userYaw += velYaw;
        userPitch += velPitch;
        if (reduceMotion) draw(performance.now());
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        stageEl.classList.remove('is-dragging');
        if (dragDist < 6) pulse = 1.0;
      };
      stageEl.addEventListener('pointerup', endDrag);
      stageEl.addEventListener('pointercancel', endDrag);
    }

    window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

    if ('ResizeObserver' in window) {
      let resizeRaf = 0;
      new ResizeObserver(() => {
        cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(resize);
      }).observe(hero);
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
          xpToggle.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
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

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
