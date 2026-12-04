import { HitWay, type Run } from "../../sim";
import { enemyName } from "./boss-name";
import { type Lang, type MessageKey, t } from "./i18n";

/** The enemy's name, marked as a boss or an elite (crisis step 9). */
function who(run: Run, type: number, lang: Lang): string {
  const name = enemyName(run.data, run.world, type, lang);
  if (run.isBoss[type] === 1) return t(lang, "end.rank.boss", { name });
  if (run.isElite[type] === 1) return t(lang, "end.rank.elite", { name });
  return name;
}

/** The way as words; "" for a plain attack. */
function wayText(way: number, lang: Lang): string {
  return way === HitWay.Attack || way < 0 ? "" : t(lang, `end.way.${way}` as MessageKey);
}

/**
 * The end screen's cause line (crisis step 9): what felled the viewer's hero, or the last blow to the castle; null
 * for a win or when nothing is known.
 */
export function deathCauseLine(run: Run, lang: Lang): string | null {
  const c = run.causes;
  if (run.result === "hero") {
    const p = run.current;
    const way = c.deathWay[p]!;
    const type = c.deathType[p]!;
    if (way < 0) return null;
    if (type < 0) {
      if (way === HitWay.Storm) return t(lang, "end.cause.storm");
      if (way === HitWay.Fire) return t(lang, "end.cause.fire");
      return null;
    }
    const w = wayText(way, lang);
    return w === "" ? t(lang, "end.cause.hero", { who: who(run, type, lang) }) : t(lang, "end.cause.heroWay", { who: who(run, type, lang), way: w });
  }
  if (run.result === "castle") {
    if (c.castleType < 0) return null;
    const w = wayText(c.castleWay, lang);
    const name = who(run, c.castleType, lang);
    return w === "" ? t(lang, "end.cause.castle", { who: name }) : t(lang, "end.cause.castleWay", { who: name, way: w });
  }
  return null;
}
