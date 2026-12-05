import { describe, expect, it } from "vitest";
import { HeroHitSource, HitWay, Role, spawnBoss } from "../../sim";
import { damageCastle, damageHero } from "../../sim/combat";
import { enemyRun, place, typeOf } from "../../sim/testing/enemy-run";
import { deathCauseLine } from "./death-cause-lines";

describe("death cause line", () => {
  it("names a boss and its way", () => {
    const run = enemyRun();
    const type = typeOf(run, "iron-marshal");
    const boss = spawnBoss(run, type, Role.Hunter);
    damageHero(run, run.hero.hp + 1, boss, HeroHitSource.Hit, HitWay.Slam);
    run.result = "hero";
    const line = deathCauseLine(run, "en")!;
    expect(line).toContain("(boss)");
    expect(line).toContain("slam");
  });

  it("names a plain attack without a way, the storm without an enemy, and the castle's last blow", () => {
    const run = enemyRun();
    const ghoul = place(run, "ghoul", Role.Hunter, run.hero.x + 40, run.hero.y);
    damageHero(run, run.hero.hp + 1, ghoul);
    run.result = "hero";
    expect(deathCauseLine(run, "en")).toBe(`Slain by ${run.data.enemies[run.enemies.type[ghoul]!]!.name.en}`);

    const storm = enemyRun();
    damageHero(storm, storm.hero.hp + 1, -1, HeroHitSource.Storm);
    storm.result = "hero";
    expect(deathCauseLine(storm, "en")).toBe("Slain by the storm");

    damageCastle(run, 5, ghoul);
    run.result = "castle";
    expect(deathCauseLine(run, "en")).toContain("Last blow to the castle");
    run.result = "won";
    expect(deathCauseLine(run, "en")).toBeNull();
  });
});
