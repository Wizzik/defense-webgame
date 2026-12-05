import type { Run } from "../../sim";

/**
 * Does the living enemy in `slot` get a health bar (crisis step 9, plan rule 6)? Every elite (`run.isElite`: rush
 * elites, crisis keepers, rams, brood mothers, the golem) does, always; common enemies do not; bosses neither (they
 * have the boss bar).
 */
export function hasHealthBar(run: Run, slot: number): boolean {
  const e = run.enemies;
  if (e.alive[slot] === 0) return false;
  const type = e.type[slot]!;
  return run.isElite[type] === 1 && run.isBoss[type] !== 1;
}
