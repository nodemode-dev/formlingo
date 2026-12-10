import { learn, learnChanged, type Checked, type Exercise, type Finished, type Session } from '../io/learn';
import { languageName, loadLanguages } from '../io/translate';
import { pronounce, tutor } from '../io/tutor';
import { canSpeak, Recorder, speak } from '../io/voice';
import { el, q, setAttr, setDisabled, setHidden, setStyleVar, setText } from './dom';
import { icon } from './icons';
import type { Panel } from './panel-dock';

const TITLES: Record<Exercise['kind'], string> = {
  choose: 'What does this mean?',
  choose_back: 'How do you say this?',
  type: 'Write this in',
  build: 'Build the sentence',
  match: 'Match the pairs',
  listen: 'Type what you hear',
  speak: 'Say this sentence',
};

export interface PlayerOptions {
  id: string;
  title: string;
  idle: string;
  idleAction?: { label: string; run(): void };
}

export function makePlayer(o: PlayerOptions): Panel & { play(s: Session, label: string): void } {
  const node = el(`<div class="fl-play" data-automation-id="${o.id}">
    <header class="fl-play-head"><span class="fl-play-label"></span><div class="fl-play-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span></span></div><span class="fl-play-xp"></span></header>
    <div class="fl-play-stage"></div>
    <footer class="fl-play-foot" data-tone="idle"><div class="fl-play-verdict"><strong class="fl-play-title"></strong><span class="fl-play-note"></span></div><button class="cv-btn cv-btn-ghost fl-play-why" type="button" hidden>Why?</button><button class="cv-btn cv-btn-ghost fl-play-skip" type="button">Skip</button><button class="cv-btn cv-btn-primary fl-play-go" type="button">Check</button></footer>
  </div>`);
  const stage = q(node, '.fl-play-stage');
  const bar = q(node, '.fl-play-bar');
  const foot = q(node, '.fl-play-foot');
  const go = q<HTMLButtonElement>(node, '.fl-play-go');
  const skip = q<HTMLButtonElement>(node, '.fl-play-skip');
  const why = q<HTMLButtonElement>(node, '.fl-play-why');
  let session: Session | null = null;
  let index = 0;
  let checked: Checked | null = null;
  let right = 0;
  let combo = 0;
  let started = 0;
  let current: (() => string) | null = null;
  let ready: (() => boolean) = () => false;
  const recorder = new Recorder();

  const setFoot = (tone: 'idle' | 'right' | 'almost' | 'wrong' | 'done', title: string, note: string, label: string): void => {
    setAttr(foot, 'data-tone', tone);
    setText(q(foot, '.fl-play-title'), title);
    setText(q(foot, '.fl-play-note'), note);
    setText(go, label);
  };
  const refreshGo = (): void => { if (!checked) setDisabled(go, !ready()); };

  const idle = (): void => {
    session = null;
    setText(q(node, '.fl-play-label'), '');
    setText(q(node, '.fl-play-xp'), '');
    setStyleVar(bar, '--fl-progress', '0%');
    const box = el(`<div class="fl-play-idle"><span class="fl-play-idle-icon">${icon('learn', 28)}</span><p></p></div>`);
    setText(q(box, 'p'), o.idle);
    if (o.idleAction) {
      const b = el<HTMLButtonElement>('<button class="fl-cta" type="button"></button>');
      setText(b, o.idleAction.label);
      b.addEventListener('click', () => o.idleAction?.run());
      box.appendChild(b);
    }
    stage.replaceChildren(box);
    setHidden(foot, true);
  };

  const choiceButtons = (ex: Exercise, lang: string): HTMLElement => {
    const grid = el('<div class="fl-ex-choices" role="listbox"></div>');
    let picked = '';
    (ex.choices ?? []).forEach((c, i) => {
      const b = el<HTMLButtonElement>(`<button class="fl-ex-choice" type="button" role="option"><span class="fl-ex-key">${i + 1}</span><span class="fl-ex-text"></span></button>`);
      setText(q(b, '.fl-ex-text'), c);
      b.addEventListener('click', () => {
        if (checked) return;
        picked = c;
        for (const x of Array.from(grid.children)) setAttr(x, 'aria-selected', String(x === b));
        if (ex.kind === 'choose_back') speak(c, lang);
        refreshGo();
      });
      grid.appendChild(b);
    });
    current = () => picked;
    ready = () => !!picked;
    return grid;
  };

  const render = (ex: Exercise): void => {
    checked = null;
    started = performance.now();
    const lang = session?.language ?? '';
    const box = el('<div class="fl-ex"><p class="fl-ex-ask"></p><div class="fl-ex-prompt"><span class="fl-ex-big"></span><span class="fl-ex-reading"></span></div><div class="fl-ex-body"></div></div>');
    setText(q(box, '.fl-ex-ask'), ex.kind === 'type' ? `${TITLES.type} ${languageName(lang)}` : TITLES[ex.kind]);
    setText(q(box, '.fl-ex-big'), ex.kind === 'listen' ? '' : ex.prompt ?? '');
    setText(q(box, '.fl-ex-reading'), ex.reading ?? '');
    if (ex.new) box.classList.add('is-new');
    const body = q(box, '.fl-ex-body');
    current = null;
    ready = () => false;
    if (ex.kind === 'choose' || ex.kind === 'choose_back') {
      body.appendChild(choiceButtons(ex, lang));
      if (ex.kind === 'choose') speak(ex.prompt ?? '', lang);
    } else if (ex.kind === 'type' || ex.kind === 'listen') {
      if (ex.kind === 'listen') {
        const voice = canSpeak(lang);
        const play = el<HTMLButtonElement>(`<button class="fl-ex-listen" type="button" aria-label="Listen again">${icon('listen', 28)}</button>`);
        play.addEventListener('click', () => speak(ex.say ?? '', lang));
        q(box, '.fl-ex-prompt').replaceChildren(voice ? play : el('<span class="fl-ex-big"></span>'));
        if (!voice) {
          setText(q(box, '.fl-ex-ask'), `This computer has no ${languageName(lang)} voice, so write this in ${languageName(lang)}:`);
          setText(q(box, '.fl-ex-prompt .fl-ex-big'), ex.meaning ?? '');
        } else window.setTimeout(() => speak(ex.say ?? '', lang), 250);
      }
      const input = el<HTMLInputElement>('<input class="fl-ex-input" type="text" spellcheck="false" autocomplete="off">');
      setAttr(input, 'lang', lang);
      input.placeholder = `Type in ${languageName(lang)}`;
      input.addEventListener('input', refreshGo);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go.click(); } });
      body.appendChild(input);
      current = () => input.value;
      ready = () => !!input.value.trim();
      requestAnimationFrame(() => input.focus());
    } else if (ex.kind === 'build') {
      const line = el('<div class="fl-ex-line" aria-label="Your sentence"></div>');
      const bank = el('<div class="fl-ex-bank"></div>');
      (ex.tiles ?? []).forEach((t) => {
        const tile = el<HTMLButtonElement>('<button class="fl-ex-tile" type="button"></button>');
        setText(tile, t);
        tile.addEventListener('click', () => {
          if (checked) return;
          (tile.parentElement === bank ? line : bank).appendChild(tile);
          refreshGo();
        });
        bank.appendChild(tile);
      });
      body.append(line, bank);
      current = () => Array.from(line.children).map((c) => c.textContent ?? '').join(' ');
      ready = () => line.childElementCount > 0;
    } else if (ex.kind === 'match') {
      const cols = el('<div class="fl-ex-match"><div class="fl-ex-col" data-col="l"></div><div class="fl-ex-col" data-col="r"></div></div>');
      const made = new Map<string, string>();
      let left = '';
      const L = q(cols, '[data-col="l"]'), R = q(cols, '[data-col="r"]');
      const mk = (text: string, side: 'l' | 'r'): HTMLButtonElement => {
        const b = el<HTMLButtonElement>('<button class="fl-ex-pair" type="button"></button>');
        setText(b, text);
        b.dataset.v = text;
        b.addEventListener('click', () => {
          if (checked || b.classList.contains('is-made')) return;
          if (side === 'l') {
            left = text;
            for (const x of Array.from(L.children)) setAttr(x, 'aria-pressed', String(x === b));
            speak(text, lang);
            return;
          }
          if (!left) return;
          made.set(left, text);
          const lb = Array.from(L.children).find((x) => (x as HTMLElement).dataset.v === left) as HTMLElement;
          lb.classList.add('is-made'); b.classList.add('is-made');
          setAttr(lb, 'aria-pressed', 'false');
          left = '';
          refreshGo();
        });
        return b;
      };
      for (const p of ex.pairs ?? []) L.appendChild(mk(p.left, 'l'));
      for (const r of ex.rights ?? []) R.appendChild(mk(r, 'r'));
      body.appendChild(cols);
      current = () => Array.from(made, ([a, b]) => `${a}=${b}`).join('\n');
      ready = () => made.size === (ex.pairs ?? []).length;
    } else if (ex.kind === 'speak') {
      const mic = el<HTMLButtonElement>(`<button class="fl-cv-mic fl-ex-mic" type="button" aria-pressed="false" aria-label="Speak">${icon('speak', 28)}<span class="fl-cv-ring"></span></button>`);
      const heard = el('<p class="fl-ex-heard"></p>');
      let said = '';
      setText(q(box, '.fl-ex-reading'), ex.meaning ?? '');
      recorder.onLevel = (lv) => setStyleVar(mic, '--fl-level', lv.toFixed(2));
      mic.addEventListener('click', () => {
        if (checked) return;
        if (recorder.recording) {
          setAttr(mic, 'aria-pressed', 'false');
          setText(heard, 'Listening...');
          void recorder.stop().then(async (blob) => {
            if (!blob) return;
            try {
              const r = await pronounce(blob, ex.prompt ?? '', lang);
              said = r.heard;
              if (!said) { setText(heard, 'Nothing was heard; try again.'); }
              else {
                heard.replaceChildren(...r.words.map((w) => {
                  const s = el(`<span class="fl-say-word" data-status="${w.status}"></span>`);
                  setText(s, w.word);
                  s.title = w.status === 'clear' ? 'Clear' : w.status === 'missed' ? 'Not heard' : w.status === 'different' ? `Heard "${w.heard}"` : 'Not quite clear';
                  return s;
                }), el(`<span class="fl-say-tip"></span>`));
                setText(q(heard, '.fl-say-tip'), r.said);
              }
            } catch (err) {
              setText(heard, err instanceof Error ? err.message : String(err));
            }
            refreshGo();
          });
          return;
        }
        void recorder.start().then(() => { setAttr(mic, 'aria-pressed', 'true'); setText(heard, 'Speak now, then press again.'); }, (err) => setText(heard, err instanceof Error ? err.message : String(err)));
      });
      const hear = el<HTMLButtonElement>(`<button class="cv-btn cv-btn-ghost" type="button">${icon('listen', 14)}<span>Hear it first</span></button>`);
      hear.addEventListener('click', () => speak(ex.prompt ?? '', lang));
      body.append(el('<div class="fl-ex-speak"></div>'));
      q(body, '.fl-ex-speak').append(mic, hear);
      body.appendChild(heard);
      current = () => said;
      ready = () => !!said;
    }
    stage.replaceChildren(box);
    setHidden(foot, false);
    setFoot('idle', '', '', 'Check');
    setDisabled(go, true);
    setDisabled(skip, false);
    setHidden(skip, ex.kind !== 'speak' && ex.kind !== 'listen');
    setHidden(why, true);
    setStyleVar(bar, '--fl-progress', `${Math.round((index / (session?.exercises.length || 1)) * 100)}%`);
  };

  const finish = async (): Promise<void> => {
    if (!session) return;
    setDisabled(go, true);
    let f: Finished;
    try {
      f = await learn.finish(session.session);
    } catch (err) {
      setFoot('wrong', 'Not saved', err instanceof Error ? err.message : String(err), 'Close');
      setDisabled(go, false);
      return;
    }
    setStyleVar(bar, '--fl-progress', '100%');
    const box = el(`<div class="fl-play-done"><span class="fl-play-done-icon">${icon('streak', 32)}</span><h2></h2><p class="fl-play-done-score"></p><div class="fl-play-done-stats"><span class="fl-stat-pill" data-k="xp"></span><span class="fl-stat-pill" data-k="goal"></span><span class="fl-stat-pill" data-k="streak"></span></div><ul class="fl-play-events"></ul></div>`);
    setText(q(box, 'h2'), f.perfect ? 'Perfect!' : f.right / f.total >= 0.8 ? 'Well done!' : 'Lesson complete');
    setText(q(box, '.fl-play-done-score'), `${f.right} of ${f.total} right${f.combo >= 5 ? ` · best run ${f.combo} in a row, +${Math.floor(f.combo / 5) * 2} bonus XP` : ''}`);
    setText(q(box, '[data-k="xp"]'), `+${f.xp} XP`);
    setText(q(box, '[data-k="goal"]'), `${f.today} / ${f.goal} XP today`);
    setText(q(box, '[data-k="streak"]'), `${f.streak} day streak`);
    for (const e of f.events) { const li = el('<li></li>'); setText(li, e); q(box, '.fl-play-events').appendChild(li); }
    stage.replaceChildren(box);
    setText(q(node, '.fl-play-xp'), `+${f.xp} XP`);
    setFoot('done', '', '', 'Continue');
    setHidden(skip, true);
    setHidden(why, true);
    setDisabled(go, false);
    session = null;
    learnChanged();
  };

  const check = async (skipped = false): Promise<void> => {
    if (!session || !current) return;
    const ex = session.exercises[index];
    const answer = skipped ? '' : current();
    setDisabled(go, true);
    try {
      checked = await learn.answer(session.session, index, answer, Math.round(performance.now() - started));
    } catch (err) {
      setFoot('wrong', 'Could not check', err instanceof Error ? err.message : String(err), 'Check');
      setDisabled(go, false);
      return;
    }
    if (checked.correct) right += 1;
    combo = checked.correct ? combo + 1 : 0;
    const tone = checked.correct ? (checked.almost ? 'almost' : 'right') : 'wrong';
    const cheer = combo >= 3 ? `${combo} in a row!` : ['Nice!', 'Correct!', 'Great!', 'Yes!'][index % 4];
    const title = skipped ? 'Skipped' : checked.correct ? (checked.almost ? 'Almost!' : cheer) : 'Not quite';
    const note = checked.correct ? checked.note : `${checked.note ? checked.note + ' ' : ''}Answer: ${checked.expected}`;
    setFoot(tone, title, note, 'Continue');
    setHidden(why, checked.correct || !checked.expected);
    setDisabled(why, false);
    setText(q(node, '.fl-play-xp'), `${right} right`);
    stage.querySelector('.fl-ex')?.classList.add(`is-${tone}`);
    if (!checked.correct || ex.kind === 'listen' || ex.kind === 'build') speak(checked.expected, session.language ?? '');
    setHidden(skip, true);
    setDisabled(go, false);
    go.focus();
  };

  go.addEventListener('click', () => {
    if (!session) { idle(); return; }
    if (!checked) { void check(); return; }
    index += 1;
    if (index >= session.exercises.length) void finish();
    else render(session.exercises[index]);
  });
  skip.addEventListener('click', () => void check(true));
  why.addEventListener('click', () => {
    if (!checked || !session) return;
    setDisabled(why, true);
    setText(q(foot, '.fl-play-note'), 'Asking the tutor...');
    const expected = checked.expected;
    void tutor.explain(expected, session.language ?? '').then(
      (r) => setText(q(foot, '.fl-play-note'), `Answer: ${expected}. ${r.explanation}`),
      (err) => setText(q(foot, '.fl-play-note'), `Answer: ${expected}. ${err instanceof Error ? err.message : String(err)}`),
    );
  });
  node.addEventListener('keydown', (e) => {
    if (!session || checked || !/^[1-4]$/.test(e.key) || (e.target as HTMLElement).tagName === 'INPUT') return;
    (stage.querySelectorAll<HTMLButtonElement>('.fl-ex-choice')[Number(e.key) - 1])?.click();
  });

  idle();
  return {
    id: o.id,
    title: o.title,
    el: node,
    play(s: Session, label: string) {
      session = s;
      index = 0;
      right = 0;
      combo = 0;
      setText(q(node, '.fl-play-label'), label);
      setText(q(node, '.fl-play-xp'), '');
      void loadLanguages().catch(() => undefined).then(() => { if (session === s) render(s.exercises[0]); });
    },
  };
}
