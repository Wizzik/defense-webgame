# Crisis: the forest fire (backlog item 10)

Petr, 2026-12-05: "Pokračuj se vším najednou v dalším tasku". Ideas file
`docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` item 10 ("Lesní požár": the fire spreads towards the castle
and the wood stores; players start a water mechanism or beat out a firebreak; one player watches the enemies using the
chaos; ignored: lost resources). Branch `claude/crisis-next-events`. Numbers Claude's [tune].

## Rules (`rules.crises.fire`, pool weight 1 from 360 s)
1. A front of **5** fire patches (radius **110**, **180** apart across the way) starts deep in the woods and creeps
   straight to the castle's ring wall at **22**/s (about 40-65 s). Petr, 2026-12-05 (after the first build): "ohně by
   to chtělo dát opravdu někam k lesům na mapě víc dozadu nebo klidně mimo směr bran ... náhodně klidně v úhlopříčkách
   ... aby se tam hrdinové museli vydat": the start is a random trees island **2300-2900** from the castle whose
   direction keeps off every gate's axis (dot below **0.9**, about 25 degrees), else a random direction off the gates
   at 2600; drawn at the warning, which stands there. A pack of **6** of the phase's heavies comes with it (common
   siegers: "the enemies using the chaos").
2. Beating it out: a living hero inside a patch puts it out in **2 s** of standing there (the fill stays when he
   steps out). Inside a patch a hero burns: **4 %** of his max hp a second (fire, not dodged, the spirit shield stops
   it; cause of death "fire").
3. The well: a stone **2100** from the castle on the fire's way, **450** to a random side (outside, so a hero must go
   out). A hero standing within **120** fills it in **8 s** (once a fire): water puts out every patch at once.
4. A patch that reaches the wall (its distance along its way falls to the wall's radius + **60**) burns: **20 %** of
   the nearest gate's barricade's max hp and **40** gold of every player (never below 0: "the stores burn"), then it is gone.
5. The crisis ends when no patch burns: no patch reached the wall = done: **120** gold to every player and the
   crisis's item (as every crisis); else lost.
6. One crisis at a time, so the well uses the obelisk's stone arrays (stone 0) and its view; the patches are new
   arrays of 5 in `CrisisState`.

## Build
`sim/crisis-fire.ts` (+ test), `CrisisKind.Fire`, schema + yaml + generated rules, HUD warning/news/status,
`debug.crisis("fire")`, `window.__game.crisis.fire` (patches burning), a fire view (flat orange discs with a fill
ring), e2e like the golem's.
