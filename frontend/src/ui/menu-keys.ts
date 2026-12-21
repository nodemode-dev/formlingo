import { anyDialogOpen } from './dialogs';
import { setClass } from './dom';
import type { PopupMenu } from './popup';

export interface MenuKeysHost {
  buttons(): HTMLButtonElement[];
  current(): { index: number; menu: PopupMenu } | null;
  open(index: number, keyboard: boolean): void;
  close(): void;
}

const root = document.documentElement;
const mac = (): boolean => /Mac/.test(navigator.platform);
const first = (n: HTMLElement): string => (n.textContent ?? '').trim().charAt(0).toLowerCase();

/** The menu bar's keyboard, as in FormVis: Alt alone goes to the bar and Alt held underlines the first letters, Alt with a
 * letter and F10 open a menu, and inside one the arrows, Home, End, Enter, Escape and typed letters work. */
export function menuKeys(host: MenuKeysHost): void {
  let lone = false;
  let before: HTMLElement | null = null;
  let typed = '';
  let typedAt = 0;
  const off = (): void => { lone = false; setClass(root, 'is-menu-mnemonics', false); };

  document.addEventListener('pointerdown', () => { lone = false; }, true);
  window.addEventListener('blur', off);
  document.addEventListener('keyup', (e) => {
    if (e.key !== 'Alt') return;
    const go = lone;
    off();
    const bars = host.buttons();
    if (!go || host.current() || anyDialogOpen() || !bars[0]) return;
    e.preventDefault();
    const from = document.activeElement;
    if (from instanceof HTMLElement && !bars.includes(from as HTMLButtonElement)) before = from;
    bars[0].focus();
  }, true);

  document.addEventListener('keydown', (e) => {
    const stop = (): void => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Alt') {
      if (!e.repeat && !mac() && !host.current() && !anyDialogOpen() && !e.ctrlKey && !e.metaKey && !e.shiftKey) { lone = true; setClass(root, 'is-menu-mnemonics', true); }
      return;
    }
    lone = false;
    const bars = host.buttons();
    const n = bars.length;
    if (!n) return;
    const now = host.current();
    if (!now) {
      if (anyDialogOpen() || e.ctrlKey || e.metaKey) return;
      const at = bars.indexOf(document.activeElement as HTMLButtonElement);
      const letter = (key: string): number => bars.findIndex((b) => first(b) === key.toLowerCase());
      if (at >= 0 && !e.altKey && !e.shiftKey) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { stop(); bars[(at + (e.key === 'ArrowRight' ? 1 : n - 1)) % n]?.focus(); return; }
        if (e.key === 'Home' || e.key === 'End') { stop(); bars[e.key === 'Home' ? 0 : n - 1]?.focus(); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') { stop(); host.open(at, true); return; }
        if (e.key === 'Escape') {
          stop();
          if (before?.isConnected && before !== document.body) before.focus(); else bars[at]?.blur();
          before = null;
          return;
        }
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const hit = letter(e.key);
          if (hit >= 0) { stop(); host.open(hit, true); }
          return;
        }
      }
      if (e.key === 'F10' && !e.altKey && !e.shiftKey) { stop(); host.open(0, true); return; }
      if (!e.altKey || e.shiftKey || mac() || !/^Key[A-Z]$/.test(e.code)) return;
      const hit = letter(e.code.slice(3));
      if (hit >= 0) { stop(); host.open(hit, true); }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const cur = now.menu.deepest();
    const items = cur.items();
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number): void => { items[(i + items.length) % items.length]?.focus(); };
    const row = items[at];
    if (e.key === 'ArrowDown') { stop(); go(at + 1); }
    else if (e.key === 'ArrowUp') { stop(); go(at < 0 ? -1 : at - 1); }
    else if (e.key === 'Home') { stop(); go(0); }
    else if (e.key === 'End') { stop(); go(-1); }
    else if (e.key === 'ArrowRight') { stop(); if (!row || !cur.enter(row)) host.open((now.index + 1) % n, true); }
    else if (e.key === 'ArrowLeft') { stop(); if (!cur.leave()) host.open((now.index + n - 1) % n, true); }
    else if (e.key === 'Enter' || e.key === ' ') { stop(); if (row && !cur.enter(row)) row.click(); }
    else if (e.key === 'Escape') { stop(); if (!cur.leave()) host.close(); }
    else if (e.key === 'Tab') { stop(); host.close(); }
    else if (e.key.length === 1 && /\S/.test(e.key) && !e.shiftKey) {
      stop();
      const t = performance.now();
      typed = t - typedAt < 700 ? typed + e.key.toLowerCase() : e.key.toLowerCase();
      typedAt = t;
      const from = typed.length === 1 ? at + 1 : Math.max(0, at);
      for (let k = 0; k < items.length; k += 1) {
        const node = items[(from + k) % items.length];
        if ((node?.querySelector('.cv-menu-label')?.textContent ?? '').trim().toLowerCase().startsWith(typed)) { node?.focus(); break; }
      }
    }
  }, true);
}
