import { models } from '../io/models';
import { docStore } from './doc-store';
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
      <h1 class="fl-home-hello"></h1>
      <p class="fl-home-lead">Learn a language and translate on your own computer. Lessons, review, speaking and an offline translator, with no account and nothing sent anywhere.</p>
      <section class="fl-hero">
        <div class="fl-hero-text">
          <h2 class="fl-hero-title">Learn a language <span class="fl-hero-meta">6 courses · one owl</span></h2>
          <p class="fl-hero-sub">Short lessons that mix reading, listening and speaking, review timed to your memory, and a tutor you can talk to. Pick a course to begin, or make lessons from your own texts and recordings.</p>
          <div class="fl-courses" role="list"></div>
        </div>
        <div class="fl-hero-actions">
          <button class="fl-cta" type="button" data-cmd="workspace.learn">${icon('learn', 16)}<span>Start Learning</span></button>
          <button class="fl-cta-2" type="button" data-cmd="workspace.translate">${icon('translate', 16)}<span>Translate</span></button>
          <button class="fl-cta-2" type="button" data-cmd="workspace.conversation">${icon('conversation', 16)}<span>Conversation</span></button>
          <button class="fl-link" type="button" data-cmd="workspace.models"><span class="fl-link-text">Models for offline use</span>${icon('chevronRight', 14)}</button>
        </div>
      </section>
      <section class="fl-home-sec">
        <div class="fl-home-sec-head"><h2>Today</h2></div>
        <div class="fl-stats">
          <div class="fl-stat"><span class="fl-stat-label">Daily goal</span><span class="fl-stat-value">0 / 20 XP</span><span class="fl-stat-note">Starts with your first lesson.</span></div>
          <div class="fl-stat"><span class="fl-stat-label">Streak</span><span class="fl-stat-value">0 days</span><span class="fl-stat-note">A day counts when you reach your goal.</span></div>
          <div class="fl-stat"><span class="fl-stat-label">Due for review</span><span class="fl-stat-value">0</span><span class="fl-stat-note">Words come back here just before you forget them.</span></div>
        </div>
      </section>
      <section class="fl-home-sec">
        <div class="fl-home-sec-head"><h2>Recent translations</h2><button class="fl-see" type="button" data-cmd="workspace.translate">Translate</button></div>
        <div class="fl-recent" role="list" hidden></div>
        <div class="fl-empty-box fl-recent-empty">No translations yet. Open Translate, type or drop a file, and it stays here for next time.</div>
      </section>
    </div>
  </div>`);
  const list = q(node, '.fl-courses');
  for (const [code, name] of COURSES) {
    const b = el<HTMLButtonElement>(`<button class="fl-course" type="button" role="listitem" data-cmd="workspace.learn"><span class="fl-course-code"></span><span class="fl-course-name"></span></button>`);
    setText(q(b, '.fl-course-code'), code.toUpperCase());
    setText(q(b, '.fl-course-name'), name);
    b.title = `${name} from English`;
    list.appendChild(b);
  }
  const hello = q(node, '.fl-home-hello');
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
  { id: 'conversation', title: 'Conversation', icon: 'conversation', what: 'Two halves for two people: each speaks in their language and hears the other in theirs.', when: 'FormLingo 0.5.0', needs: 'A speech model and a translation model, from Models.' },
  { id: 'transcript', title: 'Transcript', icon: 'captions', what: 'Both sides of the conversation as text, to save or copy.', when: 'FormLingo 0.5.0' },
  { id: 'path', title: 'Path', icon: 'layers', what: 'The units of your course, in order, with what each one teaches.', when: 'FormLingo 0.6.0' },
  { id: 'lesson', title: 'Lesson', icon: 'learn', what: 'Short rounds that mix choosing, building sentences from tiles, listening, speaking and matching pairs.', when: 'FormLingo 0.6.0' },
  { id: 'progress', title: 'Progress', icon: 'chartBar', what: 'Your goal, your streak and how each skill is coming along.', when: 'FormLingo 0.6.0' },
  { id: 'review', title: 'Review', icon: 'review', what: 'The words and sentences that are due, timed to your memory so you see them just before you would forget.', when: 'FormLingo 0.6.0' },
  { id: 'mistakes', title: 'Mistakes', icon: 'warning', what: 'What you got wrong lately, to practise again.', when: 'FormLingo 0.6.0' },
  { id: 'scenes', title: 'Scenes', icon: 'slides', what: 'Role plays to choose from: order a coffee, check in, ask the way, or one you describe.', when: 'FormLingo 0.7.0' },
  { id: 'talk', title: 'Talk', icon: 'talk', what: 'Talk with the local tutor by voice or by text. It answers in your new language and corrects you gently.', when: 'FormLingo 0.7.0', needs: 'The tutor model and a speech model, from Models.' },
  { id: 'decks', title: 'Decks', icon: 'layers', what: 'Your words in decks: from lessons, from your phrasebook, or made from your own files.', when: 'FormLingo 0.6.0' },
  { id: 'words', title: 'Words', icon: 'words', what: 'Every word you have met, with its meaning, an example and when it comes back.', when: 'FormLingo 0.6.0' },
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
