import { describe, expect, it } from "vitest";
import { updateBossSpells } from "./boss-spells";
import { damageCastle, damageHero, HeroHitSource } from "./combat";
import { HitWay } from "./death-cause";
import { Role } from "./enemies";
import { spawnBoss } from "./timeline";
import { enemyRun, place, typeOf } from "./testing/enemy-run";

describe("cause of death (crisis step 9)", () => {
  it("remembers the last hit and what felled the hero", () => {
    const run = enemyRun();
    const ghoul = typeOf(run, "ghoul");
    const slot = place(run, "ghoul", Role.Hunter, run.hero.x + 50, run.hero.y);
    damageHero(run, 1, slot);
    expect(run.causes.lastType[0]).toBe(ghoul);
    expect(run.causes.lastWay[0]).toBe(HitWay.Attack);
    expect(run.causes.deathWay[0]).toBe(-1);

    const boss = spawnBoss(run, typeOf(run, "iron-marshal"), Role.Hunter);
    damageHero(run, run.hero.hp + 10, boss, HeroHitSource.Hit, HitWay.Slam);
    expect(run.causes.deathType[0]).toBe(typeOf(run, "iron-marshal"));
    expect(run.causes.deathWay[0]).toBe(HitWay.Slam);
    expect(run.causes.deathTick[0]).toBe(run.tick);
    // a hit on a fallen hero does not rename his killer
    damageHero(run, 5, slot);
    expect(run.causes.deathType[0]).toBe(typeOf(run, "iron-marshal"));
  });

  it("names the storm without an enemy", () => {
    const run = enemyRun();
    damageHero(run, run.hero.hp + 1, -1, HeroHitSource.Storm);
    expect(run.causes.deathType[0]).toBe(-1);
    expect(run.causes.deathWay[0]).toBe(HitWay.Storm);
  });

  it("a boss's circle names the boss even when it died before the circle landed", () => {
    const run = enemyRun();
    const type = typeOf(run, "iron-marshal");
    const boss = spawnBoss(run, type, Role.Hunter);
    const e = run.enemies;
    e.x[boss] = run.hero.x + 300;
    e.y[boss] = run.hero.y;
    e.spellTicks[boss] = 0;
    e.spellNext[boss] = 2; // nova on the hero
    updateBossSpells(run);
    e.spellTicks[boss] = 1_000_000;
    e.kill(boss);
    run.hero.hp = 1;
    for (let i = 0; i < 100 && run.hero.hp > 0; i++) updateBossSpells(run);
    expect(run.hero.hp).toBeLessThanOrEqual(0);
    expect(run.causes.deathType[0]).toBe(type);
    expect(run.causes.deathWay[0]).toBe(HitWay.Spell);
  });

  it("remembers the last blow to the castle", () => {
    const run = enemyRun();
    const slot = place(run, "ghoul", Role.Sieger, 0, 200);
    damageCastle(run, 10, slot);
    expect(run.causes.castleType).toBe(typeOf(run, "ghoul"));
    expect(run.causes.castleWay).toBe(HitWay.Attack);
  });
});
