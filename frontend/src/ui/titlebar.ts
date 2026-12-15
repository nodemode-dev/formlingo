import { onShellMounted } from '../app';
import { setAttr, setHtml, setTitle } from './dom';
import { icon } from './icons';

export type TitlebarMode = 'own' | 'desktop' | 'mac' | 'none';
type Edge = 'North' | 'South' | 'East' | 'West' | 'NorthEast' | 'NorthWest' | 'SouthEast' | 'SouthWest';

const EDGES: Edge[] = ['North', 'South', 'East', 'West', 'NorthEast', 'NorthWest', 'SouthEast', 'SouthWest'];
const T = { minimize: 'Minimise', maximize: 'Maximise', restore: 'Restore', close: 'Close' };

function given(): TitlebarMode {
  const root = document.documentElement;
  if (!('__TAURI_INTERNALS__' in window)) return 'none';
  if (root.dataset.shell === 'mac') return 'mac';
  return root.classList.contains('has-desktop-titlebar') ? 'desktop' : 'own';
}

let mode: TitlebarMode = 'none';

export const titlebarMode = (): TitlebarMode => mode;

export const titlebarSettingOffered = (): boolean => (mode === 'own' || mode === 'desktop') && (window as Window & { __FORMLINGO_TITLEBAR_SETTING?: boolean }).__FORMLINGO_TITLEBAR_SETTING === true;

function paint(next: TitlebarMode): void {
  mode = next;
  const root = document.documentElement;
  root.classList.toggle('has-own-titlebar', next === 'own');
  root.classList.toggle('has-desktop-titlebar', next === 'desktop');
}

async function current() {
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  return getCurrentWindow();
}

export async function useDesktopTitlebar(on: boolean): Promise<boolean> {
  const { invoke } = await import('@tauri-apps/api/core');
  const got = await invoke<{ mode: TitlebarMode; desktop: boolean }>('titlebar_set', { desktop: on });
  paint(got.mode);
  return got.desktop;
}

onShellMounted(({ hosts }) => {
  mode = given();
  if (mode === 'none' || mode === 'mac') return;
  const box = hosts.topbar.querySelector<HTMLElement>('.fl-caption');
  if (!box) return;
  const min = box.querySelector<HTMLButtonElement>('[data-caption="min"]') as HTMLButtonElement;
  const max = box.querySelector<HTMLButtonElement>('[data-caption="max"]') as HTMLButtonElement;
  const close = box.querySelector<HTMLButtonElement>('[data-caption="close"]') as HTMLButtonElement;
  const label = (b: HTMLButtonElement, name: string, text: string): void => {
    setHtml(b, icon(name, 14), name);
    setTitle(b, text);
    setAttr(b, 'aria-label', text);
  };
  label(min, 'minus', T.minimize);
  label(close, 'close', T.close);
  let wide: boolean | null = null;
  const paintMax = async (): Promise<void> => {
    const now = await current().then((w) => w.isMaximized()).catch(() => false);
    if (now === wide) return;
    wide = now;
    label(max, now ? 'duplicate' : 'maximize', now ? T.restore : T.maximize);
  };
  min.addEventListener('click', () => { void current().then((w) => w.minimize()).catch(() => undefined); });
  max.addEventListener('click', () => { void current().then((w) => w.toggleMaximize()).catch(() => undefined); });
  close.addEventListener('click', () => { void current().then((w) => w.close()).catch(() => undefined); });
  window.addEventListener('resize', () => { void paintMax(); });
  void paintMax();
  for (const grip of Array.from(hosts.root.querySelectorAll<HTMLElement>('.fl-edges .fl-edge'))) {
    const edge = grip.dataset.edge as Edge | undefined;
    if (!edge || !EDGES.includes(edge)) continue;
    grip.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0 || mode !== 'own' || wide) return;
      ev.preventDefault();
      void current().then((w) => w.startResizeDragging(edge as never)).catch(() => undefined);
    });
  }
});
