import { commands } from './commands';
import { entryKnown, setEntry } from './desktop-entry';
import { confirmAction, Dialog } from './dialogs';
import { el, q, setChecked, setClass, setHidden, setText, setValue } from './dom';
import { icon } from './icons';
import { forgetDockTour } from '../dock-tour';
import { expandGears, markTab, movableFrame, railKeys } from './prefs-frame';
import { titlebarMode, titlebarSettingOffered, useDesktopTitlebar } from './titlebar';
import { DEFAULT_ACCENT, FAMILY_THEMES, readChoice, RETIRED, setAccent, setIntensity, setTheme, STORAGE_KEY, themeProfile, THEMES } from './themes';
import { readScale, setScale, UI_SCALE_EVENT, UI_SCALE_MAX, UI_SCALE_MIN, UI_SCALE_PRESETS } from './ui-scale';

export interface PrefSection {
  name: string;
  icon: string;
  fill(body: HTMLElement, group: (title: string) => HTMLElement): (() => void) | void;
}

const RAIL_KEY = 'formlingo.prefsRailCollapsed';
const SPOT_KEY = 'formlingo.dialogSpots';
const ACCENTS = [DEFAULT_ACCENT, '#f97316', '#ef4444', '#ec4899', '#a855f7', '#6366f1', '#3b82f6', '#14b8a6', '#22c55e', '#eab308'];
const KEY_PREFIX = 'formlingo.';
export const HOME_KEY = 'formlingo.home';

const slug = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const extra: PrefSection[] = [];

export function addPrefSection(s: PrefSection): void {
  extra.push(s);
}

export function homePref(key: 'autoShowHome'): boolean {
  try {
    const v = JSON.parse(localStorage.getItem(HOME_KEY) || '{}')[key];
    return v === undefined ? true : !!v;
  } catch {
    return true;
  }
}

function setHomePref(key: 'autoShowHome', on: boolean): void {
  try {
    const s = JSON.parse(localStorage.getItem(HOME_KEY) || '{}');
    s[key] = on;
    localStorage.setItem(HOME_KEY, JSON.stringify(s));
  } catch {
    return;
  }
}

export class Preferences {
  private dialog: Dialog | null = null;
  private readonly nav = el('<nav class="fx-prefs-nav" role="tablist" aria-label="Sections"></nav>');
  private readonly sections = new Map<string, HTMLElement>();
  private readonly bodies = new Map<string, HTMLElement>();
  private readonly tabs = new Map<string, HTMLElement>();
  private readonly syncs: Array<() => void> = [];
  private pages!: HTMLElement;
  private shell: { frame: HTMLElement; rail: HTMLElement; port: HTMLElement; shade: SVGPathElement; line: SVGPathElement } | null = null;
  private current = '';
  private spyRaf = 0;
  private wireRaf = 0;
  private spyMuted = 0;
  private wireD = '';
  private portY = -1;
  private place: () => void = () => undefined;

  close(): void {
    this.dialog?.close();
  }

  open(section = 'General'): void {
    if (!this.dialog) this.build();
    const d = this.dialog as Dialog;
    const target = this.sections.has(section) ? section : 'General';
    this.markSection(this.current || 'General');
    d.open(this.tabs.get(this.current || target) ?? null);
    this.place();
    expandGears(true);
    for (const s of this.syncs) s();
    this.queueWire();
    this.showSection(section === 'General' ? this.current || target : target, 'auto');
  }

  private build(): void {
    const d = new Dialog('Preferences', 840);
    d.scrim.dataset.automationId = 'preferences';
    const box = el('<div class="fx-prefs"><div class="fx-prefs-pages"></div></div>');
    d.body.appendChild(box);
    this.pages = q(box, '.fx-prefs-pages');
    const all: PrefSection[] = [
      { name: 'General', icon: 'pfGeneral', fill: (b, g) => this.fillGeneral(b, g) },
      { name: 'Interface', icon: 'pfInterface', fill: (b, g) => this.fillInterface(b, g) },
      ...extra,
      { name: 'Network', icon: 'pfNetwork', fill: (b, g) => this.fillNetwork(b, g) },
    ];
    for (const s of all) {
      this.addSection(s.name, s.icon);
      const sync = s.fill(this.bodies.get(s.name) as HTMLElement, (t) => this.groupEl(t));
      if (sync) this.syncs.push(sync);
    }
    d.button('Done', 'primary', () => d.close());
    this.dialog = d;
    this.buildShell(d);
  }

  private addSection(name: string, ic: string): void {
    const tab = el<HTMLButtonElement>(`<button class="fx-prefs-railtab" type="button" role="tab"><span class="fx-prefs-tabicon">${icon(ic, 18)}</span><span class="fx-prefs-tablabel"></span></button>`);
    tab.dataset.section = name;
    tab.dataset.automationId = `preferences.${slug(name)}`;
    setText(q(tab, '.fx-prefs-tablabel'), name);
    tab.title = name;
    tab.addEventListener('click', () => this.showSection(name, 'smooth'));
    this.nav.appendChild(tab);
    this.tabs.set(name, tab);
    const sec = el(`<section class="fx-prefs-sec" role="tabpanel"><button class="fx-prefs-sechead" type="button" aria-expanded="true"><span class="fx-prefs-secicon">${icon(ic, 16)}</span><span class="fx-prefs-seclabel"></span><span class="fx-prefs-chev">${icon('chevronDown', 16)}</span></button><div class="fx-prefs-secbody"></div></section>`);
    sec.dataset.section = name;
    setText(q(sec, '.fx-prefs-seclabel'), name);
    q(sec, '.fx-prefs-sechead').addEventListener('click', () => this.foldSection(name));
    this.pages.appendChild(sec);
    this.sections.set(name, sec);
    this.bodies.set(name, q(sec, '.fx-prefs-secbody'));
  }

  private groupEl(title: string): HTMLElement {
    const g = el('<section class="fx-prefs-group"><h3 class="fx-prefs-gtitle"></h3><div class="fx-prefs-rows"></div></section>');
    setText(q(g, '.fx-prefs-gtitle'), title);
    return g;
  }

  private buildShell(d: Dialog): void {
    const frame = q<HTMLElement>(d.scrim, '.cv-dialog');
    frame.classList.add('fx-prefs-dlg');
    q<HTMLElement>(d.scrim, '.cv-dialog-head').prepend(el(`<span class="fx-prefs-headicon">${icon('settings', 16)}</span>`));
    let collapsed = false;
    try { collapsed = localStorage.getItem(RAIL_KEY) === '1'; } catch { collapsed = false; }
    const fold = el<HTMLButtonElement>(`<button class="fx-prefs-fold" type="button">${icon('pfFold', 16)}</button>`);
    const paintRail = (): void => {
      setClass(frame, 'is-rail-collapsed', collapsed);
      const label = collapsed ? 'Expand tabs' : 'Collapse tabs';
      if (fold.title !== label) fold.title = label;
      fold.setAttribute('aria-label', label);
      fold.setAttribute('aria-expanded', String(!collapsed));
    };
    fold.addEventListener('click', () => {
      collapsed = !collapsed;
      try { localStorage.setItem(RAIL_KEY, collapsed ? '1' : '0'); } catch { return paintRail(); }
      paintRail();
      this.queueWire();
    });
    paintRail();
    const rail = el('<div class="fx-prefs-rail"></div>');
    rail.append(this.nav, fold);
    const wire = el<HTMLElement>('<svg class="fx-prefs-wire" aria-hidden="true"><path class="fx-prefs-wire-shade"></path><path class="fx-prefs-wire-line"></path></svg>');
    const port = el('<span class="fx-prefs-port" aria-hidden="true"></span>');
    frame.append(rail, wire, port);
    railKeys(this.nav);
    this.place = movableFrame(frame, q(frame, '.cv-dialog-head'), SPOT_KEY);
    d.onClose = () => expandGears(false);
    this.shell = { frame, rail, port, shade: q<SVGPathElement>(wire, '.fx-prefs-wire-shade'), line: q<SVGPathElement>(wire, '.fx-prefs-wire-line') };
    this.pages.addEventListener('scroll', () => this.queueSpy(), { passive: true });
    new ResizeObserver(() => this.queueWire()).observe(frame);
    window.addEventListener('resize', () => this.queueWire());
  }

  private showSection(name: string, scroll: ScrollBehavior | null = null): void {
    if (!this.sections.has(name)) return;
    this.markSection(name);
    if (scroll) this.scrollToSection(name, scroll);
  }

  private markSection(name: string): void {
    if (this.current === name) return;
    this.current = name;
    for (const [n, sec] of this.sections) setClass(sec, 'is-current', n === name);
    for (const [n, tab] of this.tabs) {
      setClass(tab, 'is-active', n === name);
      markTab(tab, n === name);
    }
    this.queueWire();
  }

  private scrollToSection(name: string, behavior: ScrollBehavior): void {
    const sec = this.sections.get(name);
    if (!sec || sec.hidden) return;
    if (sec.classList.contains('is-folded')) this.foldSection(name);
    const top = sec.getBoundingClientRect().top - this.pages.getBoundingClientRect().top + this.pages.scrollTop - 12;
    this.spyMuted = performance.now() + 700;
    this.pages.scrollTo({ top, behavior });
  }

  private foldSection(name: string): void {
    const sec = this.sections.get(name);
    if (!sec) return;
    const folded = !sec.classList.contains('is-folded');
    setClass(sec, 'is-folded', folded);
    setHidden(this.bodies.get(name) as HTMLElement, folded);
    q(sec, '.fx-prefs-sechead').setAttribute('aria-expanded', String(!folded));
    this.queueWire();
    this.queueSpy();
  }

  private queueSpy(): void {
    if (this.spyRaf) return;
    this.spyRaf = requestAnimationFrame(() => {
      this.spyRaf = 0;
      const pages = this.pages;
      if (!pages.clientHeight || performance.now() < this.spyMuted) return;
      const edge = pages.getBoundingClientRect().top + 24;
      const shown = Array.from(this.sections).filter(([, s]) => !s.hidden);
      let best = '';
      let bestD = Infinity;
      if (pages.scrollHeight > pages.clientHeight + 4 && pages.scrollTop + pages.clientHeight >= pages.scrollHeight - 2) best = shown[shown.length - 1]?.[0] ?? '';
      else for (const [n, sec] of shown) {
        const top = sec.getBoundingClientRect().top;
        const d = top <= edge ? edge - top : top - edge + 100000;
        if (d < bestD) { bestD = d; best = n; }
      }
      if (best) this.markSection(best);
    });
  }

  private queueWire(): void {
    if (this.wireRaf) return;
    this.wireRaf = requestAnimationFrame(() => { this.wireRaf = 0; this.drawWire(); });
  }

  private drawWire(): void {
    const s = this.shell;
    if (!s || !this.dialog?.isOpen) return;
    const F = s.frame.getBoundingClientRect();
    const tab = this.nav.querySelector<HTMLElement>('.fx-prefs-railtab.is-active');
    const head = s.frame.querySelector<HTMLElement>('.cv-dialog-head');
    if (!F.width || !tab || !head) return;
    const N = this.nav.getBoundingClientRect();
    let T = tab.getBoundingClientRect();
    if (T.top < N.top || T.bottom > N.bottom) {
      this.nav.scrollTop += T.top < N.top ? T.top - N.top - 6 : T.bottom - N.bottom + 6;
      T = tab.getBoundingClientRect();
    }
    const R = s.rail.getBoundingClientRect();
    const H = head.getBoundingClientRect();
    const portY = Math.round(H.bottom - F.top);
    const sx = Math.round(T.right - F.left);
    const ty = Math.round(T.top - F.top + T.height / 2);
    const rr = R.right - F.left;
    const trunk = Math.round(rr - rr * 0.45);
    const dy = portY - ty;
    const r = 10;
    const dir = dy > 0 ? 1 : -1;
    const d = Math.abs(dy) < 2 * r ? `M ${sx} ${ty} H ${trunk} V ${portY} H -7` : `M ${sx} ${ty} H ${trunk - r} a ${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${r} ${dir * r} V ${portY - dir * r} a ${r} ${r} 0 0 ${dir > 0 ? 0 : 1} ${r} ${dir * r} H -7`;
    if (d !== this.wireD) { this.wireD = d; s.shade.setAttribute('d', d); s.line.setAttribute('d', d); }
    if (portY !== this.portY) { this.portY = portY; s.port.style.transform = `translateY(${portY}px)`; }
  }

  private fillGeneral(body: HTMLElement, groupEl: (t: string) => HTMLElement): () => void {
    const home = groupEl('Home');
    const row = el<HTMLLabelElement>('<label class="fx-prefs-row"><span class="fx-prefs-label">Show Home when FormLingo starts</span><span class="fx-prefs-ctl"><input type="checkbox" class="fx-check" data-automation-id="preferences.autoShowHome"></span></label>');
    const box = q<HTMLInputElement>(row, 'input');
    box.checked = homePref('autoShowHome');
    box.addEventListener('change', () => setHomePref('autoShowHome', box.checked));
    q(home, '.fx-prefs-rows').appendChild(row);
    const entry = entryKnown();
    let entryBox: HTMLInputElement | null = null;
    if (entry?.appimage) {
      const entryRow = el<HTMLLabelElement>('<label class="fx-prefs-row"><span class="fx-prefs-label">Add to the applications menu (AppImage)</span><span class="fx-prefs-ctl"><input type="checkbox" class="fx-check" data-automation-id="preferences.desktopEntry"></span></label>');
      const eb = q<HTMLInputElement>(entryRow, 'input');
      eb.checked = entry.enabled;
      eb.addEventListener('change', () => void setEntry(eb.checked).then((s) => setChecked(eb, s?.enabled ?? eb.checked)));
      q(home, '.fx-prefs-rows').appendChild(entryRow);
      entryBox = eb;
    }
    let barBox: HTMLInputElement | null = null;
    if (titlebarSettingOffered()) {
      const barRow = el<HTMLLabelElement>('<label class="fx-prefs-row"><span class="fx-prefs-label">Use the desktop\'s titlebar</span><span class="fx-prefs-ctl"><input type="checkbox" class="fx-check" data-automation-id="preferences.desktopTitlebar"></span></label>');
      const bb = q<HTMLInputElement>(barRow, 'input');
      bb.checked = titlebarMode() === 'desktop';
      bb.addEventListener('change', () => void useDesktopTitlebar(bb.checked).then((on) => setChecked(bb, on), () => setChecked(bb, titlebarMode() === 'desktop')));
      q(home, '.fx-prefs-rows').append(barRow, el('<p class="fx-note fx-prefs-note">On, your desktop draws the window\'s frame and title, and FormLingo\'s menus sit in their own row under it. Kept for the next start.</p>'));
      barBox = bb;
    }
    const reset = groupEl('Reset');
    const btn = el<HTMLButtonElement>('<button class="cv-btn cv-btn-danger fx-prefs-reset" type="button" data-automation-id="preferences.resetAll">Reset All Preferences...</button>');
    q(reset, '.fx-prefs-rows').append(btn, el('<p class="fx-note fx-prefs-note">Clears the appearance, the panel layout, Home choices and every other setting this window keeps. Your courses, words, history and downloaded models are not touched.</p>'));
    btn.addEventListener('click', () => void confirmAction('Reset all preferences?', 'The appearance, panel layout and every setting kept in this window go back to how FormLingo comes; your learning and your models are kept. FormLingo reloads.', 'Reset', true).then((ok) => {
      if (!ok) return;
      try {
        for (const k of Object.keys(localStorage)) if (k.startsWith(KEY_PREFIX) || k === STORAGE_KEY) localStorage.removeItem(k);
      } catch { return; }
      void forgetDockTour().catch(() => undefined).then(() => location.reload());
    }));
    body.append(home, reset);
    return () => {
      setChecked(box, homePref('autoShowHome'));
      if (entryBox) setChecked(entryBox, entryKnown()?.enabled ?? entryBox.checked);
      if (barBox) setChecked(barBox, titlebarMode() === 'desktop');
    };
  }

  private fillInterface(body: HTMLElement, groupEl: (t: string) => HTMLElement): () => void {
    const theme = groupEl('Theme');
    const themeRow = el('<div class="fx-prefs-field is-top"><span class="fx-prefs-label">Theme</span><div class="fx-prefs-ctlcol"><div class="fx-swatch-grid" role="group" aria-label="Theme"></div><div class="fx-note fx-theme-name"></div></div></div>');
    const grid = q(themeRow, '.fx-swatch-grid');
    const themeName = q(themeRow, '.fx-theme-name');
    const swatches = new Map<string, HTMLButtonElement>();
    for (const id of FAMILY_THEMES) {
      const th = THEMES[id] ?? RETIRED[id];
      if (!th) continue;
      const b = el<HTMLButtonElement>('<button class="fx-theme-swatch" type="button" aria-pressed="false"></button>');
      b.style.background = th.vars['--bg-secondary'];
      b.title = th.label;
      b.setAttribute('aria-label', th.label);
      b.dataset.automationId = `preferences.theme.${id}`;
      b.addEventListener('click', () => { setTheme(id); paintLook(); });
      swatches.set(id, b);
      grid.appendChild(b);
    }
    const accentRow = el(`<div class="fx-prefs-field"><span class="fx-prefs-label">Accent</span><div class="fx-accents">${ACCENTS.map((a) => `<button class="fx-swatch" type="button" data-accent="${a}" style="--swatch:${a}" aria-label="Accent ${a}" title="${a}"></button>`).join('')}<label class="fx-accent-custom" title="Custom accent">${icon('palette', 14)}<input type="color" aria-label="Custom accent colour"></label></div></div>`);
    const accents = q(accentRow, '.fx-accents');
    const ai = q<HTMLInputElement>(accentRow, 'input');
    accents.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest<HTMLElement>('[data-accent]')?.dataset.accent;
      if (a) { setAccent(a); paintLook(); }
    });
    ai.addEventListener('input', () => { setAccent(ai.value); paintLook(); });
    const inten = el<HTMLLabelElement>('<label class="fx-prefs-field"><span class="fx-prefs-label">Strength</span><span class="fx-prefs-ctlcol"><input type="range" min="0" max="1.5" step="0.05" aria-label="Accent strength"></span></label>');
    const ii = q<HTMLInputElement>(inten, 'input');
    ii.addEventListener('input', () => setIntensity(Number(ii.value)));
    const paintLook = (): void => {
      const c = readChoice();
      for (const [id, b] of swatches) {
        const on = id === c.theme;
        setClass(b, 'is-active', on);
        b.setAttribute('aria-pressed', String(on));
        const border = on ? c.accentColor : (THEMES[id] ?? RETIRED[id])?.vars['--border-color'] ?? '';
        if (b.style.borderColor !== border) b.style.borderColor = border;
      }
      setText(themeName, themeProfile(c.theme)?.label ?? '');
      for (const b of Array.from(accents.querySelectorAll<HTMLElement>('[data-accent]'))) setClass(b, 'is-chosen', b.dataset.accent?.toLowerCase() === c.accentColor.toLowerCase());
      if (/^#[0-9a-f]{6}$/i.test(c.accentColor)) setValue(ai, c.accentColor);
      setValue(ii, String(c.intensity ?? 1));
    };
    q(theme, '.fx-prefs-rows').append(themeRow, accentRow, inten);
    const size = groupEl('Interface Size');
    const seg = el(`<div class="fx-prefs-field"><span class="fx-prefs-label">Size</span><div class="fx-seg" role="group" aria-label="Interface size">${UI_SCALE_PRESETS.map((p) => `<button type="button" data-v="${p}" data-automation-id="preferences.scale.${Math.round(p * 100)}">${Math.round(p * 100)}%</button>`).join('')}</div></div>`);
    const segEl = q(seg, '.fx-seg');
    segEl.addEventListener('click', (e) => {
      const v = (e.target as HTMLElement).closest<HTMLElement>('[data-v]')?.dataset.v;
      if (v) void setScale(Number(v));
    });
    const custom = el<HTMLLabelElement>(`<label class="fx-prefs-field"><span class="fx-prefs-label">Custom</span><span class="fx-prefs-ctlcol fx-prefs-inline"><input class="cv-input fx-prefs-num" type="number" step="5" min="${UI_SCALE_MIN * 100}" max="${UI_SCALE_MAX * 100}" inputmode="numeric" aria-label="Custom interface size in percent" data-automation-id="preferences.scale.custom"><span class="fx-prefs-unit">%</span></span></label>`);
    const ci = q<HTMLInputElement>(custom, 'input');
    ci.addEventListener('change', () => {
      const v = Number(ci.value);
      if (Number.isFinite(v) && ci.value !== '') void setScale(v / 100);
    });
    const showScale = (): void => {
      const s = readScale();
      for (const b of Array.from(segEl.querySelectorAll<HTMLElement>('[data-v]'))) setClass(b, 'is-on', Math.abs(Number(b.dataset.v) - s) < 0.001);
      if (document.activeElement !== ci) setValue(ci, String(Math.round(s * 100)));
    };
    document.addEventListener(UI_SCALE_EVENT, showScale);
    showScale();
    paintLook();
    q(size, '.fx-prefs-rows').append(seg, custom, el('<p class="fx-note fx-prefs-note">From 50% to 200%. Also View, Zoom In and Zoom Out.</p>'));
    body.append(theme, size);
    return () => { showScale(); paintLook(); };
  }

  private fillNetwork(body: HTMLElement, groupEl: (t: string) => HTMLElement): void {
    const g = groupEl('What FormLingo sends');
    q(g, '.fx-prefs-rows').append(
      el('<p class="fx-note fx-prefs-note">Nothing, unless you ask. Lessons, reviews, translations, speech and your words stay on this computer. FormLingo talks only to its own engine on 127.0.0.1.</p>'),
      el('<p class="fx-note fx-prefs-note">The network is used when you press Download in Models: each file comes from the address shown beside it and is checked against its pinned SHA-256 before it is used.</p>'),
      el('<p class="fx-note fx-prefs-note">When the Talk tutor uses the provider chosen in Providers (because you chose it in Speech, or because Automatically finds nothing ready on this computer or in Ollama and the provider has its model and key), what you say to the tutor and the images you ask it to read go to that provider\'s address, with its key.</p>'),
      el('<p class="fx-note fx-prefs-note">When it runs in Ollama, they go to Ollama\'s address in Providers, which is this computer unless you changed it.</p>'),
      el('<p class="fx-note fx-prefs-note">And only if you join formai.quest (Learn, Quests): FormLingo then downloads sentences signed by formai.quest at most once an hour, and sends the answers you give in a round, with an anonymous key and the name you chose. Leave Quests to stop both.</p>'),
    );
    body.append(g);
  }
}

let prefs: Preferences | null = null;

export function openPreferences(section?: string): void {
  prefs ??= new Preferences();
  prefs.open(section);
}

export function closePreferences(): void {
  prefs?.close();
}

commands.add({
  id: 'window.preferences',
  title: 'Preferences...',
  summary: 'Open Preferences: appearance, Home, learning, speech, models and network choices.',
  icon: 'settings',
  group: 'Window',
  keys: 'Mod+,',
  run: () => openPreferences(),
}, {
  id: 'window.preferences.network',
  title: 'What FormLingo Sends...',
  summary: 'Open Preferences at Network: what FormLingo sends over the network, and when.',
  icon: 'pfNetwork',
  group: 'Window',
  run: () => openPreferences('Network'),
});
