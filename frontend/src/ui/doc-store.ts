import { api, onStanding, type Collection, type DocData, type LingoDoc } from '../io/api';
import { live } from '../io/live';

export interface DocChange { doc: LingoDoc; changed: Set<Collection> }

const ECHO_MS = 150;
const EMPTY: DocData = { phrasebook: [], history: [], decks: [], words: [], courses: [], lessons: [], progress: {}, settings: {} };

export class DocStore {
  private current: LingoDoc = { data: EMPTY, revision: -1 };
  private readonly seen = new Map<Collection, string>();
  private loading = false;
  private again = false;
  private readonly listeners = new Set<(change: DocChange) => void>();
  private readonly failures = new Set<(err: unknown) => void>();

  get doc(): LingoDoc { return this.current; }

  onChange(fn: (change: DocChange) => void): () => void {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  onFailure(fn: (err: unknown) => void): () => void {
    this.failures.add(fn);
    return () => { this.failures.delete(fn); };
  }

  start(): void {
    live.onDoc((e) => { if (e.revision !== this.current.revision) void this.load(); });
    live.onState((s) => { if (s === 'open') void this.load(); });
    onStanding((revision) => {
      if (revision <= this.current.revision) return;
      window.setTimeout(() => { if (revision > this.current.revision) void this.load(); }, ECHO_MS);
    });
    void this.load();
  }

  async load(): Promise<void> {
    if (this.loading) { this.again = true; return; }
    this.loading = true;
    try {
      do {
        this.again = false;
        let next: LingoDoc;
        try {
          next = await api.doc();
        } catch (err) {
          for (const fn of this.failures) fn(err);
          return;
        }
        this.apply(next);
      } while (this.again);
    } finally {
      this.loading = false;
    }
  }

  private apply(next: LingoDoc): void {
    const data = { ...EMPTY, ...next.data };
    const changed = new Set<Collection>();
    for (const name of Object.keys(EMPTY) as Collection[]) {
      const text = JSON.stringify(data[name]);
      if (this.seen.get(name) !== text) { this.seen.set(name, text); changed.add(name); }
    }
    if (next.revision === this.current.revision && !changed.size) return;
    this.current = { data, revision: next.revision, notice: next.notice };
    for (const fn of this.listeners) fn({ doc: this.current, changed });
  }
}

export const docStore = new DocStore();
