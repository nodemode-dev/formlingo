import { api, ApiError, keyHeaders } from './api';

export interface Scene { id: string; title: string; setting: string; about?: string }
export interface TutorStatus {
  local: { ready: boolean; note: string };
  ollama: { ready: boolean; note: string; models: string[]; url: string };
  provider: { ready: boolean; note: string; id: string; name: string; model: string };
}
export interface Reply { reply: string; meaning: string; correction: string; explain: string; by: string; ms: number }
export interface Started extends Reply { chat: string; scene: { id: string; title: string }; level: string; words?: string[] }
export interface Explained { text: string; explanation: string; by: string; ms: number }
export interface Pronounced { expected: string; heard: string; score: number; said: string; words: Array<{ word: string; heard: string; status: 'clear' | 'unclear' | 'different' | 'missed'; p: number }> }

const SLOW_MS = 300000;

async function run<T>(name: string, params: Record<string, unknown> = {}): Promise<T> {
  return ((await api.run(name, params, SLOW_MS)) as { result: T }).result;
}

export const tutor = {
  scenes: () => run<{ scenes: Scene[]; tutor: TutorStatus; choice: string }>('talk.scenes'),
  start: (language: string, scene: string, describe = '') => run<Started>('talk.start', describe ? { language, scene, describe } : { language, scene }),
  practice: (language: string) => run<Started>('talk.practice', { language }),
  say: (chat: string, text: string) => run<Reply>('talk.say', { chat, text }),
  explain: (text: string, language: string) => run<Explained>('talk.explain', { text, language }),
};

export async function pronounce(blob: Blob, expected: string, language: string): Promise<Pronounced> {
  const res = await fetch(`/api/speech/pronounce?expected=${encodeURIComponent(expected)}&language=${encodeURIComponent(language)}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav', ...keyHeaders() }, body: blob });
  if (!res.ok) {
    const d = await res.json().catch(() => ({})) as { detail?: string };
    throw new ApiError(res.status, typeof d.detail === 'string' ? d.detail : res.statusText);
  }
  return await res.json() as Pronounced;
}
