# Crisis: the golem (backlog item 12)

Petr, 2026-12-05: "Mergni a pokračuj na vývoji dalších eventů". Ideas file
`docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` item 12 ("Probuzení prastarého golema": one player leads it
off, another lights old runes, a third breaks its weak points; ignored, it reaches the walls). Branch
`claude/crisis-golem`. Numbers Claude's [tune].

## Rules (`rules.crises.golem`, pool weight 1 from 420 s)
1. The phase faction's elite, hp x**10**, walks x**0.45**, wakes on the spawn ring on a gate's axis and goes for that
   gate's barricade (hits x**4**), then the castle, ignoring heroes (like a saboteur, it does not blow up). Not knocked
   back. Drawn x2.2 larger (its collision stays).
2. Stone skin: takes x**0.2** damage. Two runes **1300** from the castle, **600** to either side of its gate's axis;
   a living hero within **150** fills one in **3 s**. Both lit: the golem is cracked for **12 s** and takes x**1.5**;
   then the runes go dark and can be lit again (the "weak points" are this crack).
3. Killed: **250** gold to every player and the crisis's item (as every crisis). It never leaves: ignored, it breaks
   its gate and walks on the castle.
4. Only one crisis runs at a time, so the runes use the obelisk's stone arrays and view.

## Done
`sim/crisis-golem.ts` (+ test), `CrisisKind.Golem`, `CrisisRole.Golem`, HUD news and status, `debug.crisis("golem")`,
`window.__game.crisis.golemGate` / `golemCracked`, e2e.

## Petr checks
`https://wizzik.github.io/defense-webgame/?debug=1&phase=8`, console `window.__game.debug.crisis("golem")`: the news, a
big golem walking on a gate, two rune stones inside its path; stand on both: "cracks", the HUD says CRACKED; kill it.
