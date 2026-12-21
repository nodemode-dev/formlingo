import { api, call } from '../io/api';
import { docStore } from './doc-store';
import { el, patchList, q, setDisabled, setHidden, setText, setValue } from './dom';
import { noticeError } from './notice';
import { addPrefSection } from './prefs';

export interface ProviderRow { id: string; kind: 'preset' | 'custom'; name: string; base_url: string; model: string; local: boolean; key: { present: boolean; last4: string; error?: string } }
interface ProviderList { active: string; list: ProviderRow[] }

const T = {
  lead: 'The Talk tutor and reading text in images can use a language model service instead of, or as well as, the models on this computer. Choose it here; Speech, Talk tutor says when it is used.',
  provider: 'Provider',
  model: 'Model',
  list: 'List models',
  address: 'Address',
  name: 'Name',
  key: 'API key',
  save: 'Keep key',
  forget: 'Forget key',
  add: 'Add your own provider',
  remove: 'Remove',
  kept: (last4: string) => (last4 ? `A key is kept, ending ${last4}.` : 'A key is kept.'),
  none: 'No key is kept.',
  local: 'Runs on your own computer or network; a key is optional.',
  keys: 'Keys are kept in this computer\'s keychain or, where there is none, sealed in a file only you can read (on Android with a key from the Android Keystore), never written in your lessons or sent anywhere but this provider\'s address.',
  listed: (n: number) => `${n} models listed; type one or pick it.`,
};

let current: ProviderList = { active: '', list: [] };

async function load(): Promise<ProviderList> {
  current = ((await api.run('providers.list')) as { result: ProviderList }).result;
  return current;
}

async function change(params: Record<string, unknown>): Promise<void> {
  current = ((await api.run('providers.set', params)) as { result: ProviderList }).result;
}

addPrefSection({
  name: 'Providers',
  icon: 'pfAgents',
  fill(body, group) {
    const g = group('Language model provider');
    const rows = q(g, '.fx-prefs-rows');
    const pick = el<HTMLLabelElement>(`<label class="fx-prefs-row"><span class="fx-prefs-label">${T.provider}</span><span class="fx-prefs-ctl"><select class="fx-select" data-automation-id="preferences.provider"></select></span></label>`);
    const name = el<HTMLLabelElement>(`<label class="fx-prefs-row"><span class="fx-prefs-label">${T.name}</span><span class="fx-prefs-ctl"><input class="cv-input" type="text" maxlength="80" spellcheck="false" data-automation-id="preferences.provider.name"></span></label>`);
    const address = el<HTMLLabelElement>(`<label class="fx-prefs-row"><span class="fx-prefs-label">${T.address}</span><span class="fx-prefs-ctl"><input class="cv-input" type="url" maxlength="300" spellcheck="false" data-automation-id="preferences.provider.address"></span></label>`);
    const model = el<HTMLLabelElement>(`<label class="fx-prefs-row"><span class="fx-prefs-label">${T.model}</span><span class="fx-prefs-ctl"><input class="cv-input" type="text" maxlength="200" spellcheck="false" list="fl-provider-models" data-automation-id="preferences.provider.model"><datalist id="fl-provider-models"></datalist></span></label>`);
    const key = el<HTMLLabelElement>(`<label class="fx-prefs-row"><span class="fx-prefs-label">${T.key}</span><span class="fx-prefs-ctl"><input class="cv-input" type="password" maxlength="4096" autocomplete="off" spellcheck="false" data-automation-id="preferences.provider.key"></span></label>`);
    const acts = el(`<div class="fx-prefs-row"><span class="fx-prefs-label"></span><span class="fx-prefs-ctl fl-provider-acts"><button class="cv-btn" type="button" data-act="save">${T.save}</button><button class="cv-btn cv-btn-ghost" type="button" data-act="forget">${T.forget}</button><button class="cv-btn cv-btn-ghost" type="button" data-act="list">${T.list}</button></span></div>`);
    const said = el('<p class="fx-note fx-prefs-note fl-provider-said" role="status"></p>');
    const more = el(`<div class="fx-prefs-row"><span class="fx-prefs-label"></span><span class="fx-prefs-ctl fl-provider-acts"><button class="cv-btn" type="button" data-act="add">${T.add}</button><button class="cv-btn cv-btn-danger" type="button" data-act="remove">${T.remove}</button></span></div>`);
    rows.append(el(`<p class="fx-note fx-prefs-note">${T.lead}</p>`), pick, name, address, model, key, acts, said, more, el(`<p class="fx-note fx-prefs-note">${T.keys}</p>`));
    body.append(g);

    const sel = q<HTMLSelectElement>(pick, 'select');
    const nameIn = q<HTMLInputElement>(name, 'input');
    const addrIn = q<HTMLInputElement>(address, 'input');
    const modelIn = q<HTMLInputElement>(model, 'input');
    const keyIn = q<HTMLInputElement>(key, 'input');
    const options = q<HTMLElement>(model, 'datalist');
    const btn = (n: string): HTMLButtonElement => g.querySelector<HTMLButtonElement>(`[data-act="${n}"]`) as HTMLButtonElement;
    const active = (): ProviderRow | undefined => current.list.find((p) => p.id === current.active);

    const paint = (): void => {
      patchList(sel, current.list, {
        key: (p) => p.id,
        create: (p) => new Option('', p.id) as unknown as HTMLElement,
        update: (n, p) => setText(n, p.name || p.id),
      });
      const p = active();
      if (!p) return;
      setValue(sel, p.id);
      setHidden(name, p.kind !== 'custom');
      if (document.activeElement !== nameIn) setValue(nameIn, p.name);
      if (document.activeElement !== addrIn) setValue(addrIn, p.base_url);
      addrIn.readOnly = p.kind === 'preset' && !p.local;
      if (document.activeElement !== modelIn) setValue(modelIn, p.model);
      setDisabled(btn('forget'), !p.key.present);
      setHidden(btn('remove'), p.kind !== 'custom');
      setText(said, p.key.error ? p.key.error : p.key.present ? T.kept(p.key.last4) : p.local ? T.local : T.none);
    };
    const refresh = (): void => { void load().then(paint, () => undefined); };
    const act = (work: Promise<unknown>): void => { void work.then(paint).catch(noticeError); };

    sel.addEventListener('change', () => {
      setValue(keyIn, '');
      options.replaceChildren();
      act(change({ id: sel.value, use: true }));
    });
    nameIn.addEventListener('change', () => act(change({ id: current.active, name: nameIn.value })));
    addrIn.addEventListener('change', () => { if (!addrIn.readOnly) act(change({ id: current.active, address: addrIn.value })); });
    modelIn.addEventListener('change', () => act(change({ id: current.active, model: modelIn.value })));
    btn('save').addEventListener('click', () => {
      const value = keyIn.value.trim();
      if (!value) return;
      act(call('PUT', '/api/providers/key', { id: current.active, key: value }).then(() => { setValue(keyIn, ''); return load(); }));
    });
    btn('forget').addEventListener('click', () => act(call('PUT', '/api/providers/key', { id: current.active, key: '' }).then(load)));
    btn('list').addEventListener('click', () => {
      setDisabled(btn('list'), true);
      void call<{ models: Array<{ id: string }> }>('GET', `/api/providers/models/${encodeURIComponent(current.active)}`, undefined, 30000)
        .then((r) => {
          options.replaceChildren(...r.models.map((m) => new Option(m.id, m.id)));
          setText(said, T.listed(r.models.length));
        })
        .catch(noticeError)
        .finally(() => setDisabled(btn('list'), false));
    });
    btn('add').addEventListener('click', () => act(change({ id: 'new', name: 'My provider', use: true })));
    btn('remove').addEventListener('click', () => act(api.run('providers.remove', { id: current.active }).then(load)));
    docStore.onChange(({ changed }) => { if (changed.has('settings')) refresh(); });
    refresh();
    return refresh;
  },
});
