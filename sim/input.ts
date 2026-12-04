/**
 * Bits of `TickInput.actions`. KeepWorn: with a chest Choice card in `card`, keep the worn item instead of taking the new
 * one. Repair: repair the barricade the hero stands by (sim/build.ts). Bits 64 and 128 hold a tower kind to build at
 * the tower spot the hero stands at (`towerBits`, `inputTower`).
 */
export const InputAction = { Ultimate: 1, ToggleAuto: 2, Dash: 4, KeepWorn: 8, Blink: 16, Repair: 32 } as const;

/** Pings (crisis step 5): a player marks a point for everyone; 0 = none. */
export const PingKind = { None: 0, Danger: 1, Defend: 2, Assist: 3, OnMyWay: 4, Retreat: 5, Repair: 6 } as const;
export const PING_KINDS = 6;

/** The kinds of tower of crisis step 4 (sim/towers.ts); 0 = no tower. */
export const TowerKind = { None: 0, Frost: 1, Lightning: 2, Ballista: 3 } as const;

const TOWER_SHIFT = 6;

/** The action bits that ask for a tower of `kind` (1-3). */
export function towerBits(kind: number): number {
  return (kind & 3) << TOWER_SHIFT;
}

/** The tower kind an input's action bits ask for, 0 for none. */
export function inputTower(actions: number): number {
  return (actions >> TOWER_SHIFT) & 3;
}

/**
 * One step of player input. `move*` is -1, 0 or 1; `card` is -1 for nothing, else 0..2;
 * `actions` is a bit mask of `InputAction`.
 */
export interface TickInput {
  moveX: number;
  moveY: number;
  card: number;
  actions: number;
  /**
   * Where the blink aims, as whole world units from the hero (the mouse); read only with the Blink bit. Missing:
   * straight ahead at the longest reach.
   */
  aimX?: number;
  aimY?: number;
  /** A PingKind (1-6) at the aim point (aimX / aimY from the hero; missing: at the hero). Missing or 0: no ping. */
  ping?: number;
}

export const NO_INPUT: Readonly<TickInput> = Object.freeze({ moveX: 0, moveY: 0, card: -1, actions: 0 });
