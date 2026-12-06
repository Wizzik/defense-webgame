import type { GameData } from "../../data/schema";
import type { Drop } from "../../meta";
import type { Run } from "../../sim";
import { DamageMeterPanel } from "./damage-meter";
import { el, formatTime } from "./dom";
import { deathCauseLine } from "./death-cause-lines";
import { dropLine } from "./drop-lines";
import { type Lang, type MessageKey, t } from "./i18n";
import { itemIconHtml } from "./item-icons";
import { ItemTooltip, tooltipLines } from "./item-tooltip";

const RESULT_KEYS: Record<NonNullable<Run["result"]>, MessageKey> = {
  won: "end.won",
  castle: "end.lostCastle",
  hero: "end.lostHero",
};

/** Result of a finished run with a button back to the menu. */
export class EndScreen {
  private readonly root: HTMLElement;
  private readonly title: HTMLElement;
  private readonly stats: HTMLElement;
  private readonly loot: HTMLElement;
  private readonly tooltip: ItemTooltip;
  private readonly meter: DamageMeterPanel;
  private readonly again: HTMLButtonElement;
  private readonly gear: HTMLButtonElement;
  private readonly course: HTMLButtonElement;
  private readonly hero: HTMLButtonElement;

  /**
   * `onGear`: co-op only, the gear screen before the group's next run (the end screen comes back with `reveal`).
   * `onCourse`: co-op host only, the world choice for the group's next run (another world or difficulty).
   */
  constructor(
    parent: HTMLElement, onAgain: () => void, onGear: () => void = () => {}, onCourse: () => void = () => {},
    onHero: () => void = () => {}, private readonly data: GameData | null = null,
  ) {
    this.root = el("div", "screen end", parent);
    this.root.id = "end";
    this.root.hidden = true;
    const panel = el("div", "panel end-panel", this.root);
    this.title = el("h2", "end-title", panel);
    this.stats = el("div", "end-stats", panel);
    // Petr 2026-12-06: the loot as icons (a tooltip on hover), and the run's damage meter to browse
    this.loot = el("div", "end-loot", panel);
    this.meter = new DamageMeterPanel(panel, true);
    this.tooltip = new ItemTooltip(this.root);
    this.again = el("button", "button primary", panel);
    this.again.id = "again";
    this.again.addEventListener("click", onAgain);
    this.course = el("button", "button", panel);
    this.course.id = "end-course";
    this.course.hidden = true;
    this.course.addEventListener("click", onCourse);
    // co-op: another hero for the group's next run (Petr 2026-12-05)
    this.hero = el("button", "button", panel);
    this.hero.id = "end-hero";
    this.hero.hidden = true;
    this.hero.addEventListener("click", onHero);
    this.gear = el("button", "button", panel);
    this.gear.id = "end-gear";
    this.gear.hidden = true;
    this.gear.addEventListener("click", onGear);
  }

  /**
   * `drops`: what the bosses of the run dropped; the items are kept whatever the result is. `coop`: "host" when
   * Again starts the same group's next run, "guest" when this window waits for the host (the button leaves).
   */
  show(
    run: Run, seed: number, lang: Lang, drops: readonly Drop[] = [], coop: "host" | "guest" | null = null,
    heroName: string | null = null,
  ): void {
    const result = run.result ?? "castle";
    this.root.dataset.result = result;
    this.title.textContent = t(lang, RESULT_KEYS[result]);
    this.stats.replaceChildren();
    const cause = deathCauseLine(run, lang);
    if (cause !== null) el("p", "end-line end-cause", this.stats, cause);
    const lines = [
      // a win ends in the step the final boss falls
      t(lang, result === "won" ? "end.bossTime" : "end.time", { time: formatTime(run.timeSeconds) }),
      t(lang, "end.kills", { n: run.stats.kills }),
      t(lang, "end.level", { n: run.hero.level }),
      t(lang, "end.seed", { seed }),
    ];
    // the run's numbers in one row of chips, not a column
    const chips = el("div", "end-chips", this.stats);
    for (const line of lines) el("span", "end-line end-chip", chips, line);
    this.showLoot(lang, drops.filter((drop) => drop.kind !== "none"));
    this.meter.update(run, lang);
    if (coop === "guest") el("p", "end-line end-wait", this.stats, t(lang, "end.waitHost"));
    this.root.dataset.coop = coop ?? "";
    this.again.textContent = t(lang, coop === "guest" ? "end.leave" : coop === "host" ? "end.againGroup" : "end.again");
    // co-op: change the gear (wear what the run dropped) before the host starts the group's next run
    this.gear.hidden = coop === null;
    this.hero.hidden = coop === null || heroName === null;
    if (heroName !== null) this.setHero(heroName, lang);
    this.course.hidden = coop !== "host";
    this.course.textContent = t(lang, "end.course");
    this.gear.textContent = t(lang, "end.gear");
    this.root.hidden = false;
    this.again.focus();
  }

  /** The items of the run as icon tiles in their rarity's frame; the tooltip on hover, the level in the corner. */
  private showLoot(lang: Lang, loot: readonly Drop[]): void {
    this.loot.replaceChildren();
    this.tooltip.hide();
    this.loot.hidden = loot.length === 0;
    if (loot.length === 0) return;
    el("p", "end-line end-drops-title", this.loot, t(lang, "end.drops"));
    const grid = el("div", "end-loot-grid", this.loot);
    for (const drop of loot) {
      if (drop.kind === "none") continue;
      const { item, level } = drop;
      const tile = el("div", `end-drop doll-slot rarity-${item.rarity}`, grid);
      tile.innerHTML = itemIconHtml(item.id, item.slotType);
      tile.tabIndex = 0;
      el("span", "slot-level", tile, drop.kind === "level" ? `▲${level}` : String(level));
      const text = dropLine(lang, drop).text.replace(/^[^:]+:\s*/, "");
      tile.setAttribute("aria-label", text);
      const data = this.data;
      if (data === null) {
        tile.title = text;
        continue;
      }
      const show = (): void => this.tooltip.show(tile, tooltipLines(lang, data, item, level, 0));
      tile.addEventListener("pointerenter", show);
      tile.addEventListener("focus", show);
      tile.addEventListener("pointerleave", () => this.tooltip.hide());
      tile.addEventListener("blur", () => this.tooltip.hide());
    }
  }

  /** The co-op hero button names the hero of the group's next run. */
  setHero(name: string, lang: Lang): void {
    this.hero.textContent = t(lang, "end.changeHero", { name });
  }

  /** Shows the end screen again as it was (back from the gear screen). */
  reveal(): void {
    this.root.hidden = false;
  }

  hide(): void {
    this.root.hidden = true;
    this.tooltip.hide();
  }
}
