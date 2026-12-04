# Crisis step 2: heroes (2026-12-04)

> Spec: `docs/superpowers/specs/2026-12-03-crisis-rebuild-design.md`, section 3 Hrdinové; roadmap row 2 of
> `2026-12-03-crisis-rebuild-roadmap.md`. Branch `claude/crisis-step-2-heroes` from `main` (after PR #65).
> Takes in batch 4's stage 1 (quick fixes), stage 10 (hero identity) and the pilot parts of 6b (statuses, tags) and
> 6c (build control) of `2026-11-30-petr-batch-4.md`.

**Goal:** four heroes (Stonehorn, Frostweaver, Arcfang, Gravecaller) that play differently: each has one core
mechanic his four spells feed and spend, and two builds. Done when Petr names what each one does differently.

**Petr, 2026-12-04:** "Hrdiny zatím moc nepředělávej, jen jim vybalancuj spelly s attackem": sections 1, 3 and 4
are postponed; the step ends with Task A and a meter balance of the four (DECISIONS, Crisis step 2: the four pilot
heroes).

**Order (before that decision):** Task A (quick fixes, approved 2026-11-30) at once. Tasks B and C only after Petr approves the designs
below. The other 20 heroes stay playable and unchanged.

## 1. Návrhy hrdinů (pro Petra ke schválení)

Čísla z Labu dnes (hrdina level 20, signature spelly level 6, ultimate level 2, bez itemů, fáze 8, normal, seed 1):
20 shieldbearerů / 1 captain.

| Hrdina | DPS na 20 | všech 20 padne | DPS na 1 | největší zdroj dnes |
|---|---|---|---|---|
| Stonehorn | 7 700 | 3,1 s | 550 | Groundbreaker 70 % |
| Frostweaver | 8 100 | 2,0 s | 545 | Ice Fall 55-77 % |
| Arcfang | 6 200 | 1,4 s | 680 | Storm Canopy 44 % / útok 57 % na 1 |
| Gravecaller | 9 250 | 1,2 s | 900 | Skull Ring 50 % / Soul Bolt 41 % na 1 |

Dnes je u všech čtyř hlavní zdroj škody jeden velký plošný spell. Cíl: hlavní mechanika nese 30-50 % škody,
žádný spell nad 50 %, a každý build vyhrává jinou situaci (měřeno v Labu: shluk 20 vs. jeden silný nepřítel).

### Stonehorn: Otřes (bojovník u brány)
- **Hlavní mechanika: Otřes.** Každý jeho stun nechá nepřítele 4 s *otřeseného*. Otřesený dostává od jeho
  základního útoku a od Seismic Echo +50 %. Groundbreaker otřesené rozbije: +100 % škody za každého otřeseného.
- **Spelly:** Rock Rupture = otvírák (stun v řadě, otřese řadu); Enhanced Totem = silné údery (sekání);
  Seismic Echo = po každém spellu dupnutí kolem něj (stun, otřese okolí); Groundbreaker = finiš.
- **Základní útok:** sekne i do okolí (cleave 40 % v okruhu 225, úkol A4).
- **Build 1 "Strážce brány":** Rock Rupture + Seismic Echo napřed, Frost Ring / Shock Wave, Vigor. Dlouhé
  stuny, drží barikádu sám.
- **Build 2 "Drtič":** Enhanced Totem napřed, Might + Haste, Blade Fan. Rychlé údery, zabíjí elity.
- **Silný:** hustý proud u brány, drží 50 nepřátel venku. **Slabý:** pomalý, nic na dálku, boss se nedá
  omráčit (otřes na bossovi jen 1 s), rozházené skupiny.
- **Cíl Lab:** shluk 20 do 3 s v obou buildech; na 1 nepřítele Drtič o 40 % víc DPS než Strážce.

### Frostweaver: Mráz (kontrola proudu)
- **Hlavní mechanika: Podchlazení.** Jeho spelly dávají stacky chladu (každý -5 % rychlosti). Při 10 stackách
  nepřítel na 1,5 s zamrzne (pak 3 s nejde znovu zamrazit). Zamrzlý dostane od Frost Slap dvojnásobek a
  roztříští se: 30 % jeho škody zasáhne okolí.
- **Spelly:** Frost Slice = stacky v řadě (2); Frost Slap = řetěz, tříští zamrzlé; Chill Field = aura, 1 stack
  za sekundu v okolí; Ice Fall = plocha, stack za každý zásah.
- **Build 1 "Ledová zeď":** Chill Field + Frost Slice napřed, Frost Ring, Haste. Zpomalí a zamrazí celou
  bránu, škoda je malá.
- **Build 2 "Tříštič":** Frost Slap + Ice Fall napřed, Arcane Focus, Meteor. Zamrazí a rozbije.
- **Silný:** kupuje čas (proud k bráně jde pomaleji), chrání ostatní. **Slabý:** malá škoda na jednoho, boss
  nezamrzne (jen zpomalení, max 30 %), křehký.
- **Cíl Lab:** Ledová zeď zpomalí shluk 20 na < 50 % rychlosti do 4 s; Tříštič zabije shluk do 2,5 s.

### Arcfang: Bouřková značka (lovec shluků)
- **Hlavní mechanika: Značka.** Jeho základní útoky a Jolt Strike označí nepřítele na 6 s. Forking Arc skáče
  napřed po označených a za každého označeného má +1 skok. Storm Giant při seslání odpálí všechny značky
  (škoda za každou značku) a v podobě obra každý útok značí 3 nepřátele.
- **Spelly:** Jolt Strike = značí útokem; Forking Arc = řetěz, sílí od značek; Storm Canopy = plocha, každý
  zásah 10 % šance označit; Storm Giant = výbuch značek, pak obr.
- **Build 1 "Řetězy":** Forking Arc + Storm Canopy napřed, Arc Lightning, Arcane Focus. Vyčistí shluk.
- **Build 2 "Bouřný obr":** Jolt Strike + Storm Giant napřed, Haste + Might. Útoky a značky, silný na elity.
- **Silný:** velké skupiny a rozházené elity. **Slabý:** sám boss (řetěz nemá kam skákat), musí útočit,
  křehký.
- **Cíl Lab:** Řetězy shluk 20 do 1,5 s; Obr na 1 nepřítele +40 % DPS proti Řetězům.

### Gravecaller: Sklizeň duší (vyvolávač)
- **Hlavní mechanika: Duše.** Nepřítel zabitý jeho spellem nechá duši. Za každých 5 duší vstane kostlivec
  (max 6, žije 15 s, jde napřed po bossech a střelcích, úkol A2). Bone Stampede pohltí kostlivce: +25 % škody
  za každého.
- **Spelly:** Grave Grasp = plocha, léčí ho, sbírá duše; Skull Ring = nova kolem něj; Soul Bolt = střela na
  elitu, zabití dá 3 duše; Bone Stampede = obětuje armádu do jedné velké rány.
- **Build 1 "Pán kostí":** Soul Bolt + Grave Grasp napřed, Sentry Ward, Fortune. Armáda, kterou nechá
  bránit bránu, když běží na krizi.
- **Build 2 "Vysavač":** Grave Grasp + Skull Ring napřed, Vigor + Second Wind. Odolný kouzelník v davu.
- **Silný:** dlouhé boje, umí bránit dvě místa najednou (kostlivci). **Slabý:** pomalý začátek, kostlivci
  padají plošnou škodou, Stampede bez armády je slabý.
- **Cíl Lab:** po 30 s Pán kostí 4-6 kostlivců a ti 25-40 % škody; Vysavač přežije shluk 20 o 50 % déle.

### Co je společné (technika)
- Stav nepřítele (otřes, chlad, zamrznutí, značka) v jednom souboru `sim/status.ts` (typed arrays, bez
  alokace), pilot stage 6b. Ostatních 20 hrdinů ho nepoužívá.
- Buildy jsou dnes jen pořadí spellů, sdílené spelly a pasivy (karty). Modifikátory spellů (6c) až po tom, co
  si Petr zahraje tyhle čtyři.
- Každá mechanika: data v `design/heroes.yaml` + `design/abilities.yaml`, nanejvýš jeden nový soubor v `sim/`,
  test na mechaniku, digest, Lab před/po, `npm run sim:run -- --hero <id> --seeds 1-20`.

## 2. Task A: quick fixes (approved 2026-11-30) - DONE 2026-12-04 (numbers in DECISIONS, Crisis step 2, Task A)

As written in `2026-11-30-petr-batch-4.md`, Stage 1, Tasks 1.1-1.4; one commit each.
- A1 Wisp Ward = Serpent Totem rows, `power: 0.333` (Mistwarden 1.2 x 0.333 = 0.4, the shaman's power).
- A2 Summon target priority: `priorityEnemy` (boss > ranged > elite > other, then nearest) for wards, copies, pets.
- A3 Mirrorblade's Shuriken Lane replaces Mirror Dance (`line` with `blades` and `spreadDegrees`).
- A4 Stonehorn cleave: `attack.splash { radius: 225, share: 0.4 }`; wins did not rise, power stays 0.38.
- A3 outcome: Mirrorblade power 0.8 -> 0.6 (no gear 2 of 20 wins); the lane carries 17-21 %, not 25-40 %.

## 3. Task B: Stonehorn (after Petr's approval)
1. `sim/status.ts`: per enemy slot `Uint16Array` ticks of shaken; set by his stuns, read by the attack and echo.
2. Groundbreaker counts shaken in its radius; data `shakenBonus`.
3. Tests per rule; Lab both builds; `sim:run`; digest; DECISIONS; STATUS links.

## 4. Task C: Frostweaver, Arcfang, Gravecaller (after Petr plays Stonehorn)
Same pattern; Frostweaver's chill stacks and freeze, Arcfang's mark, Gravecaller's souls and skeletons (a new
ally kind in `sim/allies.ts`).
