// Serves the built site from dist/, with the same addresses as GitHub Pages.
// "npm run dev" and the browser tests use it. On its own:  node scripts/serve.ts 4100

import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { Problems, readConfig } from './content.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
};

const read = (file: string): Buffer | undefined => {
  try {
    return readFileSync(file);
  } catch {
    return undefined;
  }
};

/** Starts the server, and returns the address of the site. */
export function serve(port: number): Promise<string> {
  const { base } = readConfig(new Problems());

  const server = createServer((request, answer) => {
    const pathname = request.url!.split('?')[0]!;
    if (!pathname.startsWith(base)) {
      answer.writeHead(302, { location: base }).end();
      return;
    }
    // normalize() removes "..", so nobody can read files outside dist/.
    let file = join('dist', normalize(`/${pathname.slice(base.length)}`));
    if (statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
      if (!pathname.endsWith('/')) {
        answer.writeHead(301, { location: `${pathname}/` }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    const found = read(file);
    const type = found ? (TYPES[extname(file)] ?? 'application/octet-stream') : TYPES['.html'];
    answer.writeHead(found ? 200 : 404, { 'content-type': type, 'cache-control': 'no-cache' });
    // A build starts with an empty folder. So for a moment, there is not even a page for "not found".
    answer.end(found ?? read('dist/404.html') ?? 'The site is being built right now. Reload this page.');
  });
  return new Promise((done) => {
    server.listen(port, 'localhost', () => done(`http://localhost:${port}${base}`));
  });
}

if (import.meta.main) console.log(`Open ${await serve(Number(process.argv[2] ?? 4000))}`);
