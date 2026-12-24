// Runs the checks. Nobody may push when one of them fails.
//
//   npm run check                 all checks
//   npm run check -- text pages   only the checks with these names
//   npm run check -- --fast       all, but not the browser tests. Git does this before every commit
//   npm run check -- --strict     all, and there must be a list of private words. Git does this before every push

import { spawn } from 'node:child_process';

type Check = { name: string; does: string; command: string[]; isSlow?: boolean };
type Result = { check: Check; isGood: boolean; output: string; seconds: number };

const args = process.argv.slice(2);
const isStrict = args.includes('--strict');
const names = args.filter((arg) => !arg.startsWith('--'));

/** The build comes first, because the other checks read what it makes. It also checks all files in content/. */
const BUILD: Check = { name: 'build', does: 'content, lessons, terms, settings', command: ['scripts/build.ts'] };
const CHECKS: Check[] = [
  { name: 'types', does: 'the code', command: ['node_modules/typescript/bin/tsc', '--noEmit'] },
  { name: 'text', does: 'the writing rules', command: ['scripts/check-text.ts'] },
  { name: 'design', does: 'colours, sizes, contrast', command: ['scripts/check-design.ts'] },
  { name: 'pages', does: 'links, HTML, weight', command: ['scripts/check-pages.ts'] },
  { name: 'privacy', does: 'files, names, history, commits', command: ['scripts/check-privacy.ts', ...(isStrict ? ['--strict'] : [])] },
  { name: 'browser', does: 'screens, access, lessons, map, progress', command: ['node_modules/@playwright/test/cli.js', 'test', '--trace', 'off'], isSlow: true },
];

/** Only the privacy check gets the private words. The others also run code from packages, and that code must not see them. */
const { PRIVATE_WORDS, ...env } = process.env;

const run = (check: Check): Promise<Result> =>
  new Promise((done) => {
    const started = performance.now();
    let output = '';
    const work = spawn(process.execPath, check.command, { env: check.name === 'privacy' ? { ...env, PRIVATE_WORDS } : env });
    for (const stream of [work.stdout, work.stderr]) stream.on('data', (data) => { output += data; });
    work.on('close', (code) => done({ check, isGood: code === 0, output: output.trim(), seconds: (performance.now() - started) / 1000 }));
  });

function show({ check, isGood, output, seconds }: Result): void {
  const words = isGood ? (output.split('\n').at(-1) || `${check.does}: fine`) : `FAILED (${check.does})`;
  console.log(`${isGood ? 'ok    ' : 'FAILED'}  ${check.name.padEnd(8)} ${seconds.toFixed(1).padStart(5)} s   ${words}`);
}

for (const name of names) {
  if (![BUILD, ...CHECKS].some((check) => check.name === name)) {
    console.error(`There is no check "${name}". Use one of these: ${[BUILD, ...CHECKS].map((check) => check.name).join(', ')}.`);
    process.exit(1);
  }
}
const chosen = CHECKS.filter((check) => (names.length > 0 ? names.includes(check.name) : !(check.isSlow && args.includes('--fast'))));

const results = [await run(BUILD)];
show(results[0]!);
// Without a good build, the other checks would only say the same thing in a more difficult way.
if (results[0]!.isGood) {
  results.push(...await Promise.all(chosen.map(async (check) => {
    const result = await run(check);
    show(result);
    return result;
  })));
}

const failed = results.filter((result) => !result.isGood);
for (const { check, output } of failed) {
  const lines = output.split('\n');
  console.error(`\n--- ${check.name} ---\n${lines.slice(0, 80).join('\n')}${lines.length > 80 ? `\n... and ${lines.length - 80} more lines` : ''}`);
}
console.log(failed.length === 0 ? '\nAll checks are green.' : `\nNot ready: ${failed.map(({ check }) => check.name).join(', ')}. Fix it, and never make a check weaker.`);
process.exitCode = failed.length === 0 ? 0 : 1;
