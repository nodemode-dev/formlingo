import { api, ApiError, keyHeaders } from '../io/api';
import { languageName, loadLanguages, translator } from '../io/translate';
import { live } from '../io/live';
import { speak } from '../io/voice';
import { commands } from './commands';
import { el, patchList, q, setAttr, setHidden, setText, stored, store } from './dom';
import { addOpener } from './drop';
import { pickFiles } from './file-dialog';
import { makeLessonFrom } from './make-panel';
import { icon } from './icons';
import { setting } from './language-prefs';
import type { Panel } from './panel-dock';
import { toast } from './toast';
import { registerPanel, showWorkspace } from './workspaces';

const IMAGES = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'];
const KEY = 'formlingo.image.to';
const SLOW_MS = 300000;

interface Line { text: string; translation: string }
interface ReadOut { lines: Line[]; text: string; language: string; translated: boolean; to?: string; readMs: number; note?: string }

let api2: { path(p: string): void; blob(b: Blob): void } | null = null;

function makeImage(): Panel {
  const node = el(`<div class="fl-img" data-automation-id="image">
    <div class="fl-tr-bar"><button class="cv-btn fl-img-open" type="button">${icon('open', 14)}<span>Choose Image...</span></button><span class="fl-img-hint">or paste a screenshot, or drop a photo</span><span class="fl-tr-spacer"></span><button class="cv-btn cv-btn-ghost fl-img-copy" type="button" disabled>Copy</button><button class="cv-btn cv-btn-ghost fl-img-all" type="button" disabled>Save All</button><button class="cv-btn cv-btn-ghost fl-img-lesson" type="button" disabled>Make a Lesson</button><span class="fl-img-to-label">Translate into</span><select class="fx-select fl-img-to" aria-label="Translate into"></select></div>
    <div class="fl-img-body">
      <div class="fl-img-view"><img class="fl-img-pic" alt="" hidden><div class="fl-img-drop">${icon('camera', 32)}<p>Menus, signs, pages and screenshots. FormLingo reads the text on this computer and translates each line.</p></div></div>
      <div class="fl-img-lines"><div class="fl-img-rows" role="list"></div></div>
    </div>
    <p class="fl-tr-status fl-img-status"></p>
  </div>`);
  const to = q<HTMLSelectElement>(node, '.fl-img-to');
  const pic = q<HTMLImageElement>(node, '.fl-img-pic');
  const drop = q(node, '.fl-img-drop');
  const rows = q(node, '.fl-img-rows');
  const status = q(node, '.fl-img-status');
  const copyBtn = q<HTMLButtonElement>(node, '.fl-img-copy');
  const allBtn = q<HTMLButtonElement>(node, '.fl-img-all');
  const lessonBtn = q<HTMLButtonElement>(node, '.fl-img-lesson');
  lessonBtn.addEventListener('click', () => makeLessonFrom(last.map((l) => l.text).join('\n'), last[0]?.text.slice(0, 40) ?? ''));
  let url = '';
  let lang = '';
  let last: Line[] = [];

  copyBtn.addEventListener('click', () => {
    const text = last.map((l) => (l.translation ? `${l.text}\n${l.translation}` : l.text)).join('\n\n');
    void navigator.clipboard.writeText(text).then(() => toast('Copied the lines.'), () => toast('The clipboard is not available here.', 'error'));
  });
  allBtn.addEventListener('click', () => {
    const keep = last.filter((l) => l.translation && l.translation !== l.text);
    void Promise.all(keep.map((l) => translator.savePhrase(l.text, l.translation, lang, to.value))).then((x) => {
      const fresh = x.filter((r) => !r.existing).length;
      toast(fresh ? `Saved ${fresh} ${fresh === 1 ? 'line' : 'lines'} to your phrasebook.` : 'Those lines are already in your phrasebook.');
    }, (err) => toast(err instanceof Error ? err.message : String(err), 'error'));
  });

  let busy = false;
  let partial: Line[] = [];
  live.on('image', (m) => {
    const msg = m as { i?: number; text?: string };
    if (!busy || typeof msg.i !== 'number' || !msg.text) return;
    partial[msg.i] = { text: msg.text, translation: '' };
    const got = partial.filter(Boolean);
    paint(got);
    setText(status, `Reading the image... ${got.length} ${got.length === 1 ? 'line' : 'lines'} so far.`);
  });

  const show = (r: ReadOut): void => {
    busy = false;
    lang = r.language;
    last = r.lines;
    copyBtn.disabled = !r.lines.length;
    lessonBtn.disabled = r.lines.length < 2;
    allBtn.disabled = !r.lines.some((l) => l.translation && l.translation !== l.text);
    paint(r.lines);
    setText(status, r.lines.length ? `${languageName(r.language)} · ${r.lines.length} lines · read in ${(r.readMs / 1000).toFixed(1)} s${r.note ? ` · ${r.note}` : ''}` : 'No text was found in this image.');
    setAttr(status, 'data-tone', r.note ? 'error' : 'info');
  };
  function paint(lines: Line[]): void {
    patchList(rows, lines.map((l, i) => ({ ...l, i })), {
      key: (l) => `${l.i}:${l.text}`,
      create: (l) => {
        const row = el(`<div class="fl-img-row" role="listitem"><p class="fl-img-src"></p><p class="fl-img-tgt"></p><button class="cv-icon-btn fl-img-say" type="button" title="Listen to this line" aria-label="Listen to this line">${icon('listen', 14)}</button><button class="cv-icon-btn fl-img-keep" type="button" title="Save to phrasebook">${icon('pin', 14)}</button></div>`);
        q(row, '.fl-img-say').addEventListener('click', () => {
          if (!speak(l.text, lang)) toast('This computer has no voice for that language.', 'error');
        });
        q(row, '.fl-img-keep').addEventListener('click', () => {
          const cur = last[l.i] ?? l;
          if (!cur.translation) return;
          void translator.savePhrase(cur.text, cur.translation, lang, to.value).then((x) => toast(x.existing ? 'Already in your phrasebook.' : 'Saved to your phrasebook.'), (err) => toast(err instanceof Error ? err.message : String(err), 'error'));
        });
        return row;
      },
      update: (n, l) => { setText(q(n, '.fl-img-src'), l.text); setText(q(n, '.fl-img-tgt'), l.translation); setHidden(q(n, '.fl-img-keep'), !l.translation); },
    });
  }
  const fail = (err: unknown): void => { busy = false; setText(status, err instanceof Error ? err.message : String(err)); setAttr(status, 'data-tone', 'error'); };
  const reading = (): void => { setText(status, 'Reading the image... The first one takes longer while the model loads.'); setAttr(status, 'data-tone', 'info'); rows.replaceChildren(); last = []; partial = []; busy = true; copyBtn.disabled = true; allBtn.disabled = true; lessonBtn.disabled = true; };

  const readBlob = async (b: Blob): Promise<void> => {
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(b);
    pic.src = url;
    setHidden(pic, false);
    setHidden(drop, true);
    reading();
    try {
      const ctl = new AbortController();
      const t = window.setTimeout(() => ctl.abort(), SLOW_MS);
      const res = await fetch(`/api/image/read?to=${encodeURIComponent(to.value)}`, { method: 'POST', headers: { 'Content-Type': b.type || 'image/png', ...keyHeaders() }, body: b, signal: ctl.signal }).finally(() => window.clearTimeout(t));
      if (!res.ok) {
        const d = await res.json().catch(() => ({})) as { detail?: string };
        throw new ApiError(res.status, typeof d.detail === 'string' ? d.detail : res.statusText);
      }
      show(await res.json() as ReadOut);
    } catch (err) {
      fail(err);
    }
  };
  const readPath = async (p: string): Promise<void> => {
    reading();
    void fetch(`/api/image/file?path=${encodeURIComponent(p)}`, { headers: keyHeaders() }).then((r) => (r.ok ? r.blob() : null)).then((b) => {
      if (!b) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(b);
      pic.onload = () => { setHidden(pic, false); setHidden(drop, true); };
      pic.src = url;
    }, () => undefined);
    try {
      show(((await api.run('image.read', { path: p, to: to.value }, SLOW_MS)) as { result: ReadOut }).result);
    } catch (err) {
      fail(err);
    }
  };

  q(node, '.fl-img-open').addEventListener('click', () => {
    void pickFiles({ title: 'Read an Image', mode: 'open', extensions: IMAGES }).then((p) => { if (p?.[0]) void readPath(p[0]); });
  });
  to.addEventListener('change', () => store(KEY, to.value));
  node.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
  node.addEventListener('drop', (e) => {
    const f = e.dataTransfer?.files?.[0];
    if (f && f.type.startsWith('image/')) { e.preventDefault(); e.stopPropagation(); void readBlob(f); }
  });
  document.addEventListener('paste', (e) => {
    if (!node.isConnected || node.offsetParent === null) return;
    const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
    const f = item?.getAsFile();
    if (f) { e.preventDefault(); void readBlob(f); }
  });
  void loadLanguages().then((l) => {
    for (const x of l) to.appendChild(new Option(x.name, x.code));
    to.value = stored(KEY) || setting('native');
  }, () => undefined);
  api2 = { path: (p) => void readPath(p), blob: (b) => void readBlob(b) };
  return { id: 'image', title: 'Image', el: node };
}

registerPanel('image', 'Image', makeImage);

addOpener((paths) => {
  const ext = (paths[0].split('.').pop() || '').toLowerCase();
  if (!IMAGES.includes(ext)) return false;
  showWorkspace('Translate');
  requestAnimationFrame(() => api2?.path(paths[0]));
  return true;
});

commands.add({
  id: 'translate.image', title: 'Read an Image...', summary: 'Choose a photo or screenshot; FormLingo reads its text and translates each line.', icon: 'camera', group: 'Translate',
  run: () => { showWorkspace('Translate'); requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.fl-img-open')?.click()); },
});
