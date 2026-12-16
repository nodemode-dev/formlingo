import { addDockTab } from './dock-providers';
import { api, call } from './io/api';
import { onAndroid } from './ui/android';
import { docStore } from './ui/doc-store';
import { el, patchList, q, setDisabled, setText, setValue } from './ui/dom';
import { icon } from './ui/icons';
import type { ProviderRow } from './ui/providers-prefs';

const T = {
  label: 'Ollama',
  lead: 'An Ollama server on this device (in Termux) or on another computer, reached by its address. Load its models, then choose one; the Ollama provider becomes the chosen one.',
  address: 'Address',
  model: 'Model',
  load: 'Load Models',
  tutor: 'Send the tutor to Ollama',
  loading: 'Asking Ollama for its models.',
  listed: (n: number): string => (n ? `Ollama answered with ${n} model${n === 1 ? '' : 's'}.` : 'Ollama answered and lists no models. Pull one in Ollama first (ollama pull, then the model name).'),
  now: (model: string): string => `The tutor's provider is Ollama, ${model}.`,
  tutorSet: 'The tutor now uses Ollama.',
};

function mount(host: HTMLElement): () => void {
  const box = el(`<div class="fl-dock-pane fl-ollama"><p class="ui-note">${T.lead}</p><div class="fl-ollama-body"><label class="fl-ollama-row"><span>${T.address}</span><input class="ui-input" type="url" spellcheck="false" placeholder="http://127.0.0.1:11434/v1"></label><label class="fl-ollama-row"><span>${T.model}</span><select class="ui-input"></select></label><p class="ui-note fl-ollama-said" role="status"></p></div><div class="fl-dock-acts"><button class="ui-btn ui-btn-primary" type="button" data-act="load">${T.load}</button><button class="ui-btn" type="button" data-act="tutor">${T.tutor}</button></div></div>`);
  host.append(box);
  const address = q<HTMLInputElement>(box, 'input');
  const pick = q<HTMLSelectElement>(box, 'select');
  const said = q(box, '.fl-ollama-said');
  const load = q<HTMLButtonElement>(box, '[data-act="load"]');
  address.setAttribute('aria-label', T.address);
  pick.setAttribute('aria-label', T.model);
  const fail = (err: unknown): void => setText(said, err instanceof Error ? err.message : String(err));
  const fill = (models: string[]): void => patchList(pick, models, {
    key: (m) => m,
    create: () => document.createElement('option'),
    update: (node, m) => { const o = node as HTMLOptionElement; if (o.value !== m) { o.value = m; o.textContent = m; } },
  });

  const paint = (): Promise<void> => api.run('providers.list').then((r) => {
    const got = (r as { result: { active: string; list: ProviderRow[] } }).result;
    const o = got.list.find((p) => p.id === 'ollama');
    if (!o) return;
    if (document.activeElement !== address) setValue(address, o.base_url);
    if (o.model && !Array.from(pick.options).some((x) => x.value === o.model)) fill([...Array.from(pick.options).map((x) => x.value), o.model]);
    setValue(pick, o.model);
    if (got.active === 'ollama' && o.model) setText(said, T.now(o.model));
  });

  load.addEventListener('click', () => {
    setDisabled(load, true);
    setText(said, T.loading);
    void api.run('providers.set', { id: 'ollama', address: address.value.trim() })
      .then(() => call<{ models: Array<{ id: string }> }>('GET', '/api/providers/models/ollama', undefined, 30000))
      .then((r) => { fill(r.models.map((m) => m.id)); setText(said, T.listed(r.models.length)); })
      .catch(fail)
      .finally(() => setDisabled(load, false));
  });
  pick.addEventListener('change', () => {
    if (!pick.value) return;
    void api.run('providers.set', { id: 'ollama', address: address.value.trim(), model: pick.value, use: true }).then(paint).catch(fail);
  });
  q(box, '[data-act="tutor"]').addEventListener('click', () => {
    void api.run('settings.set', { key: 'tutor', value: 'provider:ollama' }).then(() => setText(said, T.tutorSet)).catch(fail);
  });
  const off = docStore.onChange(({ changed }) => { if (changed.has('settings')) void paint().catch(() => undefined); });
  void paint().catch(fail);
  return off;
}

if (onAndroid()) addDockTab({ id: 'ollama', label: T.label, icon: icon('pfAgents', 13), mount });
