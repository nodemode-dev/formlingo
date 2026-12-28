import { onShellMounted } from '../app';
import { api, ApiError } from '../io/api';
import { live, type LinkState } from '../io/live';
import { VERSION } from '../version';
import { models } from '../io/models';
import { commands } from './commands';
import { docStore } from './doc-store';
import { q, setAttr, setHidden, setText } from './dom';
import { onNotice, type Tone } from './notice';

const LINK: Record<LinkState, string> = { idle: 'Starting', connecting: 'Connecting to the engine', open: 'Engine connected', closed: 'Engine not reachable' };
const LINK_SHOWN_MS = 800;
const CLEAR_AFTER_MS = 6000;
const HEALTH_EVERY_MS = 15000;
const RESTART = 'The engine is running older code than is on disk: restart the app to use the new code.';

onShellMounted(({ hosts }) => {
  const bar = hosts.status;
  bar.innerHTML = '<span class="ui-status-link" data-state="idle"><span class="ui-status-dot"></span><span class="ui-status-link-text"></span></span><span class="ui-status-message" role="status" aria-live="polite"></span><button class="fl-status-dl" type="button" hidden title="Open Models"></button><span class="ui-status-rev"></span><span class="ui-status-version"></span>';
  const link = q(bar, '.ui-status-link');
  const linkText = q(bar, '.ui-status-link-text');
  const message = q(bar, '.ui-status-message');
  const rev = q(bar, '.ui-status-rev');
  setText(q(bar, '.ui-status-version'), `FormLingo ${VERSION}`);

  let linkTimer = 0;
  const paintLink = (s: LinkState): void => {
    window.clearTimeout(linkTimer);
    if (s === 'connecting' && link.dataset.state === 'open') {
      linkTimer = window.setTimeout(() => { setAttr(link, 'data-state', s); setText(linkText, LINK[s]); }, LINK_SHOWN_MS);
      return;
    }
    setAttr(link, 'data-state', s);
    setText(linkText, LINK[s]);
  };
  paintLink(live.state);
  live.onState(paintLink);

  docStore.onChange(({ doc }) => setText(rev, `Revision ${doc.revision}`));

  const dl = q<HTMLButtonElement>(bar, '.fl-status-dl');
  dl.addEventListener('click', () => { commands.run('workspace.models'); });
  const paintDownloads = (): void => {
    const jobs = models.downloads();
    setHidden(dl, !jobs.length);
    if (!jobs.length) return;
    const done = jobs.reduce((n, j) => n + j.done, 0), total = jobs.reduce((n, j) => n + j.total, 0);
    setText(dl, `Downloading ${jobs.length === 1 ? models.get(jobs[0].id)?.title ?? 'a model' : `${jobs.length} models`} ${total ? Math.floor((done / total) * 100) : 0}%`);
  };
  models.onList(paintDownloads);
  models.onRow(paintDownloads);
  live.onState((s) => { if (s === 'open') void models.ensure().catch(() => undefined); });

  let timer = 0;
  let stale = false;
  const rest = (): void => {
    setAttr(message, 'data-tone', stale ? 'warn' : 'info');
    setText(message, stale ? RESTART : '');
  };
  const say = (text: string, tone: Tone): void => {
    window.clearTimeout(timer);
    setAttr(message, 'data-tone', tone);
    setText(message, text);
    if (tone !== 'error') timer = window.setTimeout(rest, CLEAR_AFTER_MS);
  };
  onNotice(({ text, tone }) => say(text, tone));
  docStore.onFailure((err) => say(err instanceof ApiError && err.status === 503 ? err.message : 'The engine did not send its state; it may still be starting.', 'error'));
  live.onState((s) => { if (s === 'open' && message.dataset.tone === 'error') rest(); });

  const look = (): void => {
    if (live.state !== 'open') return;
    void api.health().then((h) => {
      const now = h.restart === true;
      if (now === stale) return;
      stale = now;
      if (message.dataset.tone === 'warn' || message.textContent === '') rest();
    }, () => undefined);
  };
  live.onState((s) => { if (s === 'open') look(); });
  window.setInterval(look, HEALTH_EVERY_MS);
});
