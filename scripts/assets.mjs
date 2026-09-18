/**
 * Generates the raster assets the site needs but that should not be
 * hand-made:
 *
 *   public/favicon-32.png, public/apple-touch-icon.png   from public/favicon.svg
 *   public/portrait.jpg                                  neutral placeholder
 *   public/resume.pdf                                    placeholder PDF
 *
 * Icons are always regenerated. The portrait and résumé are only written if
 * missing, so replacing them with the real files is permanent.
 *
 * Usage:  npm run assets
 */
import { access, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );

const browser = await chromium.launch();
try {
  // --- favicons -----------------------------------------------------------
  const svg = await readFile('public/favicon.svg', 'utf8');
  for (const [file, size] of [
    ['public/favicon-32.png', 32],
    ['public/apple-touch-icon.png', 180],
  ]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<style>html,body{margin:0;background:#08090a}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
    );
    await writeFile(file, await page.screenshot({ omitBackground: false }));
    await page.close();
    console.log(`wrote ${file} (${size}x${size})`);
  }

  // --- portrait placeholder ----------------------------------------------
  if (!(await exists('public/portrait.jpg'))) {
    const page = await browser.newPage({ viewport: { width: 480, height: 600 } });
    await page.setContent(`
      <style>
        html, body { margin: 0; height: 100%; }
        body { display: grid; place-items: center; background: #1b1e22; color: #62666c;
               font: 500 14px/1 ui-monospace, Menlo, monospace; letter-spacing: 0.16em; }
      </style>
      <div>PORTRAIT</div>`);
    await writeFile(
      'public/portrait.jpg',
      await page.screenshot({ type: 'jpeg', quality: 82 }),
    );
    await page.close();
    console.log('wrote public/portrait.jpg (placeholder)');
  } else {
    console.log('public/portrait.jpg exists — left alone');
  }

  // --- résumé placeholder ------------------------------------------------
  if (!(await exists('public/resume.pdf'))) {
    const page = await browser.newPage();
    await page.setContent(`
      <style>
        body { font: 16px/1.6 Georgia, serif; color: #222; padding: 72px; }
        h1 { font-weight: normal; font-size: 28px; margin: 0 0 8px; }
        p { color: #666; margin: 0; }
      </style>
      <h1>Résumé</h1>
      <p>Placeholder. Replace public/resume.pdf with the real document.</p>`);
    await page.pdf({ path: 'public/resume.pdf', format: 'Letter' });
    await page.close();
    console.log('wrote public/resume.pdf (placeholder)');
  } else {
    console.log('public/resume.pdf exists — left alone');
  }
} finally {
  await browser.close();
}
