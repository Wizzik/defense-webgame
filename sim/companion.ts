import type { GameData } from "../data/schema";
import { TICKS_PER_SECOND } from "./constants";
import { PingKind } from "./input";
import type { Run } from "./run";

/**
 * The solo AI companion (plan 2026-12-05-solo-companion.md, rules.companion): the hero of the complementary role (a
 * ranged one for a melee hero, a melee one for a ranged hero); never the player's own hero.
 */
export function companionFor(data: GameData, heroId: string): string | null {
  const rule = data.rules.companion;
  const hero = data.heroes.find((h) => h.id === heroId);
  if (rule === undefined || hero === undefined) return null;
  const melee = hero.baseAttack.kind === "melee";
  const pick = melee ? rule.forMelee : rule.forRanged;
  if (pick !== heroId) return pick;
  return melee ? rule.forRanged : rule.forMelee;
}

/** A human's ping orders every companion of the run: a newer order replaces the older one; Danger is no order. */
export function giveOrder(run: Run, kind: number, x: number, y: number): void {
  const rule = run.data.rules.companion;
  if (rule === undefined || kind === PingKind.Danger || kind === PingKind.None) return;
  const { orders } = rule;
  const seconds = kind === PingKind.Defend ? orders.defendSeconds
    : kind === PingKind.Retreat ? orders.retreatSeconds
      : kind === PingKind.Repair ? orders.repairSeconds : orders.assistSeconds;
  for (let p = 0; p < run.players.length; p++) {
    const player = run.players[p]!;
    if (!player.companion) continue;
    player.orderKind = kind;
    player.orderX = x;
    player.orderY = y;
    player.orderUntil = run.tick + Math.round(seconds * TICKS_PER_SECOND);
  }
  // the saved knight obeys too (2026-12-06)
  const c = run.crises;
  c.knightOrderKind = kind;
  c.knightOrderX = x;
  c.knightOrderY = y;
  c.knightOrderUntil = run.tick + Math.round(seconds * TICKS_PER_SECOND);
}

/** A companion's hits deal this share (the current player's): `damageOf` of its hero, else `damage`; 1 for a human. */
export function companionDamage(run: Run): number {
  const player = run.players[run.current]!;
  const rule = run.data.rules.companion;
  if (!player.companion || rule === undefined) return 1;
  return rule.damageOf?.[run.data.heroes[player.heroIndex]!.id] ?? rule.damage;
}
