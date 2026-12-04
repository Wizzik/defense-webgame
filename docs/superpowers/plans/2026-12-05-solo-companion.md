# Solo companion (2026-12-05)

> Petr, 2026-12-05: "potřebujeme toho pomocníka do single playeru" and, asked how: a **permanent AI companion**
> steered by pings, of the **complementary role**. Then (next step) a gates hp bar on the left, like the boss's but
> friendly green. Branch `claude/crisis-step-5-crises` (merged up to `main`). Numbers are Claude's [tune].

## Rules
- In a solo run a second hero plays the whole run on the autopilot (the bot of `sim/bot.ts`), as a player of the run
  marked `companion`. Its hero is of the complementary role: a ranged companion for a melee hero, a melee one for a
  ranged hero (`rules.companion.forMelee` **serpent-shaman**, `forRanged` **stonehorn**; if that is the player's own
  hero, the other).
- It is not a player for the difficulty: enemy hp, damage, pack sizes, the castle's and the gates' hp, chests, build
  times, the director's pincer and the XP share count only the humans. It deals **60 %** of its damage
  (`rules.companion.damage`, framework spec R2: "AI helper nemá nahrazovat plnou roli").
- It revives the player like a co-op teammate (and the player it); the run is lost only when both are down.
- **Pings are its orders** (a ping of the human sets the order of every companion, a newer ping replaces it):
  - Defend (2): hold the marked point for **45 s**: walk there, fight what comes within **500** of it.
  - Assist (3) / On my way (4): come to the point, fight there for **30 s**.
  - Retreat (5): back to the castle for **15 s**.
  - Repair (6): repair the gate nearest to the point (walk there, press Repair), at most **30 s**.
  - Danger (1): no order.
  Without an order it plays the normal autopilot (gates, towers, crises: in a solo run with a companion it is the
  "last player", so it makes the sorties to keepers, ritualists, thieves).
- Menu: the world screen gets "Companion: on / off" (on by default, kept in the browser); `?companion=0|1` overrides;
  a `debug=1` run has none unless `companion=1` (the e2e tests and Petr's debug links stay solo).

## Code
- `sim`: `PlayerOptions.companion`, `PlayerState.companion` and its order (kind, x, y, until); `Run.humans`;
  scaling by `humans` in `sim/run.ts`, `sim/walls.ts`, `sim/build.ts`, `sim/director.ts`; `damageEnemy` x
  `rules.companion.damage` for a companion's hits; `sim/pings.ts` sets the orders; `sim/companion.ts`
  (`companionFor(data, hero)`, the order's walk in `botInput`).
- `client`: the session starts a solo run with the companion and steers it with `botInput` (like `?mate`); the
  hero loader loads its model; the team panel shows it; world-screen toggle; `params.companion`.
- Tests: scaling unchanged with a companion, damage x0.6, orders (defend holds, retreat, repair), revive; digest
  unchanged (the matrix is solo without a companion).
