import { catalogue } from './io/catalogue';
import { live } from './io/live';
import { comboOf, commands } from './ui/commands';
import { anyDialogOpen } from './ui/dialogs';
import { docStore } from './ui/doc-store';
import { q, revealApp } from './ui/dom';

const SHELL = `<div class="ui-app fl-app">
<header class="ui-topbar fl-titlebar">
<button class="fl-brand" type="button" data-cmd="home.show" title="Home" aria-label="FormLingo Home"><img class="fl-brand-mark" src="/brand-mark.png" width="20" height="20" alt=""><span class="fl-brand-name">FormLingo</span></button>
<div class="fl-menubar-host"></div>
<div class="fl-doc-title" aria-hidden="true"></div>
<div class="ui-topbar-tools fl-tools"></div>
</header>
<main class="ui-main fl-main">
<nav class="fl-tabs" aria-label="Workspaces"><div class="fl-tabs-list" role="tablist"></div><div class="fl-tabs-side"></div></nav>
<div class="fl-body"></div>
</main>
<footer class="ui-status"></footer>
</div>`;

export interface ShellHosts {
  root: HTMLElement;
  topbar: HTMLElement;
  menubar: HTMLElement;
  title: HTMLElement;
  tools: HTMLElement;
  tabs: HTMLElement;
  tabsSide: HTMLElement;
  body: HTMLElement;
  main: HTMLElement;
  status: HTMLElement;
}

export interface AppContext { hosts: ShellHosts }

let context: AppContext | null = null;
const mountHooks: Array<(ctx: AppContext) => void> = [];

export const appContext = (): AppContext | null => context;

export function onShellMounted(fn: (ctx: AppContext) => void): void {
  if (context) fn(context);
  else mountHooks.push(fn);
}

function mountShell(appHost: HTMLElement): ShellHosts {
  if (appHost.childElementCount > 0) throw new Error('the shell is already mounted');
  appHost.innerHTML = SHELL;
  const root = q(appHost, '.ui-app');
  if (document.documentElement.dataset.shell === 'mac') for (const part of ['.ui-topbar', '.fl-doc-title']) q(root, part).setAttribute('data-tauri-drag-region', '');
  return {
    root,
    topbar: q(root, '.ui-topbar'),
    menubar: q(root, '.fl-menubar-host'),
    title: q(root, '.fl-doc-title'),
    tools: q(root, '.ui-topbar-tools'),
    tabs: q(root, '.fl-tabs-list'),
    tabsSide: q(root, '.fl-tabs-side'),
    body: q(root, '.fl-body'),
    main: q(root, '.ui-main'),
    status: q(root, '.ui-status'),
  };
}

function bindCommandButtons(root: HTMLElement): void {
  root.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-cmd]') : null;
    if (target?.dataset.cmd) commands.run(target.dataset.cmd);
  });
}

function bindShortcuts(): void {
  window.addEventListener('keydown', (e) => {
    if (anyDialogOpen() || e.defaultPrevented) return;
    const t = e.target;
    const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const combo = comboOf(e);
    const cmd = commands.forCombo(combo);
    if (!cmd || (typing && !combo.startsWith('Mod+'))) return;
    if (typing && /^Mod\+(Shift\+)?Z$/.test(combo)) return;
    if (commands.run(cmd.id)) e.preventDefault();
  });
}

function reveal(): void {
  const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
  const settled = fonts ? Promise.race([fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  void settled.then(revealApp);
}

export function startApp(): void {
  const appHost = document.getElementById('app');
  if (!appHost) return;
  const hosts = mountShell(appHost);
  context = { hosts };
  bindCommandButtons(hosts.root);
  bindShortcuts();
  for (const fn of mountHooks.splice(0)) fn(context);
  void catalogue.refresh();
  live.onState((s) => { if (s === 'open') void catalogue.refresh(); });
  docStore.start();
  live.connect();
  reveal();
}
