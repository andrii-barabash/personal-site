// Renders scripts/share-image.html to static/share.png (1200 × 630) with a
// local Chrome in headless mode. Run it again after changing the name or the
// positioning line. Chrome is only needed here, never by the build.
//
//   npm run share-image                      uses Google Chrome in /Applications
//   CHROME=/path/to/chrome npm run share-image

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) {
  console.error(`Chrome not found at ${chrome}. Set CHROME to its path.`);
  process.exit(1);
}

const out = join(ROOT, 'static', 'share.png');
execFileSync(
  chrome,
  [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--allow-file-access-from-files',
    '--virtual-time-budget=5000',
    '--window-size=1200,630',
    `--screenshot=${out}`,
    pathToFileURL(join(ROOT, 'scripts', 'share-image.html')).href,
  ],
  { stdio: 'ignore' },
);
console.log(`Wrote ${out}`);
