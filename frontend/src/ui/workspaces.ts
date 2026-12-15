import { onShellMounted } from '../app';
import { learn, onLearnChange, type Progress } from '../io/learn';
import { commands } from './commands';
import { docStore } from './doc-store';
import { el, q, setAttr, setClass, setHidden, setText } from './dom';
import { icon } from './icons';
import { Dock, WORKSPACE_ORDER, WORKSPACES, type Panel } from './panel-dock';

export const dock = new Dock();
const SIDE_KEY = 'formlingo.side';
const SIDE_GROUP: Record<string, string> = { Learn: 'Learn', Models: 'This computer' };

const TITLES: Record<string, string> = {
  Home: 'Home', Translate: 'Translate', Conversation: 'Conversation', Learn: 'Learn', Review: 'Review', Talk: 'Talk', Words: 'Words', Models: 'Models',
};
const SUMMARY: Record<string, string> = {
  Home: 'Your languages, today\'s goal and where you left off.',
  Translate: 'Translate text and documents on this computer.',
  Conversation: 'Two people, two languages: each speaks, the other hears it in theirs.',
  Learn: 'The course path and its lessons.',
  Review: 'What your memory is about to lose, timed for you.',
  Talk: 'Role play with the local tutor, by voice or by text.',
  Words: 'Your words and decks.',
  Models: 'The models on this computer and what each language can do offline.',
};
const listeners = new Set<(name: string) => void>();

export function registerPanel(id: string, title: string, factory: () => Panel): void {
  dock.register(id, title, factory);
}

let loaded = false;

export function onWorkspace(fn: (name: string) => void): void {
  listeners.add(fn);
  if (loaded) fn(dock.workspace);
}

export function showWorkspace(name: string): void {
  if (!WORKSPACES[name] || dock.workspace === name) return;
  dock.switchTo(name);
}

export function showPanel(id: string): void {
  dock.show(id);
}

WORKSPACE_ORDER.forEach((name, i) => {
  commands.add({
    id: `workspace.${name.toLowerCase()}`,
    title: TITLES[name],
    summary: SUMMARY[name],
    icon: name.toLowerCase(),
    group: 'Window',
    keys: `Mod+${i + 1}`,
    run: () => showWorkspace(name),
  });
});

commands.add(
  { id: 'home.show', title: 'Home', summary: SUMMARY.Home, icon: 'home', group: 'Window', run: () => showWorkspace('Home') },
  { id: 'workspace.reset', title: 'Reset This Workspace', summary: 'Put the panels of this workspace back where FormLingo puts them.', icon: 'refresh', group: 'Window', run: () => dock.resetWorkspace() },
  {
    id: 'workspace.resetAll',
    title: 'Reset All Workspaces',
    summary: 'Put the panels of every workspace back where FormLingo puts them.',
    icon: 'refresh',
    group: 'Window',
    run: () => {
      try { localStorage.removeItem('formlingo.dock'); } catch { return; }
      dock.applyLayout(WORKSPACES[dock.workspace], dock.workspace);
      dock.save();
    },
  },
  { id: 'dock.maximize', title: 'Maximize Panel', summary: 'Give the focused panel the whole window, or give the space back.', icon: 'maximize', group: 'View', keys: 'Mod+Shift+M', run: () => dock.toggleMaximizeFocused() },
);

onShellMounted(({ hosts }) => {
  hosts.body.appendChild(dock.el);
  const tabs = new Map<string, HTMLButtonElement>();
  const badges = new Map<string, HTMLElement>();
  for (const name of WORKSPACE_ORDER) {
    const group = SIDE_GROUP[name];
    if (group) hosts.sideList.append(el('<div class="fl-side-sep" aria-hidden="true"></div>'), el(`<div class="fl-side-title">${group}</div>`));
    const b = el<HTMLButtonElement>(`<button class="fl-side-item" type="button">${icon(name.toLowerCase(), 16)}<span class="fl-side-label"></span></button>`);
    setText(q(b, '.fl-side-label'), TITLES[name]);
    b.dataset.automationId = `workspace.${name.toLowerCase()}`;
    b.title = `${TITLES[name]}: ${SUMMARY[name]}`;
    b.setAttribute('aria-label', TITLES[name]);
    if (name === 'Review' || name === 'Words') {
      const badge = el('<span class="fl-side-badge" hidden></span>');
      b.appendChild(badge);
      badges.set(name, badge);
    }
    b.addEventListener('click', () => showWorkspace(name));
    hosts.sideList.appendChild(b);
    tabs.set(name, b);
  }
  hosts.sideFoot.append(
    el(`<button class="fl-side-item" type="button" data-cmd="window.preferences.network" title="Local only: nothing leaves this computer unless you download a model, choose a provider for the tutor or join formai.quest" aria-label="Local only">${icon('pfNetwork', 16)}<span class="fl-side-label">Local only</span></button>`),
    el(`<button class="fl-side-item" type="button" data-cmd="window.preferences" title="Preferences" aria-label="Preferences" aria-haspopup="dialog" data-automation-id="side.preferences">${icon('settings', 16)}<span class="fl-side-label">Preferences</span></button>`),
  );
  const fold = hosts.sideFold;
  fold.innerHTML = icon('chevronLeft', 14);
  const paintFold = (): void => {
    const rail = document.documentElement.dataset.side === 'rail';
    const label = rail ? 'Expand the side panel' : 'Collapse the side panel to icons';
    if (fold.title !== label) { fold.title = label; fold.setAttribute('aria-label', label); }
    setAttr(fold, 'aria-expanded', String(!rail));
  };
  fold.addEventListener('click', () => {
    const rail = document.documentElement.dataset.side !== 'rail';
    if (rail) document.documentElement.dataset.side = 'rail';
    else delete document.documentElement.dataset.side;
    try { localStorage.setItem(SIDE_KEY, rail ? 'rail' : 'full'); } catch { void 0; }
    paintFold();
  });
  paintFold();
  const narrow = window.matchMedia('(max-width: 900px)');
  narrow.addEventListener('change', () => {
    let kept = '';
    try { kept = localStorage.getItem(SIDE_KEY) ?? ''; } catch { kept = ''; }
    if (narrow.matches || kept === 'rail') document.documentElement.dataset.side = 'rail';
    else delete document.documentElement.dataset.side;
    paintFold();
  });
  const paintCounts = (p: Progress): void => {
    for (const [name, n] of [['Review', p.due], ['Words', p.words]] as const) {
      const badge = badges.get(name);
      if (!badge) continue;
      setText(badge, String(n));
      setHidden(badge, !n);
    }
  };
  const loadCounts = (): void => { void learn.progress().then(paintCounts, () => undefined); };
  onLearnChange(loadCounts);
  docStore.onChange(({ changed }) => { if (changed.has('progress') || changed.has('words')) loadCounts(); });
  loadCounts();
  const paint = (name: string): void => {
    for (const [n, b] of tabs) {
      setClass(b, 'is-active', n === name);
      if (n === name) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
    setAttr(hosts.root, 'data-workspace', name.toLowerCase());
    for (const fn of listeners) fn(name);
  };
  dock.onWorkspace = paint;
  dock.load();
  loaded = true;
});
