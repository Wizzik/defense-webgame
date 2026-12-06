import { TICKS_PER_SECOND } from "./constants";
import { Role } from "./enemies";
import { EventKind } from "./events";
import type { Run } from "./run";
import { packHalf, scatterMember, timeScale } from "./spawner";

/**
 * Enemies at a crisis spot while a hero holds it (Petr 2026-12-06: "při konání eventu v kruhu nebo bránění zajistit,
 * aby tam bylo spawnování enemy"): while a living hero stands in a crisis circle (an obelisk stone, a golem rune, the
 * fire's well), a pack of `size` of the phase's heavies comes at him every `everySeconds`, the first at once, from
 * `distance` beyond the spot (away from the castle). One timer per crisis kind; without rules.crises.channel nothing.
 */
export function channelPressure(run: Run, kind: number, x: number, y: number): void {
  const rule = run.data.rules.crises?.channel;
  if (rule === undefined) return;
  const c = run.crises;
  if (run.tick < c.channelNext[kind]!) return;
  c.channelNext[kind] = run.tick + Math.round(rule.everySeconds * TICKS_PER_SECOND);
  let dx = x - run.castle.x;
  let dy = y - run.castle.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) {
    dx = 0;
    dy = 1;
  } else {
    dx /= d;
    dy /= d;
  }
  const px = x + dx * rule.distance;
  const py = y + dy * rule.distance;
  const { rules } = run.data;
  const store = run.enemies;
  const type = run.heavyTypes[run.phaseFaction[run.phaseIndex]!]!;
  const half = packHalf(rules, rule.size);
  const scale = timeScale(rules, run.tick);
  let spawned = 0;
  for (let k = 0; k < rule.size && store.aliveCount < store.capacity; k++) {
    if (scatterMember(run, type, Role.Hunter, px, py, half, scale) >= 0) spawned++;
  }
  if (spawned > 0) run.events.push(EventKind.PackSpawn, Role.Hunter, spawned, px, py, 0, 0);
}
