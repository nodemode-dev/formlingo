import { api } from './api';
import { live } from './live';

export type ModelKind = 'translate' | 'speech' | 'voice' | 'meaning' | 'tutor';
export type JobState = 'queued' | 'downloading' | 'installed' | 'cancelled' | 'failed';

export interface ModelJob { id: string; state: JobState; done: number; total: number; message: string }

export interface ModelRow {
  id: string;
  kind: ModelKind;
  title: string;
  summary: string;
  licence: string;
  licenceUrl: string;
  runtime: string;
  size: number;
  source: string;
  repo: string;
  revision: string;
  pairs: string[][];
  languages: string[];
  recommended: boolean;
  installed: boolean;
  onDisk: number;
  accepted: boolean;
  runtimeReady: boolean;
  runtimeNote: string;
  job: ModelJob | null;
}

export interface Runtime { id: string; title: string; ready: boolean; missing: string[] }

interface ListReply { result: { models: ModelRow[]; kinds: Record<string, string>; folder: string; free: number } }
interface RuntimeReply { result: { runtimes: Runtime[] } }

class ModelStore {
  rows: ModelRow[] = [];
  kinds: Record<string, string> = {};
  folder = '';
  free = 0;
  runtimes: Runtime[] = [];
  loaded = false;
  private loading: Promise<void> | null = null;
  private readonly all = new Set<() => void>();
  private readonly one = new Set<(row: ModelRow) => void>();

  constructor() {
    live.on('model', (msg) => this.event(msg as unknown as ModelJob));
    live.onState((s) => { if (s === 'open' && this.loaded) void this.load(); });
  }

  onList(fn: () => void): () => void {
    this.all.add(fn);
    if (this.loaded) fn();
    return () => { this.all.delete(fn); };
  }

  onRow(fn: (row: ModelRow) => void): () => void {
    this.one.add(fn);
    return () => { this.one.delete(fn); };
  }

  get(id: string): ModelRow | undefined {
    return this.rows.find((r) => r.id === id);
  }

  ensure(): Promise<void> {
    return this.loaded ? Promise.resolve() : this.load();
  }

  load(): Promise<void> {
    this.loading ??= (async () => {
      try {
        const [list, rt] = await Promise.all([
          api.run('models.list') as Promise<ListReply>,
          api.run('runtimes.list') as Promise<RuntimeReply>,
        ]);
        this.rows = list.result.models;
        this.kinds = list.result.kinds;
        this.folder = list.result.folder;
        this.free = list.result.free;
        this.runtimes = rt.result.runtimes;
        this.loaded = true;
        for (const fn of this.all) fn();
      } finally {
        this.loading = null;
      }
    })();
    return this.loading;
  }

  async refresh(id: string): Promise<void> {
    await this.load();
    const row = this.get(id);
    if (row) for (const fn of this.one) fn(row);
  }

  downloads(): ModelJob[] {
    return this.rows.map((r) => r.job).filter((j): j is ModelJob => !!j && (j.state === 'queued' || j.state === 'downloading'));
  }

  private event(job: ModelJob): void {
    const row = this.get(job.id);
    if (!row) return;
    row.job = job;
    if (job.state === 'installed') { row.installed = true; row.onDisk = row.size; }
    else row.onDisk = Math.max(row.onDisk, job.done);
    for (const fn of this.one) fn(row);
    if (job.state === 'installed' || job.state === 'failed' || job.state === 'cancelled') void this.refresh(job.id);
  }
}

export const models = new ModelStore();

export function megabytes(bytes: number): string {
  if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1)} GB`;
  return `${Math.max(1, Math.round(bytes / 1_000_000))} MB`;
}
