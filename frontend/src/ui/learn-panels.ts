import { learn, learnChanged, onLearnChange, onSessionStart, startSession, type CourseEntry, type CoursePath, type Progress } from '../io/learn';
import { live } from '../io/live';
import { quests, type Daily } from '../io/quests';
import { languageName, loadLanguages } from '../io/translate';
import { el, patchList, q, setAttr, setHidden, setHtml, setStyleVar, setText } from './dom';
import { commands } from './commands';
import { icon } from './icons';
import { setting } from './language-prefs';
import { makePlayer } from './lesson-player';
import { noticeError } from './notice';
import type { Panel } from './panel-dock';
import { toast } from './toast';
import { registerPanel, showPanel, showWorkspace } from './workspaces';

let activeCourse = '';

export async function openLesson(id: string, title: string): Promise<void> {
  try {
    const s = await learn.lesson(id);
    await loadLanguages().catch(() => undefined);
    showWorkspace('Learn');
    showPanel('lesson');
    startSession(s, `${languageName(s.language ?? '')} · ${title}`);
  } catch (err) {
    noticeError(err);
  }
}

export async function openReview(course = ''): Promise<void> {
  try {
    const s = await learn.review(course);
    if (!s.session) { toast(s.said ?? 'Nothing is due.'); return; }
    showWorkspace('Review');
    showPanel('review');
    reviewPlayer?.play(s, `Review · ${s.exercises.length} word${s.exercises.length === 1 ? '' : 's'}`);
  } catch (err) {
    noticeError(err);
  }
}

function makePath(): Panel {
  const node = el(`<div class="fl-path" data-automation-id="path">
    <div class="fl-path-courses" role="tablist"></div>
    <div class="fl-path-head"><h2 class="fl-path-title"></h2><p class="fl-path-sum"></p><div class="fl-path-meter"><span></span></div></div>
    <div class="fl-path-units"></div>
  </div>`);
  const tabs = q(node, '.fl-path-courses');
  const units = q(node, '.fl-path-units');
  let list: CourseEntry[] = [];

  const paintPath = (p: CoursePath): void => {
    setText(q(node, '.fl-path-title'), p.course.title);
    setText(q(node, '.fl-path-sum'), `${p.done} of ${p.total} lessons`);
    setStyleVar(q(node, '.fl-path-meter'), '--fl-progress', `${Math.round((p.done / Math.max(1, p.total)) * 100)}%`);
    patchList(units, p.units, {
      key: (u) => u.id,
      create: () => el('<section class="fl-unit"><h3 class="fl-unit-title"></h3><p class="fl-unit-goal"></p><div class="fl-unit-lessons"></div></section>'),
      update: (n, u) => {
        setText(q(n, '.fl-unit-title'), u.title);
        setText(q(n, '.fl-unit-goal'), u.goal);
        n.classList.toggle('is-done', u.done);
        patchList(q(n, '.fl-unit-lessons'), u.lessons, {
          key: (l) => l.id,
          create: (l) => {
            const b = el<HTMLButtonElement>(`<button class="fl-lesson" type="button"><span class="fl-lesson-dot"></span><span class="fl-lesson-title"></span><span class="fl-lesson-state"></span></button>`);
            b.addEventListener('click', () => { if (b.dataset.state !== 'locked') void openLesson(l.id, l.title); });
            return b;
          },
          update: (b, l) => {
            b.dataset.state = l.state;
            setText(q(b, '.fl-lesson-title'), l.title);
            setText(q(b, '.fl-lesson-state'), l.state === 'done' ? 'Done' : l.state === 'next' ? 'Start' : l.state === 'locked' ? 'Locked' : 'Practise');
            setAttr(b, 'aria-disabled', String(l.state === 'locked'));
          },
        });
      },
    });
  };

  const load = async (): Promise<void> => {
    try {
      const r = await learn.courses();
      list = r.courses;
      activeCourse = (list.some((c) => c.id === r.active) ? r.active : '') || (list.some((c) => c.id === activeCourse) ? activeCourse : '') || list.find((c) => c.language === setting('target'))?.id || list[0]?.id || '';
      patchList(tabs, list, {
        key: (c) => c.id,
        create: (c) => {
          const b = el<HTMLButtonElement>('<button class="fl-path-tab" type="button" role="tab"><span class="fl-course-code"></span></button>');
          b.addEventListener('click', () => { activeCourse = c.id; void learn.startCourse(c.id).then(() => { learnChanged(); }, noticeError); });
          return b;
        },
        update: (b, c) => {
          setText(q(b, '.fl-course-code'), c.origin === 'yours' ? `${c.language.toUpperCase()} · ${c.title.split(' ')[0].slice(0, 10)}` : c.language.toUpperCase());
          b.classList.toggle('is-yours', c.origin === 'yours');
          b.title = `${c.title} (${c.done} of ${c.lessons} lessons)`;
          setAttr(b, 'aria-selected', String(c.id === activeCourse));
        },
      });
      if (activeCourse) paintPath(await learn.path(activeCourse));
      node.classList.add('is-ready');
    } catch (err) {
      noticeError(err);
    }
  };
  onLearnChange(() => void load());
  return { id: 'path', title: 'Path', el: node, shown: () => void load() };
}

const lessonPlayer = makePlayer({
  id: 'lesson', title: 'Lesson',
  idle: 'Pick a lesson on the path, or carry on where you left off.',
  idleAction: { label: 'Continue Learning', run: () => void continueLearning() },
});
onSessionStart((s, label) => lessonPlayer.play(s, label));

let reviewPlayer: ReturnType<typeof makePlayer> | null = null;

export async function continueLearning(): Promise<void> {
  try {
    const r = await learn.courses();
    const course = activeCourse || r.active || r.courses.find((c) => c.language === setting('target'))?.id || r.courses[0]?.id;
    if (!course) { toast('No course is installed.', 'error'); return; }
    const p = await learn.startCourse(course);
    activeCourse = course;
    const next = p.units.flatMap((u) => u.lessons).find((l) => l.id === p.next);
    if (!next) { toast(`You finished every lesson of ${p.course.title}. Review keeps it fresh.`); return; }
    await openLesson(next.id, next.title);
  } catch (err) {
    noticeError(err);
  }
}

function makeProgress(): Panel {
  const node = el(`<div class="fl-prog" data-automation-id="progress">
    <section class="fl-prog-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="fl-ring-bg" cx="60" cy="60" r="50"/><circle class="fl-ring-fg" cx="60" cy="60" r="50"/></svg><div class="fl-ring-text"><strong class="fl-ring-xp"></strong><span class="fl-ring-goal"></span></div></section>
    <div class="fl-prog-row"><span class="fl-prog-k">Streak</span><span class="fl-prog-v" data-k="streak"></span></div>
    <div class="fl-prog-row"><span class="fl-prog-k">Best</span><span class="fl-prog-v" data-k="best"></span></div>
    <div class="fl-prog-row"><span class="fl-prog-k">Freezes</span><span class="fl-prog-v" data-k="freezes"></span></div>
    <div class="fl-prog-row"><span class="fl-prog-k">Words</span><span class="fl-prog-v" data-k="words"></span></div>
    <div class="fl-prog-row"><span class="fl-prog-k">Due now</span><span class="fl-prog-v" data-k="due"></span></div>
    <div class="fl-prog-week" aria-label="Last seven days"></div>
    <section class="fl-prog-quests" aria-label="Today's quests"><h3 class="fl-prog-quests-h"><span>Today's quests</span><span class="fl-prog-badges"></span></h3><div class="fl-quest-rows" role="list"></div></section>
    <label class="fl-prog-goal"><span>Daily goal</span><select class="fx-select"><option value="10">10 XP, casual</option><option value="20">20 XP, regular</option><option value="30">30 XP, serious</option><option value="50">50 XP, intense</option></select></label>
    <button class="cv-btn fl-prog-pause" type="button"></button>
  </div>`);
  const goal = q<HTMLSelectElement>(node, '.fl-prog-goal select');
  const pause = q<HTMLButtonElement>(node, '.fl-prog-pause');
  let last: Progress | null = null;
  const paint = (p: Progress): void => {
    last = p;
    setText(q(node, '.fl-ring-xp'), String(p.today));
    setText(q(node, '.fl-ring-goal'), `of ${p.goal} XP`);
    setStyleVar(node, '--fl-ring', String(Math.min(1, p.today / Math.max(1, p.goal))));
    setText(q(node, '[data-k="streak"]'), `${p.streak} day${p.streak === 1 ? '' : 's'}`);
    setText(q(node, '[data-k="best"]'), `${p.best} day${p.best === 1 ? '' : 's'}`);
    setText(q(node, '[data-k="freezes"]'), String(p.freezes));
    setText(q(node, '[data-k="words"]'), String(p.words));
    setText(q(node, '[data-k="due"]'), String(p.due));
    const top = Math.max(p.goal, ...p.week.map((w) => w.xp));
    patchList(q(node, '.fl-prog-week'), p.week, {
      key: (w) => w.day,
      create: () => el('<div class="fl-week-day"><span class="fl-week-bar"></span><span class="fl-week-label"></span></div>'),
      update: (n, w) => {
        setStyleVar(n, '--fl-h', String(w.xp / top));
        n.classList.toggle('is-goal', w.xp >= p.goal);
        setText(q(n, '.fl-week-label'), new Date(`${w.day}T12:00:00`).toLocaleDateString([], { weekday: 'narrow' }));
        n.title = `${w.day}: ${w.xp} XP`;
      },
    });
    goal.value = String(p.goal);
    setText(pause, p.pausedUntil ? `Paused until ${p.pausedUntil} · End pause` : 'Pause streak for a holiday...');
  };
  const paintQuests = (d: Daily): void => {
    setText(q(node, '.fl-prog-badges'), d.badges ? `${d.badges} done in all` : '');
    patchList(q(node, '.fl-quest-rows'), d.quests, {
      key: (x) => x.id,
      create: () => el('<div class="fl-quest" role="listitem"><span class="fl-quest-mark"></span><span class="fl-quest-title"></span><span class="fl-quest-count"></span><span class="fl-quest-bar"><span></span></span></div>'),
      update: (n, x) => {
        n.classList.toggle('is-done', x.done);
        setHtml(q(n, '.fl-quest-mark'), x.done ? icon('check', 14) : '', x.done ? 'done' : 'open');
        setText(q(n, '.fl-quest-title'), x.title);
        setText(q(n, '.fl-quest-count'), x.done ? `+${d.reward} XP` : `${x.have} / ${x.target}`);
        setStyleVar(q(n, '.fl-quest-bar'), '--fl-q', String(x.have / Math.max(1, x.target)));
      },
    });
  };
  const load = (): void => {
    void learn.progress().then(paint, noticeError);
    void quests.today().then(paintQuests, () => undefined);
  };
  goal.addEventListener('change', () => { void learn.goal(Number(goal.value)).then((p) => { paint({ ...(last as Progress), ...p }); learnChanged(); }, noticeError); });
  pause.addEventListener('click', () => {
    const days = last?.pausedUntil ? 0 : 7;
    void learn.pause(days).then(() => { toast(days ? 'Streak paused for a week. Missed days until then will not break it.' : 'Pause ended.'); load(); }, noticeError);
  });
  onLearnChange(load);
  live.on('daily', (m) => {
    for (const e of (m as { events?: string[] }).events ?? []) toast(e);
    load();
  });
  return { id: 'progress', title: 'Progress', el: node, shown: load };
}

function makeReview(): Panel {
  reviewPlayer = makePlayer({
    id: 'review', title: 'Review',
    idle: 'Words come back here just before you would forget them. FormLingo times each one with FSRS.',
    idleIcon: 'review',
    idleAction: { label: 'Start Review', run: () => void openReview() },
  });
  return reviewPlayer;
}

const MISTAKE_KINDS: Record<string, string> = {
  choose: 'Meaning', choose_back: 'How to say', type: 'Written', build: 'Sentence', match: 'Pairs', listen: 'Heard', speak: 'Spoken',
};

function makeMistakes(): Panel {
  const node = el(`<div class="fl-list" data-automation-id="mistakes"><div class="fl-list-rows" role="list"></div><p class="fl-list-empty">Your recent wrong answers appear here, so you can see what to practise.</p></div>`);
  const rows = q(node, '.fl-list-rows');
  const load = (): void => {
    void learn.mistakes().then((r) => {
      patchList(rows, r.mistakes.map((m, i) => ({ ...m, k: `${m.at}-${i}` })), {
        key: (m) => m.k,
        create: () => el('<div class="fl-entry"><div class="fl-entry-head"><span class="fl-entry-langs"></span></div><p class="fl-entry-src"></p><p class="fl-entry-tgt"></p></div>'),
        update: (n, m) => {
          setText(q(n, '.fl-entry-langs'), m.prompt ? `${MISTAKE_KINDS[m.kind] ?? m.kind} · ${m.prompt}` : MISTAKE_KINDS[m.kind] ?? m.kind);
          setText(q(n, '.fl-entry-src'), m.given ? `You: ${m.kind === 'match' ? m.given.split('\n').map((pair) => pair.replace('=', ' = ')).join('; ') : m.given}` : 'No answer');
          setText(q(n, '.fl-entry-tgt'), `Answer: ${m.expected}`);
        },
      });
      setHidden(q(node, '.fl-list-empty'), r.mistakes.length > 0);
    }, noticeError);
  };
  onLearnChange(load);
  return { id: 'mistakes', title: 'Mistakes', el: node, shown: load };
}

export async function startCourse(id: string): Promise<void> {
  try {
    await learn.startCourse(id);
    activeCourse = id;
    learnChanged();
    await continueLearning();
  } catch (err) {
    noticeError(err);
  }
}

commands.add(
  { id: 'learn.continue', title: 'Continue Learning', summary: 'Open the next lesson of the course you are learning.', icon: 'learn', group: 'Learn', keys: 'Mod+L', run: () => void continueLearning() },
  { id: 'learn.review', title: 'Start Review', summary: 'Review the words that are due now.', icon: 'review', group: 'Learn', keys: 'Mod+Shift+V', run: () => void openReview() },
  { id: 'learn.phrasebook', title: 'Study the Phrasebook', summary: 'Add your saved phrases to review, so they come back on time.', icon: 'pin', group: 'Learn', run: () => void learn.studyPhrasebook().then((r) => { toast(r.said); learnChanged(); }, noticeError) },
);

registerPanel('path', 'Path', makePath);
registerPanel('lesson', 'Lesson', () => lessonPlayer);
registerPanel('progress', 'Progress', makeProgress);
registerPanel('review', 'Review', makeReview);
registerPanel('mistakes', 'Mistakes', makeMistakes);
