// Copy buttons: for code, for the two questions, and for my progress.

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // An older way, for a page without https, like a preview on a phone.
    const field = document.createElement('textarea');
    field.value = text;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    const worked = document.execCommand('copy');
    field.remove();
    return worked;
  }
}

/** Copies a text and says so on the button for a moment. */
export async function copyWithButton(button: HTMLElement, text: string): Promise<void> {
  const word = button.querySelector<HTMLElement>('[data-copy-word]')!;
  const before = (word.dataset.before ??= word.textContent ?? '');
  word.textContent = (await copyToClipboard(text)) ? 'Copied' : 'Select the text to copy it';
  setTimeout(() => { word.textContent = before; }, 2000);
}

export function setUpCopyButtons(): void {
  for (const button of document.querySelectorAll<HTMLElement>('[data-copy]')) {
    button.addEventListener('click', () => {
      const code = button.closest('[data-copy-box]')!.querySelector('pre')!;
      void copyWithButton(button, code.textContent ?? '');
    });
  }
}
