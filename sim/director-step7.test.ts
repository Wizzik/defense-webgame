import { describe, expect, it } from "vitest";
import type { GameData } from "../data/schema";
import { bossZoneCount } from "./boss-spells";
import { absorbShield, bossModifiersOn, rollBossModifier, updateBossModifiers } from "./boss-modifiers";
import { damageEnemy, damageHero } from "./combat";
import { TICKS_PER_SECOND } from "./constants";
import { DirectorMode } from "./director";
import { Affix, affixesOn, affixHeal, affixWalk } from "./elite-affixes";
import { Role } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import type { DifficultyId } from "../data/schema";
import { createRun, type Run } from "./run";
import { spawnAt } from "./spawner";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";

function quietRun(options: { difficulty?: DifficultyId; players?: number; tune?: (d: GameData) => void } = {}): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.crises!.pool = [];
  options.tune?.(data);
  const run = createRun(data, {
    seed: 4, durationSeconds: 100000, difficulty: options.difficulty,
    players: Array.from({ length: options.players ?? 1 }, () => ({})),
  });
  run.nextEvent = run.timeline.length;
  return run;
}

function eliteAt(run: Run, x: number, y: number): number {
  const faction = run.phaseFaction[run.phaseIndex]!;
  return spawnAt(run, run.eliteTypes[faction]!, Role.Sieger, x, y);
}

describe("elite affixes (crisis step 7)", () => {
  it("only in a peak with dominance over the line on Normal; always on Insane", () => {
    const run = quietRun();
    expect(affixesOn(run)).toBe(false);
    run.director.mode = DirectorMode.Peak;
    run.director.dominance = 0.5;
    expect(affixesOn(run)).toBe(false);
    run.director.dominance = 0.9;
    expect(affixesOn(run)).toBe(true);
    expect(affixesOn(quietRun({ difficulty: "insane" }))).toBe(true);
  });

  it("swift walks faster, armored takes less, vampiric heals, explosive lays a danger circle at death", () => {
    const run = quietRun();
    const rule = run.data.rules.director!.affixes!;
    const a = eliteAt(run, 2000, 0);
    run.enemies.affix[a] = Affix.Swift;
    expect(affixWalk(run, a)).toBe(rule.swift);

    const b = eliteAt(run, -2000, 0);
    const c = eliteAt(run, 0, -2000);
    run.enemies.affix[b] = Affix.Armored;
    const hpB = run.enemies.hp[b]!;
    const hpC = run.enemies.hp[c]!;
    damageEnemy(run, b, 100, 1);
    damageEnemy(run, c, 100, 1);
    expect((hpB - run.enemies.hp[b]!) / (hpC - run.enemies.hp[c]!)).toBeCloseTo(rule.armored, 5);

    run.enemies.affix[c] = Affix.Vampiric;
    const before = run.enemies.hp[c]!;
    affixHeal(run, c, 40);
    expect(run.enemies.hp[c]! - before).toBeCloseTo(40 * rule.vampiric, 5);

    run.enemies.affix[a] = Affix.Explosive;
    const zones = bossZoneCount(run);
    damageEnemy(run, a, 1e12, 1);
    expect(bossZoneCount(run)).toBe(zones + 1);
  });

  it("an elite of a pack spawned in a dominant peak has an affix", () => {
    const run = quietRun({ tune: (d) => { d.rules.run.firstPackSeconds = 1; d.rules.phases[0]!.elites = 2; } });
    run.director.mode = DirectorMode.Peak;
    run.director.until = 1e9;
    run.director.dominance = 1;
    run.elitePhase = -1;
    for (let t = 0; t < 2 * TICKS_PER_SECOND; t++) {
      run.director.dominance = 1;
      run.director.stress = 0;
      run.step(NO_INPUT);
    }
    let affixed = 0;
    for (let i = 0; i < run.enemies.capacity; i++) {
      if (run.enemies.alive[i] === 1 && run.isElite[run.enemies.type[i]!] === 1) {
        expect(run.enemies.affix[i]).toBeGreaterThan(0);
        affixed++;
      }
    }
    expect(affixed).toBeGreaterThan(0);
  });
});

describe("boss modifiers (crisis step 7)", () => {
  it("not with no gear on Normal; always on Hell", () => {
    const run = quietRun();
    run.step(NO_INPUT);
    expect(run.director.gearScore).toBe(0);
    expect(bossModifiersOn(run)).toBe(false);
    expect(bossModifiersOn(quietRun({ difficulty: "hell" }))).toBe(true);
  });

  it("a shield takes the hit first and does not regrow; a summoner calls foot", () => {
    const run = quietRun();
    const rule = run.data.rules.director!.bossModifiers!;
    const boss = eliteAt(run, 2000, 0);
    run.enemies.affix[boss] = Affix.Shielded;
    run.enemies.shield[boss] = 100;
    expect(absorbShield(run, boss, 60)).toBe(0);
    expect(absorbShield(run, boss, 60)).toBe(20);
    expect(run.enemies.shield[boss]).toBe(0);
    for (let t = 0; t < 60 * TICKS_PER_SECOND; t++) updateBossModifiers(run);
    expect(run.enemies.shield[boss]).toBe(0);

    const caller = eliteAt(run, -2000, 0);
    run.enemies.affix[caller] = Affix.Summoner;
    run.enemies.affixTicks[caller] = 2;
    const alive = run.enemies.aliveCount;
    updateBossModifiers(run);
    updateBossModifiers(run);
    expect(run.enemies.aliveCount - alive).toBe(rule.summoner.count);
  });

  it("a shielded boss starts without its shield and gains it when it kills a hero (Petr 2026-12-06)", () => {
    const run = quietRun();
    const rule = run.data.rules.director!.bossModifiers!;
    const boss = spawnAt(run, run.finalBossType, Role.Hunter, 2000, 0);
    let rolled = false;
    for (let k = 0; k < 50 && !rolled; k++) {
      rollBossModifier(run, boss);
      rolled = run.enemies.affix[boss] === Affix.Shielded;
    }
    expect(rolled).toBe(true);
    expect(run.enemies.shield[boss]).toBe(0);
    run.hero.hp = 10;
    damageHero(run, 1000, boss);
    expect(run.hero.hp).toBeLessThanOrEqual(0);
    expect(run.enemies.shield[boss]).toBeCloseTo(run.enemies.maxHp[boss]! * rule.shield.share, 5);
  });

  it("rollBossModifier gives one of the three", () => {
    const run = quietRun();
    const boss = eliteAt(run, 2000, 0);
    rollBossModifier(run, boss);
    expect([Affix.Enraged, Affix.Shielded, Affix.Summoner]).toContain(run.enemies.affix[boss]);
  });
});

describe("pincer (crisis step 7)", () => {
  it("in co-op a peak's single pack comes split from two opposite sides", () => {
    const run = quietRun({
      players: 2,
      tune: (d) => {
        d.rules.run.firstPackSeconds = 1;
        for (const phase of d.rules.phases) phase.packs = 1;
      },
    });
    run.director.mode = DirectorMode.Peak;
    run.director.until = 1e9;
    const spawns: { x: number; y: number }[] = [];
    for (let t = 0; t < 2 * TICKS_PER_SECOND && spawns.length < 2; t++) {
      run.step([NO_INPUT, NO_INPUT]);
      for (let k = 0; k < run.events.count; k++) {
        if (run.events.kind[k] === EventKind.PackSpawn) spawns.push({ x: run.events.x[k]!, y: run.events.y[k]! });
      }
    }
    expect(spawns.length).toBe(2);
    // opposite sides of the castle: the centres' dot product is negative
    expect(spawns[0]!.x * spawns[1]!.x + spawns[0]!.y * spawns[1]!.y).toBeLessThan(0);
  });
});
