/* CalPal: the living background (v9c symbols, v9d aura and depth, v9e thin symbols of the day's tags).
   One <canvas> fixed behind the app, two things on it:
   - The aura: four soft waves near the bottom, like a liquid level. It rises as you eat toward
     what you've burned: green in a deficit, amber near maintenance, red when you've eaten more than
     you burned (the same colours as Net). It follows the day you're looking at; on Progress it shows
     the range's averages. The waves slide slowly past each other.
   - The symbols of the tags you logged on the day you're looking at, each in its own fun colour,
     drifting upward in three layers (thin lines, lightly blurred).
     Scrolling moves the layers at different speeds, so the app gets a little depth.
   Everything stays faint (5–12%) and the cards are solid, so nothing shows behind the numbers.
   Everything moves slowly, except the moment you log something: its symbol rises from the Log
   button and the aura catches up.
   Modes, in Settings → Appearance: Moving (default), Still (nothing drifts; the aura still follows
   the day) or Off. "Reduce motion" on the phone turns Moving into Still. No tilt sensor, no sound.

   Kept light on battery: every icon is drawn once per colour and layer into a small offscreen
   canvas (the softness is baked in by drawing it small and scaling it up), so each frame is a
   gradient and a handful of drawImage calls. At most 20 frames a second, 1× pixels on touch
   screens, and no drawing at all while the app is in the background. */
(() => {
  const DARK = ['#FF7A6B', '#FFB347', '#B5E36B', '#62C4F0', '#B79CFF', '#FF8FC7'];
  const LIGHT = ['#E25F4F', '#E08A1E', '#5FA82E', '#2C93CF', '#8565EA', '#D9579A'];
  // far, middle, near. depth = how much the layer moves when you scroll.
  const LAYERS = [
    { size: 24, alpha: 0.06, blur: 1.8, speed: 7, count: 4, depth: 0.04 },
    { size: 34, alpha: 0.09, blur: 1.2, speed: 11, count: 4, depth: 0.09 },
    { size: 46, alpha: 0.12, blur: 0.8, speed: 16, count: 4, depth: 0.16 },
  ];
  const FRAME_MS = 50; // 20 fps
  const touch = matchMedia('(pointer: coarse)').matches;
  const dpr = touch ? 1 : Math.min(2, window.devicePixelRatio || 1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  let canvas = null; let ctx = null; let W = 0; let H = 0;
  let sprites = {};
  let glyphs = [];
  let sig = '';
  let parts = [];
  let pops = [];
  let raf = 0; let last = 0; let running = false;
  let scrollY = 0;
  // Aura: shown values ease toward the targets.
  const aura = { level: 0, to: 0, rgb: null, toRgb: null, on: false };

  const mode = () => {
    const m = (typeof state !== 'undefined' && state.settings && state.settings.bg) || 'moving';
    return m === 'moving' && reduce.matches ? 'still' : m;
  };
  const dark = () => document.documentElement.dataset.theme !== 'light';
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const cssRgb = (name) => {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const m = /^#([0-9a-f]{6})$/i.exec(v);
    if (!m) return [52, 196, 106];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  // v9e: only the tags logged on the day you're looking at (none logged, no symbols).
  function pickGlyphs() {
    if (typeof state === 'undefined' || typeof entriesFor !== 'function') return [];
    const names = [...new Set(entriesFor(selected).map((e) => e.category))];
    const pal = dark() ? DARK : LIGHT;
    return names.slice(0, 10).map((n) => {
      const t = (typeof tagByName === 'function' && tagByName(n)) || { icon: 'utensils' };
      return { icon: t.icon, color: pal[hash(n) % pal.length], name: n };
    });
  }

  // Draw one icon in one colour at one layer's size, softened, into its own little canvas.
  // v9e: thin lines (1.3, the app's own icons use 1.8 at a smaller size) and a light blur applied
  // once here, so each symbol keeps its shape. No extra crisp copy on top.
  function makeSprite(g, li) {
    const L = LAYERS[li];
    const px = Math.round(L.size * dpr);
    const pad = Math.round(px * 0.25);
    const out = document.createElement('canvas');
    out.width = out.height = px + pad * 2;
    const svgText = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="${g.color}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[g.icon] || ICON_PATHS.utensils}</svg>`;
    const img = new Image();
    return new Promise((resolve) => {
      img.onload = () => {
        const oc = out.getContext('2d');
        if ('filter' in oc) {
          oc.filter = `blur(${L.blur * dpr}px)`;
          oc.drawImage(img, pad, pad, px, px);
        } else {
          // Older browsers: small first, then scaled up, a cheap blur.
          const small = document.createElement('canvas');
          const k = 1 + L.blur;
          small.width = Math.max(4, Math.round(out.width / k)); small.height = small.width;
          small.getContext('2d').drawImage(img, pad / k, pad / k, px / k, px / k);
          oc.imageSmoothingEnabled = true;
          oc.drawImage(small, 0, 0, out.width, out.height);
        }
        resolve(out);
      };
      img.onerror = () => resolve(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
    });
  }

  async function buildSprites() {
    glyphs = pickGlyphs();
    const jobs = [];
    glyphs.forEach((g) => LAYERS.forEach((_, li) => {
      const key = `${g.icon}|${g.color}|${li}`;
      if (!sprites[key]) jobs.push(makeSprite(g, li).then((c) => { if (c) sprites[key] = c; }));
    }));
    await Promise.all(jobs);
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
    if (!glyphs.length) { parts = []; return; }
    if (!parts.length) {
      LAYERS.forEach((L, li) => { for (let i = 0; i < L.count; i++) parts.push(newPart(li, true)); });
      return;
    }
    // A new day or a new log: symbols keep their place; ones whose tag isn't in the day take one that is.
    const keys = new Set(glyphs.map((g) => g.icon + g.color));
    parts.forEach((p, i) => { if (!keys.has(p.g.icon + p.g.color)) p.g = glyphs[i % glyphs.length]; });
  }

  // Where the waves have faded to nothing: the top of the bottom bar on Today (nothing to fade
  // into on Progress, which has no bar), less 15% of the screen.
  let dockTop = null;
  function measureDock() {
    const d = document.getElementById('dock');
    dockTop = d && !d.hidden ? d.getBoundingClientRect().top : null;
  }
  const fadeEnd = () => (dockTop != null ? dockTop : H) - H * 0.15;
  function resize() {
    if (!canvas) return;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    measureDock();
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

  // The aura: four see-through sine waves stacked near the bottom (the way Ben's Fret app does it).
  // Each wave is amp (bump height), len (bumps across the screen), spd (slide speed; some negative
  // so they drift past each other) and al (how visible). Each is filled with a gradient from its
  // colour at the surface to transparent below, which makes it read as soft liquid. The level rises
  // as eaten approaches burned; a log makes the waves briefly taller (pulse).
  // al is kept within the 5–12% rule.
  const WAVES = [
    { amp: 12, len: 1.1, spd: 0.5, al: 0.12 },
    { amp: 9, len: 1.7, spd: -0.7, al: 0.095 },
    { amp: 7, len: 2.4, spd: 0.95, al: 0.07 },
    { amp: 5, len: 3.2, spd: -1.2, al: 0.05 },
  ];
  const AURA_MIN = 0.2; // just above the dock when nothing is eaten yet
  const AURA_SPAN = 0.6; // eaten = burned lifts it this much more
  let waveT = 0; let pulse = 0;
  function drawAura(dim) {
    if (!aura.on || !aura.rgb) return;
    const a = aura.rgb.map(Math.round).join(',');
    // The second colour: the same hue, a little lighter, so alternate waves read apart.
    const b = aura.rgb.map((v) => Math.round(v + (255 - v) * 0.3)).join(',');
    const base = H * (1 - (AURA_MIN + AURA_SPAN * aura.level + 0.04 * pulse));
    ctx.save();
    ctx.scale(dpr, dpr);
    WAVES.forEach((w, i) => {
      const c = i % 2 ? b : a;
      // v9e: fully faded a bit above the bottom bar (15% of the screen higher than before), so the
      // glow melts into black instead of stopping in a line at the bar's edge.
      const g = ctx.createLinearGradient(0, base - 30, 0, Math.max(base + 40, fadeEnd()));
      g.addColorStop(0, `rgba(${c},${(w.al * dim).toFixed(3)})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W + 10; x += 10) {
        ctx.lineTo(x, base + Math.sin((x / W) * Math.PI * 2 * w.len + waveT * w.spd + i * 1.7) * w.amp * (1 + 1.4 * pulse));
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }

  function auraSettled() {
    if (pulse > 0.01) return false;
    if (!aura.on || !aura.rgb) return true;
    return Math.abs(aura.level - aura.to) < 0.002 && aura.rgb.every((v, i) => Math.abs(v - aura.toRgb[i]) < 0.5);
  }
  function easeAura(dt) {
    if (!aura.on || !aura.toRgb) { pulse *= Math.exp(-dt * 2.2); return; }
    if (!aura.rgb) aura.rgb = aura.toRgb.slice();
    pulse *= Math.exp(-dt * 2.2);
    const k = 1 - Math.exp(-dt * 2.6); // about a second to settle
    aura.level += (aura.to - aura.level) * k;
    aura.rgb = aura.rgb.map((v, i) => v + (aura.toRgb[i] - v) * k);
  }

  function frame(now, dt, auraDt) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const night = document.documentElement.classList.contains('night') ? 0.8 : 1;
    const light = dark() ? 1 : 1.2;
    const t = now / 1000;
    easeAura(auraDt);
    if (mode() === 'moving') waveT += dt || 0; else if (pulse > 0.01) waveT += auraDt || 0;
    drawAura(night * (dark() ? 1 : 0.85));
    for (const p of parts) {
      if (dt) {
        p.y -= p.speed * dt; p.rot += p.spin * dt;
        if (p.y < -LAYERS[p.li].size - H * LAYERS[p.li].depth) Object.assign(p, newPart(p.li, false));
      }
      const x = p.x + Math.sin(t * p.freq + p.phase) * p.sway;
      // Depth: the layers slide at different speeds as the page scrolls (wrapping, so none run out).
      const L = LAYERS[p.li];
      let y = p.y - scrollY * L.depth;
      const span = H + L.size * 2;
      y = ((y + L.size) % span + span) % span - L.size;
      drawSprite(p, x, y, L.alpha * night * light);
    }
    // Pop on save: the tag's symbol rises from the Log button with a soft glow, then joins the drift.
    pops = pops.filter((q) => {
      const k = Math.min(1, (now - q.start) / 1200);
      const ease = 1 - Math.pow(1 - k, 3);
      const y = q.y0 - 90 * ease;
      const glow = Math.sin(Math.PI * k);
      drawSprite(q.p, q.x, y, (0.12 + 0.38 * glow) * light, 0.5 + 0.7 * ease + 0.2 * glow);
      if (k >= 1) {
        const i = parts.findIndex((p) => p.li === 2);
        Object.assign(q.p, { y: y + scrollY * LAYERS[2].depth, speed: LAYERS[2].speed });
        if (i >= 0) parts[i] = q.p; else parts.push(q.p);
        return false;
      }
      return true;
    });
  }

  function loop(now) {
    raf = 0;
    if (!running) return;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0.05;
    if (!last || now - last >= FRAME_MS) {
      frame(now, mode() === 'moving' && last ? dt : 0, dt);
      last = now;
    }
    // Still mode only animates while something is settling (a pop, or the aura after a change).
    if (mode() === 'moving' || pops.length || !auraSettled()) raf = requestAnimationFrame(loop);
    else { running = false; last = 0; }
  }
  function start() {
    if (running || document.hidden || mode() === 'off' || !canvas) return;
    running = true; last = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }
  // One redraw without moving anything (scrolling in Still mode).
  let pending = 0;
  function redraw() {
    if (running || pending || !canvas || mode() === 'off') return;
    pending = requestAnimationFrame((now) => { pending = 0; frame(now, 0, 0); });
  }

  function readAura() {
    const info = typeof auraInfo === 'function' ? auraInfo() : null;
    if (!info) { aura.to = 0; if (!aura.toRgb) aura.toRgb = cssRgb('--good'); aura.on = !!aura.rgb; return; }
    aura.on = true;
    aura.to = Math.max(0, info.level);
    aura.toRgb = cssRgb(info.cls === 'good' ? '--good' : info.cls === 'over' ? '--stop' : '--warn');
  }

  let applying = null;
  function apply() {
    if (applying) return applying;
    applying = (async () => {
      const m = mode();
      if (m === 'off') { stop(); if (canvas) canvas.hidden = true; return; }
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
      if (s !== sig) {
        sig = s;
        await buildSprites();
        seed();
      }
      readAura();
      if (aura.rgb === null && aura.toRgb && aura.on) { aura.rgb = aura.toRgb.slice(); aura.level = aura.to; }
      stop();
      frame(performance.now(), 0, 0);
      start();
    })().finally(() => { applying = null; });
    return applying;
  }

  // Called after every render: new day, new numbers, new stars or theme.
  function sync() {
    measureDock();
    if (!canvas || mode() === 'off') return;
    const s = `${dark()}|${pickGlyphs().map((g) => g.icon + g.color).join(',')}`;
    if (s !== sig) { apply(); return; }
    readAura();
    if (!auraSettled()) start();
  }

  function pop(tagName) {
    // The day's symbols may still be rebuilding after the save: pop once they're ready.
    if (applying) { applying.then(() => pop(tagName)); return; }
    if (mode() === 'off' || !canvas || !glyphs.length) return;
    const pal = dark() ? DARK : LIGHT;
    const tag = (state.tags || []).find((t) => t.name === tagName);
    let g = tag && glyphs.find((x) => x.name === tag.name);
    if (!g && tag) {
      const c = pal[hash(tag.name) % pal.length];
      g = glyphs.find((x) => x.icon === tag.icon && x.color === c) || glyphs[hash(tag.name) % glyphs.length];
    }
    if (!g) g = glyphs[0];
    const b = document.getElementById('logBtn');
    const r = b ? b.getBoundingClientRect() : { left: W / 2, width: 0, top: H - 80 };
    const p = newPart(2, false);
    p.g = g; p.x = r.left + r.width / 2; p.rot = 0;
    pops.push({ p, x: p.x, y0: r.top, start: performance.now() });
    pulse = Math.min(1.5, pulse + 0.5);
    start();
  }

  window.CalBg = { apply, pop, sync, _aura: aura, _glyphs: () => glyphs.map((g) => g.name) };

  ['todayPage', 'progressPage'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('scroll', () => { scrollY = el.scrollTop; redraw(); }, { passive: true });
  });
  // A page switch starts from that page's own scroll.
  new MutationObserver(() => {
    const el = ['todayPage', 'progressPage'].map((id) => document.getElementById(id)).find((x) => x && !x.hidden);
    scrollY = el ? el.scrollTop : 0;
  }).observe(document.getElementById('todayPage'), { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('resize', () => { resize(); redraw(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else apply(); });
  if (reduce.addEventListener) reduce.addEventListener('change', apply);
  new MutationObserver(() => apply()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  apply();
})();
