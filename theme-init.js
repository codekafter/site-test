// theme-init.js
// Load this right after the opening <body> tag on EVERY page (before any content).
// It owns the whole theme system: applying it, saving it, and carrying it between pages.
//
// The chosen theme is saved in three places, each with a timestamp, and the newest one wins:
//   1. localStorage          (works when the site is served over http/https)
//   2. window.name           (survives page changes in the same tab, even on file://)
//   3. ?theme= in the links  (travels with every click to another page of the site)
// So the theme stays the way you chose it, on every page, until you toggle it again.
(function () {
  var THEMES = [
    { id: 'bluehack',   sheetId: 'theme-bluehack',   icon: '\uF120',    emoji: '</>', label: 'Bluehack'   },
    { id: 'oilpainter', sheetId: 'theme-oilpainter', icon: '\u{F03D8}', emoji: '🖍', label: 'Oilpainter' }
  ];
  var KEY = 'site-theme';
  var RE = /(bluehack|oilpainter)-(\d+)/;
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
      // Nerd Font glyph if the element has .nf, otherwise 💻 / 🎨 emoji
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

  // ---- carry the theme in internal links (for browsers that don't share storage on file://) ----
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
    if (!stamp) return; // nothing chosen yet, nothing to carry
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

  // Back/forward button restored an old copy of the page: re-check the saved theme
  window.addEventListener('pageshow', function (e) { if (e.persisted) load(false); });
  // Another tab changed the theme: follow it
  window.addEventListener('storage', function (e) { if (e.key === KEY) load(false); });

  window.cycleTheme = cycle;
  window.SiteTheme = { cycle: cycle, apply: apply };
})();