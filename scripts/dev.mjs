// Local preview: builds the site, serves dist/ and rebuilds when a source file changes.
//   npm run dev            http://localhost:4000
//   PORT=5000 npm run dev  another port

import { spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT ?? 4000);

function build() {
  const result = spawnSync(process.execPath, [join(ROOT, 'build.mjs'), '--allow-todo'], { stdio: 'inherit' });
  if (result.status !== 0) console.error('Build failed; still serving the last good build.');
}

build();
await serve(join(ROOT, 'dist'), PORT);
console.log(`Serving dist/ at http://localhost:${PORT}`);

let timer;
for (const dir of ['content', 'templates', 'static', 'build.mjs']) {
  watch(join(ROOT, dir), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(build, 150);
  });
}
