import { addDockTab } from './dock-providers';
import { androidBridge, askAndroid, onAndroid } from './ui/android';
import { el, patchList, q, setHidden, setText } from './ui/dom';
import { icon } from './ui/icons';

interface Agent { id: string; program: string; label: string }
interface State { installed: boolean; permitted: boolean; answered: boolean; agents: Agent[]; steps: string[]; note: string }

const T = {
  label: 'Termux agents',
  lead: 'Claude Code, Codex, OpenCode and Grok Build run on this device inside Termux. Each one Termux has gets a Start button here and opens in a Termux session.',
  checking: 'Asking Termux which agents it has.',
  none: 'Termux answered, and none of Claude Code, Codex, OpenCode or Grok Build is installed in it. Install one inside Termux (for example pkg install nodejs, then npm install -g @anthropic-ai/claude-code), then Check again.',
  noTermux: 'Termux is not installed. Install it from F-Droid or GitHub, then come back.',
  allow: 'Allow running commands in Termux',
  again: 'Check again',
  start: (label: string) => `Start ${label}`,
  started: (label: string) => `${label} opened in Termux.`,
  failed: (label: string) => `Termux did not start ${label}.`,
  noBridge: 'This window is not inside the FormLingo app for Android.',
};

function mount(host: HTMLElement): void {
  const box = el(`<div class="fl-dock-pane fl-termux"><p class="ui-note">${T.lead}</p><div class="fl-termux-body"><p class="ui-note fl-termux-said" role="status"></p><ol class="fl-termux-steps" hidden></ol><ul class="fl-dock-list fl-termux-agents"></ul></div><div class="fl-dock-acts"><button class="ui-btn" type="button" data-act="allow" hidden>${T.allow}</button><button class="ui-btn" type="button" data-act="again">${T.again}</button></div></div>`);
  host.append(box);
  const said = q(box, '.fl-termux-said');
  const steps = q<HTMLOListElement>(box, '.fl-termux-steps');
  const list = q<HTMLUListElement>(box, '.fl-termux-agents');
  const allow = q<HTMLButtonElement>(box, '[data-act="allow"]');
  const b = androidBridge();

  const paint = (st: State | null): void => {
    if (!st) {
      setText(said, b ? T.checking : T.noBridge);
      return;
    }
    setText(said, !st.installed ? T.noTermux : st.note || (st.answered && !st.agents.length ? T.none : ''));
    setHidden(steps, !st.installed || !st.steps.length);
    patchList(steps, st.steps, { key: (line) => line, create: () => el('<li></li>'), update: (li, line) => setText(li, line) });
    setHidden(allow, !st.installed || st.permitted);
    patchList(list, st.agents, {
      key: (a) => a.id,
      create: (a) => {
        const li = el(`<li class="fl-dock-row"><span class="fl-dock-name"></span><button class="ui-btn" type="button"></button></li>`);
        q(li, 'button').addEventListener('click', () => {
          if (!b) return;
          const id = li.dataset.key ?? a.id;
          const label = q(li, '.fl-dock-name').textContent ?? a.label;
          void askAndroid((t) => b.termuxStart(t, id)).then((ok) => setText(said, ok ? T.started(label) : T.failed(label)));
        });
        return li;
      },
      update: (li, a) => {
        setText(q(li, '.fl-dock-name'), a.label);
        setText(q(li, 'button'), T.start(a.label));
      },
    });
  };

  const probe = (): void => {
    paint(null);
    if (!b) return;
    void askAndroid((t) => b.termuxProbe(t)).then((text) => {
      try {
        paint(JSON.parse(text) as State);
      } catch {
        paint({ installed: true, permitted: true, answered: false, agents: [], steps: [], note: T.failed('the check') });
      }
    });
  };
  allow.addEventListener('click', () => { if (b) void askAndroid((t) => b.termuxAllow(t)).then(probe); });
  q(box, '[data-act="again"]').addEventListener('click', probe);
  probe();
}

if (onAndroid()) addDockTab({ id: 'termux', label: T.label, icon: icon('terminal', 13), mount });
