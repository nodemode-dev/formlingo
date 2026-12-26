import { api as apiCall } from '../io/api';
import { live } from '../io/live';
import { models } from '../io/models';
import { languageName, loadLanguages, translator, type FileJob, type Translation } from '../io/translate';
import { tutor } from '../io/tutor';
import { Recorder, speak, speech } from '../io/voice';
import { commands } from './commands';
import { el, escapeHtml, patchList, q, setAttr, setDisabled, setHidden, setHtml, setStyleVar, setText, stored, store } from './dom';
import { addOpener } from './drop';
import { pickFiles } from './file-dialog';
import { icon } from './icons';
import { setting } from './language-prefs';
import { makeLessonFrom } from './make-panel';
import type { Panel } from './panel-dock';
import { onAndroid } from './android';
import { offerFile } from './save-file';
import { toast } from './toast';
import { registerPanel, showWorkspace } from './workspaces';

const KEY = 'formlingo.translate';
const WAIT_MS = 700;
const DOCS = ['txt', 'md', 'docx', 'pdf'];
const WORD = /[\p{L}\p{M}][\p{L}\p{M}'’-]*/gu;

interface Langs { from: string; to: string }

function readLangs(): Langs {
  try {
    const v = JSON.parse(stored(KEY) || '{}') as Partial<Langs>;
    return { from: v.from || 'auto', to: v.to || 'es' };
  } catch {
    return { from: 'auto', to: 'es' };
  }
}

function wordsHtml(text: string): string {
  let out = '';
  let last = 0;
  for (const m of text.matchAll(WORD)) {
    const at = m.index ?? 0;
    out += escapeHtml(text.slice(last, at));
    out += `<span class="fl-w" data-w="${escapeHtml(m[0])}">${escapeHtml(m[0])}</span>`;
    last = at + m[0].length;
  }
  return out + escapeHtml(text.slice(last));
}

class WordCard {
  readonly node = el(`<div class="fl-card" hidden role="dialog" aria-label="Word">
    <div class="fl-card-head"><span class="fl-card-word"></span><span class="fl-card-lang"></span></div>
    <ol class="fl-card-list"></ol>
    <div class="fl-card-foot"><button class="cv-btn fl-card-save" type="button">Save to Phrasebook</button></div>
  </div>`);
  private current: { word: string; from: string; to: string; meanings: string[] } | null = null;
  private seq = 0;

  constructor() {
    document.getElementById('overlay-root')?.appendChild(this.node);
    q(this.node, '.fl-card-save').addEventListener('click', () => void this.save());
    document.addEventListener('pointerdown', (e) => {
      if (!this.node.hidden && !this.node.contains(e.target as Node) && !(e.target as HTMLElement).closest('.fl-w')) this.hide();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.hide(); });
  }

  hide(): void { setHidden(this.node, true); }

  async show(anchor: HTMLElement, word: string, from: string, to: string): Promise<void> {
    const r = anchor.getBoundingClientRect();
    setStyleVar(this.node, '--fl-card-x', `${Math.round(Math.min(r.left, window.innerWidth - 300))}px`);
    setStyleVar(this.node, '--fl-card-y', `${Math.round(r.bottom + 6)}px`);
    setText(q(this.node, '.fl-card-word'), word);
    setText(q(this.node, '.fl-card-lang'), `${languageName(from)} to ${languageName(to)}`);
    const list = q(this.node, '.fl-card-list');
    if (this.current?.word !== word) list.replaceChildren();
    setAttr(list, 'data-state', 'loading');
    setDisabled(q<HTMLButtonElement>(this.node, '.fl-card-save'), true);
    setHidden(this.node, false);
    const mine = ++this.seq;
    try {
      const got = await translator.word(word, from, to);
      if (mine !== this.seq) return;
      this.current = { word, from, to, meanings: got.meanings };
      patchList(list, got.meanings.slice(0, 5).map((m, i) => ({ m, i })), {
        key: (x) => String(x.i),
        create: () => el('<li class="fl-card-item"></li>'),
        update: (n, x) => setText(n, x.m),
      });
      setAttr(list, 'data-state', 'ready');
      setDisabled(q<HTMLButtonElement>(this.node, '.fl-card-save'), !got.meanings.length);
    } catch (err) {
      if (mine !== this.seq) return;
      setAttr(list, 'data-state', 'ready');
      patchList(list, [{ m: err instanceof Error ? err.message : String(err), i: 0 }], { key: () => 'e', create: () => el('<li class="fl-card-item is-error"></li>'), update: (n, x) => setText(n, x.m) });
    }
  }

  private async save(): Promise<void> {
    const c = this.current;
    if (!c || !c.meanings.length) return;
    try {
      const r = await translator.savePhrase(c.word, c.meanings[0], c.from, c.to);
      toast(r.existing ? `${c.word} is already in your phrasebook.` : `Saved ${c.word} to your phrasebook.`);
      this.hide();
    } catch (err) {
      toast(err instanceof Error ? err.message : String(err), 'error');
    }
  }
}

let api: { load(source: string, from: string, to: string): void; file(path: string): void; press(sel: string): void; learnable(): string } | null = null;

export function openInTranslate(source: string, from: string, to: string): void {
  showWorkspace('Translate');
  api?.load(source, from, to);
}

function makeTranslate(): Panel {
  const node = el(`<div class="fl-tr" data-automation-id="translate">
    <div class="fl-tr-bar">
      <select class="fx-select fl-tr-from" aria-label="Translate from"><option value="auto">Detect language</option></select>
      <button class="cv-icon-btn fl-tr-swap" type="button" title="Swap languages" aria-label="Swap languages">${icon('swap', 16)}</button>
      <select class="fx-select fl-tr-to" aria-label="Translate into"></select>
      <span class="fl-tr-spacer"></span>
      <button class="cv-btn fl-tr-doc" type="button">${icon('file', 14)}<span>Translate a Document...</span></button>
    </div>
    <div class="fl-tr-panes">
      <div class="fl-tr-pane">
        <textarea class="fl-tr-in" spellcheck="true" placeholder="Type or paste text. Ctrl or Cmd with Enter translates at once." aria-label="Text to translate"></textarea>
        <div class="fl-tr-foot"><button class="cv-icon-btn fl-tr-mic" type="button" title="Speak: say it instead of typing" aria-label="Speak" aria-pressed="false">${icon('speak', 16)}<span class="fl-tr-meter"></span></button><button class="cv-icon-btn fl-tr-listen-in" type="button" title="Listen to the text" aria-label="Listen to the text">${icon('listen', 16)}</button><span class="fl-tr-count"></span><button class="cv-btn cv-btn-ghost fl-tr-clear" type="button">Clear</button></div>
      </div>
      <div class="fl-tr-pane is-out">
        <div class="fl-tr-out" aria-live="polite" data-empty="The translation appears here. Click a word for its meanings; click a sentence for other wordings."></div>
        <div class="fl-tr-alts" aria-live="polite"></div>
        <div class="fl-tr-foot"><button class="cv-icon-btn fl-tr-listen-out" type="button" title="Listen to the translation" aria-label="Listen to the translation">${icon('listen', 16)}</button><span class="fl-tr-status" data-tone="info"></span><button class="cv-btn cv-btn-ghost fl-tr-models" type="button" hidden>Open Models</button><button class="cv-btn cv-btn-ghost fl-tr-explain" type="button" title="Ask the tutor to explain the sentence you clicked">Explain</button><button class="cv-btn cv-btn-ghost fl-tr-copy" type="button">Copy</button><button class="cv-btn fl-tr-save" type="button">Save to Phrasebook</button></div>
      </div>
    </div>
  </div>`);
  const from = q<HTMLSelectElement>(node, '.fl-tr-from');
  const to = q<HTMLSelectElement>(node, '.fl-tr-to');
  const input = q<HTMLTextAreaElement>(node, '.fl-tr-in');
  const out = q(node, '.fl-tr-out');
  const alts = q(node, '.fl-tr-alts');
  const status = q(node, '.fl-tr-status');
  const count = q(node, '.fl-tr-count');
  const openModels = q<HTMLButtonElement>(node, '.fl-tr-models');
  const card = new WordCard();
  let langs = readLangs();
  let last: Translation | null = null;
  let asked = '';
  let timer = 0;
  let seq = 0;

  const say = (text: string, tone: 'info' | 'error' = 'info', needsModel = false): void => {
    setAttr(status, 'data-tone', tone);
    setText(status, text);
    setHidden(openModels, !needsModel);
  };
  const keepLangs = (): void => { store(KEY, JSON.stringify(langs)); };

  const paint = (t: Translation | null): void => {
    const rows = t ? t.sentences.map((s, i) => ({ s, i })) : [];
    patchList(out, rows, {
      key: (x) => `s${x.i}`,
      create: () => el('<span class="fl-tr-sent" tabindex="0"></span>'),
      update: (n, x) => setHtml(n, wordsHtml(x.s.target) + escapeHtml(x.s.after), x.s.target + x.s.after),
    });
    setText(alts, '');
  };

  const describe = (t: Translation): string => {
    const names = t.models.map((id) => models.get(id)?.title ?? id).join(' then ');
    const head = t.detected ? `Detected ${languageName(t.from)} · ` : '';
    return `${head}${names} · ${t.ms} ms`;
  };

  const go = async (): Promise<void> => {
    window.clearTimeout(timer);
    const text = input.value;
    const key = `${langs.from}|${langs.to}|${text}`;
    if (key === asked) return;
    asked = key;
    if (!text.trim()) { last = null; paint(null); say(''); return; }
    const mine = ++seq;
    say('Translating...');
    try {
      const t = await translator.text(text, langs.from, langs.to);
      if (mine !== seq) return;
      last = t;
      paint(t);
      say(t.same ? 'The text is already in that language.' : describe(t));
    } catch (err) {
      if (mine !== seq) return;
      const msg = err instanceof Error ? err.message : String(err);
      say(msg, 'error', /Models/.test(msg));
      asked = '';
    }
  };

  const schedule = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void go(), WAIT_MS);
  };

  input.addEventListener('input', () => { setText(count, input.value ? `${input.value.length} characters` : ''); schedule(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void go(); } });
  from.addEventListener('change', () => { langs = { ...langs, from: from.value }; keepLangs(); void go(); });
  to.addEventListener('change', () => { langs = { ...langs, to: to.value }; keepLangs(); void go(); });
  q(node, '.fl-tr-swap').addEventListener('click', () => {
    const src = langs.from === 'auto' ? last?.from || '' : langs.from;
    if (!src) { say('Type something first, so FormLingo knows which language to swap.'); return; }
    langs = { from: langs.to, to: src };
    from.value = langs.from;
    to.value = langs.to;
    keepLangs();
    if (last?.text) { input.value = last.text; setText(count, `${input.value.length} characters`); }
    void go();
  });
  q(node, '.fl-tr-clear').addEventListener('click', () => { input.value = ''; setText(count, ''); void go(); input.focus(); });
  openModels.addEventListener('click', () => { commands.run('workspace.models'); });
  q(node, '.fl-tr-copy').addEventListener('click', () => {
    if (!last?.text) return;
    void navigator.clipboard.writeText(last.text).then(() => toast('Copied the translation.'), () => toast('The clipboard is not available here.', 'error'));
  });
  q(node, '.fl-tr-save').addEventListener('click', () => {
    if (!last?.text || last.same) return;
    const source = input.value.trim();
    if (source.length > 2000) { toast('That is too long for the phrasebook; save a sentence or two.', 'error'); return; }
    void translator.savePhrase(source, last.text.trim(), last.from, last.to).then(
      (r) => toast(r.existing ? 'That is already in your phrasebook.' : 'Saved to your phrasebook.'),
      (err) => toast(err instanceof Error ? err.message : String(err), 'error'),
    );
  });
  out.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const w = target.closest<HTMLElement>('.fl-w');
    if (w && last) void card.show(w, w.dataset.w ?? '', last.to, last.from);
    const s = target.closest<HTMLElement>('.fl-tr-sent');
    if (!s || !last) return;
    const i = Number((s.dataset.key ?? 's0').slice(1));
    const sent = last.sentences[i];
    picked = sent?.target ?? '';
    setText(alts, sent?.alternatives.length ? `Also: ${sent.alternatives.join('  ·  ')}` : 'No other wording for this sentence.');
  });

  let picked = '';
  q(node, '.fl-tr-explain').addEventListener('click', () => {
    const text = picked || last?.sentences[0]?.target || '';
    if (!text || !last) return;
    setText(alts, 'Asking the tutor to explain...');
    void tutor.explain(text, last.to).then((r) => setText(alts, r.explanation), (err) => setText(alts, err instanceof Error ? err.message : String(err)));
  });
  const mic = q<HTMLButtonElement>(node, '.fl-tr-mic');
  const recorder = new Recorder();
  recorder.onLevel = (lv) => setStyleVar(mic, '--fl-level', lv.toFixed(2));
  const stopMic = async (): Promise<void> => {
    setAttr(mic, 'aria-pressed', 'false');
    const blob = await recorder.stop();
    if (!blob) return;
    say('Listening to what you said...');
    try {
      const heard = await speech.transcribe(blob, langs.from === 'auto' ? '' : langs.from);
      if (!heard.text) { say('Nothing was heard. Try again a little closer to the microphone.'); return; }
      input.value = input.value.trim() ? `${input.value.trimEnd()} ${heard.text}` : heard.text;
      setText(count, `${input.value.length} characters`);
      void go();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      say(msg, 'error', /Models/.test(msg));
    }
  };
  recorder.onLimit = () => void stopMic();
  mic.addEventListener('click', () => {
    if (recorder.recording) { void stopMic(); return; }
    void recorder.start().then(() => { setAttr(mic, 'aria-pressed', 'true'); say('Speak now; press the microphone again when you are done.'); }, (err) => say(err instanceof Error ? err.message : String(err), 'error'));
  });
  const listen = (text: string, lang: string): void => {
    if (!text.trim()) return;
    if (!lang || lang === 'auto') { say('Choose the language first, so FormLingo picks the right voice.'); return; }
    if (!speak(text, lang)) say(`This computer has no ${languageName(lang)} voice. Add one in your system's speech settings.`, 'error');
  };
  q(node, '.fl-tr-listen-in').addEventListener('click', () => listen(input.value, langs.from === 'auto' ? last?.from ?? '' : langs.from));
  q(node, '.fl-tr-listen-out').addEventListener('click', () => listen(last?.text ?? '', last?.to ?? langs.to));

  const working = new Set<string>();
  const ended = new Set<string>();
  const runFile = async (path: string): Promise<void> => {
    try {
      const r = await translator.file(path, langs.from, langs.to);
      if (!ended.has(r.job.id)) { working.add(r.job.id); say(r.said); }
    } catch (err) {
      say(err instanceof Error ? err.message : String(err), 'error');
    }
  };
  q(node, '.fl-tr-doc').addEventListener('click', () => {
    void pickFiles({ title: 'Translate a Document', mode: 'open', extensions: DOCS }).then((p) => { if (p?.[0]) void runFile(p[0]); });
  });
  const showJob = (job: FileJob): void => {
    if (ended.has(job.id)) return;
    if (job.state === 'running') working.add(job.id);
    else { working.delete(job.id); ended.add(job.id); }
    if (job.state === 'running') say(`Translating ${job.name}: part ${job.done} of ${job.total || '?'}`);
    else if (job.state === 'done') {
      say(job.message);
      if (onAndroid()) void offerFile(job.output);
      else toast(`${job.message} It is beside the original.`);
    }
    else say(job.message, 'error', /Models/.test(job.message));
  };
  live.on('translate-file', (m) => showJob(m as unknown as FileJob));
  live.onReopen(() => {
    if (working.size) void translator.files().then((r) => { for (const job of r.jobs) if (working.has(job.id)) showJob(job); }, () => undefined);
  });

  api = {
    learnable: () => (last && !last.same && last.to === setting('target') ? last.text : input.value).trim(),
    load: (source, f, t) => {
      langs = { from: f || 'auto', to: t || langs.to };
      from.value = langs.from;
      to.value = langs.to;
      keepLangs();
      input.value = source;
      setText(count, source ? `${source.length} characters` : '');
      void go();
    },
    file: (path) => void runFile(path),
    press: (sel) => q<HTMLButtonElement>(node, sel).click(),
  };

  void loadLanguages().then((list) => {
    for (const l of list) {
      const label = l.native && l.native !== l.name ? `${l.name} · ${l.native}` : l.name;
      from.appendChild(new Option(label, l.code));
      to.appendChild(new Option(label, l.code));
    }
    if (stored(KEY) === null) langs = { ...langs, to: setting('target') };
    from.value = langs.from;
    to.value = langs.to;
  }, () => say('The engine did not send its languages yet.', 'error'));

  return { id: 'translate', title: 'Translate', el: node, shown: () => input.focus() };
}

addOpener((paths) => {
  const p = paths[0];
  const ext = (p.split('.').pop() || '').toLowerCase();
  if (!DOCS.includes(ext)) return false;
  showWorkspace('Translate');
  api?.file(p);
  return true;
});

const AUDIO = ['wav', 'mp3', 'm4a', 'ogg', 'opus', 'flac', 'webm'];

addOpener((paths) => {
  const p = paths[0];
  const ext = (p.split('.').pop() || '').toLowerCase();
  if (!AUDIO.includes(ext)) return false;
  showWorkspace('Translate');
  const name = p.split(/[\\/]/).pop() ?? p;
  toast(`Listening to ${name}...`);
  void apiCall.run('speech.transcribe', { path: p }).then((r) => {
    const heard = (r as { result: { text: string; language: string } }).result;
    if (!heard.text) { toast(`Nothing was heard in ${name}.`, 'error'); return; }
    api?.load(heard.text, heard.language, readLangs().to);
  }, (err) => toast(err instanceof Error ? err.message : String(err), 'error'));
  return true;
});

registerPanel('translate', 'Translate', makeTranslate);

const press = (sel: string) => (): void => {
  showWorkspace('Translate');
  requestAnimationFrame(() => api?.press(sel));
};

commands.add(
  { id: 'translate.swap', title: 'Swap Languages', summary: 'Swap the two languages and carry the translation over as the new text.', icon: 'swap', group: 'Translate', keys: 'Mod+Shift+S', run: press('.fl-tr-swap') },
  { id: 'translate.document', title: 'Translate a Document...', summary: 'Choose a .txt, .md, .docx or .pdf file; the translation is saved beside it.', icon: 'file', group: 'Translate', keys: 'Mod+Shift+O', run: press('.fl-tr-doc') },
  { id: 'translate.copy', title: 'Copy Translation', summary: 'Copy the translation to the clipboard.', icon: 'copy', group: 'Translate', run: press('.fl-tr-copy') },
  { id: 'translate.keep', title: 'Save to Phrasebook', summary: 'Keep this text and its translation in your phrasebook.', icon: 'pin', group: 'Translate', keys: 'Mod+Shift+P', run: press('.fl-tr-save') },
  {
    id: 'translate.lesson', title: 'Make a Lesson from This Text', summary: 'Turn the text in Translate (the side in the language you are learning) into a lesson pack.', icon: 'learn', group: 'Translate',
    run: () => {
      const text = api?.learnable() ?? '';
      if (!text) { toast('Type or paste a text in Translate first.', 'error'); return; }
      makeLessonFrom(text);
    },
  },
);
