# Crisis step 5: crises and rewards (2026-12-04)

> Spec: `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, section 3 "Krize" and "Truhly a itemy" and 7;
> roadmap row 5 (done when a run has one real choice); ideas backlog `2026-12-03-crisis-ideas-events.md` item 13
> (the caravan); framework spec section 14 (a crisis card: warning, decision, split pressure, failure, recovery).
> Branch `claude/crisis-step-5-crises` from `main`, draft PR #69. Standing rules: no loss at 50 inside for now, the
> castle keeps 10 000 hp.

**Goal:** the heroes live inside one big castle ring and go out for crises. Three crises a run in world 1: a caravan,
a ram, and once the two at the same moment on opposite sides (the choice). Escorting a caravan pays gold and one
permanent item; ignoring a ram costs a barricade. Pings let players say where they go.

## Task 0: the big ring (Petr, DECISIONS "A big castle ring")

| rule | value |
|---|---|
| ring wall | radius **1500** (the old straight wall's line), thickness 90, gates N / E / W 300 wide, 33 segments of about 10 degrees; the old straight wall is gone (one wall only) |
| tower spots | (220, 1350), (1350, -220), (-1350, -220): inside, 150 from the wall line beside each gate |
| tower ranges | Frost and Lightning 450 -> **700**, Ballista 600 -> **900** (Petr 2026-12-04: "towers sice postavíme ale na nic neútočí": at 450 a tower beside the gate hardly reached the enemies at the barricade); the shot drawn wider and longer, a faint range ring around a built tower |
| paths | N: (0, 200) -> (0, 1800), then forks to (-1100, 2800) and (1100, 2800); E and W as before |
| islands | `clear.castle` 1500: no islands inside the ring |
| autopilot | `DEFEND_RANGE` 1800 (wall + 300, as before), threat radius `DEFEND_RADIUS` 1900 |

## Rules (numbers marked [tune] are mine and change after Petr plays)

| rule | value |
|---|---|
| schedule | `rules.crises.schedule` in world 1: caravan at **300 s**, ram at **440 s**, the choice (both) at **640 s** [tune]; never on a boss or rush second; at most one crisis at a time (plus the usual waves) |
| warning | **15 s** ahead [tune]: an event with the side (a direction from the castle, drawn from the run's rng) and the kind; the HUD names it, an arrow on the edge of the screen and a circle on the map show where |
| ram | a new enemy type `ram` (siege behaviour, no aggro on heroes, never a hunter): it comes from the spawn ring on its side and walks to **one gate** (the gate nearest its side) at 60 % of a common's speed [tune]; hp **25 x** a shieldbearer's at that time [tune], armor 10; it hits only that gate's barricade, **1500** a hit every 2.5 s [tune] (a full 20 000 barricade breaks in about 33 s); with it come 6 common escorts of the phase's faction; a broken barricade: it walks on to the castle like a sieger |
| ram reward | killed: **150 gold** to every player [tune]; it counts as a completed event (one permanent item, see Rewards) |
| caravan | a friendly cart, `CaravanState` in `sim/crises.ts`: it appears on its side at radius **2000** (outside the wall, inside the spawn ring) with **4000 hp** x (1 + co-op hp share) [tune]; 2 raider packs (8 commons each, the phase's faction, role Raider) spawn at the spawn ring behind it, one at once and one 20 s later [tune]; a raider goes for the caravan; a hero within the usual sieger aggro range pulls it off, as a sieger |
| escort | the caravan rolls towards the nearest gate at **90 units/s** [tune] only while a living hero stands within **300** of it; at the gate (within 250 of the barricade's centre) it is saved |
| caravan saved | **300 gold** to every player [tune] and one permanent item each (Rewards); the cart leaves (vanishes in the gate) |
| caravan lost | at 0 hp it is lost: no reward, its raiders turn into siegers; after **120 s** [tune] standing outside without escort it also leaves (lost), so ignoring it only loses the reward |
| the choice | both at the same tick: ram on side A, caravan on the opposite side (A + 180 degrees); with the ring radius 1500 the two gates are about 3000 apart, about 10 s of walking, so two players can hardly do both [tune after play] |
| co-op | everything is in the sim and the inputs, so lockstep holds; gold is paid in the sim to every player (one transaction per player, never twice) |

## Rewards

- Gold: in the sim, `EventKind.CrisisDone` (kind, success) and the gold to every player.
- A permanent item per completed event (caravan saved, ram killed) and one per won run (spec "Truhly a itemy"): the
  client rolls it with `meta/drop.ts` like a boss drop, from a new table `rules.crises.dropWeights` and the event's
  order in the run (seeded, so a replay gives the same item); it shows on the end screen and the news line like a
  boss drop. Existing items and saves stay.
- Spell chests (a chest offers 3 spell cards like a level) are step **5b**, after this plan.

## Pings (moved here from step 4)

- Six kinds: Danger, Defend, Assist, On my way, Retreat, Repair. A ping is part of the input: a new optional
  `TickInput.ping` (kind 1-6, 0 none) with `pingX`, `pingY` (the mouse point in world units, whole numbers); net
  protocol **10**. The sim only emits `EventKind.Ping` (player, kind, x, y); it changes no state, so the digest does
  not move by pings.
- Keys: **G** opens a small wheel at the mouse (or 1-6 while G is held) [tune]; a ping shows a marker and a short
  sound for every player for 4 s; a ping on a crisis marker also names the crisis's state (hp, distance).

## Code

- `design/rules.yaml` new `crises { warnSeconds, schedule, ram {...}, caravan {...}, dropWeights }`; a new enemy row
  `ram` in `design/enemies.yaml` (its look: the brute's model, larger, in the client's model table); schemas, test
  data, generated json by the data-build rule (copies plus the enemy's scaling; script in the scratchpad).
- `sim/crises.ts`: `CrisisState` (typed: the next scheduled crisis, the warned side, the caravan's x/y/hp/state, the
  ram's slot), `updateCrises(run)` in `Run.step` after `updateTimeline` (spawns) and the caravan move after
  `updateBuild`. A raider role or flag on `EnemyStore` and the caravan target in `sim/enemy-ai.ts` beside the
  barricade target; the ram's gate target likewise.
- Events: `CrisisWarning`, `CrisisStart`, `CaravanHit`, `CrisisDone`, `Ping`.
- `sim/input.ts` + `client/net`: the ping field, protocol 10.
- Client: crisis HUD line and arrow, the caravan model (a cart from the props), the ram, the ping wheel and markers,
  the reward on the end screen.
- Autopilot (`sim/bot.ts`): escorts the caravan when no threat is inside and its hp is above half; goes for the ram
  when it is within 600 of its gate; in the choice it takes the ram (keeps the wall), in co-op the second bot takes
  the caravan.
- Tests: schedule and warning; ram breaks an ignored gate; ram killed pays once; caravan saved by escort, lost at 0
  hp and after its time; the choice spawns both on opposite sides; pings round-trip through the net codec and do not
  change the digest; e2e: a debug jump to a crisis (`?crisis=caravan|ram|choice`) shows the HUD line.
- Digest changes (new spawns and a new enemy type): `npm run sim:digest`, noted in the commit and the PR.
- Balance: `sim:run --gear mid` before (step 4 numbers in STATUS) and after, a short table in STATUS.

## As built (2026-12-04)

- The ram is not a new enemy row: it is the phase faction's **elite** spawned with `CrisisRole.Ram` on its slot
  (`EnemyStore.crisis`), hp x `hpScale` 6, speed x 0.6, its hits on its gate 1500 every 2.5 s; the look is its elite's
  model with a log and a red ring (client/render/crisis-view.ts). No data-build rounding of a new type in the cloud.
- Raiders and the ram's escorts are the faction's **heavies** (raiders: 2 packs of 5, 20 s apart, 25 degrees to each
  side of the cart); a caravan stands at **2600** on its gate's axis and rolls at **40**/s (about 21 s of escort).
- Items: the n-th completed crisis rolls like the n-th boss (its `rules.drops` table and power, its own rng,
  `meta/drop.ts` `rollCrisisDrop`); a won run one more like the last boss.
- Pings: hold **G** and press **1-6** (G alone: Danger) at the mouse; `TickInput.ping` with the aim, protocol 10.
- Debug: `__game.debug.crisis("caravan" | "ram" | "choice")` makes the next crisis that kind, warned now;
  `__game.crisis` shows its state.

## Order of commits

1. Task 0: the ring (data, bot, tests), digest.
2. Data: `rules.crises`, the `ram` enemy.
3. Sim: schedule, warning, ram; tests.
4. Sim: caravan, escort, raiders; the choice; tests; digest.
5. Pings: input, net protocol 10, client wheel and markers.
6. Client: crisis HUD, models, rewards (meta drop table, end screen).
7. Autopilot, `sim:run --gear mid`, e2e, docs (STATUS checks with links, DECISIONS).
