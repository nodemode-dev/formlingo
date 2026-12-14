import { api } from '../io/api';
import { megabytes, models, type ModelRow } from '../io/models';
import { confirmAction, Dialog } from './dialogs';
import { el, escapeHtml, patchList, q, setAttr, setClass, setDisabled, setHidden, setStyleVar, setText } from './dom';
import { icon } from './icons';
import { noticeError } from './notice';
import type { Panel } from './panel-dock';
import { toast } from './toast';
import { registerPanel } from './workspaces';

const KIND_ORDER = ['translate', 'speech', 'voice', 'meaning', 'tutor', 'vision'];
const KIND_ICON: Record<string, string> = { translate: 'translate', speech: 'captions', voice: 'talk', meaning: 'words', tutor: 'conversation', vision: 'camera' };
const FILTERS: Array<[string, string]> = [['all', 'All'], ['translate', 'Translate'], ['speech', 'Speech'], ['voice', 'Voice'], ['meaning', 'Meaning'], ['tutor', 'Tutor'], ['vision', 'Images']];

function busy(r: ModelRow): boolean {
  return !!r.job && (r.job.state === 'queued' || r.job.state === 'downloading');
}

function status(r: ModelRow): string {
  const j = r.job;
  if (busy(r) && j) return j.total ? `Downloading ${megabytes(j.done)} of ${megabytes(j.total)}` : 'Waiting to start';
  if (r.installed) return r.runtimeReady ? 'Installed and ready' : `Installed. ${r.runtimeNote}`;
  if (j?.state === 'failed') return j.message || 'The download failed.';
  if (j?.state === 'cancelled' || r.onDisk > 0) return `Stopped at ${megabytes(r.onDisk)}; download again to go on`;
  if (!r.runtimeReady && r.runtimeNote && !/install-models/.test(r.runtimeNote)) return r.runtimeNote;
  return 'Not on this computer';
}

function languagesOf(r: ModelRow): string {
  if (r.pairs.length === 1) return r.pairs[0].join(' to ');
  if (r.languages.length) return `${r.languages.length} languages`;
  return '';
}

async function send(name: string, params: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  try {
    const reply = await api.run(name, params) as { result: Record<string, unknown> };
    return reply.result;
  } catch (err) {
    noticeError(err);
    return null;
  }
}

class LicenceDialog extends Dialog {
  private row: ModelRow | null = null;
  private readonly name: HTMLElement;
  private readonly link: HTMLAnchorElement;
  private readonly from: HTMLElement;
  private readonly size: HTMLElement;
  private readonly go: HTMLButtonElement;

  constructor() {
    super('Model licence', 480);
    this.body.appendChild(el(`<div class="fl-licence">
      <p class="fl-licence-lead">FormLingo downloads this model straight from its publisher and checks every file against a pinned SHA-256 before it is used.</p>
      <dl class="fl-licence-grid">
        <dt>Model</dt><dd class="fl-licence-name"></dd>
        <dt>Licence</dt><dd><a class="fl-licence-link" target="_blank" rel="noreferrer"></a></dd>
        <dt>From</dt><dd class="fl-licence-from"></dd>
        <dt>Size</dt><dd class="fl-licence-size"></dd>
      </dl>
    </div>`));
    this.name = q(this.body, '.fl-licence-name');
    this.link = q<HTMLAnchorElement>(this.body, '.fl-licence-link');
    this.from = q(this.body, '.fl-licence-from');
    this.size = q(this.body, '.fl-licence-size');
    this.button('Cancel', 'ghost', () => this.close());
    this.go = this.button('Accept and Download', 'primary', () => {
      const r = this.row;
      this.close();
      if (r) void start(r, true);
    });
  }

  ask(r: ModelRow): void {
    this.row = r;
    setText(this.name, r.title);
    setText(this.link, r.licence);
    setAttr(this.link, 'href', r.licenceUrl);
    setText(this.from, `${r.repo} at ${r.revision.slice(0, 10)}`);
    setText(this.size, megabytes(r.size));
    this.open(this.go);
  }
}

let licence: LicenceDialog | null = null;

async function start(r: ModelRow, accept: boolean): Promise<void> {
  if (!r.accepted && !accept) {
    licence ??= new LicenceDialog();
    licence.ask(r);
    return;
  }
  const out = await send('models.download', { id: r.id, acceptLicence: accept || r.accepted });
  if (out && typeof out.said === 'string') toast(out.said);
  await models.refresh(r.id);
}

async function stop(r: ModelRow): Promise<void> {
  const out = await send('models.cancel', { id: r.id });
  if (out && typeof out.said === 'string') toast(out.said);
}

async function remove(r: ModelRow): Promise<void> {
  const sure = await confirmAction('Remove Model', `Delete ${r.title} (${megabytes(r.onDisk || r.size)}) from this computer? You can download it again later.`, 'Remove', true);
  if (!sure) return;
  const out = await send('models.remove', { id: r.id });
  if (out && typeof out.said === 'string') toast(out.said);
  await models.refresh(r.id);
}

async function check(r: ModelRow): Promise<void> {
  const out = await send('models.verify', { id: r.id });
  if (out && typeof out.said === 'string') toast(out.said, out.ok ? 'info' : 'error');
}

function createRow(r: ModelRow): HTMLElement {
  const node = el(`<article class="fl-model" data-automation-id="model-row">
    <div class="fl-model-main">
      <div class="fl-model-head"><h3 class="fl-model-title"></h3><span class="fl-model-badge">Recommended</span></div>
      <p class="fl-model-summary"></p>
      <div class="fl-model-meta"><span class="fl-model-size"></span><a class="fl-model-licence" target="_blank" rel="noreferrer"></a><span class="fl-model-langs"></span></div>
      <div class="fl-model-state"><span class="fl-model-status"></span></div>
      <div class="fl-model-track" aria-hidden="true"><span class="fl-model-fill"></span></div>
    </div>
    <div class="fl-model-actions">
      <button class="cv-btn cv-btn-primary fl-model-get" type="button"></button>
      <button class="cv-btn fl-model-check" type="button">Check</button>
      <button class="cv-btn cv-btn-ghost fl-model-remove" type="button">Remove</button>
    </div>
  </article>`);
  q(node, '.fl-model-get').addEventListener('click', () => {
    const row = models.get(r.id);
    if (!row) return;
    if (busy(row)) void stop(row); else void start(row, false);
  });
  q(node, '.fl-model-check').addEventListener('click', () => { const row = models.get(r.id); if (row) void check(row); });
  q(node, '.fl-model-remove').addEventListener('click', () => { const row = models.get(r.id); if (row) void remove(row); });
  setText(q(node, '.fl-model-title'), r.title);
  setText(q(node, '.fl-model-summary'), r.summary);
  return node;
}

function updateRow(node: HTMLElement, r: ModelRow): void {
  const running = busy(r);
  setHidden(q(node, '.fl-model-badge'), !r.recommended);
  setText(q(node, '.fl-model-size'), megabytes(r.size));
  const lic = q<HTMLAnchorElement>(node, '.fl-model-licence');
  setText(lic, r.licence);
  setAttr(lic, 'href', r.licenceUrl);
  setText(q(node, '.fl-model-langs'), languagesOf(r));
  setText(q(node, '.fl-model-status'), status(r));
  setClass(node, 'is-installed', r.installed);
  setClass(node, 'is-busy', running);
  setClass(node, 'is-failed', r.job?.state === 'failed');
  const part = r.installed ? 1 : r.job?.total ? r.job.done / r.job.total : r.size ? r.onDisk / r.size : 0;
  setStyleVar(node, '--fl-progress', `${Math.min(100, Math.round(part * 1000) / 10)}%`);
  const get = q<HTMLButtonElement>(node, '.fl-model-get');
  setText(get, running ? 'Stop' : r.onDisk > 0 && !r.installed ? 'Resume' : 'Download');
  setHidden(get, r.installed);
  setHidden(q(node, '.fl-model-check'), !r.installed);
  const rm = q<HTMLButtonElement>(node, '.fl-model-remove');
  setHidden(rm, !r.installed && r.onDisk === 0);
  setDisabled(rm, running);
}

function makeModels(): Panel {
  const node = el(`<div class="fl-models" data-automation-id="models">
    <div class="fl-models-inner">
      <header class="fl-models-head">
        <div><h1 class="fl-models-title">Models</h1><p class="fl-models-lead">Open models that run on this computer. Nothing you type or say leaves it.</p></div>
        <div class="fl-models-where"><span class="fl-models-folder"></span><span class="fl-models-free"></span></div>
      </header>
      <div class="fl-models-filter" role="tablist"></div>
      <div class="fl-models-runtimes"></div>
      <div class="fl-models-groups"></div>
    </div>
  </div>`);
  const filter = q(node, '.fl-models-filter');
  const groups = q(node, '.fl-models-groups');
  const sections = new Map<string, { sec: HTMLElement; list: HTMLElement }>();
  for (const kind of KIND_ORDER) {
    const sec = el(`<section class="fl-models-sec"><h2 class="fl-models-sec-title">${icon(KIND_ICON[kind] ?? 'models', 14)}<span class="fl-models-sec-name"></span></h2><div class="fl-models-list"></div></section>`);
    sections.set(kind, { sec, list: q(sec, '.fl-models-list') });
    groups.appendChild(sec);
  }
  let current = 'all';
  const tabs = new Map<string, HTMLButtonElement>();
  const applyFilter = (): void => {
    for (const [k, b] of tabs) { setClass(b, 'is-active', k === current); setAttr(b, 'aria-selected', String(k === current)); }
    for (const [k, s] of sections) setHidden(s.sec, (current !== 'all' && current !== k) || !s.list.childElementCount);
  };
  for (const [k, label] of FILTERS) {
    const b = el<HTMLButtonElement>(`<button class="fl-models-tab" type="button" role="tab"></button>`);
    setText(b, label);
    b.addEventListener('click', () => { current = k; applyFilter(); });
    tabs.set(k, b);
    filter.appendChild(b);
  }
  const runtimes = q(node, '.fl-models-runtimes');
  const paint = (): void => {
    setText(q(node, '.fl-models-folder'), models.folder);
    setText(q(node, '.fl-models-free'), `${megabytes(models.free)} free`);
    for (const [kind, s] of sections) {
      setText(q(s.sec, '.fl-models-sec-name'), models.kinds[kind] ?? kind);
      patchList(s.list, models.rows.filter((r) => r.kind === kind), { key: (r) => r.id, create: createRow, update: updateRow });
    }
    const missing = models.runtimes.filter((r) => !r.ready);
    const told = missing.filter((r) => r.missing.some((m) => m.includes(' ')));
    const plain = missing.filter((r) => !told.includes(r));
    const names = plain.map((r) => r.title.replace(/ runtime$/i, '').toLowerCase());
    const listed = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} runtimes need` : `${names[0]} runtime needs`;
    const notes = [
      ...(plain.length ? [{ id: 'install-models', text: `The ${listed} packages that are not installed (${[...new Set(plain.flatMap((r) => r.missing))].join(', ')}). Run ./formlingo install-models, then restart FormLingo.` }] : []),
      ...told.map((r) => ({ id: r.id, text: r.missing.join(' ') })),
    ];
    patchList(runtimes, notes, {
      key: (r) => r.id,
      create: () => el(`<p class="fl-models-runtime">${icon('warning', 14)}<span class="fl-models-runtime-text"></span></p>`),
      update: (n, r) => setText(q(n, '.fl-models-runtime-text'), r.text),
    });
    applyFilter();
  };
  models.onList(paint);
  models.onRow((r) => {
    const n = groups.querySelector<HTMLElement>(`[data-key="${escapeHtml(r.id)}"]`);
    if (n) updateRow(n, r);
  });
  applyFilter();
  return { id: 'models', title: 'Models', el: node, shown: () => { void models.ensure().catch(noticeError); } };
}

registerPanel('models', 'Models', makeModels);
