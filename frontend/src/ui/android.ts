import { setting } from './language-prefs';
import { openPaths } from './drop';
import { toast } from './toast';
import { openInTranslate } from './translate-panel';
import { mountTyping } from './typing';

export type FormFactor = 'desktop' | 'tablet' | 'phone';

interface Platform { os?: string; form?: string; keyboard?: boolean }

export interface AndroidBridge {
  termuxProbe(token: string): void;
  termuxAllow(token: string): void;
  termuxStart(token: string, id: string): void;
  save(token: string, path: string, name: string, mime: string): void;
}

type Win = Window & {
  __FORM_PLATFORM__?: Platform;
  FormlingoAndroid?: AndroidBridge;
  __formlingoAndroidDone?: (token: string, text: string) => void;
  __formlingoShare?: (text: string) => void;
  __formlingoOpen?: (path: string) => void;
};

const WAIT_MS = 20000;
const waiting = new Map<string, (text: string) => void>();
let serial = 0;

const platform = (): Platform | undefined => (window as Win).__FORM_PLATFORM__;

export const onAndroid = (): boolean => platform()?.os === 'android';

export function formFactor(): FormFactor {
  const form = platform()?.form;
  return form === 'desktop' || form === 'tablet' ? form : 'phone';
}

export const androidBridge = (): AndroidBridge | undefined => (window as Win).FormlingoAndroid;

export function askAndroid(send: (token: string) => void, wait = WAIT_MS): Promise<string> {
  const token = `t${++serial}`;
  return new Promise((done) => {
    const timer = !wait ? 0 : window.setTimeout(() => {
      waiting.delete(token);
      done('');
    }, wait);
    waiting.set(token, (text) => {
      window.clearTimeout(timer);
      done(text);
    });
    send(token);
  });
}

function paint(): void {
  const root = document.documentElement;
  const form = formFactor();
  if (root.dataset.platform !== 'android') root.dataset.platform = 'android';
  if (root.dataset.form !== form) root.dataset.form = form;
}

if (onAndroid()) {
  const w = window as Win;
  w.__formlingoAndroidDone = (token, text) => {
    const cb = waiting.get(token);
    waiting.delete(token);
    cb?.(text);
  };
  w.__formlingoShare = (text) => openInTranslate(text, 'auto', setting('target'));
  w.__formlingoOpen = (path) => {
    if (path) openPaths([path]);
    else toast('FormLingo could not copy that file into its Inbox. It opens text, Markdown, subtitles, PDF, Word and image files of up to 50 MB.', 'error');
  };
  paint();
  window.addEventListener('form-platform', paint);
  mountTyping();
}
