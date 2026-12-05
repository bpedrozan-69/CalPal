/* CalPal: the living background (v9d aura; v10b styles, no more symbols).
   One <canvas> fixed behind the app with one level on it, like a glass filling up: it rises as you
   eat toward what you've burned, green in a deficit, amber near maintenance, red when you've eaten
   more than you burned (the same colours as Net). It follows the day you're looking at; on
   Progress it shows the range's averages. Logging something gives it a short pulse.
   Three styles, in Settings → Appearance (saved as `settings.bgStyle`):
   - Waves: four see-through sine waves sliding past each other.
   - Mist: soft glowing clouds drifting around the level.
   - Sand (default since v10c): an hourglass. A thin stream of sand keeps falling onto a soft mound at the level; the
     mound only rises when you log, the sand never stops (unless the mode is Still).
   Modes (`settings.bg`): Moving (default), Still (nothing moves; the level still follows the day)
   or Off. "Reduce motion" on the phone turns Moving into Still. No tilt sensor, no sound.
   Everything stays faint, and it fades to black a little above the bottom bar.
   Battery: at most 20 frames a second, 1× pixels on touch screens, nothing drawn while the app
   is in the background, and a few gradients and a handful of tiny rectangles per frame. */
(() => {
  const FRAME_MS = 50; // 20 fps
  const touch = matchMedia('(pointer: coarse)').matches;
  const dpr = touch ? 1 : Math.min(2, window.devicePixelRatio || 1);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  let canvas = null; let ctx = null; let W = 0; let H = 0;
  let raf = 0; let last = 0; let running = false;
  // Shown values ease toward the targets.
  const aura = { level: 0, to: 0, rgb: null, toRgb: null, on: false };

  const mode = () => {
    const m = (typeof state !== 'undefined' && state.settings && state.settings.bg) || 'moving';
    return m === 'moving' && reduce.matches ? 'still' : m;
  };
  const style = () => {
    const s = typeof state !== 'undefined' && state.settings && state.settings.bgStyle;
    return s === 'mist' || s === 'waves' ? s : 'sand';
  };
  const dark = () => document.documentElement.dataset.theme !== 'light';
  const cssRgb = (name) => {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const m = /^#([0-9a-f]{6})$/i.exec(v);
    if (!m) return [52, 196, 106];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  // Where the glow has faded to nothing: the top of the bottom bar on Today (the screen's bottom
  // on Progress, which has no bar), less a black band. v10b: the band is 25% smaller (11.25% of
  // the screen, was 15%).
  const BLACK_BAND = 0.1125;
  let dockTop = null;
  function measureDock() {
    const d = document.getElementById('dock');
    dockTop = d && !d.hidden ? d.getBoundingClientRect().top : null;
  }
  const fadeEnd = () => (dockTop != null ? dockTop : H) - H * BLACK_BAND;
  function resize() {
    if (!canvas) return;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    measureDock();
    grains = []; specks = null;
  }

  // Each layer is amp (bump height), len (bumps across the screen), spd (speed; some negative so
  // they drift past each other) and al (how visible). Waves use all four; Mist uses them for its
  // clouds (Ben's method); Sand uses the first two for its mound. al is kept within 5–12%.
  const LAYERS = [
    { amp: 12, len: 1.1, spd: 0.5, al: 0.12 },
    { amp: 9, len: 1.7, spd: -0.7, al: 0.095 },
    { amp: 7, len: 2.4, spd: 0.95, al: 0.07 },
    { amp: 5, len: 3.2, spd: -1.2, al: 0.05 },
  ];
  const AURA_MIN = 0.2; // just above the dock when nothing is eaten yet
  const AURA_SPAN = 0.6; // eaten = burned lifts it this much more
  let T = 0; let pulse = 0;
  const levelY = () => H * (1 - (AURA_MIN + AURA_SPAN * aura.level + 0.04 * pulse));
  const colours = () => {
    const a = aura.rgb.map(Math.round).join(',');
    // The second colour: the same hue, a little lighter, so alternate layers read apart.
    const b = aura.rgb.map((v) => Math.round(v + (255 - v) * 0.3)).join(',');
    return [a, b];
  };
  // Erase everything below the fade line, softly, so it melts into black above the bottom bar.
  function fadeBottom(from) {
    const end = Math.max(from + 40, fadeEnd());
    from = Math.min(from, end - 140); // a long, soft fade, never a line
    const g = ctx.createLinearGradient(0, from, 0, end);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = g;
    ctx.fillRect(0, from, W, H);
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---- Waves (the method from Ben's Fret app) ----
  function drawWaves(dim) {
    const col = colours();
    const base = levelY();
    LAYERS.forEach((w, i) => {
      const c = col[i % 2];
      const g = ctx.createLinearGradient(0, base - 30, 0, Math.max(base + 40, fadeEnd()));
      g.addColorStop(0, `rgba(${c},${(w.al * dim).toFixed(3)})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W + 10; x += 10) {
        ctx.lineTo(x, base + Math.sin((x / W) * Math.PI * 2 * w.len + T * w.spd + i * 1.7) * w.amp * (1 + 1.4 * pulse));
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    });
  }

  const MIST_K = 0.6;
  // ---- Mist (Ben's code): two soft clouds per layer, wandering slowly around the level ----
  function drawMist(dim) {
    const col = colours();
    const base = levelY();
    LAYERS.forEach((L, i) => {
      for (let j = 0; j < 2; j++) {
        const x = W * (0.5 + 0.42 * Math.sin(T * L.spd * 0.18 + i * 2.1 + j * 3.3));
        const y = base + 40 + j * 60 + Math.sin(T * L.spd * 0.3 + i + j) * L.amp;
        const R = Math.max(W, H) * 0.34 * (1 + 0.3 * pulse);
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        // 0.6: eight overlapping clouds add up, so this keeps Mist as faint overall as Waves.
        g.addColorStop(0, `rgba(${col[i % 2]},${(L.al * MIST_K * dim * (1 + pulse)).toFixed(3)})`);
        g.addColorStop(1, `rgba(${col[i % 2]},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - R, y - R, R * 2, R * 2);
      }
    });
    fadeBottom(base + 60);
  }

  // ---- Sand: a stream falling onto a mound at the level ----
  let grains = []; let rollers = []; let specks = null; let spawnAcc = 0;
  const STREAM_X = () => W * 0.5;
  const moundH = () => 16 + 10 * pulse;
  // The mound's surface: highest under the stream, settling out to the sides, with a slow ripple.
  const surface = (x, base) => base - moundH() * Math.exp(-(((x - STREAM_X()) / (W * 0.3)) ** 2))
    + Math.sin((x / W) * Math.PI * 2 * LAYERS[0].len + T * 0.15) * 2.5;
  function seedSpecks() {
    // Grains in the sand itself: fixed spots below the surface, fainter the deeper they sit.
    specks = [];
    for (let k = 0; k < 220; k++) specks.push({ x: Math.random() * W, d: Math.pow(Math.random(), 1.6) * 140, s: Math.random() < 0.3 ? 1.6 : 1 });
  }
  function stepSand(dt) {
    if (!dt) return;
    const base = levelY();
    const top = H * 0.06;
    spawnAcc += dt * 38 * (1 + 2.5 * pulse);
    while (spawnAcc >= 1) {
      spawnAcc -= 1;
      grains.push({ x: STREAM_X() + (Math.random() - 0.5) * 3, y: top + Math.random() * 12, vy: 30 + Math.random() * 30, vx: (Math.random() - 0.5) * 3, s: Math.random() < 0.25 ? 1.8 : 1.2 });
    }
    grains = grains.filter((g) => {
      g.vy = Math.min(320, g.vy + 240 * dt);
      g.y += g.vy * dt; g.x += g.vx * dt;
      if (g.y >= surface(g.x, base)) {
        // Landed: now and then a grain rolls a little way down the slope.
        if (Math.random() < 0.35 && rollers.length < 40) rollers.push({ x: g.x, dir: Math.random() < 0.5 ? -1 : 1, v: 20 + Math.random() * 40, life: 1 });
        return false;
      }
      return true;
    });
    rollers = rollers.filter((r) => { r.x += r.dir * r.v * dt; r.v *= Math.exp(-dt * 2.5); r.life -= dt * 1.4; return r.life > 0; });
  }
  function drawSand(dim) {
    const col = colours();
    const base = levelY();
    if (!specks) seedSpecks();
    // The mound: a filled shape with the colour at the surface fading out below, like the waves.
    [0, 1].forEach((i) => {
      const L = LAYERS[i];
      const g = ctx.createLinearGradient(0, base - moundH() - 10, 0, Math.max(base + 40, fadeEnd()));
      g.addColorStop(0, `rgba(${col[i]},${(L.al * dim).toFixed(3)})`);
      g.addColorStop(1, `rgba(${col[i]},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, surface(x, base) + i * 6);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    });
    // Texture: grains in the sand, and the ones rolling on top.
    ctx.fillStyle = `rgb(${col[1]})`;
    for (const p of specks) {
      const a = 0.16 * (1 - p.d / 140) * dim;
      if (a < 0.01) continue;
      ctx.globalAlpha = a;
      ctx.fillRect(p.x, surface(p.x, base) + 3 + p.d, p.s, p.s);
    }
    for (const r of rollers) { ctx.globalAlpha = 0.22 * r.life * dim; ctx.fillRect(r.x, surface(r.x, base) - 1.2, 1.4, 1.4); }
    // The stream: a faint thread with grains in it, brighter at the bottom where it lands.
    const top = H * 0.06;
    const land = surface(STREAM_X(), base);
    const thread = ctx.createLinearGradient(0, top, 0, land);
    thread.addColorStop(0, `rgba(${col[1]},0)`);
    thread.addColorStop(1, `rgba(${col[1]},${(0.07 * dim * (1 + pulse)).toFixed(3)})`);
    ctx.globalAlpha = 1;
    ctx.fillStyle = thread;
    ctx.fillRect(STREAM_X() - 0.75, top, 1.5, land - top);
    ctx.fillStyle = `rgb(${col[1]})`;
    for (const g of grains) {
      ctx.globalAlpha = (0.08 + 0.2 * Math.min(1, (g.y - top) / Math.max(1, land - top))) * dim;
      ctx.fillRect(g.x - g.s / 2, g.y, g.s, g.s * 1.6);
    }
    ctx.globalAlpha = 1;
    fadeBottom(base + 20);
  }

  function settled() {
    if (pulse > 0.01) return false;
    if (!aura.on || !aura.rgb) return true;
    return Math.abs(aura.level - aura.to) < 0.002 && aura.rgb.every((v, i) => Math.abs(v - aura.toRgb[i]) < 0.5);
  }
  function ease(dt) {
    pulse *= Math.exp(-dt * 2.2);
    if (!aura.on || !aura.toRgb) return;
    if (!aura.rgb) aura.rgb = aura.toRgb.slice();
    const k = 1 - Math.exp(-dt * 2.6); // about a second to settle
    aura.level += (aura.to - aura.level) * k;
    aura.rgb = aura.rgb.map((v, i) => v + (aura.toRgb[i] - v) * k);
  }

  function frame(dt, easeDt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ease(easeDt);
    const moving = mode() === 'moving';
    const tick = moving ? dt : pulse > 0.01 ? easeDt : 0;
    T += tick || 0;
    if (!aura.on || !aura.rgb) return;
    const night = document.documentElement.classList.contains('night') ? 0.8 : 1;
    const dim = night * (dark() ? 1 : 0.85);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = style();
    if (s === 'mist') drawMist(dim);
    else if (s === 'sand') { if (moving) stepSand(dt); drawSand(dim); }
    else drawWaves(dim);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function loop(now) {
    raf = 0;
    if (!running) return;
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0.05;
    if (!last || now - last >= FRAME_MS) {
      frame(mode() === 'moving' && last ? dt : 0, dt);
      last = now;
    }
    // Still mode only animates while something is settling (the level after a change, a pulse).
    if (mode() === 'moving' || !settled()) raf = requestAnimationFrame(loop);
    else { running = false; last = 0; }
  }
  function start() {
    if (running || document.hidden || mode() === 'off' || !canvas) return;
    running = true; last = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }
  let pending = 0;
  function redraw() {
    if (running || pending || !canvas || mode() === 'off') return;
    pending = requestAnimationFrame(() => { pending = 0; frame(0, 0); });
  }

  function readAura() {
    const info = typeof auraInfo === 'function' ? auraInfo() : null;
    if (!info) { aura.to = 0; if (!aura.toRgb) aura.toRgb = cssRgb('--good'); aura.on = !!aura.rgb; return; }
    aura.on = true;
    aura.to = Math.max(0, info.level);
    aura.toRgb = cssRgb(info.cls === 'good' ? '--good' : info.cls === 'over' ? '--stop' : '--warn');
  }

  let lastStyle = null;
  function apply() {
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
    if (style() !== lastStyle) { lastStyle = style(); grains = []; rollers = []; }
    if (style() === 'sand' && m === 'still' && !grains.length) {
      // Still: a frozen stream, so the hourglass still reads as one.
      for (let k = 0; k < 60; k++) stepSand(0.05);
    }
    readAura();
    if (aura.rgb === null && aura.toRgb && aura.on) { aura.rgb = aura.toRgb.slice(); aura.level = aura.to; }
    stop();
    frame(0, 0);
    start();
  }

  // Called after every render: new day, new numbers, new theme.
  function sync() {
    measureDock();
    if (!canvas || mode() === 'off') return;
    readAura();
    if (!settled()) start(); else redraw();
  }

  // A log: a short pulse (the waves swell, the mist brightens, the sand pours faster).
  function pop() {
    if (mode() === 'off' || !canvas) return;
    pulse = Math.min(1.5, pulse + 0.5);
    start();
  }

  window.CalBg = { apply, pop, sync, _aura: aura, _style: style, _grains: () => grains.length };

  window.addEventListener('resize', () => { resize(); redraw(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else apply(); });
  if (reduce.addEventListener) reduce.addEventListener('change', apply);
  new MutationObserver(() => apply()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  apply();
})();
