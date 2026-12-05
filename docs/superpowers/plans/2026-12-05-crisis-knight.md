# Crisis: the lost knight (backlog item 25)

Petr, 2026-12-05: "Pokračuj se vším najednou v dalším tasku". Ideas file
`docs/superpowers/specs/2026-12-03-crisis-ideas-events.md` item 25 ("Ztracený rytíř": a strong NPC trapped in the
forest; he can be rescued and must be escorted to the castle; rescued, he helps defend it; if he dies, his unique
ability is lost). Branch `claude/crisis-next-events`. Numbers Claude's [tune].

## Rules (`rules.crises.knight`, pool weight 1 from 420 s)
1. The knight stands in chains **2500** from the castle on a gate's axis, held by **6** captors (the phase's heavies;
   they stand by him and fight heroes who come).
2. A living hero within **200** frees him. If nobody comes in **90 s**, the captors kill him: lost.
3. Freed, he walks to his gate at **70**/s, but only while a living hero is within **400** (escort, like the
   caravan); the captors (and only they) hunt him. He has **3000** hp x the enemies' damage scale of the moment
   (sim/difficulty.ts), so he lasts about the same at any time; nothing while a player's spirit shield runs.
   He strikes back: every **1.2 s** the nearest enemy within **180** loses **12 %** of its max hp (a boss **1 %**).
4. At his gate (within **200**): saved, **120** gold to every player and the crisis's item. He stays as the gate's
   guard for the rest of the run: he stands just inside the gate and strikes every **1.5 s** the nearest enemy within
   **280** for **10 %** of its max hp (a boss **1 %**). He cannot be hurt any more. His kills pay as any kill (like a storm's).
5. He falls (0 hp): lost, no guard. Once a guard stands, no knight crisis comes again in that run.

## Build
`sim/crisis-knight.ts` (+ test), `CrisisKind.Captive` (a bare "Knight" is a map name: repo guard), `CrisisRole.Captor` (captors stand while he is chained and hunt
him once freed, a hero pulls them as usual), schema + yaml + generated rules, HUD warning/news/status,
`debug.crisis("knight")`, `window.__game.crisis.knight` (state), a knight view (a figure with a shield ring, a
chain ring while held, a green ring as guard), e2e like the golem's.

## Looks (Petr 2026-12-05: "golemovi udělej nový visual, rytíři taky, aby to šlo odlišit")
- The knight: the kit's knight model, gilded, larger than a foot soldier (95), a banner on his back
  (`client/render/fire-knight-view.ts`); he walks, and swings at each strike.
- The golem: a walking pile of the kit's rocks (legs, chest, head, arms; orange eyes and rune core, cyan while cracked;
  the arms slam when it hits), no longer the faction's elite drawn large (`client/render/golem-view.ts`).
