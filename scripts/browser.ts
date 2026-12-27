// Which browser the tests and "npm run look" use.

import { existsSync } from 'node:fs';

/** The cloud computer of the agents has a browser ready at this place. On other computers, Playwright uses its own. */
const READY = '/opt/pw-browsers/chromium';

export const launchOptions = existsSync(READY) ? { executablePath: READY } : {};
