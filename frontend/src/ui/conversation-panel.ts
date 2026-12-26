import { api } from '../io/api';
import { languageName, loadLanguages } from '../io/translate';
import { Recorder, speak, speech, stopSpeaking } from '../io/voice';
import { el, patchList, q, setAttr, setDisabled, setStyleVar, setText, stored, store } from './dom';
import { pickFiles } from './file-dialog';
import { icon } from './icons';
import { setting } from './language-prefs';
import { makeLessonFrom } from './make-panel';
import { noticeError } from './notice';
import type { Panel } from './panel-dock';
import { onAndroid } from './android';
import { saveOut } from './save-file';
import { toast } from './toast';
import { commands } from './commands';
import { registerPanel, showWorkspace } from './workspaces';

const KEY = 'formlingo.conversation';

interface TurnRow { id: number; side: 'a' | 'b'; at: number; from: string; to: string; heard: string; said: string }

const turns: TurnRow[] = [];
const listeners = new Set<() => void>();
let nextId = 1;

function addTurn(t: Omit<TurnRow, 'id'>): void {
  turns.push({ ...t, id: nextId++ });
  for (const fn of listeners) fn();
}

function transcriptText(): string {
  return turns.map((t) => {
    const time = new Date(t.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `[${time}] ${t.side === 'a' ? 'A' : 'B'} (${languageName(t.from)}): ${t.heard}\n         (${languageName(t.to)}): ${t.said}`;
  }).join('\n\n');
}

interface Saved { a: string; b: string; aloud: boolean }

function readSaved(): Saved {
  try {
    const v = JSON.parse(stored(KEY) || '{}') as Partial<Saved>;
    return { a: v.a || setting('native'), b: v.b || setting('target'), aloud: v.aloud !== false };
  } catch {
    return { a: setting('native'), b: setting('target'), aloud: true };
  }
}

function makeConversation(): Panel {
  const node = el(`<div class="fl-cv" data-automation-id="conversation">
    <div class="fl-cv-bar"><label class="fl-cv-aloud"><input type="checkbox" class="fx-check"><span>Speak translations aloud</span></label></div>
    <div class="fl-cv-halves"></div>
  </div>`);
  const halves = q(node, '.fl-cv-halves');
  const aloud = q<HTMLInputElement>(node, '.fl-cv-aloud input');
  let saved = readSaved();
  aloud.checked = saved.aloud;
  aloud.addEventListener('change', () => { saved = { ...saved, aloud: aloud.checked }; store(KEY, JSON.stringify(saved)); });
  const recorder = new Recorder();
  let active: 'a' | 'b' | null = null;
  const parts: Record<'a' | 'b', { root: HTMLElement; select: HTMLSelectElement; mic: HTMLButtonElement; status: HTMLElement; heard: HTMLElement; incoming: HTMLElement }> = {} as never;

  for (const side of ['a', 'b'] as const) {
    const root = el(`<section class="fl-cv-half" data-side="${side}">
      <header class="fl-cv-head"><span class="fl-cv-who">${side === 'a' ? 'Person A' : 'Person B'}</span><select class="fx-select fl-cv-lang" aria-label="Language of ${side === 'a' ? 'person A' : 'person B'}"></select></header>
      <div class="fl-cv-incoming" aria-live="polite" data-empty="What the other person says appears here, in your language."></div>
      <p class="fl-cv-heard"></p>
      <footer class="fl-cv-foot"><button class="fl-cv-mic" type="button" aria-pressed="false" aria-label="Speak">${icon('speak', 28)}<span class="fl-cv-ring"></span></button><span class="fl-cv-status"></span></footer>
    </section>`);
    halves.appendChild(root);
    parts[side] = {
      root,
      select: q<HTMLSelectElement>(root, '.fl-cv-lang'),
      mic: q<HTMLButtonElement>(root, '.fl-cv-mic'),
      status: q(root, '.fl-cv-status'),
      heard: q(root, '.fl-cv-heard'),
      incoming: q(root, '.fl-cv-incoming'),
    };
    parts[side].select.addEventListener('change', () => { saved = { ...saved, [side]: parts[side].select.value }; store(KEY, JSON.stringify(saved)); });
  }

  const other = (s: 'a' | 'b'): 'a' | 'b' => (s === 'a' ? 'b' : 'a');
  const busy = (on: boolean): void => {
    for (const s of ['a', 'b'] as const) setDisabled(parts[s].mic, on && active !== s);
  };
  recorder.onLevel = (lv) => { if (active) setStyleVar(parts[active].mic, '--fl-level', lv.toFixed(2)); };

  const finish = async (side: 'a' | 'b'): Promise<void> => {
    const p = parts[side];
    setAttr(p.mic, 'aria-pressed', 'false');
    const blob = await recorder.stop();
    active = null;
    if (!blob) { busy(false); return; }
    setText(p.status, 'Listening...');
    setDisabled(p.mic, true);
    const from = p.select.value, to = parts[other(side)].select.value;
    try {
      const turn = await speech.turn(blob, from, to);
      if (!turn.translation) { setText(p.status, turn.said ?? 'Nothing was heard.'); return; }
      setText(p.heard, turn.heard.text);
      setText(parts[other(side)].incoming, turn.translation.text);
      setText(p.status, `${(turn.heard.ms / 1000).toFixed(1)} s to hear, ${(turn.translation.ms / 1000).toFixed(1)} s to translate`);
      addTurn({ side, at: Date.now(), from, to, heard: turn.heard.text, said: turn.translation.text });
      if (aloud.checked && !speak(turn.translation.text, to)) setText(parts[other(side)].status, `No ${languageName(to)} voice on this computer; read it instead.`);
    } catch (err) {
      setText(p.status, err instanceof Error ? err.message : String(err));
    } finally {
      busy(false);
      setDisabled(p.mic, false);
    }
  };

  for (const side of ['a', 'b'] as const) {
    const p = parts[side];
    p.mic.addEventListener('click', () => {
      if (active === side) { void finish(side); return; }
      if (active) return;
      stopSpeaking();
      void recorder.start().then(() => {
        active = side;
        setAttr(p.mic, 'aria-pressed', 'true');
        setText(p.status, 'Speak now, then press again.');
        busy(true);
      }, (err) => setText(p.status, err instanceof Error ? err.message : String(err)));
    });
  }
  recorder.onLimit = () => { if (active) void finish(active); };

  void loadLanguages().then((list) => {
    for (const s of ['a', 'b'] as const) {
      for (const l of list) parts[s].select.appendChild(new Option(l.native && l.native !== l.name ? `${l.name} · ${l.native}` : l.name, l.code));
      parts[s].select.value = saved[s];
    }
  }, noticeError);

  return { id: 'conversation', title: 'Conversation', el: node };
}

function makeTranscript(): Panel {
  const node = el(`<div class="fl-list fl-ts" data-automation-id="transcript">
    <div class="fl-list-bar"><span class="fl-ts-count"></span><button class="cv-btn cv-btn-ghost fl-ts-copy" type="button">Copy</button><button class="cv-btn cv-btn-ghost fl-ts-save" type="button">Save</button><button class="cv-btn cv-btn-ghost fl-ts-lesson" type="button" title="Make a lesson from what was said in the language you are learning">Make a Lesson</button></div>
    <div class="fl-list-rows fl-ts-rows" role="list"></div>
    <p class="fl-list-empty">Both sides of the conversation appear here as you talk. They are kept until FormLingo closes; Save writes them to a text file.</p>
  </div>`);
  const rows = q(node, '.fl-ts-rows');
  const empty = q(node, '.fl-list-empty');
  const paint = (): void => {
    patchList(rows, turns, {
      key: (t) => String(t.id),
      create: (t) => el(`<div class="fl-turn" role="listitem" data-side="${t.side}"><span class="fl-turn-head"></span><p class="fl-turn-heard"></p><p class="fl-turn-said"></p></div>`),
      update: (n, t) => {
        setText(q(n, '.fl-turn-head'), `${t.side === 'a' ? 'Person A' : 'Person B'} · ${languageName(t.from)} · ${new Date(t.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
        setText(q(n, '.fl-turn-heard'), t.heard);
        setText(q(n, '.fl-turn-said'), t.said);
      },
    });
    setText(q(node, '.fl-ts-count'), turns.length ? `${turns.length} turn${turns.length === 1 ? '' : 's'}` : '');
    empty.hidden = turns.length > 0;
    rows.lastElementChild?.scrollIntoView({ block: 'nearest' });
  };
  listeners.add(paint);
  q(node, '.fl-ts-copy').addEventListener('click', () => {
    if (!turns.length) return;
    void navigator.clipboard.writeText(transcriptText()).then(() => toast('Copied the transcript.'), () => toast('The clipboard is not available here.', 'error'));
  });
  q(node, '.fl-ts-lesson').addEventListener('click', () => {
    const target = setting('target');
    const lines = turns.map((t) => (t.from === target ? t.heard : t.to === target ? t.said : '')).filter(Boolean);
    if (!lines.length) { toast(`Nothing was said in ${languageName(target)} yet.`, 'error'); return; }
    makeLessonFrom(lines.join('\n'), `Conversation, ${new Date().toLocaleDateString([], { day: 'numeric', month: 'short' })}`);
  });
  q(node, '.fl-ts-save').addEventListener('click', () => {
    if (!turns.length) return;
    if (onAndroid()) { void saveOut('conversation.txt', (path) => api.run('conversation.save', { path, text: transcriptText() })); return; }
    void pickFiles({ title: 'Save Transcript', mode: 'save', extensions: ['txt'], defaultName: 'conversation.txt' }).then((p) => {
      if (!p?.[0]) return;
      const path = p[0].toLowerCase().endsWith('.txt') ? p[0] : `${p[0]}.txt`;
      void api.run('conversation.save', { path, text: transcriptText() }).then((r) => toast((r as { result: { said: string } }).result.said), noticeError);
    });
  });
  paint();
  return { id: 'transcript', title: 'Transcript', el: node };
}

registerPanel('conversation', 'Conversation', makeConversation);
registerPanel('transcript', 'Transcript', makeTranscript);

const press = (side: 'a' | 'b') => (): void => {
  showWorkspace('Conversation');
  requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`.fl-cv-half[data-side="${side}"] .fl-cv-mic`)?.click());
};

commands.add(
  { id: 'conversation.speakA', title: 'Person A Speaks', summary: 'Start or stop the microphone for person A in Conversation.', icon: 'speak', group: 'Translate', keys: 'Mod+Shift+1', run: press('a') },
  { id: 'conversation.speakB', title: 'Person B Speaks', summary: 'Start or stop the microphone for person B in Conversation.', icon: 'speak', group: 'Translate', keys: 'Mod+Shift+2', run: press('b') },
  { id: 'conversation.stopVoice', title: 'Stop Speaking', summary: 'Stop the voice reading a translation aloud.', icon: 'stop', group: 'Translate', keys: 'Mod+.', run: () => stopSpeaking() },
);
