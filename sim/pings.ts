import { giveOrder } from "./companion";
import { EventKind } from "./events";
import { PING_KINDS, type TickInput } from "./input";
import type { Run } from "./run";

/**
 * A ping of player `p` (crisis step 5): only an event, shown to every player (a = its PingKind, value = the player,
 * x / y = the marked point: the aim from the hero, or the hero). A human's ping is an order to the AI companions.
 */
export function applyPing(run: Run, p: number, input: TickInput): void {
  const kind = input.ping ?? 0;
  if (kind < 1 || kind > PING_KINDS) return;
  const hero = run.players[p]!.hero;
  const x = hero.x + (input.aimX ?? 0);
  const y = hero.y + (input.aimY ?? 0);
  run.events.push(EventKind.Ping, kind, p, x, y, 0, 0);
  // a human's ping orders every AI companion (sim/companion.ts)
  if (!run.players[p]!.companion) giveOrder(run, kind, x, y);
}
