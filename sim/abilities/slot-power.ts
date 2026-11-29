import type { Run } from "../run";

/** The slot after the ultimate (slot 3), where the shared spells start. */
const FIRST_SHARED_SLOT = 4;

/**
 * Spell power of the ability in slot `index` of the current hero: a shared spell scales with the common
 * `rules.hero.sharedSpellPower`, every other slot with the hero's own power (Petr, 2026-11-29).
 */
export function slotSpellPower(run: Run, index: number): number {
  const stats = run.hero.stats;
  const shared = index >= FIRST_SHARED_SLOT && index < FIRST_SHARED_SLOT + run.data.rules.progression.sharedSpellSlots;
  return shared ? stats.sharedSpellPower : stats.spellPower;
}
