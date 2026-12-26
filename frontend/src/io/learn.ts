import { api } from './api';
import { live } from './live';

export interface CourseEntry { id: string; language: string; from: string; title: string; summary: string; origin: string; units: number; lessons: number; items: number; done: number }
export interface PathLesson { id: string; title: string; state: 'done' | 'next' | 'open' | 'locked'; items: number }
export interface PathUnit { id: string; title: string; goal: string; lessons: PathLesson[]; done: boolean }
export interface CoursePath { course: CourseEntry; units: PathUnit[]; next: string; done: number; total: number }

export interface Exercise {
  kind: 'choose' | 'choose_back' | 'type' | 'build' | 'match' | 'listen' | 'speak';
  item: string;
  prompt?: string;
  reading?: string;
  choices?: string[];
  tiles?: string[];
  pairs?: Array<{ left: string; right: string; item: string }>;
  rights?: string[];
  say?: string;
  meaning?: string;
  new?: boolean;
  review?: boolean;
}

export interface Session { session: string; exercises: Exercise[]; language?: string; from?: string; course?: string; lesson?: { id: string; title: string }; said?: string; due?: number }
export interface Checked { correct: boolean; almost: boolean; note: string; expected: string; score?: number; missed?: string[]; skipped?: boolean }
export interface Finished { right: number; total: number; perfect: boolean; xp: number; combo: number; today: number; goal: number; reached: boolean; streak: number; events: string[]; skipped?: number }
export interface Progress { goal: number; today: number; xp: number; streak: number; best: number; freezes: number; pausedUntil: string; goalToday: boolean; week: Array<{ day: string; xp: number }>; active: string; due: number; words: number; mistakes: number }

async function run<T>(name: string, params: Record<string, unknown> = {}): Promise<T> {
  return ((await api.run(name, params)) as { result: T }).result;
}

export const learn = {
  courses: () => run<{ courses: CourseEntry[]; active: string }>('course.list'),
  path: (course: string) => run<CoursePath>('course.path', { course }),
  startCourse: (course: string) => run<CoursePath>('course.start', { course }),
  lesson: (lesson: string) => run<Session>('lesson.start', { lesson }),
  review: (course = '') => run<Session>('review.start', course ? { course } : {}),
  answer: (session: string, index: number, answer: string, ms: number, skipped = false) => run<Checked>('lesson.answer', skipped ? { session, index, answer, ms, skipped } : { session, index, answer, ms }),
  finish: (session: string) => run<Finished>('lesson.finish', { session }),
  progress: () => run<Progress>('progress.get'),
  goal: (xp: number) => run<Progress>('goal.set', { xp }),
  pause: (days: number) => run<Progress>('streak.pause', { days }),
  mistakes: () => run<{ mistakes: Array<{ course: string; kind: string; prompt: string; expected: string; given: string; at: number }> }>('mistakes.list'),
  words: (course = '') => run<{ words: Array<{ item: string; course: string; text: string; meaning: string; due: string; strength: number; reviews: number; lapses: number }> }>('words.list', course ? { course } : {}),
  decks: () => run<{ decks: Array<{ id: string; title: string; words: number; due: number }> }>('deck.list'),
  studyPhrasebook: () => run<{ added: number; said: string }>('deck.from_phrasebook'),
  make: (text: string, title: string, language: string) => api.run('lesson.make', { text, title, language, save: false }, SLOW_MS).then((r) => (r as { result: Made }).result),
  makeFile: (path: string, title: string, language: string) => api.run('lesson.make_file', { path, title, language, save: false }, SLOW_MS).then((r) => (r as { result: Made }).result),
  addCourse: (course: unknown) => run<{ course: CourseEntry & { first: string } }>('course.import', { course: JSON.stringify(course) }),
  removeCourse: (id: string) => run<{ removed: string; title: string }>('course.remove', { id }),
};

const SLOW_MS = 300000;

export interface MadeItem { id?: string; text: string; meaning: string }
export interface MadeLesson { id: string; title: string; items: MadeItem[]; sentences: Array<{ text: string; meaning: string }> }
export interface Made {
  preview: MadeLesson[]; summary: string; language: string; from: string; title: string;
  draft: { id: string; title: string; units: Array<{ id: string; title: string; goal: string; lessons: MadeLesson[] }>; [k: string]: unknown };
}

type Listener = (s: Session, label: string) => void;
const starters = new Set<Listener>();
const changed = new Set<() => void>();

export function onSessionStart(fn: Listener): void { starters.add(fn); }
export function startSession(s: Session, label: string): void { for (const fn of starters) fn(s, label); }
export function onLearnChange(fn: () => void): () => void { changed.add(fn); return () => { changed.delete(fn); }; }
export function learnChanged(): void { for (const fn of changed) fn(); }
live.onReopen(learnChanged);
