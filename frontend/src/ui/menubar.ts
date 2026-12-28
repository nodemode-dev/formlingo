import { el, setClass } from './dom';
import { menuKeys } from './menu-keys';
import { itemsOf, menus, toEntries } from './menus';
import { closeAllMenus, PopupMenu } from './popup';

export class MenuBar {
  readonly el: HTMLElement;
  private readonly menus = new Map<string, { btn: HTMLButtonElement; menu: PopupMenu }>();
  private open: string | null = null;
  private returnTo: HTMLElement | null = null;

  constructor() {
    this.el = el('<nav class="cv-menubar" role="menubar" aria-label="Menus" data-automation-id="menubar"></nav>');
    window.addEventListener('blur', () => this.close());
    this.build();
    if (document.documentElement.classList.contains('has-native-menus')) return;
    const titles = (): string[] => [...this.menus.keys()];
    menuKeys({
      buttons: () => [...this.menus.values()].map((m) => m.btn),
      current: () => {
        const m = this.open ? this.menus.get(this.open) : undefined;
        return m && this.open ? { index: titles().indexOf(this.open), menu: m.menu } : null;
      },
      open: (index, keyboard) => { const t = titles()[index]; if (t) this.show(t, keyboard); },
      close: () => this.close(),
    });
  }

  build(): void {
    const titles = menus().map((m) => m.title);
    if (this.menus.size && [...this.menus.keys()].join('|') === titles.join('|')) return;
    this.el.replaceChildren();
    this.menus.clear();
    for (const t of titles) {
      const btn = el<HTMLButtonElement>('<button class="cv-menu-btn" type="button" role="menuitem" aria-haspopup="menu"></button>');
      btn.textContent = t;
      btn.dataset.automationId = `menu.${t.toLowerCase().replace(/\s+/g, '')}`;
      const menu = new PopupMenu();
      menu.onClose = () => {
        if (this.open === t) {
          const inside = !!document.activeElement?.closest('.cv-menu');
          const back = this.returnTo;
          this.open = null;
          this.returnTo = null;
          setClass(btn, 'is-open', false);
          if (inside && back?.isConnected) back.focus({ preventScroll: true });
        }
      };
      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.pointerType === 'touch') return;
        e.preventDefault();
        if (this.open === t) this.close();
        else this.show(t);
      });
      btn.addEventListener('click', (e) => {
        if ((e as PointerEvent).pointerType !== 'touch') return;
        if (this.open === t) this.close();
        else this.show(t);
      });
      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'touch' && this.open && this.open !== t) this.show(t);
      });
      this.el.appendChild(btn);
      this.menus.set(t, { btn, menu });
    }
  }

  show(title: string, keyboard = false): void {
    const m = this.menus.get(title);
    const def = menus().find((d) => d.title === title);
    if (!m || !def) return;
    const from = document.activeElement;
    const keep = this.returnTo;
    const was = this.open ? this.menus.get(this.open) : undefined;
    this.open = null;
    if (was) setClass(was.btn, 'is-open', false);
    closeAllMenus();
    this.returnTo = keep ?? (keyboard && from instanceof HTMLElement && !from.closest('.cv-menu') ? from : null);
    this.open = title;
    setClass(m.btn, 'is-open', true);
    m.btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    m.menu.setItems(toEntries(itemsOf(def)));
    const r = m.btn.getBoundingClientRect();
    m.menu.openUnder(r.left, r.bottom + 4);
    if (keyboard) m.menu.items()[0]?.focus({ preventScroll: true });
  }

  close(): void {
    if (this.open) this.menus.get(this.open)?.menu.close();
  }
}
