import { api } from './api';

export interface Sentence { source: string; target: string; alternatives: string[]; after: string }
export interface Detected { language: string; confidence: number; candidates: string[] }
export interface Translation {
  text: string;
  from: string;
  to: string;
  detected: Detected | null;
  models: string[];
  sentences: Sentence[];
  ms: number;
  same?: boolean;
}
export interface Language { code: string; name: string; native: string }
export interface FileJob { id: string; name: string; state: 'running' | 'done' | 'failed'; done: number; total: number; output: string; message: string }

interface Reply<T> { result: T }

async function run<T>(name: string, params: Record<string, unknown> = {}): Promise<T> {
  const r = await api.run(name, params) as Reply<T>;
  return r.result;
}

export const translator = {
  text: (text: string, from: string, to: string, alternatives = 2): Promise<Translation> =>
    run('translate.text', { text, from, to, alternatives }),
  word: (word: string, from: string, to: string): Promise<{ word: string; meanings: string[] }> =>
    run('translate.word', { word, from, to }),
  file: (path: string, from: string, to: string): Promise<{ job: FileJob; said: string }> =>
    run('translate.file', { path, from, to }),
  files: (): Promise<{ jobs: FileJob[] }> => run('translate.files'),
  savePhrase: (source: string, target: string, from: string, to: string): Promise<{ existing?: boolean }> =>
    run('phrase.save', { source, target, from, to }),
};

let languages: Language[] | null = null;
let pending: Promise<Language[]> | null = null;

export function loadLanguages(): Promise<Language[]> {
  if (languages) return Promise.resolve(languages);
  pending ??= run<{ languages: Language[] }>('languages.list').then((r) => {
    languages = r.languages;
    return languages;
  }).finally(() => { pending = null; });
  return pending;
}

export function languageName(code: string): string {
  return languages?.find((l) => l.code === code)?.name ?? code.toUpperCase();
}
