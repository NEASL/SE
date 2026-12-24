// Prints only what matters: which test failed, and why. A short answer is faster to read, for people and for agents.

import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import { ALL_PAGES, PAGES } from './pages.ts';

export default class ShortReporter implements Reporter {
  #passed = 0;
  #failed = 0;

  onTestEnd(test: TestCase, { status, error }: TestResult): void {
    if (status === 'skipped') return;
    if (status === test.expectedStatus) {
      this.#passed += 1;
      return;
    }
    this.#failed += 1;
    const reason = (error?.message ?? status).replace(/\u001b\[\d+m/g, '').replace(/^Error: /, '').trim();
    console.log(`\n${test.location.file.split('/').slice(-2).join('/')}, line ${test.location.line}: ${test.title}\n${reason.split('\n').slice(0, 20).map((line) => `  ${line}`).join('\n')}`);
  }

  onError(error: { message?: string }): void {
    console.log(error.message);
  }

  onEnd({ status }: FullResult): void {
    const end = status === 'passed' || this.#failed > 0 ? '' : `, but the run ended with "${status}"`;
    const about = PAGES.length === ALL_PAGES.length ? '' : ` They looked at ${PAGES.length} of ${ALL_PAGES.length} pages, because only the content changed. GitHub looks at all of them.`;
    console.log(`\n${this.#passed} browser tests passed, ${this.#failed} failed${end}.${about}`);
  }
}
