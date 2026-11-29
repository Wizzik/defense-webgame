# Spell graphics (approved by Petr 2026-11-29)

## Context
Today every spell is drawn by its *kind*, not by itself (`client/render/ability-fx.ts`, `client/render/fx/*`): every
nova the same yellow ring, every `area` the same green disc, every blast (all `ticking_area` spells, most ultimates)
the same orange sphere (`fx/blasts.ts`), every projectile the same green ball (`fx/projectile-view.ts`); `line`
spells get grey spikes (`client/render/effects.ts`). 77 abilities of 20 heroes are not told apart by element.

Petr chose: shapes plus real effect assets; a pilot of 4 heroes first, he plays and approves the style, then the rest
in batches of 4; a Settings switch "Spell effects: Full / Reduced". Render only: `sim/` untouched, the determinism
digest stays the same.

Assets: only the four Binbun3D packs `vfx/{ExplosionFXFree,ElectricFXFree,DarkMagicFXFree,BattleFXFree}` of the
private repository `Wizzik/wizziks-assets` (CC0). They are small unshaded Godot shaders over spheres, quads and
particles, driven by a procedural noise texture (FastNoiseLite, no image files), `effect_decay` 0..1 over time and
colours as uniforms: we port the shader ideas to three TSL and recolour them per element. No file of that repository
is copied into the game repository; `maps/` is never touched. The Spell & Steel WAVs (Rasterloom) are out of scope:
their licence forbids redistributing the audio files.

## Stage 1: VFX engine (one PR)
1. `client/render/vfx/noise.ts`: tileable seeded fbm noise `DataTexture` (256 x 256, made once) instead of Godot's
   NoiseTexture2D.
2. The shaders as TSL node materials (`MeshBasicNodeMaterial`, additive or alpha), one file per material in
   `client/render/vfx/materials/`: burst sphere with noise displacement, smoke puff, shock ring, ground impact,
   ground scorch disc, lightning strip, swing arc, dark vortex disc, shield surface, spark. Per-instance attributes:
   primary + secondary colour, decay (life 0..1), seed.
3. Pooled instanced layers on the pattern of `fx/pool.ts` and `fx/blasts.ts`: no allocation per frame, fixed
   capacities, no upload while nothing shows. Recipes: `burst`, `groundBlast`, `meteor` (falls, then groundBlast),
   `strike` (lightning from the sky, replaces `fx/pillars.ts` for smite), `zap` (chain / ranged attack bolt, replaces
   `fx/bolts.ts` for spells and attacks), `orb` (projectile with trail, replaces the projectile spheres),
   `slash` / `swing` (melee attack, cone, line), `vortex` (ticking-area footprint while it runs), `shieldDome`
   (shield, the bubbles of `fx/bubbles.ts`), `castFlash`.
4. `client/render/spell-looks.ts`: ability id -> look `{ element, cast?, impact?, tick?, travel?, sustain? }`;
   element palettes in `client/render/elements.ts`, shared with `client/ui/ability-icons.ts`, so icon and effect
   match. A fallback look per kind (in the ability's icon element) keeps every ability drawn. Test
   `spell-looks.test.ts`: every id in `data/generated/abilities.json` resolves to a look with existing recipes.
5. `AbilityFx` (cast, hit, blast, blink) and `effects.ts` (line) look up the ability id
   (`eventOwner(run, event).abilities[slot].def.id`) and call the recipe; attack bolts and melee swings follow the
   hero's element. Events already carry slot and position: no sim change.
6. Settings: `spellFx` Full / Reduced in `client/settings/store.ts` and `client/ui/settings-panel.ts` (English text).
   Reduced: other players' effects at 60 % brightness and half the particles; own effects lighter too.
7. `window.__game.render.vfx` (live instances per layer) for e2e; `assets/LICENSES.md` row (shaders ported from
   Binbun3D Stylized Explosion / Electric / Dark Magic / Battle FX Free, CC0); `docs/DECISIONS.md` section.

## Stage 2: pilot heroes (same branch, then Petr plays)
Bespoke looks for all abilities incl. ultimate of Stonehorn (earth), Gravecaller (bone / soul), Ashsinger (fire),
Frostweaver (frost). New `npm run shots` shots `spells-<hero>` (each pilot hero mid-cast at phase 10).
Later stages (after Petr approves): the other 16 heroes in batches of 4.

## Verification
- `npm run check`; `npm run sim:digest` unchanged.
- e2e on webgl2-fallback and webgpu-swiftshader: a run casts each pilot hero's spells (`debug.setAbilityLevel`,
  `phase=10`), `window.__game.render.vfx` shows live effects, no console errors; the settings switch persists.
- Performance: `?debug=1&fps=1&mate=stonehorn,gravecaller,ashsinger&hero=frostweaver&phase=15`, Full and Reduced,
  frame time not more than a few ms worse than `main` in Chromium.
- Shots before / after reviewed.
