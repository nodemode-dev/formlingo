import { models } from '../io/models';
import { learn, onLearnChange, type Progress } from '../io/learn';
import { quests, type Daily } from '../io/quests';
import { docStore } from './doc-store';
import { startCourse } from './learn-panels';
import { el, patchList, q, setHidden, setText } from './dom';
import { openInTranslate } from './translate-panel';
import { icon } from './icons';
import type { Panel } from './panel-dock';
import { registerPanel } from './workspaces';

const COURSES: Array<[string, string]> = [
  ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pt', 'Português'], ['ja', '日本語'],
];

function greeting(): string {
  const h = new Date().getHours();
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function makeHome(): Panel {
  const node = el(`<div class="fl-home" data-automation-id="home">
    <div class="fl-home-inner">
      <div class="fl-home-head">
        <div><h1 class="fl-home-hello"></h1><p class="fl-home-lead">Learn a language and translate on your own computer, with no account and nothing sent anywhere.</p></div>
        <div class="fl-home-head-actions"><button class="cv-btn fl-home-btn" type="button" data-cmd="translate.document">${icon('file', 14)}<span>Translate a Document</span></button><button class="cv-btn fl-home-btn" type="button" data-cmd="learn.make">${icon('note', 14)}<span>Make a Lesson</span></button></div>
      </div>
      <section class="fl-hero">
        <span class="fl-hero-icon">${icon('learn', 26)}</span>
        <div class="fl-hero-text">
          <h2 class="fl-hero-title">Learn a language</h2>
          <p class="fl-hero-sub">Short lessons that mix reading, listening and speaking, review timed to your memory, and a tutor you can talk to. Pick a course to begin, or make lessons from your own texts and recordings.</p>
          <div class="fl-courses" role="list"></div>
        </div>
        <div class="fl-hero-actions">
          <button class="fl-cta" type="button" data-cmd="learn.continue">${icon('learn', 14)}<span>Continue Learning</span></button>
          <button class="fl-cta-2" type="button" data-cmd="workspace.translate">${icon('translate', 14)}<span>Translate</span></button>
          <button class="fl-cta-2" type="button" data-cmd="workspace.conversation">${icon('conversation', 14)}<span>Conversation</span></button>
          <button class="fl-link" type="button" data-cmd="workspace.models">${icon('models', 14)}<span class="fl-link-text">Models for offline use</span></button>
        </div>
      </section>
      <section class="fl-home-sec">
        <div class="fl-home-sec-head"><h2>Today</h2><span class="fl-home-sec-meta">Your goal, streak, review and quests</span></div>
        <div class="fl-stats">
          <div class="fl-stat"><span class="fl-stat-label">Daily goal</span><span class="fl-stat-value" data-k="goal">0 / 20 XP</span><span class="fl-stat-note" data-n="goal">Starts with your first lesson.</span></div>
          <div class="fl-stat"><span class="fl-stat-label">Streak</span><span class="fl-stat-value" data-k="streak">0 days</span><span class="fl-stat-note" data-n="streak">A day counts when you reach your goal.</span></div>
          <button class="fl-stat fl-stat-btn" type="button" data-cmd="learn.review"><span class="fl-stat-label">Due for review</span><span class="fl-stat-value" data-k="due">0</span><span class="fl-stat-note" data-n="due">Words come back here just before you forget them.</span></button>
          <button class="fl-stat fl-stat-btn" type="button" data-cmd="workspace.learn"><span class="fl-stat-label">Today's quests</span><span class="fl-stat-value" data-k="quests">0 of 3</span><span class="fl-stat-note" data-n="quests">Three a day, from what you are learning.</span></button>
        </div>
      </section>
      <section class="fl-home-sec">
        <div class="fl-home-sec-head"><h2>Recent translations</h2><button class="fl-see" type="button" data-cmd="workspace.translate">See all</button></div>
        <div class="fl-recent" role="list" hidden></div>
        <div class="fl-recent fl-recent-empty"><button class="fl-recent-card is-empty" type="button" data-cmd="workspace.translate"><span class="fl-recent-blank">${icon('translate', 26)}</span><span class="fl-recent-src">No translations yet</span><span class="fl-recent-langs">Type or drop a file in Translate</span></button></div>
      </section>
    </div>
  </div>`);
  const list = q(node, '.fl-courses');
  for (const [code, name] of COURSES) {
    const b = el<HTMLButtonElement>(`<button class="fl-course" type="button" role="listitem"><span class="fl-course-code"></span><span class="fl-course-name"></span></button>`);
    b.addEventListener('click', () => void startCourse(code));
    setText(q(b, '.fl-course-code'), code.toUpperCase());
    setText(q(b, '.fl-course-name'), name);
    b.title = `${name} from English`;
    list.appendChild(b);
  }
  const hello = q(node, '.fl-home-hello');
  const paintStats = (p: Progress): void => {
    setText(q(node, '[data-k="goal"]'), `${p.today} / ${p.goal} XP`);
    setText(q(node, '[data-n="goal"]'), p.goalToday ? 'Goal reached today. Anything more is a bonus.' : p.today ? `${p.goal - p.today} XP to go today.` : 'Starts with your first lesson.');
    setText(q(node, '[data-k="streak"]'), `${p.streak} day${p.streak === 1 ? '' : 's'}`);
    setText(q(node, '[data-n="streak"]'), p.pausedUntil ? `Paused until ${p.pausedUntil}.` : p.freezes ? `${p.freezes} freeze${p.freezes === 1 ? '' : 's'} saved. Best: ${p.best} day${p.best === 1 ? '' : 's'}.` : p.best ? `Best: ${p.best} day${p.best === 1 ? '' : 's'}.` : 'A day counts when you reach your goal.');
    setText(q(node, '[data-k="due"]'), String(p.due));
    setText(q(node, '[data-n="due"]'), p.due ? 'Press to review them now.' : p.words ? `${p.words} words learned; none due right now.` : 'Words come back here just before you forget them.');
  };
  const paintQuests = (d: Daily): void => {
    const open = d.quests.find((x) => !x.done);
    setText(q(node, '[data-k="quests"]'), `${d.done} of ${d.quests.length}`);
    setText(q(node, '[data-n="quests"]'), open ? `Next: ${open.title}.` : `All done today. +${d.reward} XP each.`);
  };
  const loadStats = (): void => {
    void learn.progress().then(paintStats, () => undefined);
    void quests.today().then(paintQuests, () => undefined);
  };
  onLearnChange(loadStats);
  docStore.onChange(({ changed }) => { if (changed.has('progress') || changed.has('words')) loadStats(); });
  const recent = q(node, '.fl-recent');
  const recentEmpty = q(node, '.fl-recent-empty');
  const paintRecent = (rows: Array<{ id: string; source: string; target: string; from: string; to: string }>): void => {
    const top = rows.slice(0, 3);
    patchList(recent, top, {
      key: (r) => r.id,
      create: (r) => {
        const card = el<HTMLButtonElement>('<button class="fl-recent-card" type="button" role="listitem"><span class="fl-recent-langs"></span><span class="fl-recent-src"></span><span class="fl-recent-tgt"></span></button>');
        card.addEventListener('click', () => {
          const cur = (docStore.doc.data.history as unknown as typeof rows).find((x) => x.id === r.id);
          if (cur) openInTranslate(cur.source, cur.from, cur.to);
        });
        return card;
      },
      update: (n, r) => {
        setText(q(n, '.fl-recent-langs'), `${r.from.toUpperCase()} to ${r.to.toUpperCase()}`);
        setText(q(n, '.fl-recent-src'), r.source);
        setText(q(n, '.fl-recent-tgt'), r.target);
      },
    });
    setHidden(recent, !top.length);
    setHidden(recentEmpty, !!top.length);
  };
  docStore.onChange(({ doc, changed }) => { if (changed.has('history')) paintRecent(doc.data.history as unknown as Parameters<typeof paintRecent>[0]); });
  const ready = q(node, '.fl-link-text');
  models.onList(() => {
    const n = models.rows.filter((r) => r.installed).length;
    const translate = models.rows.some((r) => r.installed && r.kind === 'translate');
    setText(ready, !n ? 'Models for offline use' : translate ? 'Offline translation ready' : 'Add a translation model');
  });
  return { id: 'home', title: 'Home', el: node, shown: () => setText(hello, greeting()) };
}

export interface Planned {
  id: string;
  title: string;
  icon: string;
  what: string;
  when: string;
  needs?: string;
}

const PLANNED: Planned[] = [
];

export function plannedPanel(p: Planned): Panel {
  const node = el(`<div class="fl-planned"><div class="fl-planned-card">
    <span class="fl-planned-icon">${icon(p.icon, 22)}</span>
    <h2 class="fl-planned-title"></h2>
    <p class="fl-planned-what"></p>
    <p class="fl-planned-needs" hidden></p>
    <p class="fl-planned-when"></p>
  </div></div>`);
  setText(q(node, '.fl-planned-title'), p.title);
  setText(q(node, '.fl-planned-what'), p.what);
  if (p.needs) {
    const n = q(node, '.fl-planned-needs');
    n.hidden = false;
    setText(n, `Needs: ${p.needs}`);
  }
  setText(q(node, '.fl-planned-when'), `Arrives in ${p.when}.`);
  return { id: p.id, title: p.title, el: node };
}

registerPanel('home', 'Home', makeHome);
for (const p of PLANNED) registerPanel(p.id, p.title, () => plannedPanel(p));
