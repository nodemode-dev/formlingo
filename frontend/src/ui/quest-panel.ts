import { quests, type QuestItem, type QuestStatus } from '../io/quests';
import { languageName } from '../io/translate';
import { speak } from '../io/voice';
import { commands } from './commands';
import { confirmAction, promptName } from './dialogs';
import { el, q, setAttr, setHidden, setText } from './dom';
import { icon } from './icons';
import type { Panel } from './panel-dock';
import { toast } from './toast';
import { registerPanel, showPanel, showWorkspace } from './workspaces';

const ASK: Record<string, string> = {
  rate: 'Is this translation right?',
  choose: 'Which translation is better?',
  fix: 'Correct the translation. Leave it as it is if it is right.',
  write: 'Translate this sentence.',
};

function makeQuest(): Panel {
  const node = el(`<div class="fl-qp" data-automation-id="quests">
    <div class="fl-make-scroll"><div class="fl-qp-inner">
      <h2 class="fl-make-h">formai.quest</h2>
      <section class="fl-qp-off">
        <p class="fl-qp-consent"></p>
        <div class="fl-qp-join"><input class="cv-input fl-qp-name" type="text" maxlength="60" placeholder="A name to be credited with (optional)" aria-label="Name for credit"><button class="cv-btn cv-btn-primary fl-qp-go" type="button">Join Quests</button></div>
        <p class="fl-qp-note">FormLingo works fully without this. Nothing is sent until you join.</p>
      </section>
      <section class="fl-qp-on" hidden>
        <div class="fl-qp-head">
          <p class="fl-qp-stats"></p>
          <button class="cv-btn fl-qp-check" type="button">Check for Sentences</button>
          <button class="cv-btn fl-qp-send" type="button">Send Now</button>
          <button class="cv-btn cv-btn-ghost fl-qp-leave" type="button">Leave...</button>
        </div>
        <p class="fl-qp-status" data-tone="info"></p>
        <div class="fl-qp-card">
          <div class="fl-qp-idle">
            <p>Each round is up to eight sentences that real people asked to have translated, from ${'<span class="fl-qp-pair"></span>'}, at your level. Your answers go to formai.quest when the round ends.</p>
            <button class="cv-btn cv-btn-primary fl-qp-start" type="button">Start a Round</button>
          </div>
          <div class="fl-qp-play" hidden>
            <p class="fl-qp-who"></p>
            <div class="fl-qp-srcrow"><p class="fl-qp-src"></p><button class="cv-icon-btn fl-qp-say" type="button" title="Listen" aria-label="Listen">${icon('listen', 16)}</button></div>
            <p class="fl-qp-ask"></p>
            <div class="fl-qp-ex" data-kind="rate"><p class="fl-qp-draft"></p><div class="fl-qp-btns"><button class="cv-btn" type="button" data-rating="1">Wrong</button><button class="cv-btn" type="button" data-rating="2">Almost</button><button class="cv-btn cv-btn-primary" type="button" data-rating="3">Good as it is</button></div></div>
            <div class="fl-qp-ex" data-kind="choose" hidden><button class="fl-qp-opt" type="button" data-slot="0"></button><button class="fl-qp-opt" type="button" data-slot="1"></button></div>
            <div class="fl-qp-ex" data-kind="text" hidden><textarea class="cv-input fl-qp-text" rows="3" maxlength="600" aria-label="Translation"></textarea><div class="fl-qp-btns"><button class="cv-btn cv-btn-primary fl-qp-submit" type="button">Send Answer</button></div></div>
            <div class="fl-qp-foot"><span class="fl-qp-count"></span><button class="cv-btn cv-btn-ghost fl-qp-report" type="button">Report...</button><button class="cv-btn cv-btn-ghost fl-qp-skip" type="button">Skip</button></div>
          </div>
        </div>
      </section>
    </div></div>
  </div>`);
  const off = q(node, '.fl-qp-off');
  const on = q(node, '.fl-qp-on');
  const status = q(node, '.fl-qp-status');
  const idle = q(node, '.fl-qp-idle');
  const play = q(node, '.fl-qp-play');
  const text = q<HTMLTextAreaElement>(node, '.fl-qp-text');
  const exs = Array.from(node.querySelectorAll<HTMLElement>('.fl-qp-ex'));
  let st: QuestStatus | null = null;
  let items: QuestItem[] = [];
  let at = 0;
  let order: number[] = [0, 1];
  let answered = 0;

  const say = (msg: string, tone: 'info' | 'error' = 'info'): void => { setText(status, msg); setAttr(status, 'data-tone', tone); };
  const err = (e: unknown): void => say(e instanceof Error ? e.message : String(e), 'error');

  const paint = (s: QuestStatus): void => {
    st = s;
    setText(q(node, '.fl-qp-consent'), s.consent);
    setHidden(off, s.on);
    setHidden(on, !s.on);
    setText(q(node, '.fl-qp-stats'), `${s.points} points · ${s.sent} answers sent${s.waiting ? ` · ${s.waiting} waiting` : ''}${s.name ? ` · credited as ${s.name}` : ''}`);
    setText(q(node, '.fl-qp-pair'), `${languageName(s.pair.from)} into ${languageName(s.pair.to)}`);
    q<HTMLButtonElement>(node, '.fl-qp-send').disabled = !s.waiting;
    if (s.lastError && !status.textContent) say(s.lastError, 'error');
  };
  const load = (): Promise<void> => quests.status().then(paint, err);

  const show = (): void => {
    const it = items[at];
    setHidden(idle, true);
    setHidden(play, false);
    setText(q(node, '.fl-qp-who'), `${it.request.by ? `${it.request.by} asked` : 'Someone asked'} for this to be translated: ${it.request.title} · ${it.licence}`);
    setText(q(node, '.fl-qp-src'), it.text);
    setText(q(node, '.fl-qp-ask'), ASK[it.kind]);
    setText(q(node, '.fl-qp-count'), `${at + 1} of ${items.length}`);
    for (const ex of exs) setHidden(ex, ex.dataset.kind !== (it.kind === 'fix' || it.kind === 'write' ? 'text' : it.kind));
    setText(q(node, '.fl-qp-draft'), it.draft);
    order = Math.random() < 0.5 ? [0, 1] : [1, 0];
    const opts = [it.draft, it.alt];
    node.querySelectorAll<HTMLButtonElement>('.fl-qp-opt').forEach((b, slot) => setText(b, opts[order[slot]]));
    text.value = it.kind === 'fix' ? it.draft : '';
    if (it.kind === 'fix' || it.kind === 'write') requestAnimationFrame(() => text.focus());
  };

  const finish = (): void => {
    setHidden(play, true);
    setHidden(idle, false);
    items = [];
    if (!answered) { void load(); return; }
    say('Sending your answers...');
    void quests.send().then((r) => { say(r.said); answered = 0; void load(); }, (e) => { err(e); void load(); });
  };
  const next = (): void => {
    at += 1;
    if (at >= items.length) finish();
    else show();
  };
  const give = (value: { text?: string; choice?: number; rating?: number }): void => {
    const it = items[at];
    void quests.answer(it.item, it.kind, value).then(() => { answered += 1; next(); }, err);
  };

  q(node, '.fl-qp-go').addEventListener('click', () => {
    void quests.join(q<HTMLInputElement>(node, '.fl-qp-name').value).then(async (s) => {
      paint({ ...(st as QuestStatus), ...s });
      say('Joined. Checking for sentences...');
      try { say((await quests.refresh()).said); } catch (e) { err(e); }
      void load();
    }, err);
  });
  q(node, '.fl-qp-check').addEventListener('click', () => {
    say('Checking for sentences...');
    void quests.refresh().then((r) => { say(r.said); void load(); }, err);
  });
  q(node, '.fl-qp-send').addEventListener('click', () => {
    say('Sending your answers...');
    void quests.send().then((r) => { say(r.said); void load(); }, (e) => { err(e); void load(); });
  });
  q(node, '.fl-qp-leave').addEventListener('click', () => {
    void confirmAction('Leave Quests', 'Stop downloading sentences and sending answers? Your key and points stay on this computer, so you can come back. Answers not yet sent stay too.', 'Leave').then((ok) => {
      if (ok) void quests.leave(false).then((s) => { say(''); paint({ ...(st as QuestStatus), ...s }); }, err);
    });
  });
  q(node, '.fl-qp-start').addEventListener('click', () => {
    say('');
    void quests.start().then((r) => {
      if (!r.items.length) { say(r.said || 'Nothing is waiting. Check for sentences, or come back later.'); return; }
      items = r.items;
      at = 0;
      show();
    }, err);
  });
  node.querySelectorAll<HTMLButtonElement>('[data-rating]').forEach((b) => b.addEventListener('click', () => give({ rating: Number(b.dataset.rating) })));
  node.querySelectorAll<HTMLButtonElement>('.fl-qp-opt').forEach((b, slot) => b.addEventListener('click', () => give({ choice: order[slot] })));
  q(node, '.fl-qp-submit').addEventListener('click', () => {
    if (!text.value.trim()) { text.focus(); return; }
    give({ text: text.value });
  });
  text.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); q<HTMLButtonElement>(node, '.fl-qp-submit').click(); }
  });
  q(node, '.fl-qp-skip').addEventListener('click', next);
  q(node, '.fl-qp-say').addEventListener('click', () => {
    const it = items[at];
    if (it && st && !speak(it.text, st.pair.from)) toast('This computer has no voice for that language.', 'error');
  });
  q(node, '.fl-qp-report').addEventListener('click', () => {
    const it = items[at];
    if (!it) return;
    void promptName('Report This Sentence', 'personal details', 'Report').then((reason) => {
      if (reason === null) return;
      void quests.report(it.item, reason).then((r) => { toast(r.said); next(); }, err);
    });
  });

  const opened = (): void => {
    void load().then(() => {
      if (st?.on && !items.length) void quests.refresh(false).then(() => load(), () => undefined);
    });
  };
  return { id: 'quest', title: 'Quests', el: node, shown: opened };
}

registerPanel('quest', 'Quests', makeQuest);

commands.add({
  id: 'learn.quests', title: 'formai.quest...', summary: 'Help translate real texts people asked for, as practice, if you choose to join.', icon: 'quest', group: 'Learn',
  run: () => { showWorkspace('Learn'); showPanel('quest'); },
});
