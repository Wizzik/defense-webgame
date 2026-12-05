import type { Run } from "../../sim";
import { type Lang, type MessageKey, t } from "./i18n";

/** The eight compass keys, counter-clockwise from east (north is +y). */
const COMPASS = ["e", "ne", "n", "nw", "w", "sw", "s", "se"] as const;

/**
 * A gate's name from its direction seen from the castle (castles of worlds 2-5, 2026-12-05: gates are no longer
 * always north, east and west): "north", "north-east", ...
 */
export function gateName(run: Run, lang: Lang, g: number): string {
  const dx = run.walls.x[g]! - run.castle.x;
  const dy = run.walls.y[g]! - run.castle.y;
  const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return t(lang, `gate.${COMPASS[(sector + 8) % 8]!}` as MessageKey);
}
