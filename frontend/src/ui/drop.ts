import { commands } from './commands';
import { pickFiles } from './file-dialog';
import { toast } from './toast';

export type Opener = (paths: string[]) => boolean;

const TEXT = ['txt', 'md', 'srt', 'vtt', 'docx', 'pdf', 'html', 'htm', 'json'];
const AUDIO = ['wav', 'mp3', 'm4a', 'ogg', 'flac', 'webm'];
const IMAGE = ['png', 'jpg', 'jpeg', 'webp'];
export const OPENABLE = [...TEXT, ...AUDIO, ...IMAGE, 'flpack'];
const openers: Opener[] = [];

export function addOpener(fn: Opener): void {
  openers.unshift(fn);
}

const ext = (p: string): string => (p.split('.').pop() || '').toLowerCase();
const base = (p: string): string => p.split(/[\\/]/).pop() || p;

export function openPaths(paths: string[]): void {
  if (!paths.length) return;
  for (const fn of openers) if (fn(paths)) return;
  const e = ext(paths[0]);
  const name = base(paths[0]);
  if (TEXT.includes(e)) toast(`${name} could not be opened. Translate takes .txt, .md, .docx and .pdf; Make takes those, subtitles and web pages; courses come as .json or .flpack.`, 'error');
  else if (AUDIO.includes(e)) toast(`FormLingo hears .wav, .mp3, .m4a, .ogg, .opus, .flac and .webm; ${name} is not one of them.`, 'error');
  else if (IMAGE.includes(e)) toast(`FormLingo reads .png, .jpg, .webp, .gif and .bmp images; ${name} is not one of them.`, 'error');
  else toast(`FormLingo does not open .${e || 'unnamed'} files. It opens text, documents, subtitles, audio and images.`, 'error');
}

commands.add({
  id: 'file.open',
  title: 'Open...',
  summary: 'Choose a text, document, subtitle, audio or image file to translate or to make a lesson from.',
  icon: 'open',
  group: 'File',
  keys: 'Mod+O',
  run: () => void pickFiles({ title: 'Open', mode: 'open', multiple: true, extensions: OPENABLE }).then((p) => p && openPaths(p)),
});

if ('__TAURI_INTERNALS__' in window) {
  void import('@tauri-apps/api/webview').then(({ getCurrentWebview }) => getCurrentWebview().onDragDropEvent((e) => {
    if (e.payload.type === 'drop') openPaths(e.payload.paths);
  })).catch(() => undefined);
} else {
  window.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
  });
  window.addEventListener('drop', (e) => {
    if (!e.dataTransfer?.files.length) return;
    e.preventDefault();
    openPaths(Array.from(e.dataTransfer.files).map((f) => f.name));
  });
}
