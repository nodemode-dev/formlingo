import { Dialog } from './dialogs';
import { docStore } from './doc-store';
import { el, setText, store, stored } from './dom';

const SEEN_KEY = 'formlingo.keptFileSeen';

let dialog: Dialog | null = null;
const text = el<HTMLParagraphElement>('<p class="fl-kept-file"></p>');

docStore.onChange(({ doc }) => {
  const notice = doc.notice ?? '';
  if (!notice || stored(SEEN_KEY) === notice || dialog?.isOpen) return;
  if (!dialog) {
    const made = new Dialog('Data File Kept Aside', 460);
    made.body.append(text);
    made.button('OK', 'primary', () => made.close());
    made.onClose = () => store(SEEN_KEY, text.textContent ?? '');
    dialog = made;
  }
  setText(text, notice);
  dialog.open();
});
