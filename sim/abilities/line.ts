import { damageEnemy, stunEnemy } from "../combat";
import { TICKS_PER_SECOND, TICK_SECONDS } from "../constants";
import { EventKind } from "../events";
import type { Run } from "../run";
import { CastMode, castMode, startCast } from "./slots";
import type { AbilitySlot } from "./slots";
import { densestLine } from "./targeting";
import { slotSpellPower } from "./slot-power";

/** Most blades a line may throw: `slot.hit` keeps one bit per blade. */
const MAX_BLADES = 8;

/**
 * Auto-casts a line wave through the densest line of enemies and advances the wave in flight. With `blades` n > 1
 * (Shuriken Lane, batch 4 task 1.3) n waves fly fanned out around that direction, `spreadSin` (the sine of the
 * angle between two neighbours; no trigonometry in sim/) apart; each pierces and hits an enemy once, so an enemy
 * crossed by two blades is hit twice. One cooldown and one startCast; every blade has its own Cast event to draw.
 */
export function updateLine(run: Run, slot: AbilitySlot, index: number): void {
  const def = slot.def;
  if (def.kind !== "line") return;
  const L = slot.level - 1;
  const p = def.params;
  const length = p.length[L];
  const hero = run.hero;
  const e = run.enemies;

  if (!slot.active && castMode(run, index) !== CastMode.None) {
    // aimed at the densest line of enemies within reach, not where the hero walks (Petr, batch 2)
    const best = densestLine(run, hero.x, hero.y, length, p.width[L] / 2);
    if (best < 0) return;
    const dx = e.x[best] - hero.x;
    const dy = e.y[best] - hero.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    const dirX = dx / len;
    const dirY = dy / len;
    slot.originX = hero.x;
    slot.originY = hero.y;
    slot.dirX = dirX;
    slot.dirY = dirY;
    slot.front = 0;
    slot.active = true;
    slot.hit.fill(0);
    startCast(run, index, length, hero.x, hero.y, dirX, dirY);
    const n = bladeCount(p.blades?.[L]);
    for (let b = 0; b < n; b++) {
      if (bladeOffset(b, n) === 0) continue; // the middle blade's Cast is startCast's
      bladeDirection(dirX, dirY, b, n, p.spreadSin?.[L] ?? 0);
      run.events.push(EventKind.Cast, index, length, hero.x, hero.y, bladeX, bladeY);
    }
  }

  if (!slot.active) return;

  const next = Math.min(length, slot.front + (p.waveSpeed?.[L] ?? length / TICK_SECONDS) * TICK_SECONDS);
  const halfWidth = p.width[L] / 2;
  const damage = p.damage[L] * slotSpellPower(run, index);
  const stun = Math.round((p.stunSeconds?.[L] ?? 0) * TICKS_PER_SECOND);
  const n = bladeCount(p.blades?.[L]);
  const spreadSin = p.spreadSin?.[L] ?? 0;
  for (let b = 0; b < n; b++) {
    bladeDirection(slot.dirX, slot.dirY, b, n, spreadSin);
    const dirX = bladeX;
    const dirY = bladeY;
    const bit = 1 << b;
    for (let i = 0; i < e.capacity; i++) {
      // A slot freed and refilled during the flight may inherit a hit bit; rare, accepted.
      if (e.alive[i] === 0 || (slot.hit[i]! & bit) !== 0) continue;
      const rx = e.x[i] - slot.originX;
      const ry = e.y[i] - slot.originY;
      const t = rx * dirX + ry * dirY;
      const cross = rx * dirY - ry * dirX;
      const s = cross < 0 ? -cross : cross;
      const c = run.data.enemies[e.type[i]].collision;
      if (!(t + c > slot.front && t - c <= next && t >= -c && s <= halfWidth + c)) continue;
      slot.hit[i] = slot.hit[i]! | bit;
      damageEnemy(run, i, damage, 1, index); // spells ignore armor
      if (e.alive[i] !== 0) stunEnemy(run, i, stun);
    }
  }
  slot.front = next;
  if (slot.front >= length) slot.active = false;
}

function bladeCount(blades: number | undefined): number {
  return Math.max(1, Math.min(MAX_BLADES, Math.round(blades ?? 1)));
}

/** Blade b of n in steps of the spread from the middle: -1, 0, 1 for three; -1.5 ... 1.5 for four. */
function bladeOffset(b: number, n: number): number {
  return b - (n - 1) / 2;
}

/** The direction bladeDirection wrote last (module scratch: a step does not allocate). */
let bladeX = 0;
let bladeY = 0;

/**
 * Writes into bladeX/bladeY the unit direction (dirX, dirY) turned by bladeOffset(b, n) spreads, a spread being the
 * angle whose sine is `spreadSin`; half a spread comes from the half-angle formulas, whole ones by repeated turning.
 */
function bladeDirection(dirX: number, dirY: number, b: number, n: number, spreadSin: number): void {
  const offset = bladeOffset(b, n);
  const sign = offset < 0 ? -1 : 1;
  let steps = offset < 0 ? -offset : offset;
  const c = Math.sqrt(1 - spreadSin * spreadSin);
  const s = spreadSin * sign;
  let x = dirX;
  let y = dirY;
  if (steps !== Math.floor(steps)) {
    const hc = Math.sqrt((1 + c) / 2);
    const hs = Math.sqrt((1 - c) / 2) * sign;
    const tx = x * hc - y * hs;
    y = x * hs + y * hc;
    x = tx;
    steps -= 0.5;
  }
  for (let k = 0; k < steps; k++) {
    const tx = x * c - y * s;
    y = x * s + y * c;
    x = tx;
  }
  bladeX = x;
  bladeY = y;
}
