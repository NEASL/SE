// Serves the built site from dist/, with the same addresses as GitHub Pages.
// "npm run dev" and the browser tests use it. On its own:  node scripts/serve.ts 4100

import { createReadStream, existsSync, statSync } from 'node:fs';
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

/** Starts the server, and returns the address of the site. */
export function serve(port: number): Promise<string> {
  const { base } = readConfig(new Problems());

  const server = createServer((request, answer) => {
    const { pathname } = new URL(request.url!, 'http://localhost');
    if (!pathname.startsWith(base)) {
      answer.writeHead(302, { location: base }).end();
      return;
    }
    // normalize() removes "..", so nobody can read files outside dist/.
    let file = join('dist', normalize(`/${decodeURIComponent(pathname.slice(base.length))}`));
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (!pathname.endsWith('/')) {
        answer.writeHead(301, { location: `${pathname}/` }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    const isFound = existsSync(file);
    if (!isFound) file = 'dist/404.html';
    answer.writeHead(isFound ? 200 : 404, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    createReadStream(file).pipe(answer);
  });
  return new Promise((done) => {
    server.listen(port, 'localhost', () => done(`http://localhost:${port}${base}`));
  });
}

if (import.meta.main) console.log(`Open ${await serve(Number(process.argv[2] ?? 4000))}`);
