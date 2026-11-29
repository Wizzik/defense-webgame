# Shared spells scale with a common power (2026-11-29)

Petr (2026-11-29): Sentry Ward bit much harder than Serpent Totem although their data rows match. Cause: a spell's
damage is `value x spellPower`, and `spellPower` carries the hero's `power` (0.15 ... 1.25), the balance factor of the
hero's whole kit. A shared spell (slots 4-5) taken by Deadeye bit 4.7x a Serpent Shaman's totem. Petr: shared spells
scale with one common power, 0.4.

## Steps
1. `rules.hero.sharedSpellPower` (optional; 0.4 in `design/rules.yaml` and `data/generated/rules.json`): the power a
   shared spell scales with in place of the hero's own. Without it the hero's power (old behaviour, test fixtures).
2. `HeroStats.sharedSpellPower` in `heroStats` (same Int, gear and passive factors as `spellPower`).
3. `slotSpellPower(run, index)` (`sim/abilities/slot-power.ts`, no allocation): shared slots read
   `sharedSpellPower`, every other slot `spellPower`; every ability updater and the ward bite use it.
4. Tests (`slot-power.test.ts`, the chain / instant / passive tests read the slot's power), digest update.
5. Balance check (`--gear mid`, seeds 1-20, all heroes) before / after; table in `docs/DECISIONS.md`.

Not changed: the hero's own spells and ultimate, item effects, blink, images (they copy the hero's attack).
