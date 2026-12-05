import type { GameData } from "../../data/schema";
import { recordByUid, recordItem, type SaveData } from "../../meta";
import { createRun, type LoadoutEntry, SLOT_IDS, slotTypeOf } from "../../sim";
import { el, setText } from "./dom";
import { slotName } from "./doll";
import { type Lang, t } from "./i18n";
import { iconSvg, itemIconHtml } from "./item-icons";

/**
 * The chosen hero's worn gear beside the menu's hero choice (Petr 2026-12-05: "při výběru hrdiny ukázat vedle hned
 * gear jaký má hrdina ... abychom nemuseli hned chodit do menu gearu"): the 16 slots as icons in their rarity's
 * colour (the name on hover) and the hero's hp, armor and attributes with the gear on. Gear changes it; the ✕ button
 * (Petr 2026-12-05: "unequip all ... v celém menu") takes everything off this hero through `onUnequip`.
 */
export class MenuGear {
  private readonly root: HTMLElement;
  private readonly title: HTMLElement;
  private readonly unequip: HTMLButtonElement;
  private readonly grid: HTMLElement;
  private readonly totals: HTMLElement;
  private readonly slots = new Map<string, HTMLElement>();

  constructor(parent: HTMLElement, private readonly data: GameData, onUnequip: () => void = () => {}) {
    this.root = el("div", "menu-gear", parent);
    this.root.id = "menu-gear";
    const head = el("div", "menu-gear-head", this.root);
    this.title = el("p", "menu-gear-title", head);
    this.unequip = el("button", "menu-gear-unequip", head, "✕");
    this.unequip.type = "button";
    this.unequip.id = "menu-gear-unequip";
    this.unequip.addEventListener("click", onUnequip);
    this.grid = el("div", "menu-gear-grid", this.root);
    for (const slot of SLOT_IDS) {
      const cell = el("div", "doll-slot empty", this.grid);
      cell.dataset.slot = slot;
      this.slots.set(slot, cell);
    }
    this.totals = el("p", "menu-gear-totals", this.root);
  }

  show(heroId: string, save: SaveData, loadout: readonly LoadoutEntry[], lang: Lang): void {
    const hero = this.data.heroes.find((h) => h.id === heroId);
    setText(this.title, t(lang, "menu.gearOf", { name: hero ? hero.name[lang] : heroId }));
    const worn = save.loadouts[heroId] ?? {};
    let count = 0;
    SLOT_IDS.forEach((slot, index) => {
      const cell = this.slots.get(slot)!;
      const uid = worn[slot];
      const record = uid === undefined ? undefined : recordByUid(save, uid);
      const item = record ? recordItem(this.data, record) : null;
      const type = slotTypeOf(index);
      cell.className = item ? `doll-slot rarity-${item.rarity}` : "doll-slot empty";
      cell.innerHTML = item ? itemIconHtml(item.id, type) : iconSvg(type);
      cell.title = item ? `${item.name[lang]} (${slotName(lang, slot)})` : slotName(lang, slot);
      if (item) count++;
    });
    this.unequip.hidden = count === 0;
    this.unequip.title = t(lang, "gear.unequipHero.help");
    this.unequip.setAttribute("aria-label", t(lang, "gear.unequipHero"));
    const run = createRun(this.data, { seed: 0, hero: heroId, loadout: [...loadout] });
    const h = run.hero;
    setText(this.totals, t(lang, "menu.gearTotals", {
      n: count, all: SLOT_IDS.length, hp: Math.round(h.stats.maxHp), armor: Math.round(h.stats.armor * 10) / 10,
      str: Math.round(h.str + h.gear.str), agi: Math.round(h.agi + h.gear.agi), int: Math.round(h.int + h.gear.int),
    }));
  }
}
