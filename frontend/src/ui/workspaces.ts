import { onShellMounted } from '../app';
import { commands } from './commands';
import { el, setAttr, setClass, setText } from './dom';
import { Dock, WORKSPACE_ORDER, WORKSPACES, type Panel } from './panel-dock';

export const dock = new Dock();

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
  for (const name of WORKSPACE_ORDER) {
    const b = el<HTMLButtonElement>('<button class="fl-tab" type="button" role="tab"></button>');
    setText(b, TITLES[name]);
    b.dataset.automationId = `workspace.${name.toLowerCase()}`;
    b.title = SUMMARY[name];
    b.addEventListener('click', () => showWorkspace(name));
    hosts.tabs.appendChild(b);
    tabs.set(name, b);
  }
  const paint = (name: string): void => {
    for (const [n, b] of tabs) {
      setClass(b, 'is-active', n === name);
      setAttr(b, 'aria-selected', String(n === name));
    }
    setAttr(hosts.root, 'data-workspace', name.toLowerCase());
    for (const fn of listeners) fn(name);
  };
  dock.onWorkspace = paint;
  dock.load();
  loaded = true;
});
