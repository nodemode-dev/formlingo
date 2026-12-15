import { catalogue } from '../io/catalogue';
import { itemsOf, menus, toEntries } from './menus';
import type { PopupEntry } from './popup';

export const wantsNativeMenus = (): boolean => '__TAURI_INTERNALS__' in window && /Mac/.test(navigator.platform || navigator.userAgent);

const RESERVED = new Set(['Cmd+C', 'Cmd+V', 'Cmd+X', 'Cmd+A', 'Cmd+Z', 'Cmd+Shift+Z', 'Cmd+H', 'Cmd+Alt+H', 'Cmd+Q', 'Cmd+M']);

export function normalizeCombo(shortcut: string): string {
  const parts = shortcut.split('+').map((p) => (p === 'Opt' ? 'Alt' : p));
  const order = ['Ctrl', 'Cmd', 'Alt', 'Shift'];
  const mods = order.filter((m) => parts.includes(m));
  const key = parts.filter((p) => !order.includes(p));
  return [...mods, ...key].join('+');
}

export function accelerator(shortcut: string | null | undefined): string | null {
  if (!shortcut || RESERVED.has(normalizeCombo(shortcut))) return null;
  const parts = shortcut.split('+');
  if (!parts.some((p) => p === 'Cmd' || p === 'Ctrl')) return null;
  const names: Record<string, string> = {
    Cmd: 'CmdOrCtrl', Ctrl: 'Ctrl', Alt: 'Alt', Opt: 'Alt', Shift: 'Shift',
    Delete: 'Delete', Backspace: 'Backspace', Escape: 'Escape', Enter: 'Enter', Return: 'Enter', Tab: 'Tab', Space: 'Space',
    Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown',
    ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', Left: 'Left', Right: 'Right', Up: 'Up', Down: 'Down',
    '=': '=', '-': '-', '[': '[', ']': ']', ',': ',', '.': '.', '/': '/', ';': ';', "'": "'", '`': '`', '\\': '\\',
  };
  const out: string[] = [];
  for (const p of parts) {
    if (names[p]) out.push(names[p]);
    else if (/^[A-Za-z0-9]$/.test(p)) out.push(p.toUpperCase());
    else if (/^F([1-9]|1[0-2])$/.test(p)) out.push(p);
    else return null;
  }
  return out.join('+');
}

type Api = typeof import('@tauri-apps/api/menu');

export class NativeMenus {
  private building = false;
  private again = false;
  private timer = 0;

  constructor(private readonly about: () => void, private readonly settings: () => void) {}

  start(): void {
    document.documentElement.classList.add('has-native-menus');
    catalogue.onChange(() => this.schedule(0));
    this.schedule(0);
  }

  schedule(delay: number): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.build(), delay);
  }

  async build(): Promise<void> {
    if (this.building) {
      this.again = true;
      return;
    }
    this.building = true;
    try {
      const api: Api = await import('@tauri-apps/api/menu');
      const sep = (): Promise<unknown> => api.PredefinedMenuItem.new({ item: 'Separator' });
      const item = async (label: string, shortcut: string | null | undefined, enabled: boolean, checked: boolean | null | undefined, run: () => void): Promise<unknown> => {
        const acc = accelerator(shortcut);
        const base = { text: label, enabled, action: () => run() };
        const opts = acc ? { ...base, accelerator: acc } : base;
        try {
          return typeof checked === 'boolean' ? await api.CheckMenuItem.new({ ...opts, checked }) : await api.MenuItem.new(opts);
        } catch {
          return typeof checked === 'boolean' ? api.CheckMenuItem.new({ ...base, checked }) : api.MenuItem.new(base);
        }
      };
      const fromEntries = async (entries: PopupEntry[]): Promise<unknown[]> => {
        const out: unknown[] = [];
        for (const e of entries) {
          if (e === '-') out.push(await sep());
          else if (e.children) {
            const kids = typeof e.children === 'function' ? await e.children() : e.children;
            if (kids.length) out.push(await api.Submenu.new({ text: e.label, items: (await fromEntries(kids)) as never[] }));
          } else out.push(await item(e.label, e.shortcut, e.enabled !== false, e.checked, () => e.run?.()));
        }
        return out;
      };
      const top: unknown[] = [
        await api.Submenu.new({
          text: 'FormLingo',
          items: [
            await item('About FormLingo', null, true, undefined, this.about),
            await sep(),
            await item('Settings...', 'Cmd+,', true, undefined, this.settings),
            await sep(),
            await api.PredefinedMenuItem.new({ item: 'Hide' }),
            await api.PredefinedMenuItem.new({ item: 'HideOthers' }),
            await api.PredefinedMenuItem.new({ item: 'ShowAll' }),
            await sep(),
            await api.PredefinedMenuItem.new({ item: 'Quit' }),
          ] as never[],
        }),
      ];
      for (const def of menus()) {
        const entries = toEntries(itemsOf(def).filter((i) => i !== 'window.preferences' && i !== 'help.about'));
        const kids = await fromEntries(entries);
        if (def.title === 'Edit') {
          kids.push(await sep());
          for (const k of ['Cut', 'Copy', 'Paste', 'SelectAll'] as const) kids.push(await api.PredefinedMenuItem.new({ item: k }));
        }
        if (def.title === 'Window') {
          kids.push(await sep(), await api.PredefinedMenuItem.new({ item: 'Minimize' }), await api.PredefinedMenuItem.new({ item: 'Fullscreen' }));
        }
        if (kids.length) top.push(await api.Submenu.new({ text: def.title, items: kids as never[] }));
      }
      const menu = await api.Menu.new({ items: top as never[] });
      await menu.setAsAppMenu();
      document.documentElement.classList.add('has-native-menus');
    } catch (err) {
      console.warn('FormLingo could not build the macOS menu bar', err);
    } finally {
      this.building = false;
      if (this.again) {
        this.again = false;
        this.schedule(0);
      }
    }
  }
}
