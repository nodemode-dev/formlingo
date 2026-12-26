import { call, keyHeaders } from '../io/api';
import { androidBridge, askAndroid } from './android';
import { noticeError } from './notice';
import { toast } from './toast';

const MIME: Record<string, string> = {
  csv: 'text/csv',
  txt: 'text/plain',
  md: 'text/markdown',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
const SLOW_MS = 600000;
let preparing = false;
let sheets = 0;

const base = (path: string): string => path.split('/').pop() || path;

async function sheet(path: string): Promise<string> {
  const bridge = androidBridge();
  if (!bridge) return '';
  const name = base(path);
  const mime = MIME[(name.split('.').pop() ?? '').toLowerCase()] ?? 'application/octet-stream';
  sheets++;
  try {
    const saved = await askAndroid((t) => bridge.save(t, path, name, mime), 0);
    if (saved) toast(`Saved ${saved}.`);
    return saved;
  } finally {
    sheets--;
  }
}

export async function saveOut(name: string, write: (path: string) => Promise<unknown>): Promise<void> {
  if (preparing) return;
  preparing = true;
  let path = '';
  try {
    path = (await call<{ path: string }>('POST', `/api/android/outbox?name=${encodeURIComponent(name)}`)).path;
    await write(path);
  } catch (err) {
    noticeError(err);
    return;
  } finally {
    preparing = false;
  }
  await sheet(path);
}

const inView = (): Promise<void> => new Promise((done) => {
  if (!document.hidden) { done(); return; }
  const back = (): void => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', back);
    done();
  };
  document.addEventListener('visibilitychange', back);
});

export async function offerFile(path: string): Promise<void> {
  await inView();
  if (!sheets && await sheet(path)) return;
  toast(`${base(path)} is not saved yet.`, 'info', { label: 'Save', run: () => void offerFile(path) });
}

async function bringIn(file: File): Promise<string> {
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), SLOW_MS);
  try {
    const res = await fetch(`/api/android/outbox?name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: keyHeaders(), body: file, signal: ctl.signal });
    const out = await res.json() as { path?: string; detail?: unknown };
    if (!res.ok || !out.path) throw new Error(typeof out.detail === 'string' ? out.detail : `${file.name} could not be opened.`);
    return out.path;
  } finally {
    window.clearTimeout(timer);
  }
}

export function chooseOnAndroid(multiple: boolean): Promise<string[] | null> {
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = multiple;
  return new Promise((done) => {
    input.addEventListener('cancel', () => done(null));
    input.addEventListener('change', () => {
      void Promise.all(Array.from(input.files ?? []).map(bringIn)).then((paths) => done(paths.length ? paths : null), (err) => {
        noticeError(err);
        done(null);
      });
    });
    input.click();
  });
}
