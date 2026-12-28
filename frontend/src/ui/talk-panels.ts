import { live } from '../io/live';
import { learnChanged } from '../io/learn';
import { languageName, loadLanguages, translator } from '../io/translate';
import { tutor, type Reply, type Scene, type Started } from '../io/tutor';
import { Recorder, speak, speech } from '../io/voice';
import { commands } from './commands';
import { el, patchList, q, setAttr, setDisabled, setHidden, setStyleVar, setText } from './dom';
import { icon } from './icons';
import { setting } from './language-prefs';
import { noticeError } from './notice';
import type { Panel } from './panel-dock';
import { registerPanel, showWorkspace } from './workspaces';

let talkApi: { begin(s: Started, lang: string): void; busy(text: string): void; fail(text: string): void } | null = null;
let language = '';

function bubble(who: 'tutor' | 'me'): HTMLElement {
  return el(`<div class="fl-msg" data-who="${who}">
    <p class="fl-msg-text"></p>
    <p class="fl-msg-meaning" hidden></p>
    <p class="fl-msg-fix" hidden></p>
    <div class="fl-msg-tools"></div>
  </div>`);
}

function makeTalk(): Panel {
  const node = el(`<div class="fl-talk" data-automation-id="talk">
    <header class="fl-talk-head"><span class="fl-talk-scene"></span><span class="fl-talk-by"></span></header>
    <div class="fl-talk-log" aria-live="polite"><div class="fl-talk-empty">${icon('talk', 28)}<p>Choose a scene from Scenes, or Just chat. The tutor runs on this computer, answers in your new language, and corrects you gently.</p></div></div>
    <footer class="fl-talk-foot">
      <button class="fl-talk-mic" type="button" aria-pressed="false" aria-label="Speak">${icon('speak', 18)}<span class="fl-tr-meter"></span></button>
      <input class="fl-talk-input" type="text" spellcheck="false" autocomplete="off" placeholder="Choose a scene to start talking" aria-label="Your message to the tutor" disabled>
      <button class="cv-btn cv-btn-primary fl-talk-send" type="button" disabled>Send</button>
    </footer>
    <p class="fl-talk-status"></p>
  </div>`);
  const log = q(node, '.fl-talk-log');
  const input = q<HTMLInputElement>(node, '.fl-talk-input');
  const send = q<HTMLButtonElement>(node, '.fl-talk-send');
  const mic = q<HTMLButtonElement>(node, '.fl-talk-mic');
  const status = q(node, '.fl-talk-status');
  let chat = '';
  let pending: HTMLElement | null = null;
  let streamed = '';

  const say = (text: string): void => setText(status, text);
  const quiet = (): void => {
    if (!recorder.release()) return;
    setAttr(mic, 'aria-pressed', 'false');
    say('The recording was stopped.');
  };
  const lock = (on: boolean): void => { if (on) quiet(); setDisabled(input, on || !chat); setDisabled(send, on || !chat); setDisabled(mic, on || !chat); };

  const toolsFor = (b: HTMLElement, text: string, meaning: string): void => {
    const tools = q(b, '.fl-msg-tools');
    const listen = el<HTMLButtonElement>(`<button class="cv-icon-btn" type="button" title="Listen">${icon('listen', 14)}</button>`);
    listen.addEventListener('click', () => { if (!speak(text, language)) say(`This computer has no ${languageName(language)} voice.`); });
    const mean = el<HTMLButtonElement>('<button class="cv-btn cv-btn-ghost fl-msg-btn" type="button">Meaning</button>');
    mean.addEventListener('click', () => setHidden(q(b, '.fl-msg-meaning'), !q(b, '.fl-msg-meaning').hidden));
    const explain = el<HTMLButtonElement>('<button class="cv-btn cv-btn-ghost fl-msg-btn" type="button">Explain</button>');
    explain.addEventListener('click', () => {
      setDisabled(explain, true);
      say('Asking the tutor to explain...');
      void tutor.explain(text, language).then((r) => {
        const m = q(b, '.fl-msg-meaning');
        setText(m, r.explanation);
        setHidden(m, false);
        say(`${r.by} · ${(r.ms / 1000).toFixed(1)} s`);
      }, (err) => say(err instanceof Error ? err.message : String(err))).finally(() => setDisabled(explain, false));
    });
    const keep = el<HTMLButtonElement>('<button class="cv-btn cv-btn-ghost fl-msg-btn" type="button">Save</button>');
    keep.addEventListener('click', () => {
      const m = q(b, '.fl-msg-meaning').textContent ?? '';
      if (!m) { say('Open Meaning first, so the phrase is saved with what it means.'); return; }
      void translator.savePhrase(text, m, language, setting('native')).then((r) => say(r.existing ? 'Already in your phrasebook.' : 'Saved to your phrasebook.'), (err) => say(err instanceof Error ? err.message : String(err)));
    });
    tools.append(listen, mean, explain, keep);
    if (meaning) setText(q(b, '.fl-msg-meaning'), meaning);
  };

  const finishTutor = (r: Reply): void => {
    const b = pending ?? log.appendChild(bubble('tutor'));
    pending = null;
    setText(q(b, '.fl-msg-text'), r.reply);
    toolsFor(b, r.reply, r.meaning);
    b.scrollIntoView({ block: 'nearest' });
    say(`${r.by} · ${(r.ms / 1000).toFixed(1)} s`);
    speak(r.reply, language);
  };

  const ask = async (text: string): Promise<void> => {
    if (!chat || !text.trim()) return;
    log.querySelector('.fl-talk-empty')?.remove();
    const mine = log.appendChild(bubble('me'));
    setText(q(mine, '.fl-msg-text'), text.trim());
    pending = log.appendChild(bubble('tutor'));
    streamed = '';
    setText(q(pending, '.fl-msg-text'), '...');
    pending.scrollIntoView({ block: 'nearest' });
    input.value = '';
    lock(true);
    say('The tutor is thinking...');
    try {
      const r = await tutor.say(chat, text.trim());
      if (r.correction) {
        const fix = q(mine, '.fl-msg-fix');
        setText(fix, `Better: ${r.correction}${r.explain ? `. ${r.explain}` : ''}`);
        setHidden(fix, false);
        learnChanged();
      }
      finishTutor(r);
    } catch (err) {
      pending?.remove();
      pending = null;
      say(err instanceof Error ? err.message : String(err));
    } finally {
      lock(false);
      input.focus();
    }
  };

  live.on('tutor', (m) => {
    const msg = m as { chat?: string; delta?: string };
    if (!pending || !msg.delta || msg.chat === 'explain') return;
    streamed += msg.delta;
    const shown = (/REPLY:\s*([^\n]*)/i.exec(streamed)?.[1] ?? '').trim();
    if (shown) setText(q(pending, '.fl-msg-text'), shown);
  });

  send.addEventListener('click', () => void ask(input.value));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); void ask(input.value); } });
  const recorder = new Recorder();
  recorder.onLevel = (lv) => setStyleVar(mic, '--fl-level', lv.toFixed(2));
  recorder.onLimit = () => mic.click();
  mic.addEventListener('click', () => {
    if (recorder.recording) {
      setAttr(mic, 'aria-pressed', 'false');
      void recorder.stop().then(async (blob) => {
        if (!blob) return;
        say('Listening...');
        try {
          const h = await speech.transcribe(blob, language);
          if (h.text) void ask(h.text); else say('Nothing was heard; try again.');
        } catch (err) {
          say(err instanceof Error ? err.message : String(err));
        }
      });
      return;
    }
    void recorder.start().then(() => { if (!recorder.recording) return; setAttr(mic, 'aria-pressed', 'true'); say('Speak now, then press the microphone again.'); }, (err) => say(err instanceof Error ? err.message : String(err)));
  });

  talkApi = {
    begin(s, lang) {
      language = lang;
      chat = s.chat;
      log.replaceChildren();
      setText(q(node, '.fl-talk-scene'), `${s.scene.title} · ${languageName(lang)}${s.words?.length ? ` · practising ${s.words.length} due words` : ''}`);
      setText(q(node, '.fl-talk-by'), s.by);
      input.placeholder = `Write in ${languageName(lang)}, or press the microphone`;
      pending = log.appendChild(bubble('tutor'));
      finishTutor(s);
      lock(false);
      input.focus();
    },
    busy(text) { lock(true); say(text); },
    fail(text) { lock(false); say(text); },
  };
  return { id: 'talk', title: 'Talk', el: node, hidden: quiet };
}

function makeScenes(): Panel {
  const node = el(`<div class="fl-scenes" data-automation-id="scenes">
    <label class="fl-scenes-lang"><span>Practise</span><select class="fx-select"></select></label>
    <div class="fl-scenes-list" role="list"></div>
    <div class="fl-scenes-custom"><textarea class="cv-input" rows="3" maxlength="300" placeholder="Or describe a scene: buying train tickets, a job interview..."></textarea><button class="cv-btn" type="button">Play This Scene</button></div>
    <button class="cv-btn fl-scenes-due" type="button">Practise Due Words</button>
    <p class="fl-scenes-note"></p>
  </div>`);
  const lang = q<HTMLSelectElement>(node, '.fl-scenes-lang select');
  const list = q(node, '.fl-scenes-list');
  const note = q(node, '.fl-scenes-note');
  const begin = async (fn: () => Promise<Started>): Promise<void> => {
    showWorkspace('Talk');
    talkApi?.busy('Starting the scene. The first reply takes a few seconds while the tutor loads.');
    try {
      const s = await fn();
      talkApi?.begin(s, lang.value);
    } catch (err) {
      talkApi?.fail(err instanceof Error ? err.message : String(err));
    }
  };
  const paint = (scenes: Scene[]): void => {
    patchList(list, scenes, {
      key: (s) => s.id,
      create: (s) => {
        const b = el<HTMLButtonElement>('<button class="fl-scene" type="button" role="listitem"><strong></strong><span></span></button>');
        b.addEventListener('click', () => void begin(() => tutor.start(lang.value, s.id)));
        return b;
      },
      update: (b, s) => { setText(q(b, 'strong'), s.title); setText(q(b, 'span'), s.about || s.setting); },
    });
  };
  q(node, '.fl-scenes-custom button').addEventListener('click', () => {
    const text = q<HTMLTextAreaElement>(node, '.fl-scenes-custom textarea').value;
    if (text.trim()) void begin(() => tutor.start(lang.value, 'custom', text));
  });
  q(node, '.fl-scenes-due').addEventListener('click', () => void begin(() => tutor.practice(lang.value)));
  const load = (): void => {
    void tutor.scenes().then((r) => {
      paint(r.scenes);
      const t = r.tutor;
      const p = t.provider;
      const viaProvider = r.choice.startsWith('provider') || (r.choice === 'auto' && !t.local.ready && !t.ollama.ready && p.ready);
      if (viaProvider) setText(note, p.ready ? `The tutor runs with ${p.name} (${p.model}).` : p.note);
      else setText(note, t.local.ready ? 'The tutor runs on this computer.' : t.ollama.ready ? `The tutor runs in Ollama (${t.ollama.models[0] ?? ''}).` : `${t.local.note} Or start Ollama, or choose a provider in Preferences, Providers.`);
      node.classList.add('is-ready');
    }, noticeError);
  };
  void loadLanguages().then((l) => {
    for (const x of l) lang.appendChild(new Option(x.name, x.code));
    lang.value = setting('target');
  }, noticeError);
  return { id: 'scenes', title: 'Scenes', el: node, shown: load };
}

registerPanel('talk', 'Talk', makeTalk);
registerPanel('scenes', 'Scenes', makeScenes);

commands.add({ id: 'talk.chat', title: 'Chat With the Tutor', summary: 'Open Talk and start an easy chat in the language you translate into.', icon: 'talk', group: 'Learn', keys: 'Mod+Shift+T', run: () => {
  showWorkspace('Talk');
  talkApi?.busy('Starting a chat...');
  void tutor.start(setting('target'), 'free').then((s) => talkApi?.begin(s, setting('target')), (err) => talkApi?.fail(err instanceof Error ? err.message : String(err)));
} });
