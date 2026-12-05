# Party damage meter and kills per player

Petr, 2026-12-05: "chci aby dps meter měl menu na zobrazení informací kdo z party dal čím kolik dmg a porovnání mezi
sebou, nastuduj si details z world of warcraft a udělej to podle toho. Pak taky počet killů co máme, tak aby měl každý
svůj počet". Branch `claude/crisis-next-events`. Readout only: nothing in the game reads it (no digest change).

## After Details! (WoW)
Details! shows one bar per group member (class colour, value, share, per second), switches between displays (damage
done, DPS, ...) from the window's title bar, opens a player's breakdown (spell by spell: damage, share, hits, average,
biggest hit) on a click on his bar, and compares players side by side (its Compare plugin).

## Rules
1. The meter window (N, as before) has tabs in its title: **Party** (damage), **Kills**, **Compare**. Clickable.
2. **Party:** one bar per player (the companion too), in the hero's colour, the biggest first: "1. Stonehorn (you)",
   damage (share of the party) and DPS. A click on a bar opens that player's **breakdown**: his sources as now
   (damage, share, DPS; hover: hits, average, top hit, kills), with a back arrow to the party.
3. **Kills:** one bar per player with his kills (the blow that felled the enemy, as the meter counts it now), and a line
   for the kills of nobody's hits (towers, the knight, storms, fire).
4. **Compare:** a table, a column per player: damage, DPS, share, kills, hits, biggest hit, best source.
5. **Kills in the HUD:** "Kills: {mine} · team {all}" (each player sees his own count first); the end screen keeps
   the team's.
6. The chosen tab is remembered in this browser; a solo run without a companion starts on the breakdown.
