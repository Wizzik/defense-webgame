import type { HeroPortrait } from "../render/hero-portrait";
import type { GameData } from "../../data/schema";
import { type Run, SLOT_IDS } from "../../sim";
import type { Session } from "../game/session";
import { Doll, type DollSlotView } from "./doll";
import { el, setText } from "./dom";
import { type Lang, t } from "./i18n";
import { ItemTooltip } from "./item-tooltip";
import { StatSheet } from "./stat-sheet";
import { wornItem } from "./rolled-item";

/** The doll slots of a run: what the hero wears now, with the levels chests added. */
export function runSlots(run: Run): DollSlotView[] {
  const { gear, data } = run;
  const slots: DollSlotView[] = [];
  for (let i = 0; i < SLOT_IDS.length; i++) {
    const item = wornItem(data, gear, i);
    if (!item) continue;
    slots.push({ slot: SLOT_IDS[i]!, item, level: gear.base[i]!, temp: gear.temp[i]! });
  }
  return slots;
}

/**
 * The gear panel of a run: the doll, read only. C opens it while the run is played and pauses the run;
 * C or Escape closes it. It does not open over the menu, the cards or the end screen.
 */
export class GearPanel {
  private readonly root: HTMLElement;
  private readonly title: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly doll: Doll;
  private readonly sheet: StatSheet;
  private readonly session: Session;
  private readonly getLang: () => Lang;
  private readonly menuOpen: () => boolean;

  /** The hero's own figure in the doll (Petr 2026-12-05). */
  private readonly portrait: HeroPortrait | null;

  constructor(
    parent: HTMLElement,
    deps: { data: GameData; session: Session; getLang: () => Lang; menuOpen: () => boolean; portrait?: HeroPortrait },
  ) {
    this.portrait = deps.portrait ?? null;
    this.session = deps.session;
    this.getLang = deps.getLang;
    this.menuOpen = deps.menuOpen;
    this.root = el("div", "screen gear-panel", parent);
    this.root.id = "gear-panel";
    this.root.hidden = true;
    const panel = el("div", "gear-frame", this.root);
    this.title = el("h2", "gear-title", panel);
    const tooltip = new ItemTooltip(this.root);
    // the doll and beside it every parameter with its meaning (Petr 2026-12-05)
    const row = el("div", "gear-panel-row", panel);
    this.doll = new Doll(row, { lang: deps.getLang(), heroName: "", data: deps.data, tooltip });
    this.sheet = new StatSheet(row, deps.data);
    this.hint = el("p", "cards-hint", panel);
    addEventListener("keydown", (event) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === "KeyC") this.toggle();
      else if (event.code === "Escape" && this.open) {
        // the in-run menu (Esc, client/ui/game-menu.ts) must not open with the same key
        event.stopImmediatePropagation();
        this.close();
      }
    });
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  toggle(): void {
    if (this.open) {
      this.close();
      return;
    }
    const run = this.session.run;
    if (!run || run.state !== "playing" || this.session.paused || this.menuOpen()) return;
    // a key comes between frames: read the local player's hero (the guest of a co-op run is player 1)
    this.session.asLocal((local) => this.show(local));
    // a co-op run goes on while the panel is open
    this.session.paused = true;
    this.root.hidden = false;
  }

  private show(run: Run): void {
    const lang = this.getLang();
    const { hero } = run;
    setText(this.title, t(lang, "gear.title"));
    setText(this.hint, t(lang, "gear.close"));
    this.doll.setLang(lang);
    this.doll.setHeroName(hero.def.name[lang]);
    this.doll.render(runSlots(run));
    if (this.portrait) {
      this.doll.setFigure(this.portrait.canvas);
      void this.portrait.show(hero.def.id);
    }
    this.sheet.render(hero, lang);
  }

  close(): void {
    if (!this.open) return;
    this.root.hidden = true;
    this.session.paused = false;
  }
}
