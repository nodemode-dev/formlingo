import { onShellMounted } from '../app';
import { toast } from './toast';

export interface EntryStatus { outcome: string; appimage: boolean; enabled: boolean; path: string }

let known: EntryStatus | null = null;

const inDesktop = (): boolean => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

async function ask(): Promise<EntryStatus | null> {
  if (!inDesktop()) return null;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    known = await invoke<EntryStatus>('desktop_entry_status');
  } catch {
    return known;
  }
  return known;
}

export const entryKnown = (): EntryStatus | null => known;

export async function setEntry(on: boolean): Promise<EntryStatus | null> {
  if (!inDesktop()) return null;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('desktop_entry_set', { on });
  } catch {
    toast('The applications menu entry could not be changed.', 'error');
  }
  return ask();
}

onShellMounted(() => {
  void ask().then((status) => {
    if (status?.outcome !== 'added') return;
    toast('FormLingo was added to your applications menu. You can remove it now or turn this off at any time in Settings.', 'info', { label: 'Remove', run: () => void setEntry(false) });
  });
});
