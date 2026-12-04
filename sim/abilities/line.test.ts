import { describe, expect, it } from "vitest";
import { Role } from "../enemies";
import { EventKind } from "../events";
import { heroStats } from "../hero";
import { NO_INPUT } from "../input";
import { createRun } from "../run";
import { gameData } from "../testing/game-data";
import { silenceSpawns } from "../testing/silence";
import { abilityRun, addEnemy, eventsOf, quietData } from "../testing/ability-run";

function newRun(intelligence = 24) {
  const data = gameData();
  data.rules.arena = {
    width: 6000, height: 5000, castle: { x: 0, y: -2400 }, heroStart: { x: 0, y: 0 },
    spawn: { radius: 2000, spread: 150 },
  };
  data.rules.hero = {
    collision: 32, baseRegen: 0.25, regenPerStr: 0.05, spellPowerPerInt: 0.01, cooldownSpeedPerInt: 0.01,
    dash: { distance: 350, seconds: 0.15, cooldownSeconds: 4, charges: { fromLevel: 20, count: 3 } },
      blink: { fromLevel: 40, cooldownSeconds: 10, aheadDistance: 900, radius: 300, damage: 300, stunSeconds: 0.5 },
  };
  silenceSpawns(data);
  data.constants.defenseArmor = 0.02;
  const ab = data.abilities.find((a) => a.id === "rock-rupture");
  if (!ab || ab.kind !== "line") throw new Error("test setup");
  ab.cooldown = [12, 12, 12, 12, 12];
  ab.params.damage = [500, 1000, 2000, 3500, 5000];
  ab.params.length = [1500, 1500, 1500, 1500, 1500];
  ab.params.width = [350, 400, 450, 500, 550];
  ab.params.stunSeconds = [2, 2, 2, 2, 2];
  ab.params.waveSpeed = [1000, 1000, 1000, 1000, 1000];
  data.enemies[0].collision = 31;
  const run = createRun(data, { seed: 3, durationSeconds: 100000 });
  run.hero.int = intelligence;
  heroStats(run.data, run.hero, run.hero.stats);
  run.hero.hp = run.hero.stats.maxHp;
  return run;
}

type TestRun = ReturnType<typeof newRun>;

function add(run: TestRun, dx: number, dy: number, hp = 100000): number {
  const i = run.enemies.spawn(0, Role.Hunter, run.hero.x + dx, run.hero.y + dy, hp, 1, 0);
  run.enemies.stunTicks[i] = 100000;
  return i;
}

function ofKind(run: TestRun, kind: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < run.events.count; k++) if (run.events.kind[k] === kind) out.push(k);
  return out;
}

describe("line ability", () => {
  it("casts when an enemy is within length", () => {
    const run = newRun();
    add(run, 0, 1000);
    run.step(NO_INPUT);
    const c = ofKind(run, EventKind.Cast);
    expect(c.length).toBe(1);
    const k = c[0];
    expect(run.events.a[k]).toBe(0);
    expect(run.events.value[k]).toBe(1500);
    expect(run.events.x[k]).toBe(0);
    expect(run.events.y[k]).toBe(0);
    expect(run.events.u[k]).toBeCloseTo(0, 9);
    expect(run.events.v[k]).toBeCloseTo(1, 9);
    expect(run.abilities[0].cooldown).toBe(290);
  });

  it("waits when no enemy is in range", () => {
    const run = newRun();
    add(run, 0, 1600);
    run.step(NO_INPUT);
    expect(ofKind(run, EventKind.Cast).length).toBe(0);
    expect(run.abilities[0].cooldown).toBe(0);
    expect(run.abilities[0].active).toBe(false);
  });

  it("aims at the nearest enemy when every direction holds one, also while moving", () => {
    const run = newRun();
    add(run, 0, 900);
    add(run, 400, 0);
    run.step({ ...NO_INPUT, moveY: 1 });
    const c = ofKind(run, EventKind.Cast);
    // the hero stepped up before the cast: the wave still goes to the enemy on the right, not up where it walks
    expect(run.events.u[c[0]]).toBeGreaterThan(0.99);
    expect(run.events.v[c[0]]).toBeLessThan(0);
  });

  it("aims at five enemies side by side, not at one alone nearer (Petr, batch 2)", () => {
    const run = newRun();
    add(run, 300, 0);
    for (let k = 0; k < 5; k++) add(run, -40 + k * 20, 800 + k * 30);
    run.step(NO_INPUT);
    const c = ofKind(run, EventKind.Cast);
    expect(c.length).toBe(1);
    expect(run.events.v[c[0]]).toBeGreaterThan(0.99);
  });

  it("hits each enemy on the line once and stuns it", () => {
    const run = newRun();
    const ids = [300, 600, 900].map((d) => add(run, 0, d, 5000));
    const hitCount = new Map<number, number>();
    for (let n = 0; n < 40; n++) {
      run.step(NO_INPUT);
      for (const k of ofKind(run, EventKind.Hit)) {
        const s = run.events.a[k];
        hitCount.set(s, (hitCount.get(s) ?? 0) + 1);
      }
    }
    for (const id of ids) {
      expect(hitCount.get(id)).toBe(1);
      expect(run.enemies.stunTicks[id]).toBeGreaterThan(0);
    }
  });

  it("stuns for the configured time", () => {
    const run = newRun();
    const e = run.enemies.spawn(0, Role.Hunter, 0, 300, 5000, 1, 0);
    run.step(NO_INPUT);
    // the wave needs a few steps to reach 300; run until the hit
    for (let n = 0; n < 30 && run.enemies.hp[e] === 5000; n++) run.step(NO_INPUT);
    expect(run.enemies.hp[e]).toBeLessThan(5000);
    expect(run.enemies.stunTicks[e]).toBeGreaterThanOrEqual(59);
    expect(run.enemies.stunTicks[e]).toBeLessThanOrEqual(60);
  });

  it("damage scales with spell power", () => {
    const run = newRun();
    add(run, 0, 300, 5000);
    let dmg = 0;
    for (let n = 0; n < 10 && dmg === 0; n++) {
      run.step(NO_INPUT);
      for (const k of ofKind(run, EventKind.Hit)) {
        dmg = run.events.value[k];
        expect(run.events.u[k]).toBe(1);
      }
    }
    expect(dmg).toBeCloseTo(620 * (run.hero.def.power ?? 1), 9);
  });

  it("front travels at waveSpeed", () => {
    const run = newRun();
    add(run, 0, 990, 5000);
    let castTick = -1;
    let hitTick = -1;
    for (let n = 0; n < 60 && hitTick < 0; n++) {
      run.step(NO_INPUT);
      if (castTick < 0 && ofKind(run, EventKind.Cast).length > 0) castTick = run.tick;
      if (ofKind(run, EventKind.Hit).length > 0) hitTick = run.tick;
    }
    expect(castTick).toBeGreaterThan(0);
    // front reaches 990 - 31 = 959 after about 29 steps
    expect(Math.abs(hitTick - castTick - 29)).toBeLessThanOrEqual(1);
  });

  it("ignores enemies outside the width", () => {
    const run = newRun();
    add(run, 0, 600);
    const far = add(run, 300, 600); // lateral 300 > 175 + 31
    const hp = run.enemies.hp[far];
    for (let n = 0; n < 40; n++) run.step(NO_INPUT);
    expect(run.enemies.hp[far]).toBe(hp);
  });

  it("hits carry the slot as ref", () => {
    const run = newRun();
    add(run, 0, 600);
    let hits: number[] = [];
    for (let n = 0; n < 40 && hits.length === 0; n++) {
      run.step(NO_INPUT);
      hits = ofKind(run, EventKind.Hit);
    }
    expect(hits.length).toBeGreaterThan(0);
    expect(run.events.u[hits[0]]).toBe(1);
    expect(run.events.v[hits[0]]).toBe(0);
  });

  it("an unsupported ability kind throws when stepped", () => {
    const data = gameData();
    const run = createRun(data, { seed: 1 });
    // Every kind of the schema has an updater now; a made-up kind has none.
    run.abilities[0].def = { ...run.abilities[0].def, kind: "warp" } as never;
    expect(() => run.step(NO_INPUT)).toThrow("sim: ability kind warp is not implemented");
  });
});

describe("Shuriken Lane (batch 4 task 1.3)", () => {
  it("three blades 12 degrees apart: an enemy in the lane is hit once per blade that crosses it", () => {
    const data = quietData();
    const hero = data.heroes.find((h) => h.id === "mirrorblade")!;
    const slot = hero.signatureAbilities.indexOf("shuriken-lane");
    expect(slot).toBe(2);
    const ab = data.abilities.find((a) => a.id === "shuriken-lane");
    if (!ab || ab.kind !== "line") throw new Error("test setup");
    expect(ab.params.blades?.[0]).toBe(3);
    const run = abilityRun("mirrorblade", { [slot]: 1 }, data);
    const half = ab.params.width[0]! / 2 + run.data.enemies[0].collision;
    // 300 ahead: every blade is within its half width there; 1000 ahead only the middle one
    expect(300 * 0.2079).toBeLessThan(half);
    expect(1000 * 0.2079).toBeGreaterThan(half);
    const near = addEnemy(run, 300, 0);
    const far = addEnemy(run, 1000, 0);
    const side = addEnemy(run, 1076, 229); // on the 12 degree blade, 1100 out
    const hits = new Map<number, number>([[near, 0], [far, 0], [side, 0]]);
    let casts = 0;
    for (let s = 0; s < 45; s++) {
      run.step(NO_INPUT);
      for (const k of eventsOf(run, EventKind.Hit)) {
        const target = run.events.a[k]!;
        if (run.events.u[k] === 1 && hits.has(target)) hits.set(target, hits.get(target)! + 1);
      }
      casts += eventsOf(run, EventKind.Cast).length;
    }
    expect(casts).toBe(3); // one Cast event per blade, one cooldown
    expect(hits.get(near)).toBe(3);
    expect(hits.get(far)).toBe(1);
    expect(hits.get(side)).toBe(1);
  });
});
