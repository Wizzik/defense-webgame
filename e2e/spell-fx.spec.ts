import type { GameSnapshot } from "../client/game/debug";
import { expect, startRun, test } from "./fixtures";

declare global {
  interface Window {
    __game?: GameSnapshot;
  }
}

/** The pilot heroes of the spell graphics (plan 2026-11-29) and a VFX layer each of their spells must light. */
const PILOTS: [string, string[]][] = [
  ["stonehorn", ["shards", "impacts"]],
  ["gravecaller", ["bursts", "vortex"]],
  ["ashsinger", ["bursts", "scorch"]],
  ["frostweaver", ["shards", "strips"]],
];

for (const [hero, layers] of PILOTS) {
  test(`spell effects: ${hero} casts and the VFX layers show it`, async ({ page }, info) => {
    test.setTimeout(120_000);
    // Gravecaller with every spell at its top level makes SwiftShader's WebGPU drop the device within seconds, on
    // main as well (before the spell graphics): a known crash of the software adapter, not of the effects
    test.skip(hero === "gravecaller" && info.project.name === "webgpu-swiftshader", "SwiftShader WebGPU device loss");
    // phase 1 with every spell at its top level: a light scene, as the phase 10 crowd makes SwiftShader's WebGPU drop
    // the device now and then (on main too)
    await page.goto(`/?seed=3&debug=1&hero=${hero}`);
    await startRun(page);
    await page.waitForFunction(() => window.__game?.screen === "playing", undefined, { timeout: 90_000, polling: 250 });
    await page.evaluate(() => {
      const g = window.__game!;
      for (let slot = 0; slot < 4; slot++) g.debug!.setAbilityLevel(slot, 9);
    });
    const seen = new Set<string>();
    for (let i = 0; i < 120 && layers.some((l) => !seen.has(l)); i++) {
      const vfx = await page.evaluate((step) => {
        const g = window.__game!;
        if (g.screen !== "playing") return null;
        if (step % 10 === 0) g.debug!.spawnEach();
        return { ...g.render.vfx };
      }, i);
      if (vfx === null) await page.keyboard.press("1");
      else for (const [layer, n] of Object.entries(vfx)) if (n > 0) seen.add(layer);
      await page.waitForTimeout(200);
    }
    expect([...seen]).toEqual(expect.arrayContaining(layers));
  });
}
