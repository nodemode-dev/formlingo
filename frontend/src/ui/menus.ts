import { catalogue } from '../io/catalogue';
import { commands } from './commands';
import { WORKSPACE_ORDER } from './panel-dock';
import type { PopupEntry } from './popup';
import { invoke } from './run';

export type MenuItem = string | '-' | { label: string; items: MenuItem[] };

export interface MenuDef {
  title: string;
  items: MenuItem[] | (() => MenuItem[]);
}

const extra: MenuDef[] = [];

export const MENUS: MenuDef[] = [
  { title: 'File', items: ['file.open', 'file.import', '-', 'home.show', '-', 'window.preferences'] },
  { title: 'Edit', items: ['edit.undo', 'edit.redo', '-', 'palette.open'] },
  { title: 'View', items: ['appearance.toggle', '-', 'view.zoomIn', 'view.zoomOut', 'view.actualSize', '-', 'dock.maximize'] },
  { title: 'Learn', items: ['learn.continue', 'learn.review', 'learn.phrasebook', 'learn.make', 'learn.quests', '-', 'workspace.learn', 'workspace.review', 'workspace.talk', 'workspace.words'] },
  { title: 'Translate', items: ['workspace.translate', 'translate.document', 'translate.image', '-', 'translate.swap', 'translate.copy', 'translate.keep', 'translate.lesson', '-', 'workspace.conversation', 'conversation.speakA', 'conversation.speakB', 'conversation.stopVoice'] },
  { title: 'Window', items: () => [...WORKSPACE_ORDER.map((n) => `workspace.${n.toLowerCase()}`), '-', 'workspace.reset', 'workspace.resetAll', '-', 'dock.toggle', 'dock.terminal', 'dock.tourAgain'] },
  { title: 'Help', items: ['help.shortcuts', 'palette.open', '-', 'help.about'] },
];

export function addMenu(def: MenuDef): void {
  extra.push(def);
}

export function menus(): MenuDef[] {
  return [...MENUS.slice(0, -1), ...extra, MENUS[MENUS.length - 1]];
}

export function itemsOf(def: MenuDef): MenuItem[] {
  return typeof def.items === 'function' ? def.items() : def.items;
}

export function keysOf(keys: string | undefined): string | null {
  return keys ? keys.replace(/^Mod\+/, 'Cmd+').replace(/\+Mod\+/, '+Cmd+') : null;
}

export function toEntries(items: MenuItem[]): PopupEntry[] {
  const out: PopupEntry[] = [];
  for (const it of items) {
    if (it === '-') {
      out.push('-');
      continue;
    }
    if (typeof it === 'object') {
      const kids = toEntries(it.items);
      if (kids.some((k) => k !== '-')) out.push({ label: it.label, children: kids });
      continue;
    }
    const own = commands.get(it);
    if (own) {
      out.push({ label: own.title, shortcut: keysOf(own.keys), enabled: commands.enabled(own), id: `menu.cmd.${own.id}`, run: () => { commands.run(own.id); } });
      continue;
    }
    const eng = catalogue.find(it);
    if (eng) out.push({ label: eng.params.length ? `${eng.title}...` : eng.title, id: `menu.cmd.${eng.name}`, run: () => invoke(eng) });
  }
  return out;
}
