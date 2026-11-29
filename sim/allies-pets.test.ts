import { describe, expect, it } from "vitest";
import { AllyKind } from "./allies";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { PET_LEASH, PET_OFFSETS, SUMMON_CHASE_RANGE } from "./abilities/summon";
import { abilityRun, addEnemy, eventsOf, quietData } from "./testing/ability-run";

// Petr 2026-11-29: summoned beasts walk with the hero and run at the enemies near him; copies run at them too.
const PACK = 0; // Stormseer slot 0: spirit-pack
const ULT = 3; // Night Glaive ultimate: shadow-sisters

function petsOf(run: ReturnType<typeof abilityRun>): number[] {
  const out: number[] = [];
  for (let i = 0; i < run.allies.capacity; i++) if (run.allies.alive[i] !== 0) out.push(i);
  return out;
}

function packRun() {
  const data = quietData();
  const slot = data.heroes.find((h) => h.id === "stormseer")!.signatureAbilities.indexOf("spirit-pack");
  expect(slot).toBe(PACK);
  return abilityRun("stormseer", { [PACK]: 1 }, data);
}

describe("spirit wolves (pets)", () => {
  it("appear beside the hero, not at the crowd, and run to an enemy and bite it", () => {
    const run = packRun();
    const enemy = addEnemy(run, 400, 0);
    run.step(NO_INPUT);
    const ids = petsOf(run);
    expect(ids.length).toBeGreaterThan(0);
    for (const i of ids) {
      expect(run.allies.kind[i]).toBe(AllyKind.Pet);
      expect(Math.abs(run.allies.x[i] - run.hero.x)).toBeLessThan(200);
    }
    let bites = 0;
    for (let s = 0; s < 90; s++) {
      run.step(NO_INPUT);
      bites += eventsOf(run, EventKind.Hit).filter((k) => run.events.u[k] === 2 && run.events.a[k] === enemy).length;
    }
    expect(bites).toBeGreaterThan(0);
    for (const i of ids) expect(Math.abs(run.allies.x[i] - run.enemies.x[enemy])).toBeLessThan(120);
  });

  it("follow the hero with nobody near", () => {
    const run = packRun();
    const enemy = addEnemy(run, 300, 0);
    run.step(NO_INPUT);
    run.enemies.kill(enemy);
    for (let s = 0; s < 150; s++) run.step({ moveX: -1, moveY: 0, card: -1, actions: 0 });
    for (const i of petsOf(run)) {
      const [ox, oy] = PET_OFFSETS[run.allies.formation[i] % PET_OFFSETS.length]!;
      expect(Math.abs(run.allies.x[i] - (run.hero.x + ox))).toBeLessThan(40);
      expect(Math.abs(run.allies.y[i] - (run.hero.y + oy))).toBeLessThan(40);
    }
  });

  it("leave an enemy far from the hero", () => {
    expect(SUMMON_CHASE_RANGE).toBeLessThan(PET_LEASH);
    const run = packRun();
    addEnemy(run, 300, 0);
    run.step(NO_INPUT);
    const far = addEnemy(run, 2000, 0);
    void far;
    run.enemies.kill(0);
    for (let s = 0; s < 120; s++) run.step(NO_INPUT);
    for (const i of petsOf(run)) expect(Math.abs(run.allies.x[i] - run.hero.x)).toBeLessThan(250);
  });
});

describe("shadow copies chase", () => {
  it("a melee hero's copies run to an enemy near the hero and hit it", () => {
    const run = abilityRun("nightglaive", { [ULT]: 1 }, quietData());
    const enemy = addEnemy(run, 0, 450);
    run.ultimateRequested = true;
    run.step(NO_INPUT);
    let hits = 0;
    for (let s = 0; s < 90; s++) {
      run.step(NO_INPUT);
      hits += eventsOf(run, EventKind.Hit).filter((k) => run.events.u[k] === 2 && run.events.a[k] === enemy).length;
    }
    expect(hits).toBeGreaterThan(0);
  });
});
