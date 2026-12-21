import { onShellMounted } from '../app';
import { catalogue } from '../io/catalogue';
import { CommandPalette } from './command-palette';
import { commands, keyLabel } from './commands';
import { el, setHtml, setText, setTitle } from './dom';
import { showAbout } from './help';
import { icon } from './icons';
import { MenuBar } from './menubar';
import { NativeMenus, wantsNativeMenus } from './native-menu';
import { openPreferences } from './prefs';
import { redo, undo } from './run';
import { applyTheme, isLight, onTheme, toggleLight } from './themes';
import { onWorkspace } from './workspaces';

let palette: CommandPalette | null = null;

commands.add(
  {
    id: 'palette.open',
    title: 'Search Commands',
    summary: 'Open the command palette to find and run any command by name.',
    icon: 'search',
    group: 'Help',
    keys: 'Mod+K',
    run: () => { palette ??= new CommandPalette(); palette.show(); },
  },
  { id: 'edit.undo', title: 'Undo', summary: 'Undo the last change.', icon: 'undo', group: 'Edit', keys: 'Mod+Z', run: () => { void undo(); } },
  { id: 'edit.redo', title: 'Redo', summary: 'Redo the last change that was undone.', icon: 'redo', group: 'Edit', keys: 'Mod+Shift+Z', run: () => { void redo(); } },
  { id: 'appearance.toggle', title: 'Switch Light and Dark', summary: 'Switch between your dark and your light appearance. Every appearance is in Preferences.', icon: 'theme', group: 'View', run: toggleLight },
);

function chip(id: string, name?: string): HTMLButtonElement {
  const c = commands.get(id);
  const b = el<HTMLButtonElement>(`<button class="ui-icon-btn fl-chip" type="button" data-cmd="${id}">${icon(name ?? c?.icon ?? 'info', 16)}</button>`);
  b.title = c ? [c.title.replace(/\.\.\.$/, ''), keyLabel(c.keys)].filter(Boolean).join(' · ') : id;
  b.setAttribute('aria-label', c?.title.replace(/\.\.\.$/, '') ?? id);
  return b;
}

onShellMounted(({ hosts }) => {
  applyTheme();
  if (wantsNativeMenus()) new NativeMenus(showAbout, () => openPreferences()).start();
  const bar = new MenuBar();
  hosts.menubar.appendChild(bar.el);
  catalogue.onChange(() => bar.build());
  const theme = chip('appearance.toggle');
  const gear = chip('window.preferences', 'settings');
  gear.title = 'Preferences';
  gear.dataset.prefsOpen = '';
  gear.setAttribute('aria-haspopup', 'dialog');
  gear.setAttribute('aria-expanded', 'false');
  hosts.tools.append(chip('edit.undo'), chip('edit.redo'), el('<span class="fl-tools-gap"></span>'), chip('palette.open'), theme, gear);
  const paint = (): void => {
    const light = isLight();
    setHtml(theme, icon(light ? 'moon' : 'sun', 16), light ? 'moon' : 'sun');
    setTitle(theme, light ? 'Switch to dark' : 'Switch to light');
  };
  paint();
  onTheme(paint);
  onWorkspace((name) => {
    setText(hosts.title, name === 'Home' ? 'FormLingo' : name);
    document.title = name === 'Home' ? 'FormLingo' : `${name} · FormLingo`;
  });
});
