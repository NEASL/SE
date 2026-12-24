// Shows the site on this computer while you work on it. Run it with "npm run dev".
//
// It builds the site, serves the folder dist/, and builds again after every change.
// Reload the page in the browser to see the change.

import { spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import { serve } from './serve.ts';

const build = () => spawnSync(process.execPath, ['scripts/build.ts'], { stdio: 'inherit' });

build();
let waiting: NodeJS.Timeout | undefined;
for (const path of ['content', 'design', 'site', 'scripts', 'site.config.yml']) {
  watch(path, { recursive: true }, () => {
    // An editor often saves in small steps. Wait until it is quiet, then build once.
    clearTimeout(waiting);
    waiting = setTimeout(build, 100);
  });
}

console.log(`Open ${await serve(Number(process.env.PORT ?? 4000))}`);
