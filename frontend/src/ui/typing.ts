import { setAttr } from './dom';

const FIELD = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="color"], [type="file"]), textarea, select, [contenteditable="true"]';
const KEYBOARD_PX = 120;

function field(): HTMLElement | null {
  const at = document.activeElement;
  return at instanceof HTMLElement && at.matches(FIELD) ? at : null;
}

const partOf = (at: Element): string => (at.closest('.ft-dock') ? 'dock' : at.closest('.fx-area[data-area="bottom"]') ? 'bottom' : 'main');

/** Says whether a resize changed only the height, which is what Android's keyboard does. */
export function heightOnly(): () => boolean {
  let wide = window.innerWidth;
  return () => {
    const same = window.innerWidth === wide;
    wide = window.innerWidth;
    return same;
  };
}

/** While the keyboard is open the part being typed in gets the room, and the field stays in view. */
export function mountTyping(): void {
  const root = document.documentElement;
  const same = heightOnly();
  let full = window.innerHeight;
  let frame = 0;
  const reveal = (): void => field()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  window.addEventListener('resize', () => {
    full = same() ? Math.max(full, window.innerHeight) : window.innerHeight;
    const at = field();
    if (full - window.innerHeight < KEYBOARD_PX) root.removeAttribute('data-keyboard');
    else if (at) setAttr(root, 'data-keyboard', partOf(at));
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(reveal); });
  });
  document.addEventListener('focusin', () => {
    const at = field();
    if (at && root.hasAttribute('data-keyboard')) setAttr(root, 'data-keyboard', partOf(at));
  });
}
