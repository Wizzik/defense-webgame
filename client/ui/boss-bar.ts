import type { Run } from "../../sim";
import { enemyName } from "./boss-name";
import { latestBoss } from "../game/boss";
import { el, setText } from "./dom";
import type { Lang } from "./i18n";

/** Name and hp of the living boss that came last; hidden when no boss lives. */
export class BossBar {
  private readonly root: HTMLElement;
  private readonly name: HTMLElement;
  private readonly fill: HTMLElement;
  private readonly mark: HTMLElement;

  constructor(parent: HTMLElement) {
    this.root = el("div", "boss-bar", parent);
    this.root.id = "boss-bar";
    this.root.hidden = true;
    this.name = el("div", "boss-name", this.root);
    const track = el("div", "boss-track", this.root);
    this.fill = el("div", "boss-fill", track);
    // the half-hp line where the boss enters phase 2 (rules.bossSpells.phase2.hpShare; placed in update)
    this.mark = el("div", "boss-mark", track);
  }

  update(run: Run, lang: Lang): void {
    const slot = latestBoss(run);
    if (slot < 0) {
      if (!this.root.hidden) this.root.hidden = true;
      return;
    }
    const { enemies } = run;
    setText(this.name, enemyName(run.data, run.world, enemies.type[slot]!, lang));
    const share = Math.max(0, Math.min(1, enemies.hp[slot]! / enemies.maxHp[slot]!));
    this.fill.style.width = `${share * 100}%`;
    const phase = enemies.bossPhase[slot] === 1 ? "2" : "1";
    if (this.root.dataset.phase !== phase) {
      this.root.dataset.phase = phase;
      this.mark.style.left = `${run.data.rules.bossSpells.phase2.hpShare * 100}%`;
      this.mark.hidden = phase === "2";
    }
    if (this.root.hidden) this.root.hidden = false;
  }
}
