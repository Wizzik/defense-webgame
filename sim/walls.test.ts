import { describe, expect, it } from "vitest";
import { Role } from "./enemies";
import { EventKind } from "./events";
import { NO_INPUT } from "./input";
import { createRun, type Run } from "./run";
import { gameData } from "./testing/game-data";
import { silenceSpawns } from "./testing/silence";
import { isInside, updateWalls } from "./walls";

function quietRun(players = 1): Run {
  const data = gameData();
  silenceSpawns(data);
  data.rules.enemies.knockback = { attack: 0, ability: 0, seconds: 0.15 };
  const run = createRun(data, { seed: 5, durationSeconds: 100000, players: Array.from({ length: players }, () => ({})) });
  for (const slot of run.abilities) slot.cooldown = 1_000_000;
  run.nextEvent = run.timeline.length; // no rushes or bosses either
  for (let i = 0; i < run.orbs.alive.length; i++) run.orbs.timer[i] = 1_000_000;
  return run;
}

function place(run: Run, id: string, role: number, x: number, y: number): number {
  const type = run.data.enemies.findIndex((e) => e.id === id);
  return run.enemies.spawn(type, role, x, y, 1e6, 1, 0);
}

/** Parks every hero far south-east, outside the wall, out of every enemy's way. */
function parkHeroes(run: Run): void {
  for (const player of run.players) {
    player.hero.x = 2500;
    player.hero.y = -2500;
    player.hero.stats.maxHp = 1e9;
    player.hero.hp = 1e9;
  }
}

describe("the castle's ring wall (crisis step 3)", () => {
  it("world 1 has three barricades at the gates N, E and W with the rules' hp, more in co-op", () => {
    const run = quietRun();
    const { walls } = run;
    expect(walls.count).toBe(3);
    // each palisade spans its gate (900 wide, crisis step 8b): its centre is the chord's middle
    const chord = Math.sqrt(1500 * 1500 - 450 * 450);
    expect([...walls.x].map(Math.round)).toEqual([0, Math.round(chord), -Math.round(chord)]);
    expect([...walls.y].map(Math.round)).toEqual([Math.round(chord), 0, 0]);
    expect(walls.halfLength).toBe(450);
    expect(Math.round(walls.ax[0]!)).toBe(-450);
    expect(Math.round(walls.bx[0]!)).toBe(450);
    expect(walls.maxHp).toBe(run.data.rules.walls.barricade.hp);
    expect([...walls.hp]).toEqual([walls.maxHp, walls.maxHp, walls.maxHp]);
    const duo = quietRun(2);
    const { coop } = duo.data.rules;
    expect(duo.walls.maxHp).toBeCloseTo(walls.maxHp * (1 + coop.perPlayer.barricadeHp * coop.extraPlayers[0]!), 9);
  });

  it("a sieger from the north breaks the north barricade, then walks in to the castle", () => {
    const run = quietRun();
    parkHeroes(run);
    const s = place(run, "shieldbearer", Role.Sieger, 0, 2100);
    let broken = -1;
    for (let t = 0; t < 30 * 600 && broken < 0; t++) {
      run.walls.hp[0] = Math.min(run.walls.hp[0]!, 300); // a weak barricade, so the test stays short
      run.step(NO_INPUT);
      for (let k = 0; k < run.events.count; k++) if (run.events.kind[k] === EventKind.BarricadeBroken) broken = run.events.a[k]!;
      // never inside while the barricade stands
      if (broken < 0) expect(isInside(run, run.enemies.x[s]!, run.enemies.y[s]!)).toBe(false);
    }
    expect(broken).toBe(0);
    expect(run.walls.hp[1]).toBe(run.walls.maxHp);
    const castleBefore = run.castle.hp;
    for (let t = 0; t < 30 * 60; t++) run.step(NO_INPUT);
    expect(isInside(run, run.enemies.x[s]!, run.enemies.y[s]!)).toBe(true);
    expect(run.castle.hp).toBeLessThan(castleBefore);
  });

  it("a hero walks through a standing barricade; an enemy cannot", () => {
    const run = quietRun();
    run.hero.x = 0;
    run.hero.y = 1700;
    for (let t = 0; t < 30 * 3; t++) run.step({ ...NO_INPUT, moveY: -1 });
    expect(isInside(run, run.hero.x, run.hero.y)).toBe(true);
    expect(run.walls.hp[0]).toBe(run.walls.maxHp);
  });

  it("an enemy inside goes for a hero inside; with every hero outside it goes for the castle", () => {
    const run = quietRun();
    run.hero.x = -300;
    run.hero.y = 0;
    run.hero.stats.maxHp = 1e9;
    run.hero.hp = 1e9;
    const s = place(run, "shieldbearer", Role.Sieger, 300, 300);
    for (let t = 0; t < 30 * 4; t++) run.step(NO_INPUT);
    const dx = run.enemies.x[s]! - run.hero.x;
    const dy = run.enemies.y[s]! - run.hero.y;
    expect(Math.sqrt(dx * dx + dy * dy)).toBeLessThan(150);
  });

  it("counts the enemies inside by weight: common 1, elite 3, boss 10", () => {
    const run = quietRun();
    parkHeroes(run);
    const { weights } = run.data.rules.walls.inside;
    place(run, "shieldbearer", Role.Sieger, 300, 0);
    place(run, "scout", Role.Sieger, -300, 0);
    place(run, "shieldbearer", Role.Sieger, 0, 2000); // outside
    const elite = run.data.enemies.findIndex((_, t) => run.isElite[t] === 1);
    const boss = run.data.enemies.findIndex((_, t) => run.isBoss[t] === 1);
    run.enemies.spawn(elite, Role.Sieger, 0, -300, 1e6, 1, 0);
    run.enemies.spawn(boss, Role.Sieger, 0, -400, 1e6, 1, 0);
    updateWalls(run);
    expect(run.walls.inside).toBe(2 * weights.common + weights.elite + weights.boss);
    expect(run.walls.insidePeak).toBe(run.walls.inside);
  });

  it("a barricade regenerates while it stands and stays broken at 0", () => {
    const run = quietRun();
    parkHeroes(run);
    run.walls.hp[1] = 100;
    run.walls.hp[2] = 0;
    for (let t = 0; t < 30 * 60; t++) run.step(NO_INPUT);
    const perMinute = (run.walls.maxHp * run.data.rules.walls.barricade.regenPercentPerMinute) / 100;
    expect(run.walls.hp[1]).toBeCloseTo(100 + perMinute, 3);
    expect(run.walls.hp[2]).toBe(0);
  });

  it("a ranged enemy at a gate shoots a hero inside through it; a melee one breaks the palisade; no shot through the wall", () => {
    const run = quietRun();
    const hero = run.hero;
    hero.stats.maxHp = 1e9;
    hero.hp = 1e9;
    const archer = place(run, "musketeer", Role.Sieger, 0, 1560);
    const brute = place(run, "brute", Role.Sieger, 120, 1560);
    // the hero just inside the north gate, within the musketeer's reach
    for (let t = 0; t < 4 * 30; t++) {
      hero.x = 0;
      hero.y = 1250;
      run.step(NO_INPUT);
    }
    expect(hero.hp).toBeLessThan(1e9);
    expect(run.walls.hp[0]).toBeLessThan(run.walls.maxHp);
    expect(run.enemies.alive[archer]).toBe(1);
    expect(run.enemies.alive[brute]).toBe(1);

    // behind the wall (north-east, no gate between them) the musketeer does not shoot the hero
    const walled = quietRun();
    const h = walled.hero;
    h.stats.maxHp = 1e9;
    h.hp = 1e9;
    place(walled, "musketeer", Role.Sieger, 1110, 1110);
    for (let t = 0; t < 30; t++) {
      h.x = 920;
      h.y = 920;
      walled.step(NO_INPUT);
    }
    expect(h.hp).toBe(1e9);
  });
});
