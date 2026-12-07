// theme-init.js
// Load this right after the opening <body> tag on EVERY page (before any content).
// It owns the whole theme system: applying it, saving it, and carrying it between pages.
//
// You toggle the theme on the home page; it then stays the same on every other page
// until you toggle it again on the home page.
//
// The choice is saved in up to three places, each with a timestamp, and the newest wins:
//   1. localStorage          (works when the site is served over http/https)
//   2. window.name           (survives page changes in the same tab, even on file://)
//   3. ?theme= in the links  (ONLY when opened from a local file:// path, where some
//                             browsers don't share storage between pages. On a real
//                             http/https site the URLs stay clean.)
(function () {
  var THEMES = [
    { id: 'bluehack',   sheetId: 'theme-bluehack',   icon: '\uF120',    emoji: '</>', label: 'Bluehack'   },
    { id: 'oilpainter', sheetId: 'theme-oilpainter', icon: '\u{F03D8}', emoji: '🖍', label: 'Oilpainter' }
  ];
  var KEY = 'site-theme';
  var RE = /(bluehack|oilpainter)-(\d+)/;
  var IS_LOCAL_FILE = location.protocol === 'file:';
  var current = 0;
  var stamp = 0;

  function parse(s) {
    var m = RE.exec(s || '');
    return m ? { id: m[1], ts: Number(m[2]) } : null;
  }

  function indexOfTheme(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return i;
    return 0;
  }

  // ---- reading / writing the saved choice ----
  function readAll() {
    var out = [];
    try { out.push(parse(new URLSearchParams(location.search).get('theme'))); } catch (e) {}
    try { out.push(parse(localStorage.getItem(KEY))); } catch (e) {}
    try {
      var m = /site-theme=([^;]+)/.exec(window.name || '');
      out.push(parse(m && m[1]));
    } catch (e) {}
    return out.filter(Boolean);
  }

  function saveAll(id, ts) {
    var val = id + '-' + ts;
    try { localStorage.setItem(KEY, val); } catch (e) {}
    try {
      window.name = (window.name || '').replace(/(^|;)site-theme=[^;]*/g, '') + ';site-theme=' + val;
    } catch (e) {}
  }

  // ---- applying the theme ----
  function triggerSpin(el) {
    if (!el) return;
    el.classList.remove('is-spinning');
    void el.offsetWidth;
    el.classList.add('is-spinning');
  }

  function updateUi(shouldSpin) {
    var t = THEMES[current];
    var iconEl = document.getElementById('theme-emoji') || document.getElementById('theme-icon');
    if (iconEl) {
      // Nerd Font glyph if the element has .nf, otherwise emoji
      iconEl.textContent = iconEl.classList.contains('nf') ? t.icon : t.emoji;
      if (shouldSpin) triggerSpin(iconEl);
    }
    var btn = document.getElementById('theme-toggle-btn');
    if (btn) {
      btn.classList.toggle('toggled', current === 1);
      btn.setAttribute('aria-label', 'Switch theme (current: ' + t.label + ')');
    }
  }

  function apply(index, shouldSpin) {
    current = ((index % THEMES.length) + THEMES.length) % THEMES.length;
    if (document.body) document.body.setAttribute('data-theme', THEMES[current].id);
    THEMES.forEach(function (t, i) {
      var link = document.getElementById(t.sheetId);
      if (link) link.disabled = i !== current;
    });
    updateUi(!!shouldSpin);
  }

  // Pick the newest saved choice and apply it
  function load(resave) {
    var best = readAll().sort(function (a, b) { return b.ts - a.ts; })[0];
    if (best) {
      stamp = best.ts;
      apply(indexOfTheme(best.id), false);
      if (resave) saveAll(best.id, best.ts);
    } else {
      stamp = 0;
      apply(0, false);
    }
  }

  function cycle() {
    stamp = Date.now();
    apply(current + 1, true);
    saveAll(THEMES[current].id, stamp);
  }

  // ---- file:// only: carry the theme inside internal links ----
  function withTheme(href) {
    var hash = '', query = '';
    var h = href.indexOf('#');
    if (h > -1) { hash = href.slice(h); href = href.slice(0, h); }
    var q = href.indexOf('?');
    if (q > -1) { query = href.slice(q + 1); href = href.slice(0, q); }
    var parts = query.split('&').filter(function (p) { return p && p.indexOf('theme=') !== 0; });
    parts.push('theme=' + THEMES[current].id + '-' + stamp);
    return href + '?' + parts.join('&') + hash;
  }

  function decorate(e) {
    if (!IS_LOCAL_FILE || !stamp) return; // only needed on file://, and only once a theme was chosen
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^([a-z][a-z0-9+.\-]*:|\/\/)/i.test(href)) return; // anchors, mailto:, http:, etc.
    a.setAttribute('href', withTheme(href));
  }
  document.addEventListener('click', decorate, true);
  document.addEventListener('auxclick', decorate, true);

  // ---- start ----
  load(true);
  document.addEventListener('DOMContentLoaded', function () { updateUi(false); });

  // On a real website, tidy any leftover ?theme= out of the address bar
  // (the choice is already saved, so nothing is lost)
  if (!IS_LOCAL_FILE) {
    try {
      var url = new URL(location.href);
      if (url.searchParams.has('theme') && window.history && history.replaceState) {
        url.searchParams.delete('theme');
        history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    } catch (e) {}
  }

  // Back/forward button restored an old copy of the page: re-check the saved theme
  window.addEventListener('pageshow', function (e) { if (e.persisted) load(false); });
  // Another tab changed the theme: follow it
  window.addEventListener('storage', function (e) { if (e.key === KEY) load(false); });

  window.cycleTheme = cycle;
  window.SiteTheme = { cycle: cycle, apply: apply };
})();