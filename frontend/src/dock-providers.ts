import type { DockAppTab } from './dock/adapter';
import { api } from './io/api';
import { docStore } from './ui/doc-store';
import { el, patchList, q, setClass, setText } from './ui/dom';
import { icon } from './ui/icons';
import { noticeError } from './ui/notice';
import { openPreferences } from './ui/prefs';
import type { ProviderRow } from './ui/providers-prefs';

const T = {
  label: 'Providers',
  lead: 'Language model services the Talk tutor and image reading can use. The chosen one is marked; choose another here, and set its model, address and key in Preferences.',
  open: 'Open Preferences, Providers',
  tutor: 'Send the tutor to the chosen provider',
  state: (p: ProviderRow): string => {
    if (!p.model) return 'No model chosen yet.';
    if (!p.local && !p.key.present) return `${p.model}, needs its API key.`;
    return p.local ? `${p.model} at ${p.base_url}` : `${p.model}, key kept.`;
  },
};

function providersTab(): DockAppTab {
  return {
    id: 'providers',
    label: T.label,
    icon: icon('pfAgents', 13),
    mount(host) {
      const box = el(`<div class="fl-dock-pane"><p class="ui-note">${T.lead}</p><ul class="fl-dock-list" role="listbox" aria-label="${T.label}"></ul><div class="fl-dock-acts"><button class="ui-btn" type="button" data-act="tutor">${T.tutor}</button><button class="ui-btn" type="button" data-act="prefs">${T.open}</button></div></div>`);
      host.append(box);
      const list = q<HTMLUListElement>(box, '.fl-dock-list');
      let active = '';
      const paint = (rows: ProviderRow[]): void => {
        patchList(list, rows, {
          key: (p) => p.id,
          create: (p) => {
            const li = el('<li class="fl-dock-row" role="option" tabindex="0"><span class="fl-dock-name"></span><span class="fl-dock-state ui-note"></span></li>');
            const pick = (): void => { void api.run('providers.set', { id: li.dataset.key ?? p.id, use: true }).then(load).catch(noticeError); };
            li.addEventListener('click', pick);
            li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
            return li;
          },
          update: (li, p) => {
            setText(q(li, '.fl-dock-name'), p.name);
            setText(q(li, '.fl-dock-state'), T.state(p));
            setClass(li, 'is-on', p.id === active);
            li.setAttribute('aria-selected', String(p.id === active));
          },
        });
      };
      const load = (): Promise<void> => api.run('providers.list').then((r) => {
        const got = (r as { result: { active: string; list: ProviderRow[] } }).result;
        active = got.active;
        paint(got.list);
      });
      q(box, '[data-act="prefs"]').addEventListener('click', () => openPreferences('Providers'));
      q(box, '[data-act="tutor"]').addEventListener('click', () => { void api.run('settings.set', { key: 'tutor', value: 'provider' }).catch(noticeError); });
      const off = docStore.onChange(({ changed }) => { if (changed.has('settings')) void load().catch(() => undefined); });
      void load().catch(noticeError);
      return off;
    },
  };
}

const tabs: DockAppTab[] = [providersTab()];

export function addDockTab(tab: DockAppTab): void {
  tabs.push(tab);
}

export function dockTabs(): DockAppTab[] {
  return tabs;
}
