import { api } from '../io/api';
import { onAndroid } from './android';
import { confirmAction } from './dialogs';
import { makeEntryList } from './entry-list';
import { pickFiles } from './file-dialog';
import { noticeError } from './notice';
import { saveOut } from './save-file';
import { toast } from './toast';
import { openInTranslate } from './translate-panel';
import { registerPanel } from './workspaces';

const send = (name: string, params: Record<string, unknown> = {}): void => {
  void api.run(name, params).catch(noticeError);
};

registerPanel('history', 'History', () => makeEntryList({
  id: 'history',
  title: 'History',
  collection: 'history',
  empty: 'Every translation you make is kept here, newest first, on this computer only.',
  search: 'Search history',
  clearLabel: 'Clear',
  open: (e) => openInTranslate(e.source, e.from, e.to),
  remove: (e) => send('history.remove', { id: e.id }),
  clear: () => void confirmAction('Clear History', 'Remove every translation from History? This cannot be undone. Your phrasebook is kept.', 'Clear', true).then((ok) => { if (ok) send('history.clear'); }),
}));

registerPanel('phrasebook', 'Phrasebook', () => makeEntryList({
  id: 'phrasebook',
  title: 'Phrasebook',
  collection: 'phrasebook',
  empty: 'Save a translation or a word card here to keep it. From FormLingo 0.6.0 your phrasebook becomes a deck to study.',
  search: 'Search phrasebook',
  clearLabel: 'Clear',
  action: {
    label: 'Export',
    run: () => void (onAndroid() ? saveOut('phrasebook.csv', (path) => api.run('phrase.export', { path })) : pickFiles({ title: 'Export Phrasebook', mode: 'save', extensions: ['csv'], defaultName: 'phrasebook.csv' })).then((p) => {
      if (!p?.[0]) return;
      const path = p[0].toLowerCase().endsWith('.csv') ? p[0] : `${p[0]}.csv`;
      void api.run('phrase.export', { path }).then((r) => toast((r as { result: { said: string } }).result.said), noticeError);
    }),
  },
  open: (e) => openInTranslate(e.source, e.from, e.to),
  remove: (e) => { send('phrase.remove', { id: e.id }); toast('Removed from your phrasebook. Edit, Undo brings it back.'); },
  clear: () => void confirmAction('Clear Phrasebook', 'Remove every phrase? Edit, Undo brings them back.', 'Clear', true).then((ok) => { if (ok) send('phrase.clear'); }),
}));
