import { el, setClass } from './dom';
import { itemsOf, menus, toEntries } from './menus';
import { closeAllMenus, PopupMenu } from './popup';

export class MenuBar {
  readonly el: HTMLElement;
  private readonly menus = new Map<string, { btn: HTMLButtonElement; menu: PopupMenu }>();
  private open: string | null = null;

  constructor() {
    this.el = el('<nav class="cv-menubar" role="menubar" aria-label="Menus" data-automation-id="menubar"></nav>');
    window.addEventListener('blur', () => this.close());
    this.build();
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
          this.open = null;
          setClass(btn, 'is-open', false);
        }
      };
      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        if (this.open === t) this.close();
        else this.show(t);
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
          e.preventDefault();
          this.show(t);
        }
      });
      btn.addEventListener('pointerenter', () => {
        if (this.open && this.open !== t) this.show(t);
      });
      this.el.appendChild(btn);
      this.menus.set(t, { btn, menu });
    }
  }

  show(title: string): void {
    const m = this.menus.get(title);
    const def = menus().find((d) => d.title === title);
    if (!m || !def) return;
    closeAllMenus();
    this.open = title;
    setClass(m.btn, 'is-open', true);
    m.menu.setItems(toEntries(itemsOf(def)));
    const r = m.btn.getBoundingClientRect();
    m.menu.openUnder(r.left, r.bottom + 4);
  }

  close(): void {
    if (!this.open) return;
    const m = this.menus.get(this.open);
    this.open = null;
    if (m) {
      setClass(m.btn, 'is-open', false);
      m.menu.close();
    }
  }
}
