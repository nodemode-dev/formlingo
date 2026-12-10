import { api } from '../io/api';
import { loadLanguages } from '../io/translate';
import { docStore } from './doc-store';
import { el, q, setValue } from './dom';
import { noticeError } from './notice';
import { addPrefSection } from './prefs';

export function setting(key: 'native' | 'target'): string {
  const v = docStore.doc.data.settings[key];
  return typeof v === 'string' ? v : key === 'native' ? 'en' : 'es';
}

addPrefSection({
  name: 'Languages',
  icon: 'pfLanguage',
  fill(body, group) {
    const g = group('Your languages');
    const row = (label: string, key: 'native' | 'target'): HTMLSelectElement => {
      const r = el(`<label class="fx-prefs-row"><span class="fx-prefs-label"></span><span class="fx-prefs-ctl"><select class="fx-select" data-automation-id="preferences.${key}"></select></span></label>`);
      q(r, '.fx-prefs-label').textContent = label;
      const s = q<HTMLSelectElement>(r, 'select');
      s.addEventListener('change', () => { void api.run('settings.set', { key, value: s.value }).catch(noticeError); });
      q(g, '.fx-prefs-rows').appendChild(r);
      return s;
    };
    const native = row('I speak', 'native');
    const target = row('Translate into', 'target');
    q(g, '.fx-prefs-rows').appendChild(el('<p class="fx-note fx-prefs-note">Kept with your phrasebook and history, so agents and the command line see them too. Translate starts in your translate-into language until you choose another there.</p>'));
    body.appendChild(g);
    void loadLanguages().then((list) => {
      for (const l of list) {
        native.appendChild(new Option(l.name, l.code));
        target.appendChild(new Option(l.name, l.code));
      }
      setValue(native, setting('native'));
      setValue(target, setting('target'));
    }, noticeError);
    docStore.onChange(({ changed }) => {
      if (!changed.has('settings')) return;
      setValue(native, setting('native'));
      setValue(target, setting('target'));
    });
  },
});
