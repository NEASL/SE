// Git runs this before every push. It keeps the public repo clean:
//   - there is one branch, "main"
//   - the history only grows: nobody deletes or rewrites what is already online
//   - every change is in a commit, so the checks see the same files as GitHub
//
// Git sends one line for each branch: <my branch> <my commit> <branch on GitHub> <commit on GitHub>

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const NOTHING = /^0+$/;
const git = (...args: string[]): string => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

function isInHistoryOf(older: string, newer: string): boolean {
  try {
    git('merge-base', '--is-ancestor', older, newer);
    return true;
  } catch {
    return false;
  }
}

const problems: string[] = [];
for (const line of readFileSync(0, 'utf8').split('\n').filter(Boolean)) {
  const [, mine = '', branch = '', theirs = ''] = line.split(' ');
  if (branch !== 'refs/heads/main') problems.push('This push goes to another branch or tag. This repo has only "main". Use: git push origin HEAD:main');
  else if (NOTHING.test(mine)) problems.push('This push would delete "main".');
  else if (!NOTHING.test(theirs) && !isInHistoryOf(theirs, mine)) problems.push('GitHub has commits that you do not have. Use: git pull --rebase origin main. Then run the checks again. Never use --force.');
}
if (git('status', '--porcelain')) problems.push('There are changes that are not in a commit. Commit them, or undo your own changes.');

if (problems.length > 0) {
  console.error(`Push: STOP.\n${[...new Set(problems)].map((problem) => `  ${problem}`).join('\n')}`);
  process.exit(1);
}
