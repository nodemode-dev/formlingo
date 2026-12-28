export interface Phrase { id: string; source: string; target: string; from: string; to: string }
export interface DocData {
  phrasebook: Phrase[];
  history: Record<string, unknown>[];
  decks: Record<string, unknown>[];
  words: Record<string, unknown>[];
  courses: Record<string, unknown>[];
  lessons: Record<string, unknown>[];
  progress: Record<string, unknown>;
  settings: Record<string, unknown>;
}
export type Collection = keyof DocData;
export interface LingoDoc { data: DocData; revision: number; notice?: string }
export interface Health { ok: boolean; version?: string; started?: number; restart?: boolean }

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, message: string, code = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const TOKEN_STORE = 'formlingo-token';
const TIMEOUT_MS = 30000;
let cachedToken = '';

function keptToken(): string {
  try { return sessionStorage.getItem(TOKEN_STORE) ?? ''; } catch { return ''; }
}

function keepToken(value: string): void {
  try { sessionStorage.setItem(TOKEN_STORE, value); } catch { return; }
}

export function token(): string {
  if (cachedToken) return cachedToken;
  const holder = window as unknown as { __FORMLINGO_TOKEN?: unknown };
  const given = holder.__FORMLINGO_TOKEN;
  delete holder.__FORMLINGO_TOKEN;
  if (typeof given === 'string' && given) {
    cachedToken = given;
    return cachedToken;
  }
  const served = document.querySelector<HTMLMetaElement>('meta[name="formlingo-token"]')?.content ?? '';
  if (served) keepToken(served);
  cachedToken = served || keptToken();
  return cachedToken;
}

export function keyHeaders(): Record<string, string> {
  const tok = token();
  return tok ? { 'X-FormLingo-Token': tok } : {};
}

export function socketUrl(path: string): string {
  const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
  const tok = token();
  return `${scheme}://${location.host}${path}${tok ? `${path.includes('?') ? '&' : '?'}token=${encodeURIComponent(tok)}` : ''}`;
}

async function failure(res: Response): Promise<ApiError> {
  let message = res.statusText || `Request failed (${res.status})`;
  let code = '';
  try {
    const data = await res.json() as { detail?: unknown; message?: unknown; code?: unknown };
    const detail = data.detail;
    if (typeof detail === 'string') message = detail;
    else if (detail && typeof detail === 'object') {
      const d = detail as { message?: unknown; code?: unknown };
      if (typeof d.message === 'string') message = d.message;
      if (typeof d.code === 'string') code = d.code;
    } else if (typeof data.message === 'string') message = data.message;
    if (typeof data.code === 'string') code = data.code;
  } catch {
    return new ApiError(res.status, message, code);
  }
  return new ApiError(res.status, message, code);
}

export async function call<T>(method: string, path: string, body?: unknown, timeout = TIMEOUT_MS): Promise<T> {
  const headers: Record<string, string> = { ...keyHeaders() };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), timeout);
  let res: Response;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? null : JSON.stringify(body), signal: ctl.signal });
  } catch (e) {
    throw new ApiError(0, e instanceof DOMException && e.name === 'AbortError' ? 'The engine did not answer in time' : 'The engine is not reachable');
  } finally {
    window.clearTimeout(timer);
  }
  if (!res.ok) throw await failure(res);
  if (res.status === 204) return undefined as T;
  return await res.json() as T;
}

const standings = new Set<(revision: number) => void>();
export function onStanding(fn: (revision: number) => void): void { standings.add(fn); }

async function change(path: string, body?: unknown, timeout = TIMEOUT_MS): Promise<unknown> {
  const reply = await call<unknown>('POST', path, body, timeout);
  const revision = (reply as { revision?: unknown } | undefined)?.revision;
  if (typeof revision === 'number') for (const fn of standings) fn(revision);
  return reply;
}

export const api = {
  health: (): Promise<Health> => call('GET', '/api/health'),
  commands: (): Promise<unknown> => call('GET', '/api/commands'),
  doc: (): Promise<LingoDoc> => call('GET', '/api/doc'),
  run: (name: string, params: Record<string, unknown> = {}, timeout = TIMEOUT_MS): Promise<unknown> => change('/api/commands/run', { name, params }, timeout),
  undo: (): Promise<unknown> => change('/api/undo'),
  redo: (): Promise<unknown> => change('/api/redo'),
};
