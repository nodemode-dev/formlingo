import { megabytes, models, type Runtime } from '../io/models';
import { commands } from './commands';
import { el, patchList, q, setClass, setText } from './dom';
import { noticeError } from './notice';
import { addPrefSection } from './prefs';

addPrefSection({
  name: 'Models',
  icon: 'pfModels',
  fill(body, group) {
    const where = group('Where models live');
    const folder = el(`<div class="fx-prefs-row"><span class="fx-prefs-label">Folder</span><span class="fx-prefs-ctl"><code class="fl-pref-path"></code></span></div>`);
    const free = el(`<div class="fx-prefs-row"><span class="fx-prefs-label">Free space</span><span class="fx-prefs-ctl"><span class="fl-pref-free"></span></span></div>`);
    const used = el(`<div class="fx-prefs-row"><span class="fx-prefs-label">Installed</span><span class="fx-prefs-ctl"><span class="fl-pref-used"></span></span></div>`);
    const open = el<HTMLButtonElement>(`<button class="cv-btn fl-pref-open" type="button">Open Models</button>`);
    open.addEventListener('click', () => { commands.run('workspace.models'); });
    q(where, '.fx-prefs-rows').append(folder, free, used, open,
      el('<p class="fx-note fx-prefs-note">Set FORMLINGO_MODELS_DIR before starting FormLingo to keep models on another disk. Every model is downloaded from its publisher at a pinned revision and checked file by file.</p>'));
    const rt = group('Runtimes');
    const list = el('<div class="fl-pref-runtimes"></div>');
    q(rt, '.fx-prefs-rows').append(list, el('<p class="fx-note fx-prefs-note">Runtimes are Python packages in FormLingo\'s engine. A missing one installs with ./formlingo install-models.</p>'));
    body.append(where, rt);
    const paint = (): void => {
      setText(q(folder, '.fl-pref-path'), models.folder || 'Not read yet');
      setText(q(free, '.fl-pref-free'), models.loaded ? megabytes(models.free) : '');
      const installed = models.rows.filter((r) => r.installed);
      setText(q(used, '.fl-pref-used'), `${installed.length} of ${models.rows.length}, ${megabytes(installed.reduce((n, r) => n + r.size, 0))}`);
      patchList<Runtime>(list, models.runtimes, {
        key: (r) => r.id,
        create: () => el('<div class="fx-prefs-row"><span class="fx-prefs-label fl-pref-rt-name"></span><span class="fx-prefs-ctl"><span class="fl-pref-rt-state"></span></span></div>'),
        update: (n, r) => {
          setText(q(n, '.fl-pref-rt-name'), r.title);
          const s = q(n, '.fl-pref-rt-state');
          setText(s, r.ready ? 'Ready' : r.missing.some((m) => m.includes(' ')) ? 'Not used (system voices instead)' : `Needs ${r.missing.join(', ')}`);
          setClass(s, 'is-ready', r.ready);
        },
      });
    };
    models.onList(paint);
    return () => { void models.load().catch(noticeError); };
  },
});
