/**
 * The site's only client-side JavaScript. Three small progressive
 * enhancements, each of which the page survives without:
 *
 *   1. theme toggle   — the page already renders in the OS theme
 *   2. local clock    — falls back to the printed timezone name
 *   3. crosshair      — decorative, off for coarse pointers and reduced motion
 */

type Theme = 'dark' | 'light';

const root = document.documentElement;

/* --- 1. theme ------------------------------------------------------------- */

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

  const toggle = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  toggle?.setAttribute('aria-pressed', String(theme === 'light'));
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

/* --- 2. local clock ------------------------------------------------------- */

function initClocks(): void {
  const clocks = [...document.querySelectorAll<HTMLElement>('[data-clock]')];
  if (clocks.length === 0) return;

  const tick = (): void => {
    for (const el of clocks) {
      const timeZone = el.dataset.tz;
      if (!timeZone) continue;
      try {
        el.textContent = new Intl.DateTimeFormat('en-GB', {
          timeZone,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZoneName: 'short',
        }).format(new Date());
      } catch {
        /* Unknown timezone — leave the server-rendered fallback in place. */
      }
    }
  };

  tick();
  setInterval(tick, 20_000);
}

/* --- 3. pointer crosshair ------------------------------------------------- */

function initCrosshair(): void {
  const crosshair = document.querySelector<HTMLElement>('[data-crosshair]');
  if (!crosshair) return;
  if (!matchMedia('(pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let x = 0;
  let y = 0;
  let queued = false;

  const paint = (): void => {
    queued = false;
    crosshair.style.setProperty('--mx', `${x}px`);
    crosshair.style.setProperty('--my', `${y}px`);
  };

  addEventListener(
    'pointermove',
    (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!crosshair.hasAttribute('data-active')) {
        crosshair.setAttribute('data-active', '');
      }
      // One paint per frame, no matter how chatty the pointer is.
      if (!queued) {
        queued = true;
        requestAnimationFrame(paint);
      }
    },
    { passive: true },
  );

  addEventListener('pointerleave', () => crosshair.removeAttribute('data-active'));
}

initTheme();
initClocks();
initCrosshair();
