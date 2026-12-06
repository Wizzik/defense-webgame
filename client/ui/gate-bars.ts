import { barricadeMaxHp, type Run, TICKS_PER_SECOND } from "../../sim";
import { el, setText } from "./dom";
import { gateName } from "./gate-name";
import { type Lang, t } from "./i18n";

/** A gate hit within this long counts as under attack (its bar's frame flashes). */
const ATTACK_TICKS = TICKS_PER_SECOND;
/** Below this share of its hp a gate's bar turns amber. */
const LOW_SHARE = 0.4;

interface GateRow {
  root: HTMLElement;
  name: HTMLElement;
  fill: HTMLElement;
}

/**
 * The gates' hp in the left column (Petr 2026-12-05: "ukazatel hp of gates někde vlevo, podobně jako je hp bosse, ale
 * friendly"): a row per gate with its name and a green bar like the boss's; amber when low, "open" when broken, the
 * frame flashing while it is under attack. Hidden in a world without a ring wall.
 */
export class GateBars {
  private readonly root: HTMLElement;
  private readonly rows: GateRow[] = [];

  constructor(parent: HTMLElement) {
    this.root = el("div", "gate-bars", parent);
    this.root.id = "gate-bars";
    this.root.hidden = true;
  }

  update(run: Run, lang: Lang): void {
    const { walls } = run;
    this.root.hidden = walls.count === 0;
    while (this.rows.length < walls.count) {
      const root = el("div", "gate-row", this.root);
      const name = el("div", "gate-name", root);
      const track = el("div", "gate-track", root);
      const fill = el("div", "gate-fill", track);
      this.rows.push({ root, name, fill });
    }
    // the HUD outlives a run: rows left from a world with more gates hide (Petr 2026-12-06: world 4 showed five)
    for (let g = 0; g < this.rows.length; g++) {
      const hidden = g >= walls.count;
      if (this.rows[g]!.root.hidden !== hidden) this.rows[g]!.root.hidden = hidden;
    }
    for (let g = 0; g < walls.count; g++) {
      const row = this.rows[g]!;
      const hp = walls.hp[g]!;
      const share = Math.max(0, Math.min(1, hp / barricadeMaxHp(run, g)));
      const gate = gateName(run, lang, g);
      setText(row.name, hp <= 0 ? t(lang, "hud.gateOpen", { gate }) : t(lang, "hud.gateHp", { gate, n: Math.ceil(share * 100) }));
      row.fill.style.width = `${share * 100}%`;
      const tone = hp <= 0 ? "open" : share < LOW_SHARE ? "low" : "";
      if (row.root.dataset.tone !== tone) row.root.dataset.tone = tone;
      const hit = walls.lastHitTick[g]! >= 0 && run.tick - walls.lastHitTick[g]! < ATTACK_TICKS && hp > 0 ? "1" : "";
      if (row.root.dataset.hit !== hit) row.root.dataset.hit = hit;
    }
  }
}
