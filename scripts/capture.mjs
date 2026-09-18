/**
 * Renders the built site with Playwright to produce:
 *
 *   public/og.png            the Open Graph card (1200x630), from the real hero
 *   .screenshots/*.png       full-page review shots, with `--review`
 *
 * Screenshotting the actual page means the social card can never drift from
 * the site's content or design the way a hand-made image would.
 *
 * Usage:  npm run og        (build + regenerate the card)
 *         npm run shots     (build + review shots in both themes)
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const PORT = 4330;
const BASE = `http://localhost:${PORT}`;
const review = process.argv.includes('--review');

/** Poll until `astro preview` answers, so we never screenshot a dead port. */
async function waitForServer(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Preview server did not start on ${url}`);
}

/** Wait for fonts and for the hero's entrance animations to settle. */
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(
    () =>
      document.getAnimations().every((animation) => animation.playState !== 'running'),
    null,
    { timeout: 5000 },
  );
}

const server = spawn('npx', ['astro', 'preview', '--port', String(PORT)], {
  stdio: 'ignore',
  // Own the process group so the whole npx -> astro -> node chain can be torn
  // down, not just the wrapper.
  detached: true,
  // Astro 7 auto-backgrounds `preview` when it detects an AI-agent shell, which
  // would leave this script polling a port nothing is bound to. Any value here
  // opts out of that detection and keeps the server in the foreground.
  env: { ...process.env, ASTRO_PREVIEW_BACKGROUND: '0' },
});

let browser;
try {
  await waitForServer(BASE);
  browser = await chromium.launch();

  // --- Open Graph card ----------------------------------------------------
  const card = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  });
  await card.goto(BASE, { waitUntil: 'networkidle' });
  await settle(card);
  // The top bar is chrome, not content — it does not belong on a social card.
  // Removed rather than hidden with an injected stylesheet: the site's own CSP
  // blocks inline styles, which is exactly the point of having one.
  await card.evaluate(() => {
    for (const node of document.querySelectorAll('.bar')) node.remove();
    // Reveal targets are hidden until observed; force them visible.
    for (const node of document.querySelectorAll('[data-reveal]')) {
      node.classList.add('is-in');
    }
  });
  const cardPng = await card.screenshot();
  // public/ is the source of truth; dist/ gets a copy so the build that just
  // ran can serve the fresh card without a second build.
  await writeFile('public/og.png', cardPng);
  await writeFile('dist/og.png', cardPng);
  console.log('wrote public/og.png and dist/og.png (1200x630)');

  // --- review shots -------------------------------------------------------
  if (review) {
    await mkdir('.screenshots', { recursive: true });
    const shots = [
      { name: 'desktop-dark', width: 1440, height: 900, colorScheme: 'dark' },
      { name: 'desktop-light', width: 1440, height: 900, colorScheme: 'light' },
      { name: 'mobile-dark', width: 390, height: 844, colorScheme: 'dark' },
      {
        name: 'work-entry-light',
        width: 1440,
        height: 900,
        colorScheme: 'light',
        path: '/work/normalization-layer',
      },
    ];

    for (const shot of shots) {
      const page = await browser.newPage({
        viewport: { width: shot.width, height: shot.height },
        colorScheme: shot.colorScheme,
        reducedMotion: 'reduce',
      });
      await page.goto(BASE + (shot.path ?? '/'), { waitUntil: 'networkidle' });
      await settle(page);
      // Full-page capture never scrolls, so the observer never fires.
      await page.evaluate(() => {
        for (const node of document.querySelectorAll('[data-reveal]')) {
          node.classList.add('is-in');
        }
      });
      await page.screenshot({ path: `.screenshots/${shot.name}.png`, fullPage: true });
      console.log(`wrote .screenshots/${shot.name}.png`);
      await page.close();
    }
  }
} finally {
  await browser?.close();
  try {
    if (server.pid) process.kill(-server.pid);
  } catch {
    /* Already gone. */
  }
}
