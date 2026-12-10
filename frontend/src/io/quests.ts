import { api } from './api';

export interface DailyQuest { id: string; title: string; have: number; target: number; done: boolean }
export interface Daily { quests: DailyQuest[]; done: number; badges: number; reward: number }

export interface QuestStatus {
  on: boolean; joined: number; name: string; points: number; answers: number; sent: number; lastSend: number; lastError: string;
  waiting: number; done: number; consent: string; pair: { from: string; to: string }; level: string;
  relay: { fetched: number; updated: number; items: number; keyed: boolean }; server: string;
}

export type QuestKind = 'rate' | 'choose' | 'fix' | 'write';
export interface QuestItem { item: string; kind: QuestKind; text: string; draft: string; alt: string; request: { title: string; by: string }; pack: string; licence: string }
export interface QuestRound { items: QuestItem[]; from: string; to: string; level: string; said: string }

const NET_MS = 60000;

async function run<T>(name: string, params: Record<string, unknown> = {}, timeout?: number): Promise<T> {
  return ((await api.run(name, params, timeout)) as { result: T }).result;
}

export const quests = {
  today: () => run<Daily>('quests.today'),
  status: () => run<QuestStatus>('quest.status'),
  join: (name: string) => run<QuestStatus>('quest.join', { name }),
  leave: (forget: boolean) => run<QuestStatus>('quest.leave', { forget }),
  refresh: (force = true) => run<{ packs: number; items: number; said: string }>('quest.refresh', { force }, NET_MS),
  start: () => run<QuestRound>('quest.start'),
  answer: (item: string, kind: QuestKind, value: { text?: string; choice?: number; rating?: number }) => run<{ waiting: number }>('quest.answer', { item, kind, ...value }),
  send: () => run<{ sent: number; skipped: number; finished: number; points: number; said: string }>('quest.send', {}, NET_MS),
  report: (item: string, reason: string) => run<{ said: string }>('quest.report', { item, reason }, NET_MS),
};
