import { LAB_SECONDS, type LabResult } from "../../sim";

/** The Lab screen's texts (client/ui/lab-screen.ts): numbers only, the names come from `name`. */

/** Seconds with one decimal; `null` (it did not happen within the limit) is "> 60 s". */
export function labTime(seconds: number | null): string {
  return seconds === null ? `> ${LAB_SECONDS.limit} s` : `${seconds.toFixed(1)} s`;
}

/** One row per damage source: name, DPS, share, average hit, hits per cast ("-" without casts). */
export function labRows(result: LabResult, name: (source: string) => string): string[][] {
  return result.sources.map((s) => [
    name(s.name),
    Math.round(s.dps).toString(),
    `${Math.round(s.share * 100)} %`,
    Math.round(s.averageHit).toString(),
    s.hitsPerCast === null ? "-" : s.hitsPerCast.toFixed(1),
  ]);
}

/** One row per learned spell: name, level, cooldown, range, area ("-" for none). */
export function labAbilityRows(result: LabResult, name: (id: string) => string): string[][] {
  return result.abilities.map((a) => [
    name(a.id),
    a.level.toString(),
    a.cooldown > 0 ? `${a.cooldown.toFixed(1)} s` : "-",
    a.range === null ? "-" : Math.round(a.range).toString(),
    a.area === null ? "-" : Math.round(a.area).toString(),
  ]);
}

/** The change of `now` against the kept `kept` in whole percent, "-" when either is missing or `kept` is 0. */
export function labChange(now: number | null, kept: number | null): string {
  if (now === null || kept === null || kept === 0) return "-";
  const percent = Math.round(((now - kept) / kept) * 100);
  return percent > 0 ? `+${percent} %` : `${percent} %`;
}
