import { api } from '../io/api';
import { learn, learnChanged, onLearnChange, type CourseEntry, type Made, type MadeLesson } from '../io/learn';
import { languageName, loadLanguages } from '../io/translate';
import { commands } from './commands';
import { confirmAction } from './dialogs';
import { el, patchList, q, setAttr, setHidden, setText } from './dom';
import { addOpener } from './drop';
import { pickFiles } from './file-dialog';
import { icon } from './icons';
import { openLesson } from './learn-panels';
import type { Panel } from './panel-dock';
import { onAndroid } from './android';
import { saveOut } from './save-file';
import { toast } from './toast';
import { registerPanel, showPanel, showWorkspace } from './workspaces';

const FILES = ['txt', 'md', 'docx', 'pdf', 'srt', 'vtt', 'html', 'htm', 'wav', 'mp3', 'm4a', 'flac', 'ogg', 'opus', 'webm', 'aac', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'];
const MIN_ITEMS = 4;

let fill: ((text: string, title: string) => void) | null = null;
let fromFile: ((path: string) => void) | null = null;

function makeMake(): Panel {
  const node = el(`<div class="fl-make" data-automation-id="make">
    <div class="fl-make-scroll"><div class="fl-make-inner">
      <h2 class="fl-make-h">Make a Lesson</h2>
      <p class="fl-make-lead">Paste a text in the language you are learning, or choose a document, a recording or a photo. FormLingo picks its useful sentences and the words that matter in them, with their meanings. Check the meanings before you save: they come from a translation model, one word at a time.</p>
      <div class="fl-make-form">
        <input class="cv-input fl-make-title" type="text" maxlength="80" placeholder="Title (optional)" aria-label="Title">
        <select class="fx-select fl-make-lang" aria-label="Language of the text"><option value="auto">Detect language</option></select>
      </div>
      <textarea class="cv-input fl-make-text" rows="8" maxlength="20000" placeholder="A news story, a recipe, a message from a friend, the words of a song you know..." aria-label="Text to learn from"></textarea>
      <div class="fl-make-actions"><button class="cv-btn fl-make-file" type="button">${icon('open', 14)}<span>From a File...</span></button><span class="fl-make-status" data-tone="info"></span><button class="cv-btn cv-btn-primary fl-make-go" type="button">Make Lesson</button></div>
      <section class="fl-make-draft" hidden>
        <div class="fl-make-draft-head"><h3 class="fl-make-draft-title"></h3><p class="fl-make-draft-sum"></p></div>
        <div class="fl-make-lessons"></div>
        <div class="fl-make-draft-actions"><span class="fl-make-draft-note"></span><button class="cv-btn cv-btn-ghost fl-make-discard" type="button">Discard</button><button class="cv-btn cv-btn-primary fl-make-save" type="button">Save and Start</button></div>
      </section>
    </div></div>
  </div>`);
  const title = q<HTMLInputElement>(node, '.fl-make-title');
  const lang = q<HTMLSelectElement>(node, '.fl-make-lang');
  const text = q<HTMLTextAreaElement>(node, '.fl-make-text');
  const status = q(node, '.fl-make-status');
  const go = q<HTMLButtonElement>(node, '.fl-make-go');
  const fileBtn = q<HTMLButtonElement>(node, '.fl-make-file');
  const draftEl = q(node, '.fl-make-draft');
  const lessonsEl = q(node, '.fl-make-lessons');
  const save = q<HTMLButtonElement>(node, '.fl-make-save');
  const note = q(node, '.fl-make-draft-note');
  let made: Made | null = null;

  const say = (msg: string, tone: 'info' | 'error' = 'info'): void => { setText(status, msg); setAttr(status, 'data-tone', tone); };
  const busy = (on: boolean): void => { go.disabled = on; fileBtn.disabled = on; };

  const check = (): void => {
    if (!made) return;
    const short = made.preview.filter((l) => l.items.length < MIN_ITEMS).length;
    save.disabled = short > 0;
    setText(note, short ? `${short === 1 ? 'A lesson has' : `${short} lessons have`} fewer than four words; put some back or discard.` : '');
  };

  const paint = (): void => {
    if (!made) return;
    setText(q(node, '.fl-make-draft-title'), made.title);
    setText(q(node, '.fl-make-draft-sum'), `${languageName(made.language)} · ${made.summary}`);
    patchList(lessonsEl, made.preview, {
      key: (l) => l.id,
      create: () => el(`<div class="fl-make-lesson"><h4 class="fl-make-lesson-title"></h4><div class="fl-make-items"></div><p class="fl-make-sents"></p></div>`),
      update: (n, l) => {
        setText(q(n, '.fl-make-lesson-title'), l.title);
        setText(q(n, '.fl-make-sents'), l.sentences.map((s) => s.text).join('  ·  '));
        paintItems(q(n, '.fl-make-items'), l);
      },
    });
    check();
  };

  const paintItems = (box: HTMLElement, l: MadeLesson): void => {
    patchList(box, l.items, {
      key: (i) => i.text,
      create: (i) => {
        const row = el(`<div class="fl-make-item"><span class="fl-make-word"></span><input class="cv-input fl-make-meaning" type="text" maxlength="120" aria-label="Meaning"><button class="cv-icon-btn fl-make-drop" type="button" title="Leave this word out" aria-label="Leave this word out">${icon('close16', 14)}</button></div>`);
        const input = q<HTMLInputElement>(row, '.fl-make-meaning');
        input.addEventListener('input', () => { i.meaning = input.value; });
        q(row, '.fl-make-drop').addEventListener('click', () => {
          l.items = l.items.filter((x) => x !== i);
          paintItems(box, l);
          check();
        });
        return row;
      },
      update: (row, i) => {
        setText(q(row, '.fl-make-word'), i.text);
        const input = q<HTMLInputElement>(row, '.fl-make-meaning');
        if (document.activeElement !== input && input.value !== i.meaning) input.value = i.meaning;
      },
    });
  };

  const show = (m: Made): void => {
    made = m;
    if (!title.value.trim()) title.value = m.title;
    setHidden(draftEl, false);
    paint();
    say(`Made ${m.preview.length} ${m.preview.length === 1 ? 'lesson' : 'lessons'}. Check the meanings below, then save.`);
  };

  const run = async (job: () => Promise<Made>, what: string): Promise<void> => {
    busy(true);
    say(what);
    try {
      show(await job());
    } catch (err) {
      say(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      busy(false);
    }
  };

  go.addEventListener('click', () => {
    if (!text.value.trim()) { say('Paste a text first, or choose a file.', 'error'); text.focus(); return; }
    void run(() => learn.make(text.value, title.value.trim(), lang.value), 'Making the lesson...');
  });
  const readFile = (p: string): void => {
    const kind = /\.(png|jpe?g|webp|gif|bmp)$/i.test(p) ? 'Reading the image' : /\.(wav|mp3|m4a|flac|ogg|opus|webm|aac)$/i.test(p) ? 'Writing down the recording' : 'Reading the file';
    void run(() => learn.makeFile(p, title.value.trim(), lang.value), `${kind}, then making the lesson... This can take a minute.`);
  };
  fileBtn.addEventListener('click', () => {
    void pickFiles({ title: 'Make a Lesson from a File', mode: 'open', extensions: FILES }).then((p) => { if (p?.[0]) readFile(p[0]); });
  });
  q(node, '.fl-make-discard').addEventListener('click', () => {
    made = null;
    setHidden(draftEl, true);
    say('');
  });
  save.addEventListener('click', () => {
    if (!made) return;
    const draft = made.draft;
    draft.title = title.value.trim().slice(0, 80) || made.title;
    draft.units[0].title = draft.title;
    draft.units[0].lessons = made.preview.map((l) => ({ ...l, items: l.items.filter((i) => i.meaning.trim()).map((i, k) => ({ id: i.id ?? `${l.id}-w${k}`, text: i.text, meaning: i.meaning.trim() })) }));
    save.disabled = true;
    void learn.addCourse(draft).then((r) => {
      made = null;
      setHidden(draftEl, true);
      say(`Saved ${r.course.title}. It is on your Learn path.`);
      void learn.startCourse(r.course.id).then(() => {
        learnChanged();
        void openLesson(r.course.first, draft.units[0].lessons[0].title);
      }, (err) => toast(err instanceof Error ? err.message : String(err), 'error'));
    }, (err) => { save.disabled = false; say(err instanceof Error ? err.message : String(err), 'error'); });
  });

  void loadLanguages().then((ls) => { for (const x of ls) lang.appendChild(new Option(x.name, x.code)); }, () => undefined);
  fill = (t, ti) => { text.value = t; if (ti) title.value = ti; made = null; setHidden(draftEl, true); say('Ready: check the text, then Make Lesson.'); };
  fromFile = (p) => readFile(p);
  return { id: 'make', title: 'Make', el: node };
}

function makeMine(): Panel {
  const node = el(`<div class="fl-mine" data-automation-id="mine">
    <p class="fl-mine-empty">Lessons you make, or that an agent adds for you, are listed here.</p>
    <div class="fl-mine-list" role="list"></div>
  </div>`);
  const list = q(node, '.fl-mine-list');
  const load = async (): Promise<void> => {
    try {
      const r = await learn.courses();
      const mine = r.courses.filter((c) => c.origin === 'yours');
      setHidden(q(node, '.fl-mine-empty'), mine.length > 0);
      patchList(list, mine, {
        key: (c) => c.id,
        create: (c) => {
          const row = el(`<div class="fl-mine-row" role="listitem"><div class="fl-mine-text"><p class="fl-mine-title"></p><p class="fl-mine-sum"></p></div><button class="cv-btn cv-btn-ghost fl-mine-open" type="button">Open</button><button class="cv-btn cv-btn-ghost fl-mine-export" type="button" title="Save as a .flpack file to share">Share</button><button class="cv-icon-btn fl-mine-remove" type="button" title="Remove" aria-label="Remove">${icon('close16', 14)}</button></div>`);
          q(row, '.fl-mine-open').addEventListener('click', () => { void learn.startCourse(c.id).then(() => { learnChanged(); showWorkspace('Learn'); }, (err) => toast(String(err), 'error')); });
          q(row, '.fl-mine-export').addEventListener('click', () => {
            if (onAndroid()) { void saveOut(`${c.id}.flpack`, (path) => api.run('course.export', { id: c.id, path })); return; }
            void pickFiles({ title: 'Share Lesson Pack', mode: 'save', extensions: ['flpack'], defaultName: `${c.id}.flpack` }).then((p) => {
              if (!p?.[0]) return;
              void api.run('course.export', { id: c.id, path: p[0] }).then((r) => toast((r as { result: { said: string } }).result.said), (err) => toast(err instanceof Error ? err.message : String(err), 'error'));
            });
          });
          q(row, '.fl-mine-remove').addEventListener('click', () => {
            void confirmAction('Remove Lesson Pack', `Remove ${c.title}? Words you learned from it stay in Words.`, 'Remove', true).then((ok) => {
              if (ok) void learn.removeCourse(c.id).then(() => { learnChanged(); toast(`Removed ${c.title}.`); }, (err) => toast(err instanceof Error ? err.message : String(err), 'error'));
            });
          });
          return row;
        },
        update: (row, c: CourseEntry) => {
          setText(q(row, '.fl-mine-title'), c.title);
          setText(q(row, '.fl-mine-sum'), `${languageName(c.language)} · ${c.lessons} ${c.lessons === 1 ? 'lesson' : 'lessons'} · ${c.items} words · ${c.done} done`);
        },
      });
    } catch {
      return;
    }
  };
  onLearnChange(() => void load());
  return { id: 'mine', title: 'Yours', el: node, shown: () => void load() };
}

registerPanel('make', 'Make', makeMake);
registerPanel('mine', 'Yours', makeMine);

export function makeLessonFrom(text: string, title = ''): void {
  showWorkspace('Learn');
  showPanel('make');
  requestAnimationFrame(() => fill?.(text, title));
}

export function makeLessonFromFile(path: string): void {
  showWorkspace('Learn');
  showPanel('make');
  requestAnimationFrame(() => fromFile?.(path));
}

const LESSON_ONLY = ['srt', 'vtt', 'html', 'htm'];
const PACKS = ['json', 'flpack'];

addOpener((paths) => {
  const e = (paths[0].split('.').pop() || '').toLowerCase();
  if (PACKS.includes(e)) {
    void api.run('course.import_file', { path: paths[0] }).then((r) => {
      const c = (r as { result: { course: CourseEntry } }).result.course;
      learnChanged();
      toast(`Added ${c.title}: ${c.lessons} ${c.lessons === 1 ? 'lesson' : 'lessons'}. It is on your Learn path.`);
    }, (err) => toast(err instanceof Error ? err.message : String(err), 'error'));
    return true;
  }
  const onMake = !!document.querySelector<HTMLElement>('.fl-make')?.offsetParent;
  if (LESSON_ONLY.includes(e) || (onMake && FILES.includes(e))) {
    makeLessonFromFile(paths[0]);
    return true;
  }
  return false;
});

commands.add({
  id: 'learn.make', title: 'Make a Lesson...', summary: 'Make a lesson pack from your own text, document, recording or photo.', icon: 'learn', group: 'Learn',
  run: () => { showWorkspace('Learn'); showPanel('make'); requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('.fl-make-text')?.focus()); },
});
