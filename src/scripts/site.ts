/**
 * The site's only client-side JavaScript: the theme toggle and the scroll
 * reveal. Both are enhancements — the page is complete without them.
 */

type Theme = 'dark' | 'light';

const root = document.documentElement;

/* --- theme ---------------------------------------------------------------- */

function readStoredTheme(): Theme | null {
  try {
    const value = localStorage.getItem('theme');
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

function applyTheme(theme: Theme): void {
  // The visible DARK / LIGHT state is styled from this attribute in CSS.
  root.dataset.theme = theme;
  document
    .querySelector<HTMLButtonElement>('[data-theme-toggle]')
    ?.setAttribute('aria-pressed', String(theme === 'light'));
}

function initTheme(): void {
  const system: Theme = matchMedia('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';
  applyTheme(readStoredTheme() ?? system);

  document
    .querySelector<HTMLButtonElement>('[data-theme-toggle]')
    ?.addEventListener('click', () => {
      const next: Theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try {
        localStorage.setItem('theme', next);
      } catch {
        /* Storage blocked — the choice just won't survive a reload. */
      }
    });
}

/* --- scroll reveal -------------------------------------------------------- */

function initReveal(): void {
  const targets = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (targets.length === 0) return;

  // Reduced motion: the CSS never hides anything, so there is nothing to do.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.1 },
  );

  for (const target of targets) observer.observe(target);
}

initTheme();
initReveal();
