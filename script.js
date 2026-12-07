// ============================================================
// script.js: PDF button, film rows and keyboard navigation.
// The theme system lives in theme-init.js (load that first, right after <body>).
// ============================================================

// THEME TOGGLE: the button on the home page calls cycleTheme().
// The real logic is in theme-init.js. If a page forgot to include it, load it here so the toggle still works.
function cycleTheme() {
  if (window.SiteTheme) window.SiteTheme.cycle();
}
if (!window.SiteTheme) {
  const themeScript = document.createElement('script');
  themeScript.src = 'theme-init.js';
  document.head.appendChild(themeScript);
}

// PDF: opens the browser's print dialog. The print CSS in style.css hides everything
// except the profile card, so choosing "Save as PDF" there gives a PDF of the card only.
function printCard() {
  window.print();
}
// Old name kept so any existing onclick="downloadCardPDF()" keeps working
function downloadCardPDF() {
  printCard();
}

// ============================================================
// FILM ROWS: open / close
// ============================================================
function setRowOpen(row, open) {
  if (!row) return;
  row.classList.toggle('active', open);
  const btn = row.querySelector('.film-frame--main');
  if (btn) btn.setAttribute('aria-expanded', String(open));
}

function toggleRow(row) {
  if (!row) return;
  const willOpen = !row.classList.contains('active');
  setRowOpen(row, willOpen);
  // If we closed the row while focus was inside it, bring focus back to the row
  if (!willOpen && row.contains(document.activeElement)) {
    row.focus({ preventScroll: true });
  }
}

// Sync aria-expanded with the initial state
document.querySelectorAll('.film-row').forEach((row) => {
  setRowOpen(row, row.classList.contains('active'));
});

// ============================================================
// KEYBOARD NAVIGATION: Vim keys, arrows, Enter (only if .nav-item exist)
// ============================================================
const navItems = Array.from(document.querySelectorAll('.nav-item'));
let currentIndex = navItems.length > 2 ? 2 : 0; // index 2 = first film row (DEV)

function highlightItem(index) {
  currentIndex = index;
  navItems.forEach((el, i) => el.classList.toggle('kb-focused', i === currentIndex));
}

function setRowFocus(index) {
  if (!navItems.length) return;
  const next = ((index % navItems.length) + navItems.length) % navItems.length;
  highlightItem(next);
  navItems[next].focus({ preventScroll: true });
}

if (navItems.length) {
  setRowFocus(currentIndex);

  navItems.forEach((el, idx) => {
    // Hover moves real focus, so Enter always acts on what you see highlighted
    el.addEventListener('mouseenter', () => setRowFocus(idx));
    // Keep highlight in sync when focus arrives by Tab or click
    el.addEventListener('focusin', () => highlightItem(idx));
  });
}

document.addEventListener('keydown', (e) => {
  // Never hijack browser/OS shortcuts (Alt+Left, Ctrl+K, Cmd+J ...)
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

  const key = e.key.toLowerCase();

  // The theme can only be changed on the home page (the page that has the toggle button)
  if (key === 't') {
    if (document.getElementById('theme-toggle-btn') && typeof cycleTheme === 'function') {
      e.preventDefault();
      cycleTheme();
    }
    return;
  }

  if (!navItems.length) return;

  const activeRow = navItems[currentIndex];
  const isFilmRow = !!activeRow && activeRow.classList.contains('film-row');
  const isInsideRowLink =
    isFilmRow && document.activeElement.classList.contains('film-frame--link');

  if (key === 'j' || e.key === 'ArrowDown') {
    e.preventDefault();
    setRowFocus(currentIndex + 1);

  } else if (key === 'k' || e.key === 'ArrowUp') {
    e.preventDefault();
    setRowFocus(currentIndex - 1);

  } else if (key === 'l' || e.key === 'ArrowRight') {
    if (!isFilmRow) return;
    const links = Array.from(activeRow.querySelectorAll('.film-frame--link'));
    if (!links.length) return;

    e.preventDefault();
    if (!activeRow.classList.contains('active')) setRowOpen(activeRow, true);

    if (!isInsideRowLink) {
      links[0].focus({ preventScroll: true });
    } else {
      const linkIdx = links.indexOf(document.activeElement);
      if (linkIdx !== -1 && linkIdx < links.length - 1) {
        links[linkIdx + 1].focus({ preventScroll: true });
      }
    }

  } else if (key === 'h' || e.key === 'ArrowLeft') {
    if (!isFilmRow) return;
    const links = Array.from(activeRow.querySelectorAll('.film-frame--link'));

    if (isInsideRowLink) {
      e.preventDefault();
      const linkIdx = links.indexOf(document.activeElement);
      if (linkIdx > 0) {
        links[linkIdx - 1].focus({ preventScroll: true });
      } else {
        activeRow.focus({ preventScroll: true });
      }
    } else if (activeRow.classList.contains('active')) {
      e.preventDefault();
      setRowOpen(activeRow, false);
    }

  } else if (e.key === 'Enter' || e.key === ' ') {
    // Only handle the row itself; buttons and links keep their native behavior
    if (isFilmRow && document.activeElement === activeRow) {
      e.preventDefault();
      toggleRow(activeRow);
    }

  } else if (e.key === 'Escape') {
    document.querySelectorAll('.film-row.active').forEach((r) => setRowOpen(r, false));
    if (activeRow) activeRow.focus({ preventScroll: true });
  }
});