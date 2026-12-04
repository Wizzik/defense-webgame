import { botCard } from "./bot";
import { chooseCard, openOffer } from "./cards";
import { TICKS_PER_SECOND } from "./constants";
import { gainXp } from "./level-up";
import type { Run } from "./run";

/**
 * Debug start (`?phase=N`): moves a fresh run to the start of phase N; `phases.length + 1` is the finale.
 * Timed events before that time are skipped. The hero gets `rules.debug.phaseXp` of the phase and spends
 * every level-up by the autopilot's card rule. Allocates (offers), so it runs only when the run is created.
 */
export function applyStartPhase(run: Run, phase: number): void {
  const { rules } = run.data;
  const count = rules.phases.length;
  if (!Number.isInteger(phase) || phase < 1 || phase > count + 1) {
    throw new Error(`createRun: startPhase must be a whole number from 1 to ${count + 1}, got ${phase}`);
  }
  if (phase === 1) return;
  run.tick = phase > count ? run.durationTicks : Math.round((phase - 1) * rules.run.phaseSeconds * TICKS_PER_SECOND);
  while (run.nextEvent < run.timeline.length && run.timeline[run.nextEvent].tick < run.tick) run.nextEvent++;
  // the director (crisis step 6) counts its first peak from the run's start
  run.director.lastPeakTick = run.tick;
  // crises (crisis step 5) whose warning is already past are skipped, like the timed events
  const crises = run.crises;
  const warn = Math.round((rules.crises?.warnSeconds ?? 0) * TICKS_PER_SECOND);
  while (crises.next < crises.ticks.length && crises.ticks[crises.next]! - warn < run.tick) crises.next++;
  // the director's picks (crisis step 7) count from the late start; a choice whose time passed is skipped
  crises.lastStartTick = run.tick;
  if (run.tick >= Math.round((rules.crises?.choiceSeconds ?? Infinity) * TICKS_PER_SECOND)) crises.choiceDone = 1;
  run.nextPackTick = run.tick + Math.round(rules.run.firstPackSeconds * TICKS_PER_SECOND);
  // the XP is shared: one grant levels every hero, then each spends his level-ups
  gainXp(run, rules.debug.phaseXp[Math.min(phase, count) - 1], 1);
  for (let p = 0; p < run.players.length; p++) {
    run.current = p;
    if (run.hero.pendingLevelUps > 0) {
      openOffer(run);
      while (run.offer) chooseCard(run, botCard(run, run.offer));
    }
  }
  run.current = 0;
  run.state = "playing";
  run.events.clear();
}
