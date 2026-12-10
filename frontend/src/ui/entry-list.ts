import type { Collection } from '../io/api';
import { languageName, loadLanguages } from '../io/translate';
import { docStore } from './doc-store';
import { el, patchList, q, setHidden, setText } from './dom';
import { icon } from './icons';
import type { Panel } from './panel-dock';

export interface Entry { id: string; source: string; target: string; from: string; to: string; at?: number; spoken?: boolean; image?: string }

export interface EntryListSpec {
  id: string;
  title: string;
  collection: Collection;
  empty: string;
  search: string;
  clearLabel: string;
  action?: { label: string; run(): void };
  open(e: Entry): void;
  remove(e: Entry): void;
  clear(): void;
}

function ago(at?: number): string {
  if (!at) return '';
  const s = Math.max(0, Math.round(Date.now() / 1000 - at));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(at * 1000).toLocaleDateString();
}

export function makeEntryList(spec: EntryListSpec): Panel {
  const node = el(`<div class="fl-list" data-automation-id="${spec.id}">
    <div class="fl-list-bar"><input class="cv-input fl-list-search" type="search" spellcheck="false"><button class="cv-btn cv-btn-ghost fl-list-clear" type="button"></button></div>
    <div class="fl-list-rows" role="list"></div>
    <p class="fl-list-empty"></p>
  </div>`);
  const search = q<HTMLInputElement>(node, '.fl-list-search');
  const rows = q(node, '.fl-list-rows');
  const empty = q(node, '.fl-list-empty');
  const clear = q<HTMLButtonElement>(node, '.fl-list-clear');
  search.placeholder = spec.search;
  setText(clear, spec.clearLabel);
  if (spec.action) {
    const act = el<HTMLButtonElement>('<button class="cv-btn cv-btn-ghost fl-list-act" type="button"></button>');
    setText(act, spec.action.label);
    act.addEventListener('click', () => spec.action?.run());
    clear.before(act);
  }
  let items: Entry[] = [];

  const filter = (): void => {
    const word = search.value.trim().toLowerCase();
    let shown = 0;
    for (const child of Array.from(rows.children) as HTMLElement[]) {
      const e = items.find((x) => x.id === child.dataset.key);
      const hit = !word || !!e && (e.source.toLowerCase().includes(word) || e.target.toLowerCase().includes(word));
      setHidden(child, !hit);
      if (hit) shown += 1;
    }
    setText(empty, items.length ? (shown ? '' : 'Nothing matches.') : spec.empty);
    setHidden(clear, !items.length);
  };

  const paint = (list: Entry[]): void => {
    items = list;
    patchList(rows, items, {
      key: (e) => e.id,
      create: (e) => {
        const row = el(`<div class="fl-entry" role="listitem" tabindex="0">
          <div class="fl-entry-head"><span class="fl-entry-langs"></span><span class="fl-entry-when"></span><button class="cv-icon-btn fl-entry-x" type="button" aria-label="Remove">${icon('close', 12)}</button></div>
          <p class="fl-entry-src"></p><p class="fl-entry-tgt"></p>
        </div>`);
        row.addEventListener('click', (ev) => {
          const cur = items.find((x) => x.id === e.id);
          if (!cur) return;
          if ((ev.target as HTMLElement).closest('.fl-entry-x')) spec.remove(cur); else spec.open(cur);
        });
        row.addEventListener('keydown', (ev) => {
          const cur = items.find((x) => x.id === e.id);
          if (cur && ev.key === 'Enter') spec.open(cur);
        });
        return row;
      },
      update: (n, e) => {
        setText(q(n, '.fl-entry-langs'), `${e.spoken ? 'Spoken · ' : ''}${e.image ? 'Image · ' : ''}${languageName(e.from)} to ${languageName(e.to)}`);
        setText(q(n, '.fl-entry-when'), ago(e.at));
        setText(q(n, '.fl-entry-src'), e.source);
        setText(q(n, '.fl-entry-tgt'), e.target);
      },
    });
    filter();
  };

  search.addEventListener('input', filter);
  clear.addEventListener('click', () => spec.clear());
  docStore.onChange(({ doc, changed }) => {
    if (changed.has(spec.collection)) paint(doc.data[spec.collection] as unknown as Entry[]);
  });
  paint(docStore.doc.data[spec.collection] as unknown as Entry[]);
  void loadLanguages().then(() => paint(items), () => undefined);
  return { id: spec.id, title: spec.title, el: node };
}
