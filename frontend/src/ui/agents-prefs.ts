import { openOutsideAgents } from '../dock-outside';
import { showDockTourAgain } from '../dock-tour';
import { commands } from './commands';
import { el, q, setText } from './dom';
import { noticeError } from './notice';
import { addPrefSection, closePreferences } from './prefs';

const T = {
  dock: 'A terminal, Chat for Claude Code, and a tab for each agent program, beside your lessons.',
  note: 'The tour shows by itself only the first time the agent dock is opened.',
  next: 'The tour starts the next time you open the agent dock.',
  outside: 'What an agent program outside the window may change without asking you.',
};

const row = (label: string, button: string, id: string): HTMLElement => {
  const node = el(`<div class="fx-prefs-row"><span class="fx-prefs-label"></span><span class="fx-prefs-ctl"><button class="cv-btn" type="button" data-automation-id="${id}"></button></span></div>`);
  setText(q(node, '.fx-prefs-label'), label);
  setText(q(node, 'button'), button);
  return node;
};

addPrefSection({
  name: 'Agents',
  icon: 'terminal',
  fill(body, group) {
    const dock = group('Agent dock');
    const show = row(T.dock, 'Show or Hide', 'preferences.dock');
    q(show, 'button').addEventListener('click', () => { closePreferences(); commands.run('dock.toggle'); });
    const tour = row('Agent dock tour', 'Show Agent Dock Tour Again', 'preferences.dockTour');
    const said = el('<p class="fx-note fx-prefs-note" role="status"></p>');
    q(tour, 'button').addEventListener('click', () => {
      showDockTourAgain().then((now) => { if (now) closePreferences(); else setText(said, T.next); }, noticeError);
    });
    q(dock, '.fx-prefs-rows').append(show, tour, said);
    const outside = group('Outside agents');
    const ask = row(T.outside, 'Open...', 'preferences.outsideAgents');
    q(ask, 'button').addEventListener('click', () => { closePreferences(); openOutsideAgents(); });
    q(outside, '.fx-prefs-rows').append(ask);
    body.append(dock, outside);
    return () => setText(said, T.note);
  },
});
