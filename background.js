/* CalPal: the floating-symbols background (v9c).
   One <canvas> fixed behind the app. It shows the icons of your starred tags, each in its own fun
   colour, drifting slowly upward in three layers (far: small and soft; near: bigger and crisper).
   Modes, in Settings → Appearance: Moving (default), Still (one frame, nothing moves) or Off.
   "Reduce motion" on the phone turns Moving into Still.

   Kept light on battery: every icon is drawn once per colour and layer into a small offscreen
   canvas (the softness is baked in by drawing it small and scaling it up), so each frame is only
   a handful of drawImage calls. At most 20 frames a second, 1× pixels on touch screens, and no
   drawing at all while the app is in the background. */
(() => {
  const DARK = ['#FF7A6B', '#FFB347', '#B5E36B', '#62C4F0', '#B79CFF', '#FF8FC7'];
  const LIGHT = ['#E25F4F', '#E08A1E', '#5FA82E', '#2C93CF', '#8565EA', '#D9579A'];
  // far, middle, near
  const LAYERS = [
    { size: 24, alpha: 0.07, soft: 4, speed: 7, count: 4 },
    { size: 34, alpha: 0.11, soft: 3, speed: 11, count: 4 },
    { size: 46, alpha: 0.15, soft: 2, speed: 16, count: 4 },
  ];
  const FRAME_MS = 50; // 20 fps
  const touch = matchMedia('(pointer: coarse)').matches;
  const dpr = touch ? 1 : Math.min(2, window.devicePixelRatio || 1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  let canvas = null; let ctx = null; let W = 0; let H = 0;
  let sprites = {}; // key `${icon}|${color}|${layer}` -> canvas
  let glyphs = []; // [{ icon, color }]
  let sig = '';
  let parts = [];
  let pops = [];
  let raf = 0; let last = 0; let running = false;

  const mode = () => {
    const m = (typeof state !== 'undefined' && state.settings && state.settings.bg) || 'moving';
    return m === 'moving' && reduce.matches ? 'still' : m;
  };
  const dark = () => document.documentElement.dataset.theme !== 'light';
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  function pickGlyphs() {
    const tags = (typeof state !== 'undefined' && state.tags) || [];
    let list = tags.filter((t) => t.pinned);
    if (!list.length) list = tags.slice(0, 6);
    const pal = dark() ? DARK : LIGHT;
    return list.slice(0, 10).map((t) => ({ icon: t.icon, color: pal[hash(t.name) % pal.length], name: t.name }));
  }

  // Draw one icon in one colour at one layer's size, softened, into its own little canvas.
  function makeSprite(g, li) {
    const L = LAYERS[li];
    const px = Math.round(L.size * dpr);
    const pad = Math.round(px * 0.25);
    const out = document.createElement('canvas');
    out.width = out.height = px + pad * 2;
    const svgText = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="${g.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[g.icon] || ICON_PATHS.utensils}</svg>`;
    const img = new Image();
    return new Promise((resolve) => {
      img.onload = () => {
        // Small first, then scaled up: a cheap blur that works in every browser.
        const small = document.createElement('canvas');
        const k = L.soft;
        small.width = Math.max(4, Math.round(out.width / k)); small.height = small.width;
        const sc = small.getContext('2d');
        sc.imageSmoothingEnabled = true;
        sc.drawImage(img, pad / k, pad / k, px / k, px / k);
        const oc = out.getContext('2d');
        oc.imageSmoothingEnabled = true; oc.imageSmoothingQuality = 'high';
        oc.drawImage(small, 0, 0, out.width, out.height);
        // A crisper copy on top for the near layer, so it reads as a symbol, not a smudge.
        if (li === 2) { oc.globalAlpha = 0.55; oc.drawImage(img, pad, pad, px, px); }
        resolve(out);
      };
      img.onerror = () => resolve(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
    });
  }

  async function buildSprites() {
    glyphs = pickGlyphs();
    const next = {};
    const jobs = [];
    glyphs.forEach((g) => LAYERS.forEach((_, li) => {
      jobs.push(makeSprite(g, li).then((c) => { if (c) next[`${g.icon}|${g.color}|${li}`] = c; }));
    }));
    await Promise.all(jobs);
    sprites = next;
  }

  function newPart(li, anywhere) {
    const L = LAYERS[li];
    const g = glyphs[Math.floor(Math.random() * glyphs.length)];
    return {
      g, li,
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + L.size,
      sway: 6 + Math.random() * 14, phase: Math.random() * Math.PI * 2, freq: 0.15 + Math.random() * 0.2,
      rot: Math.random() * Math.PI * 2, spin: (Math.random() < 0.5 ? -1 : 1) * (0.03 + Math.random() * 0.05),
      speed: L.speed * (0.8 + Math.random() * 0.4),
    };
  }
  function seed() {
    parts = [];
    LAYERS.forEach((L, li) => { for (let i = 0; i < L.count; i++) parts.push(newPart(li, true)); });
  }

  function resize() {
    if (!canvas) return;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  }

  function drawSprite(p, x, y, alpha, scale = 1) {
    const s = sprites[`${p.g.icon}|${p.g.color}|${p.li}`];
    if (!s) return;
    const w = (s.width / dpr) * scale;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x * dpr, y * dpr);
    ctx.rotate(p.rot);
    ctx.drawImage(s, (-w / 2) * dpr, (-w / 2) * dpr, w * dpr, w * dpr);
    ctx.restore();
  }

  function frame(now, dt) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const night = document.documentElement.classList.contains('night') ? 0.8 : 1;
    const light = dark() ? 1 : 1.25;
    const t = now / 1000;
    for (const p of parts) {
      if (dt) {
        p.y -= p.speed * dt; p.rot += p.spin * dt;
        if (p.y < -LAYERS[p.li].size) Object.assign(p, newPart(p.li, false));
      }
      const x = p.x + Math.sin(t * p.freq + p.phase) * p.sway;
      drawSprite(p, x, p.y, LAYERS[p.li].alpha * night * light);
    }
    // Pop on save: the tag's symbol rises from the Log button with a soft glow, then joins the drift.
    pops = pops.filter((q) => {
      const k = Math.min(1, (now - q.start) / 1200);
      const ease = 1 - Math.pow(1 - k, 3);
      const y = q.y0 - 90 * ease;
      const glow = Math.sin(Math.PI * k);
      drawSprite(q.p, q.x, y, (0.12 + 0.4 * glow) * light, 0.5 + 0.7 * ease + 0.2 * glow);
      if (k >= 1) {
        // Joins the near layer in place of the oldest near symbol.
        const i = parts.findIndex((p) => p.li === 2);
        Object.assign(q.p, { y, speed: LAYERS[2].speed });
        if (i >= 0) parts[i] = q.p; else parts.push(q.p);
        return false;
      }
      return true;
    });
  }

  function loop(now) {
    raf = 0;
    if (!running) return;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
    if (!last || now - last >= FRAME_MS) {
      frame(now, mode() === 'moving' ? dt : 0);
      last = now;
    }
    // Still mode only animates while a pop is on screen.
    if (mode() === 'moving' || pops.length) raf = requestAnimationFrame(loop);
    else { running = false; last = 0; }
  }
  function start() {
    if (running || document.hidden || mode() === 'off') return;
    running = true; last = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }

  async function apply() {
    const m = mode();
    if (m === 'off') {
      stop();
      if (canvas) canvas.hidden = true;
      return;
    }
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'bgCanvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.prepend(canvas);
      ctx = canvas.getContext('2d');
      resize();
    }
    canvas.hidden = false;
    const s = `${dark()}|${pickGlyphs().map((g) => g.icon + g.color).join(',')}`;
    if (s !== sig || !parts.length) {
      sig = s;
      await buildSprites();
      if (!glyphs.length) return;
      seed();
    }
    stop();
    frame(performance.now(), 0);
    if (m === 'moving') start();
  }

  function pop(tagName) {
    if (mode() === 'off' || !canvas || !glyphs.length) return;
    const pal = dark() ? DARK : LIGHT;
    const tag = (state.tags || []).find((t) => t.name === tagName);
    let g = tag && glyphs.find((x) => x.name === tag.name);
    if (!g && tag) {
      // Not a starred tag: borrow the colour rule, and fall back to a symbol we already have.
      const c = pal[hash(tag.name) % pal.length];
      g = glyphs.find((x) => x.icon === tag.icon && x.color === c) || glyphs[hash(tag.name) % glyphs.length];
    }
    if (!g) g = glyphs[0];
    const b = document.getElementById('logBtn');
    const r = b ? b.getBoundingClientRect() : { left: W / 2, width: 0, top: H - 80 };
    const p = newPart(2, false);
    p.g = g; p.x = r.left + r.width / 2; p.rot = 0;
    pops.push({ p, x: p.x, y0: r.top, start: performance.now() });
    start();
  }

  window.CalBg = { apply, pop, sync: () => { if (canvas && mode() !== 'off') { const s = `${dark()}|${pickGlyphs().map((g) => g.icon + g.color).join(',')}`; if (s !== sig) apply(); } } };

  window.addEventListener('resize', () => { resize(); if (canvas && mode() !== 'off') { frame(performance.now(), 0); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else apply(); });
  reduce.addEventListener && reduce.addEventListener('change', apply);
  new MutationObserver(() => apply()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  apply();
})();
