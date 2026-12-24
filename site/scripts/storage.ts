// Keeps small things in this browser: the theme, the filter and my marks. Nothing leaves the browser.
// Some browsers block storage, for example in private mode. Then everything still works,
// but only until you leave the page.

const memory = new Map<string, string>();

export function storageWorks(): boolean {
  try {
    localStorage.setItem('rts-test', '1');
    localStorage.removeItem('rts-test');
    return true;
  } catch {
    return false;
  }
}

export function read(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

export function write(key: string, value: string): void {
  memory.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    // Blocked. The value stays in memory.
  }
}
