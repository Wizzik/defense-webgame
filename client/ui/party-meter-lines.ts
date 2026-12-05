import { METER_SOURCES, type PlayerState, type Run, TICKS_PER_SECOND } from "../../sim";
import { meterLines } from "./damage-meter-lines";
import { type Lang, t } from "./i18n";

/**
 * The party meter (Petr 2026-12-05, after the WoW addon Details!: "kdo z party dal čím kolik dmg a porovnání mezi
 * sebou ... počet killů ... aby měl každý svůj počet"): one bar per player, kills per player and a compare table.
 * Pure: the panel (client/ui/damage-meter.ts) draws it.
 */

/** One player's bar. */
export interface PartyRow {
  /** Index into run.players. */
  player: number;
  hero: string;
  /** "Stonehorn (you)", "Serpent Shaman (companion)", "Player 2 · Frostweaver". */
  name: string;
  value: number;
  /** Share of the party's total, 0-1. */
  share: number;
  /** Per second over the run so far (damage rows only). */
  perSecond: number;
}

/** Kills of a player: the blows of his sources that felled an enemy (sim/damage-meter.ts). */
export function playerKills(player: PlayerState): number {
  let sum = 0;
  for (let s = 0; s < METER_SOURCES; s++) sum += player.meter.kills[s]!;
  return sum;
}

/** The player's label: his hero, and "(you)" for `local`, "(companion)" for an AI teammate, else "Player n". */
export function playerName(lang: Lang, run: Run, p: number, local: number): string {
  const player = run.players[p]!;
  const hero = player.hero.def.name[lang];
  if (p === local) return t(lang, "meter.you", { hero });
  if (player.companion) return t(lang, "meter.companion", { hero });
  return t(lang, "meter.player", { n: p + 1, hero });
}

function seconds(run: Run): number {
  return Math.max(1, run.tick / TICKS_PER_SECOND);
}

function rows(lang: Lang, run: Run, local: number, value: (player: PlayerState) => number, perSecond: boolean): PartyRow[] {
  let total = 0;
  for (const player of run.players) total += value(player);
  const out = run.players.map((player, p) => {
    const v = value(player);
    return {
      player: p, hero: player.hero.def.id, name: playerName(lang, run, p, local), value: v,
      share: total > 0 ? v / total : 0, perSecond: perSecond ? v / seconds(run) : 0,
    };
  });
  out.sort((a, b) => b.value - a.value || a.player - b.player);
  return out;
}

/** Damage per player, the biggest first (ties: the lower player). */
export function damageRows(lang: Lang, run: Run, local: number): PartyRow[] {
  return rows(lang, run, local, (player) => player.meter.total(), true);
}

/** Kills per player, the most first; `world`: kills by nobody's hits (towers, the knight, storms, fire). */
export function killRows(lang: Lang, run: Run, local: number): { rows: PartyRow[]; world: number } {
  const list = rows(lang, run, local, playerKills, false);
  let players = 0;
  for (const row of list) players += row.value;
  return { rows: list, world: Math.max(0, run.stats.kills - players) };
}

/** One column of the compare table. */
export interface CompareColumn {
  player: number;
  hero: string;
  name: string;
  damage: number;
  dps: number;
  share: number;
  kills: number;
  hits: number;
  top: number;
  /** The source that dealt the most, "" with no damage yet. */
  best: string;
}

/** The compare table: a column per player in player order. */
export function compareColumns(lang: Lang, run: Run, local: number): CompareColumn[] {
  let total = 0;
  for (const player of run.players) total += player.meter.total();
  return run.players.map((player, p) => {
    const lines = meterLines(lang, player, run.tick);
    let hits = 0;
    let top = 0;
    for (let s = 0; s < METER_SOURCES; s++) {
      hits += player.meter.hits[s]!;
      top = Math.max(top, player.meter.top[s]!);
    }
    return {
      player: p, hero: player.hero.def.id, name: playerName(lang, run, p, local), damage: lines.total, dps: lines.dps,
      share: total > 0 ? lines.total / total : 0, kills: playerKills(player), hits, top, best: lines.rows[0]?.name ?? "",
    };
  });
}
