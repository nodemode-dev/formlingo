import { learn, onLearnChange } from '../io/learn';
import { docStore } from './doc-store';
import { el, patchList, q, setHidden, setStyleVar, setText } from './dom';
import { openReview } from './learn-panels';
import { noticeError } from './notice';
import type { Panel } from './panel-dock';
import { toast } from './toast';
import { registerPanel } from './workspaces';

let deckFilter = '';
const filterListeners = new Set<() => void>();

function when(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'due now';
  const h = ms / 3600000;
  if (h < 1) return `in ${Math.max(1, Math.round(ms / 60000))} min`;
  if (h < 24) return `in ${Math.round(h)} h`;
  return `in ${Math.round(h / 24)} days`;
}

function makeWords(): Panel {
  const node = el(`<div class="fl-list fl-words" data-automation-id="words">
    <div class="fl-list-bar"><input class="cv-input fl-list-search" type="search" placeholder="Search your words" spellcheck="false"><span class="fl-words-count"></span></div>
    <div class="fl-words-head"><span>Word</span><span>Meaning</span><span>Memory</span><span>Comes back</span></div>
    <div class="fl-list-rows fl-words-rows" role="list"></div>
    <p class="fl-list-empty">Words you learn in lessons, and phrases you study from your phrasebook, appear here with how well you know each one.</p>
  </div>`);
  const rows = q(node, '.fl-words-rows');
  const search = q<HTMLInputElement>(node, '.fl-list-search');
  const load = (): void => {
    void learn.words(deckFilter).then((r) => {
      const word = search.value.trim().toLowerCase();
      const list = r.words.filter((w) => !word || w.text.toLowerCase().includes(word) || w.meaning.toLowerCase().includes(word));
      patchList(rows, list, {
        key: (w) => w.item,
        create: () => el('<div class="fl-word" role="listitem"><span class="fl-word-text"></span><span class="fl-word-meaning"></span><span class="fl-word-meter"><span></span></span><span class="fl-word-due"></span></div>'),
        update: (n, w) => {
          setText(q(n, '.fl-word-text'), w.text);
          setText(q(n, '.fl-word-meaning'), w.meaning);
          setStyleVar(n, '--fl-strength', String(w.strength));
          q(n, '.fl-word-meter').title = `${Math.round(w.strength * 100)} percent likely to remember now, ${w.reviews} reviews, ${w.lapses} forgotten`;
          setText(q(n, '.fl-word-due'), when(w.due));
        },
      });
      setText(q(node, '.fl-words-count'), `${list.length} word${list.length === 1 ? '' : 's'}`);
      setHidden(q(node, '.fl-list-empty'), r.words.length > 0);
    }, noticeError);
  };
  search.addEventListener('input', load);
  onLearnChange(load);
  filterListeners.add(load);
  return { id: 'words', title: 'Words', el: node, shown: load };
}

function makeDecks(): Panel {
  const node = el(`<div class="fl-list" data-automation-id="decks">
    <div class="fl-list-bar"><button class="cv-btn fl-decks-pb" type="button">Study the Phrasebook</button></div>
    <div class="fl-list-rows" role="list"></div>
    <p class="fl-list-empty">A deck appears for each course you learn, and one for your phrasebook once you study it.</p>
  </div>`);
  const rows = q(node, '.fl-list-rows');
  const load = (): void => {
    void learn.decks().then((r) => {
      const all = [{ id: '', title: 'All words', words: r.decks.reduce((n, d) => n + d.words, 0), due: r.decks.reduce((n, d) => n + d.due, 0) }, ...r.decks];
      patchList(rows, r.decks.length ? all : [], {
        key: (d) => d.id || 'all',
        create: (d) => {
          const row = el('<div class="fl-deck" role="listitem" tabindex="0"><span class="fl-deck-title"></span><span class="fl-deck-count"></span><button class="cv-btn cv-btn-ghost fl-deck-review" type="button">Review</button></div>');
          row.addEventListener('click', (e) => {
            if ((e.target as HTMLElement).closest('.fl-deck-review')) { void openReview(d.id); return; }
            deckFilter = d.id;
            for (const x of Array.from(rows.children)) x.classList.toggle('is-active', (x as HTMLElement).dataset.key === (d.id || 'all'));
            for (const fn of filterListeners) fn();
          });
          return row;
        },
        update: (n, d) => {
          setText(q(n, '.fl-deck-title'), d.title);
          setText(q(n, '.fl-deck-count'), `${d.words} words${d.due ? ` · ${d.due} due` : ''}`);
          q<HTMLButtonElement>(n, '.fl-deck-review').disabled = !d.due;
          n.classList.toggle('is-active', (d.id || '') === deckFilter);
        },
      });
      setHidden(q(node, '.fl-list-empty'), r.decks.length > 0);
    }, noticeError);
  };
  q(node, '.fl-decks-pb').addEventListener('click', () => {
    void learn.studyPhrasebook().then((r) => { toast(r.said); load(); for (const fn of filterListeners) fn(); }, noticeError);
  });
  onLearnChange(load);
  docStore.onChange(({ changed }) => { if (changed.has('words')) load(); });
  return { id: 'decks', title: 'Decks', el: node, shown: load };
}

registerPanel('words', 'Words', makeWords);
registerPanel('decks', 'Decks', makeDecks);
