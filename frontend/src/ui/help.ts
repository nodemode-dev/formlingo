import { VERSION } from '../version';
import { commands, keyLabel } from './commands';
import { Dialog } from './dialogs';
import { el, escapeHtml } from './dom';
import { itemsOf, menus, type MenuItem } from './menus';

let shortcuts: Dialog | null = null;
let about: Dialog | null = null;

function ids(items: MenuItem[]): string[] {
  const out: string[] = [];
  for (const it of items) {
    if (typeof it === 'string' && it !== '-') out.push(it);
    else if (typeof it === 'object') out.push(...ids(it.items));
  }
  return out;
}

function fillShortcuts(d: Dialog): void {
  const seen = new Set<string>();
  const groups: string[] = [];
  for (const def of menus()) {
    const rows = ids(itemsOf(def)).map((id) => commands.get(id)).filter((c) => c && c.keys && !seen.has(c.id));
    if (!rows.length) continue;
    groups.push(`<section class="fl-keys-group"><h3 class="fl-keys-title">${escapeHtml(def.title)}</h3>${rows.map((c) => {
      seen.add(c!.id);
      return `<div class="fl-keys-row"><span>${escapeHtml(c!.title.replace(/\.\.\.$/, ''))}</span><kbd class="fl-kbd">${escapeHtml(keyLabel(c!.keys))}</kbd></div>`;
    }).join('')}</section>`);
  }
  const rest = commands.all().filter((c) => c.keys && !seen.has(c.id));
  if (rest.length) groups.push(`<section class="fl-keys-group"><h3 class="fl-keys-title">Everywhere</h3>${rest.map((c) => `<div class="fl-keys-row"><span>${escapeHtml(c.title)}</span><kbd class="fl-kbd">${escapeHtml(keyLabel(c.keys))}</kbd></div>`).join('')}</section>`);
  d.body.replaceChildren(el(`<div class="fl-keys">${groups.join('')}</div>`));
}

export function showShortcuts(): void {
  if (!shortcuts) {
    shortcuts = new Dialog('Keyboard Shortcuts', 620);
    shortcuts.button('Done', 'primary', () => shortcuts?.close());
  }
  fillShortcuts(shortcuts);
  shortcuts.open();
}

export function showAbout(): void {
  if (!about) {
    about = new Dialog('About FormLingo', 460);
    about.body.appendChild(el(`<div class="fl-about">
      <img class="fl-about-mark" src="/brand-mark.png" width="72" height="72" alt="">
      <div class="fl-about-name">FormLingo</div>
      <div class="fl-about-version">Version ${escapeHtml(VERSION)}</div>
      <p class="cv-note">Learn a language and translate on your own computer: lessons, review, speaking and an offline translator, with no account and nothing sent anywhere unless you join formai.quest.</p>
      <p class="cv-note">Apache-2.0. Copyright 2026 NodeAgentc, Inc. Third-party works and their licences are listed in NOTICE.md.</p>
    </div>`));
    about.button('Done', 'primary', () => about?.close());
  }
  about.open();
}

commands.add(
  { id: 'help.shortcuts', title: 'Keyboard Shortcuts', summary: 'List every keyboard shortcut, grouped by menu.', icon: 'commandPalette', group: 'Help', keys: 'Mod+/', run: showShortcuts },
  { id: 'help.about', title: 'About FormLingo', summary: 'The version, what FormLingo is for, and its licence.', icon: 'info', group: 'Help', run: showAbout },
);
