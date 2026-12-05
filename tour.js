/* CalPal — first-run tour. No library.
   Steps are data: { sel, title, text }. A step whose element is missing or hidden is skipped.
   A spotlight (one fixed box with a huge shadow) dims everything else; the card sits in the half
   of the screen away from the target. Tap the dimmed area for Next. On first launch it follows the
   privacy sheet (see firstRun below); "Take the tour" in the menu replays it. Uses t() from i18n.js
   and PRIVACY_HTML from privacy.js. */
(function () {
  const DONE_KEY = 'tour-done';
  const steps = () => [
    { sel: '#logBtn', title: t('Log food or drink'), text: t('Tap here to add a meal or a drink. Next, a quick look inside.') },
    // v10: a walk through the log sheet. inLog steps open it (and the rest close it), so Back works too.
    { sel: '#todPills', inLog: true, title: t('When'), text: t('Pick the time of day. It’s already set to now; change it if you’re logging something from earlier.') },
    { sel: '#itemList', inLog: true, title: t('What and how much'), text: t('Type what you had and its kcal. As you type, chips under it suggest things you’ve logged before: tap one to fill both. “Add another item” logs a whole meal in one go.') },
    { sel: '#catChips', inLog: true, title: t('Tags'), text: t('A tag says what kind of thing it is: coffee, snack, drink and so on. It gives the row its icon and colour, so your list reads at a glance. Make your own in Menu, Tags.') },
    { sel: '#logSheet .star', inLog: true, title: t('Presets'), text: t('Tick this to keep the item as a preset, your saved go-to items. Star up to 5 in Menu, Presets and they sit at the top of this sheet as Favourites: one tap fills them in. In the list, swipe a row right to save it as a preset, or left to delete it.') },
    { sel: '#burnedBtn', title: t('Burned'), text: t('Add the day’s burned total from your fitness tracker or watch, or your own estimate. Days run midnight to midnight.') },
    { sel: '.balance .metric:last-child', title: t('Net'), text: t('Net = eaten − burned. Green is a deficit, amber is near maintenance, red means you ate more than you burned.') },
    { sel: '.dates-row', title: t('Your days'), text: t('Tap a day to see it. Dots: green = deficit, amber = near maintenance, red = surplus, grey = logged without burned. Today has the bright outline.') },
    { sel: '#streakBtn', title: t('Your streak'), text: t('Days in a row with something logged. Tap the flame to open Progress: totals, charts and a plan. Tap any tile there for the details; the calendar takes you back to Today.') },
    { sel: '#menuBtn', title: t('Menu'), text: t('Share with Gemini, back up, presets, tags, past days and your daily target. Settings (language, theme, targets, tour, privacy) sit at the bottom.') },
    { sel: null, title: t('Add to Home Screen so your phone keeps your data'),
      text: standalone() ? t('You’re already using CalPal from the Home Screen, so your phone keeps your data. Back up now and then from the menu.')
        : t('iPhone: in Safari, tap Share, then “Add to Home Screen”.\nAndroid: in Chrome, tap ⋮, then “Add to Home screen” or “Install app”.\nThen open CalPal from its icon.') },
  ];
  const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const logOpen = () => !document.getElementById('logSheet').hidden;
  const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest('[hidden]'); };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  let list = []; let i = 0; let ui = null; let target = null;

  function build() {
    const catcher = document.createElement('div');
    catcher.className = 'tour-catcher';
    catcher.addEventListener('click', () => go(1));
    const spot = document.createElement('div');
    spot.className = 'tour-spot';
    const card = document.createElement('div');
    card.className = 'tour-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-live', 'polite');
    card.innerHTML = '<div class="tour-count tnum"></div><h2 class="tour-title"></h2><p class="tour-text"></p>'
      + '<div class="tour-actions"><button type="button" class="ghost tour-skip"></button><span class="tour-gap"></span>'
      + '<button type="button" class="ghost tour-back"></button><button type="button" class="primary tour-next"></button></div>';
    card.querySelector('.tour-skip').addEventListener('click', end);
    card.querySelector('.tour-back').addEventListener('click', () => go(-1));
    card.querySelector('.tour-next').addEventListener('click', () => go(1));
    document.body.append(catcher, spot, card);
    if (calm()) document.documentElement.classList.add('tour-calm');
    ui = { catcher, spot, card };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('keydown', onKey);
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); }
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  }

  let wait = 0;
  function show() {
    const s = list[i];
    // Open or close the log sheet for this step, then give it a moment to slide in or out.
    let moved = false;
    if (s.inLog && !logOpen()) { window.openLog(); moved = true; }
    else if (!s.inLog && logOpen()) { window.closeSheet(true); moved = true; }
    target = s.sel ? document.querySelector(s.sel) : null;
    if (target) target.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    const c = ui.card;
    c.querySelector('.tour-count').textContent = `${i + 1} / ${list.length}`;
    c.querySelector('.tour-title').textContent = s.title;
    c.querySelector('.tour-text').textContent = s.text;
    c.querySelector('.tour-skip').textContent = t('Skip');
    c.querySelector('.tour-skip').hidden = i === list.length - 1;
    c.querySelector('.tour-back').textContent = t('Back');
    c.querySelector('.tour-back').hidden = i === 0;
    c.querySelector('.tour-next').textContent = i === list.length - 1 ? t('Done') : t('Next');
    clearTimeout(wait);
    if (moved && !calm()) { ui.spot.classList.add('none'); wait = setTimeout(() => { if (target) target.scrollIntoView({ block: 'nearest' }); place(); }, 380); } else place();
    c.querySelector('.tour-next').focus({ preventScroll: true });
  }

  // Spotlight on the target; the card goes in the other half of the screen.
  function place() {
    if (!ui) return;
    const { spot, card } = ui;
    if (!target || !visible(target)) {
      spot.classList.add('none');
      card.classList.remove('at-top', 'at-bottom');
      card.classList.add('at-middle');
      return;
    }
    const r = target.getBoundingClientRect();
    const pad = 6;
    spot.classList.remove('none');
    spot.style.left = `${r.left - pad}px`;
    spot.style.top = `${r.top - pad}px`;
    spot.style.width = `${r.width + pad * 2}px`;
    spot.style.height = `${r.height + pad * 2}px`;
    const below = r.top + r.height / 2 < window.innerHeight / 2;
    card.classList.remove('at-middle');
    card.classList.toggle('at-bottom', below);
    card.classList.toggle('at-top', !below);
  }

  function go(d) {
    const n = i + d;
    if (n < 0) return;
    if (n >= list.length) { end(); return; }
    i = n;
    show();
  }

  function end() {
    try { localStorage.setItem(DONE_KEY, '1'); } catch (_) { /* private mode: it may show again */ }
    if (!ui) return;
    clearTimeout(wait);
    if (logOpen()) window.closeSheet(true);
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
    document.removeEventListener('keydown', onKey);
    ui.catcher.remove(); ui.spot.remove(); ui.card.remove();
    ui = null; target = null;
  }

  window.startTour = function () {
    if (ui) end();
    list = steps().filter((s) => !s.sel || s.inLog || visible(document.querySelector(s.sel)));
    if (!list.length) return;
    i = 0;
    build();
    show();
  };

  // First launch: the "Before you start" privacy sheet, then the tour. One at a time, never stacked.
  // Each sets its own flag when closed ("privacy-seen", "tour-done"), so after both nothing pops up again.
  // Privacy already seen but not the tour: start with the tour.
  const PRIVACY_KEY = 'privacy-seen';
  const flag = (k) => { try { return localStorage.getItem(k); } catch (_) { return '1'; /* no storage: don't nag */ } };
  const setFlag = (k) => { try { localStorage.setItem(k, '1'); } catch (_) { /* private mode */ } };

  function showPrivacy(then) {
    const sheet = document.getElementById('privacySheet');
    document.getElementById('privacyBody').innerHTML = PRIVACY_HTML;
    document.getElementById('privacyBody').querySelector('[data-slot]')?.remove();
    document.getElementById('privacyUpdated').textContent = `Last updated ${PRIVACY_UPDATED}`;
    const box = document.getElementById('privacyScroll');
    box.scrollTop = 0;
    // v10: "Got it" stays greyed out until you've reached the end once (then it stays on).
    const ok = document.getElementById('privacyOk');
    const more = document.getElementById('privacyMore');
    ok.disabled = true; more.hidden = false;
    const check = () => {
      if (box.scrollTop + box.clientHeight >= box.scrollHeight - 24) {
        ok.disabled = false; more.hidden = true;
        box.removeEventListener('scroll', check);
      }
    };
    box.addEventListener('scroll', check, { passive: true });
    requestAnimationFrame(() => requestAnimationFrame(check)); // a short text that fits needs no scroll
    // However it closes (Got it, ×, Escape), it counts as seen; the next step starts only once
    // the sheet is fully gone (hidden is set after the closing animation).
    const watch = new MutationObserver(() => {
      if (!sheet.hidden) return;
      watch.disconnect();
      setFlag(PRIVACY_KEY);
      if (then) setTimeout(then, 120);
    });
    openSheet('privacySheet');
    watch.observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  }
  document.getElementById('privacyOk')?.addEventListener('click', () => closeSheet());

  function firstRun() {
    if (new URLSearchParams(location.search).get('action')) return; // opened from a shortcut: get straight to it
    if (document.querySelector('.sheet:not([hidden]), .drawer:not([hidden])')) return;
    const tourLeft = () => !flag(DONE_KEY) && !ui;
    if (!flag(PRIVACY_KEY)) showPrivacy(() => { if (tourLeft()) window.startTour(); });
    else if (tourLeft()) window.startTour();
  }
  if (document.readyState === 'complete') setTimeout(firstRun, 400);
  else window.addEventListener('load', () => setTimeout(firstRun, 400));
}());
