import { catalogue } from './io/catalogue';
import { live } from './io/live';
import { comboOf, commands } from './ui/commands';
import { anyDialogOpen } from './ui/dialogs';
import { docStore } from './ui/doc-store';
import { q, revealApp } from './ui/dom';
import { enhanceAllSelects } from './ui/dropdown';

const SHELL = `<div class="ui-app fl-app">
<header class="ui-topbar fl-titlebar">
<button class="fl-brand" type="button" data-cmd="home.show" title="Home" aria-label="FormLingo Home"><img class="fl-brand-mark" src="/brand-mark.png" width="20" height="20" alt=""><span class="fl-brand-name">FormLingo</span></button>
<div class="fl-menubar-host"></div>
<div class="fl-doc-title" aria-hidden="true"></div>
<div class="ui-topbar-tools fl-tools"></div>
<div class="fl-caption" role="group" aria-label="Window"><button type="button" data-caption="min"></button><button type="button" data-caption="max"></button><button type="button" data-caption="close"></button></div>
</header>
<aside class="fl-side" id="fl-side" aria-label="Workspaces">
<div class="fl-side-scroll">
<div class="fl-side-brand"><img class="fl-side-mark" src="/brand-mark.png" width="26" height="26" alt=""><span class="fl-side-brand-text" translate="no"><b>FormLingo</b><span>by nodemode.ai</span></span></div>
<nav class="fl-side-list" aria-label="Workspaces"></nav>
<div class="fl-side-foot"></div>
</div>
<div class="fl-side-seam" role="separator" aria-orientation="vertical" aria-label="Resize the side panel" tabindex="0" aria-valuemin="180" aria-valuemax="420" aria-valuenow="232" title="Drag to resize, double-click to reset"></div>
<button class="fl-side-fold" type="button" aria-controls="fl-side" title="Collapse the side panel to icons" aria-label="Collapse the side panel to icons" aria-expanded="true"></button>
</aside>
<main class="ui-main fl-main">
<div class="fl-body"></div>
</main>
<footer class="ui-status"></footer>
<div class="fl-edges" aria-hidden="true"><div class="fl-edge" data-edge="North"></div><div class="fl-edge" data-edge="South"></div><div class="fl-edge" data-edge="East"></div><div class="fl-edge" data-edge="West"></div><div class="fl-edge" data-edge="NorthEast"></div><div class="fl-edge" data-edge="NorthWest"></div><div class="fl-edge" data-edge="SouthEast"></div><div class="fl-edge" data-edge="SouthWest"></div></div>
</div>`;

export interface ShellHosts {
  root: HTMLElement;
  topbar: HTMLElement;
  menubar: HTMLElement;
  title: HTMLElement;
  tools: HTMLElement;
  side: HTMLElement;
  sideList: HTMLElement;
  sideFoot: HTMLElement;
  sideFold: HTMLButtonElement;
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
  const html = document.documentElement;
  if (html.dataset.shell === 'mac' || html.classList.contains('has-own-titlebar')) q(root, '.ui-topbar').setAttribute('data-tauri-drag-region', 'deep');
  return {
    root,
    topbar: q(root, '.ui-topbar'),
    menubar: q(root, '.fl-menubar-host'),
    title: q(root, '.fl-doc-title'),
    tools: q(root, '.ui-topbar-tools'),
    side: q(root, '.fl-side'),
    sideList: q(root, '.fl-side-list'),
    sideFoot: q(root, '.fl-side-foot'),
    sideFold: q<HTMLButtonElement>(root, '.fl-side-fold'),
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
  enhanceAllSelects();
  void catalogue.refresh();
  live.onState((s) => { if (s === 'open') void catalogue.refresh(); });
  docStore.start();
  live.connect();
  reveal();
}
