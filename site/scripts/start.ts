// Start: draws the numbers and the next lesson with my own marks, and handles the backup code.

import { progressView, type Marks } from '../pages/start.ts';
import type { TopicView } from '../pages/parts.ts';
import { copyWithButton } from './copy.ts';
import { codeToMarks, getMarks, marksToCode, onMarks, setMarks } from './progress.ts';
import { storageWorks } from './storage.ts';

export function setUpStart(view: HTMLElement): void {
  const topics = JSON.parse(document.getElementById('topics')!.textContent!) as TopicView[];
  onMarks(() => { view.innerHTML = progressView(topics, getMarks()).html; });
  document.querySelector<HTMLElement>('[data-storage-note]')!.hidden = storageWorks();
  setUpBackup();
}

function setUpBackup(): void {
  const copyButton = document.querySelector<HTMLElement>('[data-backup-copy]')!;
  const form = document.querySelector<HTMLFormElement>('[data-backup-form]')!;
  const undo = document.querySelector<HTMLElement>('[data-backup-undo]')!;
  const message = document.querySelector<HTMLElement>('[data-backup-message]')!;
  const field = form.querySelector('input')!;
  let before: Marks | null = null;

  copyButton.addEventListener('click', () => void copyWithButton(copyButton, marksToCode(getMarks())));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const marks = codeToMarks(field.value);
    if (!marks) {
      message.textContent = 'This is not a complete code. Copy it again on the other device.';
      return;
    }
    before = getMarks();
    setMarks(marks);
    const count = Object.keys(marks).length;
    message.textContent = `Done. This browser now has ${count} ${count === 1 ? 'mark' : 'marks'} from the code.`;
    field.value = '';
    undo.hidden = false;
  });

  undo.addEventListener('click', () => {
    if (before) setMarks(before);
    message.textContent = 'Your earlier marks are back.';
    undo.hidden = true;
    field.focus();
  });
}
