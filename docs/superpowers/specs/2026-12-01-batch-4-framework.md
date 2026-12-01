# Petr's Batch 4 – upravený design framework, rozhodnutí a registr rizik

> **Status dokumentu:** pracovní designové rozhodnutí po kritické revizi roadmapy 2026-11-30  
> **Zvolený produktový směr:** **Co-op Crisis Defense**  
> **Účel:** nahradit původní představu volného stavebního rastru užším, čitelnějším a testovatelným systémem předdefinovaných obranných míst. Dokument také stanovuje změny pořadí stages, omezení vertical slice, pravidla directoru, metaprogrese a kill criteria.

---

## 1. Upravená core fantasy

Hráči jsou skupina rozdílných hrdinů, kteří během obléhání společně reagují na několik souběžných krizí. Osobně bojují, farmí gold a pod tlakem se přesouvají k předem navrženým obranným bodům, kde musí po omezenou dobu společně vydržet, aby dokončili věž, barikádu nebo její upgrade.

### Jednovětý fantasy statement

> **Jsme malá skupina hrdinů, která pod nepřetržitým tlakem běhá mezi rozpadajícími se liniemi, kryje se při stavbě obrany a rozhoduje, kterou krizi zachránit a kterou riskovat.**

### Primární fantasy

- **Co-op crisis response:** tým nemůže řešit všechno současně a musí komunikovat, dělit se a znovu spojovat.
- **Risky construction:** stavba není menu ani bezpečný nákup. Je to týmová akce prováděná přímo v nebezpečném prostoru.
- **Hero identity:** každý hrdina přispívá k boji, ochraně stavitele nebo dokončení obranného bodu jinak.
- **Earned dominance:** permanentní gear a zkušenost týmu musí umožnit starší obsah viditelně přerůst, ne být vždy automaticky srovnány directorem.

### Co hra není

- Není to plnohodnotný tower-defense editor.
- Není to hra o kreslení cest nebo hledání pixelově optimálního placementu.
- Není to ekonomická strategie s prodejem a neustálým přestavováním věží.
- Není to čistý Vampire Survivors styl, ve kterém jsou spoluhráči jen paralelní zdroje DPS.
- Není to hra, kde director vždy dorovná sílu týmu a odstraní pocit dominance.

---

## 2. Zvolený produktový směr: Co-op Crisis Defense

### Hlavní herní smyčka

1. Tým bojuje a farmí in-run gold.
2. Hra dopředu signalizuje tlak na konkrétní linii nebo blížící se event.
3. Hráči se rozhodnou, zda:
   - pokračovat ve farmení,
   - rozdělit se,
   - nebo se společně přesunout ke stavebnímu bodu.
4. Na předdefinovaném místě vyberou dostupnou věž nebo barikádu.
5. Jeden nebo více hráčů musí stát v aktivační zóně po dobu stavby.
6. Ostatní hráči je kryjí. Stavba se při opuštění zóny zastaví nebo pomalu ztrácí progress, podle výsledku prototypu.
7. Dokončená obrana uvolní nebo umožní další předdefinovaný upgrade.
8. Director vytvoří další krizi jiného typu nebo na jiné části mapy.
9. Tým vyhraje tím, že udrží Castle Core a zvládne finální krizi/bosse.

### Hlavní designová věta

> **Stavění musí být krizový co-op moment, ne administrativní vrstva.**

Pokud hráči při stavbě pouze čekají v kruhu bez nutnosti koordinace, systém selhal. Pokud je bezpečnější ignorovat stavby a pouze maximalizovat hero DPS, systém také selhal.

---

## 3. Pohyb a tempo

### Rozhodnutí

Celkový movement pace se sníží přibližně o **25 %** proti dnešnímu stavu. Nejde pouze o úpravu `moveSpeed`. Musí se současně přeladit:

- rychlost běžných nepřátel,
- rychlost chargerů a projektilů,
- dash distance a cooldown,
- blink range,
- poloměr sběru XP/goldu,
- vzdálenosti mezi krizovými body,
- telegraph windows,
- doba stavby,
- čas na reakci od warningu k dopadu.

### Důvod

Zpomalení má:

- zlepšit čitelnost hord,
- umožnit hráčům plánovat trasu,
- dát význam krytí stavitele,
- snížit vizuální chaos,
- vytvořit prostor pro komunikaci.

### Kritické riziko

Plošné snížení rychlosti o 25 % samo o sobě chaos nevyřeší. Pokud se nezmění hustota spawnů, VFX, počet statusů a počet souběžných upozornění, hra bude jen pomalejší, ale stejně zahlcená. Zpomalení také může vytvořit dlouhé přesuny bez rozhodování.

### Testovací rozsah

Otestovat alespoň tři varianty proti dnešní baseline:

- `0.85x` movement pace,
- `0.75x` movement pace,
- `0.65x` movement pace.

Měřit:

- čas přesunu mezi hlavními obrannými body,
- počet smrtí během přesunu,
- počet smrtí při stavbě,
- čas bez boje,
- schopnost týmu reagovat na warning,
- subjektivní čitelnost po 10minutovém runu.

**Gate:** varianta `0.75x` není automaticky finální. Musí vyhrát playtest proti `0.85x` a `0.65x`.

---

## 4. Předdefinovaná stavební místa

### Změna proti původní roadmapě

Ruší se:

- volný build grid,
- generované build tiles,
- sockets rozmístěné generátorem,
- prodej staveb,
- bourání staveb,
- hráčské přesměrovávání cesty libovolným placementem,
- traps,
- výběr libovolného místa kurzorem.

Zůstává:

- ručně navržená mapa nebo ručně navržené stavební body v rámci mapy,
- předdefinované tower a barricade sockets,
- investice in-run goldu,
- více úrovní stavby,
- možnost volby typu věže na podporovaných sockets,
- permanentní Forge unlocks a caps,
- shared team construction.

### Typy stavebních bodů

1. **Tower socket**
   - nabízí 2–3 kompatibilní typy věže,
   - má předem známý fire arc nebo strategickou roli,
   - po výběru nelze typ během runu změnit.

2. **Barricade socket**
   - stojí přímo na definované linii,
   - nemění globální pathfinding libovolně,
   - aktivuje předem připravenou alternativní trasu nebo zdržovací chování,
   - po zničení zůstává zničený, případně může být opravován podle ekonomických pravidel.

3. **Major defense socket**
   - omezený bod pro pozdější worldy,
   - vyžaduje vyšší investici, delší stavbu nebo více hráčů,
   - může být podmíněn castle unlockem.

### Upgrade postup

- Level 1 musí být dokončen před Level 2.
- Level 2 odemkne Level 3.
- Upgrade může změnit mechaniku, ne pouze zvýšit číslo.
- Každá úroveň vyžaduje nový rizikový stavební moment na místě.
- Stavbu nelze prodat ani rozebrat.

### Nevratnost jako záměr

Nevratnost zvyšuje význam rozhodnutí, ale vytváří vysoké riziko „run trapu“ při špatné nebo neinformované volbě. Proto musí UI před investicí ukázat:

- cenu,
- dobu výstavby,
- roli věže,
- očekávaný typ nepřátel na linii,
- co odemkne další level,
- zda je volba nevratná,
- případné elementární použití.

---

## 5. Co-op construction mechanic

### Základní návrh pro vertical slice

- Hráč aktivuje socket klávesou `E`.
- Vybere věž z krátké nabídky, ideálně bez zakrytí bojiště.
- Gold se odečte až po potvrzení.
- Stavba pokračuje pouze tehdy, když je alespoň jeden živý hráč uvnitř stavební zóny.
- Další hráči mohou stavbu urychlit, ale s klesajícím přínosem.

Doporučený první tuning:

| Hráči v zóně | Rychlost stavby |
|---:|---:|
| 1 | 1.0x |
| 2 | 1.6x |
| 3 | 2.0x |
| 4 | 2.3x |

Tím nevznikne povinnost skládat všechny hráče na jeden bod, ale skupina má jasnou výhodu.

### Doporučený první build time

- Level 1: 5–7 sekund při jednom hráči.
- Level 2: 7–10 sekund.
- Level 3: 10–14 sekund.
- Barricade: 3–5 sekund.

Původních 0,8 sekundy by pro zamýšlený co-op moment bylo příliš krátkých. Nevytvořilo by to obranu stavitele ani rozhodnutí, zda tým dokáže místo udržet.

### Přerušení stavby

Pro první prototyp použít:

- progress se po opuštění zóny **zastaví**,
- neztrácí se okamžitě,
- po 8–12 sekundách bez hráče začne pomalu klesat,
- gold se nevrací,
- částečná stavba může být poškozena.

Tvrdý reset progressu by příliš trestal jednotlivé chyby a latency. Trvalý progress bez decay by naopak umožnil bezpečně „naklikat“ stavbu v mnoha krátkých návštěvách bez skutečného krizového momentu.

### Downed player

Downed hráč se nesmí počítat do stavební rychlosti. Revive a construction musí být vědomě konkurenční priority.

---

## 6. Zmenšený vertical slice

### Rozsah

- 1 ručně navržená mapa,
- 3 hlavní linie/brány,
- 12–15 minut,
- 4 pilotní hrdinové s hotovou core identity,
- 3 tower archetypy,
- 1 typ barricade,
- žádné traps,
- žádný volný grid,
- 6–9 předdefinovaných tower sockets,
- 3–5 předdefinovaných barricade sockets,
- 4 enemy roles,
- 1 siege crisis,
- 1 risk/reward event,
- 1 boss,
- základní build/peak/relax director,
- bez Castle progression v samotném slice,
- bez procedurální mapy,
- bez 30 legendary efektů,
- pouze 5 statusů: burning, frozen, shocked, stunned, slowed.

### Tower archetypy pro slice

1. **Frost Tower**
   - crowd control,
   - aplikuje slow/frozen,
   - připravuje cíl pro hrdiny.

2. **Tesla Tower**
   - chain damage,
   - aplikuje shocked,
   - vhodná proti skupinám.

3. **Heavy Ballista**
   - single-target a armor penetration,
   - vhodná proti elitám, siege jednotkám a bossům.

Glaive a Arcane Tower mohou být odloženy. Jejich role se ve vertical slice částečně překrývá s group damage věží a hero AoE.

### Barricade pro slice

Pouze jeden typ: **Reinforced Barricade**.

- aktivuje označenou zdržovací pozici,
- nepřepisuje dynamicky celou navigaci,
- nepřátelé mají předem definované reakce,
- breaker ji prioritně ničí,
- po zničení ji lze případně opravit, ale ne prodat nebo přesunout.

---

## 7. Pořadí stages

### Nové pořadí

1. Stage 1 – quick fixes.
2. Stage 2 – party meter, ale jako volitelný/debug nástroj.
3. Stage 2b – pacing report a run recap.
4. Stage 3 – gear stat sheet.
5. **Stage 10 pilot – core mechanics čtyř hrdinů.**
6. Stage 4 – world length a tempo, ale bez prostého 2x zrychlení World 1.
7. Stage 5 – readability, pouze elite a boss health bars.
8. Stage 6b – zmenšený status systém a hero tags pro pilotní čtyři hrdiny.
9. Stage 6c – evoluce a build control pouze pro pilot.
10. Omezený building vertical slice s předdefinovanými sockets.
11. Stage 6 – director laděný nad ověřeným loopem.
12. Omezené map events.
13. Co-op crisis expansion.
14. Castle progression.
15. Rozšíření rosteru, towers, worlds a obsahu až po splnění gates.

### Důvod přesunu Stage 10

Core identity hrdinů musí existovat dříve, než se navrhují jejich:

- status synergie,
- evoluce,
- vztah k tower typům,
- role při stavbě,
- co-op kombinace,
- item effects.

Jinak budou pozdější systémy navrženy na generické hrdiny a po zavedení core mechanics budou vyžadovat přepracování.

---

## 8. Worldy, kontinenty a postupné zavádění systémů

World nadále určuje hlavní obtížnost a systémovou šířku. Každý world může obsahovat několik kontinentů, které mění vizuál, rozložení krizí, frakci a mapové podmínky, ale nemusí přidávat nový základní systém pokaždé.

### Doporučená struktura

| World | Přibližná délka | Systémová šířka | Příklad kontinentů |
|---|---:|---|---|
| 1 | 10–12 min | 3 towers, 1 barricade, 1 event | Green March, Ruined Coast |
| 2 | 11–13 min | Level 2 upgrades, siege pressure | Frozen Reach, Iron Pass |
| 3 | 12–14 min | elementární synergie, více split pressure | Storm Isles, Ash Plains |
| 4 | 14–16 min | paralelní events a special enemy roles | Blighted Wilds, Bone Desert |
| 5 | 16–18 min | plný crisis mix a Level 3 mechanics | Infernal Crown, Last Bastion |

Názvy jsou pracovní. Důležitý je princip: **kontinent mění scénář a charakter krize; world otevírá systémovou vrstvu.**

### Riziko

Pokud každý kontinent vyžaduje vlastní frakci, bossy, tower art, eventy a hazardy, „kontinenty“ pouze skryjí další obsahový scope. Pro MVP mají využívat stejné systémové stavebnice s jiným pořadím, geometrií a prezentací.

---

## 9. Intensity Director – upravená pravidla

### Záměr

Director řídí dramaturgii a typ krizí, nikoli automatické dorovnávání síly hráčů.

### Vstupy

Director může číst:

- aktuální stress týmu,
- Castle Core HP,
- počet živých/downed hráčů,
- rychlost zabíjení,
- dokončené obranné body,
- permanent gear capacity tier na začátku runu,
- zvolenou obtížnost,
- world/continent profil,
- čas od poslední krize.

### Gear capacity a dominance

Na začátku runu se určí očekávaný power band týmu podle permanentního gearu. Director smí použít tuto informaci pro volbu vhodného rozsahu encounterů, ale nesmí průběžně anulovat každý získaný power spike.

Pravidlo:

> Pokud tým překonal doporučenou gear kapacitu konkrétního worldu, má právo viditelně dominovat jeho běžným vlnám. Director může měnit kompozici a vytvářet krize, ale nemá automaticky vracet time-to-kill na stejnou hodnotu.

### Ekonomický zásah directoru

Celkový vliv directoru na ekonomickou sílu runu je omezen přibližně na **±20 až 25 %** proti baseline daného worldu, difficulty a počtu hráčů.

Do tohoto budgetu se počítá:

- změna množství nepřátel a tedy potenciálního gold/XP,
- event rewards,
- elite frequency,
- dočasné bonusy nebo relax okna ovlivňující výnos.

Director nesmí skrytě měnit drop chance na základě aktuálního výkonu mimo tento budget.

### Co má director měnit primárně

- směr útoku,
- kombinaci enemy roles,
- načasování,
- vzdálenost mezi krizemi,
- split pressure,
- pincer útoky,
- ochranu siege jednotek,
- volbu mezi eventy.

### Co nemá měnit primárně

- skryté násobení HP,
- automatické dorovnání boss HP podle aktuálního DPS,
- dramatické snížení dropů silnému týmu,
- nekonečné přidávání packů za dobrou hru,
- gear-score scaling, který vymaže permanentní progres.

### Hard safety rules

- Při hero HP pod 25 % nebo Castle HP pod 30 % nezačíná nová elite wave ani event.
- Director nevytváří dvě nové krize současně, pokud už je jeden hráč downed.
- Peak nesmí začít během prvních sekund nové stavby bez předchozího čitelného warningu.
- Po neúspěšné obraně klíčového socketu musí existovat krátké recovery window.
- Finální encounter má předem definovanou obtížnost a director jej nesmí neomezeně eskalovat.

---

## 10. Statusy a elementy

### Ponechané statusy

- **Burning:** damage over time.
- **Frozen:** tvrdší crowd control a případný shatter payoff.
- **Shocked:** chain nebo zvýšená citlivost na další lightning zásah.
- **Stunned:** krátké úplné přerušení.
- **Slowed:** snížení pohybu.

### Zrušené nebo odložené

- chilled jako samostatná hráčská informace; může být interní stack vedoucí k frozen,
- wet,
- poisoned,
- bleeding,
- marked jako univerzální status,
- gathered jako status,
- rozsáhlá reaction tabulka.

Hero-specific mark nebo resource může existovat jako core mechanic, ale nemá automaticky vstupovat do globální pěti-statusové vrstvy.

### Čitelnost

Běžní nepřátelé nezobrazují řadu ikon. Stav má být komunikován především:

- barevným shaderem,
- animací,
- krátkým VFX,
- případně jedinou prioritní ikonou u elit.

---

## 11. Castle progression

### Pravidlo

Metaprogrese bude orientována převážně horizontálně:

- **70–80 % uzlů:** nové možnosti, specializace, tower unlocks, rerolls, event options, nové upgrade branches.
- **20–30 % uzlů:** numerická síla, recovery nebo quality-of-life.

### Povolené numerické směry

- omezené Castle HP/regen,
- emergency shield,
- repair efficiency,
- build speed v rozumném limitu,
- nižší trest při prohře,
- menší startovní ekonomická výhoda.

### Rizikové numerické směry

- plošný hero damage,
- plošné tower damage,
- výrazné procentní snížení všech cen,
- tak vysoké start gold, že zmizí první ekonomické rozhodnutí,
- permanentní bonusy, které obejdou nutnost týmové stavby.

### Gear capacity bands

Každý world/difficulty má doporučený permanent gear band. Hra jej používá pro:

- doporučení hráči,
- director baseline,
- telemetry,
- balancing.

Nesmí fungovat jako hard gate ani jako systém, který uměle srovná všechny hráče.

---

## 12. Co-op vlastnictví staveb a konflikty

Předdefinované sockets řeší velkou část konfliktů volného placementu, ale ne všechny.

### Pravidla

- Socket je týmový objekt.
- První potvrzená volba typu na socketu je nevratná pro daný run.
- Gold contribution může být individuální nebo společná podle budoucího playtestu, ekonomika jako celek se nyní nemění.
- Stavba se nikdy neprodává ani nebourá.
- Upgrade je možný pouze v předem definované větvi.
- Dva klienti potvrzující socket ve stejném ticku musí deterministicky skončit jedním výsledkem a pouze jedním odečtením gold.
- Odpojení hráče nesmí zrušit již zaplacenou stavbu.
- Zničená konstrukce zůstává jako ruin state; další pravidla opravy používají existující in-run gold ekonomiku.

### Nevyřešené rozhodnutí pro prototyp

**Kdo vybírá typ věže?** Doporučený default:

- interakci zahájí jeden hráč,
- ostatní vidí krátký ping s volbou,
- potvrzení nastane po 1,5sekundovém hold-to-confirm,
- během této doby může spoluhráč označit alternativu,
- není nutné jednomyslné hlasování.

Plné hlasování by v rychlé krizi zpomalovalo flow. Okamžité potvrzení bez warningu by umožnilo griefing nebo drahé omyly.

---

## 13. Health bary a vizuální hierarchie

### Rozhodnutí

- Běžní nepřátelé: bez health barů.
- Elity: health bar stále viditelný.
- Bossové: hlavní boss bar.
- Event objective/siege engine: samostatný objective bar.

### Priorita renderingu

1. Nepřátelské telegraphy.
2. Hráč, downed state a revive area.
3. Construction zone a construction progress.
4. Castle/event warning.
5. Elite a boss informace.
6. Vlastní ability VFX.
7. Dekorativní částice a damage numbers.

Construction progress nesmí být schovaný pod efekty. Tým musí na první pohled poznat:

- kolik stavby zbývá,
- kolik hráčů přispívá,
- zda je progress aktivní,
- zda je scaffold napaden.

---

## 14. Director, events a crisis design

### Crisis card

Každá krize musí být popsána pěti položkami:

1. **Warning:** co hráč uvidí/slyší předem.
2. **Decision:** mezi čím tým vybírá.
3. **Split pressure:** proč nemohou všichni dělat totéž.
4. **Failure consequence:** co se stane při ignorování.
5. **Recovery:** jak hra pokračuje po neúspěchu.

### Příklad: Siege engine

- Warning: směr, zvuk, minimap ping, 10–15 sekund do prvního zásahu.
- Decision: poslat údernou skupinu, nebo dokončit obranu hlavní linie.
- Split pressure: Castle je současně pod běžným tlakem.
- Failure: periodické poškození Castle, ne okamžitá prohra.
- Recovery: po zničení siege engine krátký relax a částečná oprava Castle.

### Paralelní eventy

Ve vertical slice maximálně jedna hlavní krize a jedna běžná lane pressure. Plné „two events at once“ se odemyká až po prokázání, že hráči rozumějí single-crisis verzi.

---

## 15. Testy a kill criteria

Technické testy zůstávají nutné, ale každá velká stage musí mít také produktové acceptance a kill criteria.

### A. Construction tests

Měřit:

- kolik staveb bylo dokončeno sólo a kolik v týmu,
- průměrný počet hráčů ve stavební zóně,
- počet přerušených staveb,
- smrt během stavby,
- čas od rozhodnutí k dokončení,
- podíl runů, kde konkrétní socket/tower nebyl nikdy zvolen,
- zda jedna věž přesahuje 50 % všech výběrů.

**Kill criteria:**

- více než 40 % hráčů popíše stavění jako čekání v kruhu,
- většina staveb se provádí bez boje,
- nejbezpečnější strategie je stavět výhradně v relax okně,
- protect role při stavění není prakticky potřebná,
- jeden tower typ tvoří přes 50 % voleb napříč mapou,
- hráči nedokážou před volbou vysvětlit roli nabízených towers.

### B. Co-op coordination tests

Měřit:

- počet pingů/komunikačních rozhodnutí před stavbou,
- počet případů, kdy tým vědomě rozdělil role,
- revive vs construction rozhodnutí,
- kolikrát se hráči spontánně znovu spojili,
- contribution rovnováhu mezi damage, protection, revive a construction.

**Kill criteria:**

- jeden hráč může efektivně provádět všechna klíčová rozhodnutí,
- ostatní hráči pouze následují bez vlastní role,
- tým vyhrává spolehlivěji bez rozdělování,
- stavění pravidelně vyvolává konflikt kvůli nevratné volbě bez dostatečných informací,
- support/control hrdinové jsou v end screen hodnoceni jako neúspěšní kvůli nízkému DPS.

### C. Movement/readability tests

Měřit proti 0.85x, 0.75x a 0.65x variantě:

- deaths per minute,
- reaction time na Castle warning,
- čas bez kontaktu s nepřítelem,
- dodržení telegraphů,
- subjektivní čitelnost na škále 1–5,
- VFX occlusion incidents.

**Kill criteria:**

- zpomalení zvýší hluchý travel time nad 15 % runu,
- hráči stále neumějí identifikovat příčinu smrti,
- zpomalení pouze zvýší nutnost kite bez skutečných rozhodnutí,
- ranged hrdinové získají nepřiměřeně bezpečnou výhodu.

### D. Director tests

Měřit:

- reálný ekonomický zásah proti baseline,
- time share build/peak/relax,
- počet krizí zahájených během downed state,
- změnu obtížnosti podle gear capacity,
- TTK běžných vln u overgeared hráčů,
- typy, nikoli jen počet krizí.

**Kill criteria:**

- overgeared hráč necítí na starším worldu jasnou převahu,
- lepší výkon systematicky vede k téměř stejnému TTK a stress jako slabší výkon,
- director ovlivní ekonomickou sílu runu o více než ±25 %,
- relax pravidelně prodlužuje zjevně prohraný run bez šance na obrat,
- peak začíná bez čitelného varování během construction momentu.

### E. Hero identity tests

Po runu musí hráč umět odpovědět:

- čím byl hrdina unikátní,
- jakou měl slabinu,
- co dělal při construction crisis,
- se kterou věží spolupracoval nejlépe,
- kdy nastal jeho hlavní payoff.

**Kill criteria:**

- hráči popisují hrdiny hlavně elementem nebo barvou,
- dva pilotní hrdinové řeší construction crisis stejným způsobem,
- core mechanic neovlivní rozhodování před první krizí,
- jiný hrdina nezmění preferenci tower socketů.

### F. Map tests

Měřit:

- usage každého socketu,
- travel time mezi sockety,
- počet krizí, na které nelze fyzicky reagovat,
- dominantní obrannou trasu,
- podíl bojů soustředěných pouze u Core.

**Kill criteria:**

- více než 70 % týmů používá stejné sockets ve stejném pořadí,
- některý socket je ignorovaný ve více než 80 % runů,
- optimální strategií je čekat pouze u Core,
- vzdálené sockety nejsou ekonomicky nebo časově obhajitelné,
- mapa nevytváří alespoň dvě realistické strategické priority.

---

## 16. Další rizika nového frameworku

### R1 – Stání v zóně může být anti-fun

**Riziko:** Hlavní stavební mechanic může působit jako channeling objective z MMO: hráč nedělá svou nejzábavnější činnost a pouze čeká.

**Mitigace:**

- stavitel může dál používat omezený útok nebo obrannou schopnost,
- více hráčů výrazně urychlí stavbu,
- stavba musí být krátká, ale dost dlouhá na vytvoření krize,
- hrdinové mohou mít rozdílný způsob příspěvku ke stavbě,
- během build progressu se musí měnit situace, ne pouze odpočítávat bar.

**Rozhodovací gate:** pokud hráči preferují okamžité zaplacení stavby i po několika testech krytí, construction channel se musí změnit nebo zrušit.

### R2 – Povinný počet hráčů

**Riziko:** Pokud je stavění navrženo primárně pro více hráčů, hra může být slabá při 2 hráčích, disconnectu nebo horší matchmaking dostupnosti.

**Mitigace:**

- scaling build time podle počtu aktivních hráčů,
- downed/disconnected hráč sníží požadovanou baseline,
- dvě osoby musí být životaschopná minimální sestava,
- AI helper nemá nahrazovat plnou roli, ale může krátce držet aggro nebo přispět omezenou rychlostí.

### R3 – Snowball po ztrátě stavby

**Riziko:** Tým ztratí barricade, začne dostávat méně prostoru, utrácí gold za opravu a kvůli tomu nestaví další tower. Jedna chyba spustí nevratnou spirálu.

**Mitigace:**

- zničení stavby nesmí vždy odstranit celý její strategický účinek okamžitě,
- ruin může krátce zpomalovat,
- po velké ztrátě director poskytne omezené recovery, ne plnou milost,
- oprava musí být levnější než původní stavba,
- Castle nesmí padnout během několika sekund po první konstrukční chybě.

### R4 – Nevratná volba věže může trestat neznalost

**Riziko:** Hráč bez znalosti budoucích waves vybere Ballistu na lane, kde přicházejí swarms, nebo Frost Tower proti freeze-resistant frakci.

**Mitigace:**

- preview budoucí identity lane,
- čitelné faction intel před runem,
- žádná věž nesmí být úplně nefunkční,
- první world nabídne pouze jasně bezpečné volby,
- nevratnost lze na easy/World 1 změkčit jedním bezplatným reconfiguration tokenem, pokud playtest ukáže nutnost.

### R5 – Dominance rychlého hráče nad týmovým rozhodováním

**Riziko:** Nejzkušenější hráč vždy doběhne první, vybere socket a ostatním fakticky odebere rozhodování.

**Mitigace:**

- hold-to-confirm,
- team ping návrhy,
- krátké zobrazování volby celému týmu,
- omezení, že stejný hráč nemůže sám iniciovat všechny major sockets bez příspěvku ostatních,
- end screen oceňuje team contribution, ne jen damage.

### R6 – Co-op role se mohou změnit na rigidní class requirement

**Riziko:** Jeden tank/control hrdina bude povinný pro každou stavbu a matchmaking bez něj bude výrazně horší.

**Mitigace:**

- každý pilotní hrdina musí mít alespoň jeden způsob podpory construction crisis,
- role se liší stylem, ne absolutní dostupností funkce,
- žádný socket nesmí vyžadovat konkrétní element nebo hero tag,
- party composition matrix testovat pro všech 6 dvojic ze 4 pilotních hrdinů.

### R7 – Předdefinované sockets mohou odstranit strategickou variaci

**Riziko:** Po několika rune hráči znají jedinou správnou posloupnost.

**Mitigace:**

- na socketu 2–3 odlišné volby,
- měnící se lane pressure,
- continent modifiers,
- některé sockets aktivní jen v určité variantě mapy,
- limity gold znemožní postavit vše,
- odlišní hrdinové mění hodnotu tower typů.

### R8 – Omezení statusů nemusí dostatečně snížit VFX chaos

**Riziko:** Pět statusů, hero spells, towers, warnings a construction VFX stále vytvoří nečitelnou obrazovku.

**Mitigace:**

- effect budget na obrazovku,
- prioritní telegraph render layer,
- agregace damage numbers,
- status VFX LOD,
- screenshot a video readability review ve 25., 50., 75. a 100. percentilu enemy density.

### R9 – Permanent gear a director mohou být v konfliktu

**Riziko:** Čím přesněji director používá gear capacity, tím více připomíná automatický level scaling.

**Mitigace:**

- gear band se načte pouze jako baseline encounter budget,
- průběžný výkon nesmí přepočítávat permanent gear efekt,
- starší world má explicitní dominance target,
- telemetry porovnává TTK a damage taken overgeared vs recommended team.

### R10 – Ekonomika může zvýhodnit DPS před týmovou rolí

**Riziko:** Ekonomika zůstává beze změny. Pokud gold získává především hráč nebo tým rychlým zabíjením, nejlepší strategií může být stále maximalizovat damage a stavět až z přebytku.

**Mitigace bez změny současné ekonomické architektury:**

- event reward a lane defense musí přispívat ke stávajícímu gold toku,
- support contribution nesmí snižovat osobní nárok na gold,
- UI musí komunikovat týmový dostupný stavební budget,
- telemetry sleduje korelaci hero DPS s množstvím iniciovaných staveb.

### R11 – Run length a stavba se mohou navzájem vytlačovat

**Riziko:** V 8–10 minutách budou construction momenty buď příliš řídké, nebo budou zabírat velkou část hry.

**Mitigace:**

- World 1 posunout spíše na 10–12 minut,
- ve vertical slice maximálně 3–5 významných construction moments,
- menší upgrade není nový plný channeling event,
- měřit podíl runu strávený uvnitř construction zones; první target 8–15 % týmového času, nikoli 30 %.

### R12 – Barricade bez dynamického pathingu může působit falešně

**Riziko:** Pokud barricade aktivuje pouze předem připravené chování, hráči mohou poznat, že nejde o skutečné ovlivnění bojiště.

**Mitigace:**

- jasně viditelná změna konkrétní lane,
- nepřátelé mají více reakcí: útok, obejití připravenou větví, demolisher focus,
- mapa vizuálně ukáže alternativní trasu,
- nepředstírat úplnou systémovou svobodu, kterou hra neposkytuje.

### R13 – Continent structure může nafouknout produkci

**Riziko:** Každý nový kontinent začne vyžadovat unikátní assets, frakce, eventy, bossy a pravidla.

**Mitigace:**

- jeden world sdílí základní systemic kit,
- kontinent mění 20–30 % encounter mixu, geometrii a vizuál,
- nový systém pouze na úrovni worldu,
- nové kontinenty nejdříve jako remix existujícího obsahu.

### R14 – Matchmaking a komunikace

**Riziko:** Co-op crisis defense závisí na spolupráci, ale veřejní hráči nemusí používat voice chat ani stejný jazyk.

**Mitigace:**

- kontextové pingy: Build here, Defend builder, Need gold, Retreat, Siege, Upgrade choice,
- automatický ping při potvrzení drahé stavby,
- jasné směrové ikony,
- krátké cooldowny proti spamu,
- design musí fungovat bez voice chatu.

### R15 – Griefing

**Riziko:** Nevratná volba tower typu a společný socket dávají jednotlivci možnost poškodit celý run.

**Mitigace:**

- hold-to-confirm,
- krátké cancel window před odečtením,
- host-only není vhodný default,
- reportovatelný pattern úmyslných špatných voleb nelze vyřešit pouze designem,
- v premade party lze pravidla zjednodušit; public matchmaking potřebuje větší ochranu.

### R16 – Latency při stavbě

**Riziko:** Stání na hranici zóny v lockstep co-opu může klientovi ukazovat progress, který sim odmítne nebo později opraví.

**Mitigace:**

- zóna s hysteresis: menší enter radius, větší exit radius,
- progress potvrzuje sim,
- UI rozlišuje predicted a confirmed contribution pouze minimálně,
- žádné frame-perfect požadavky,
- testy při 80, 150 a 250 ms simulované latency.

### R17 – Death spiral kvůli nutnosti stát

**Riziko:** Pokud zastavení téměř jistě zabíjí, stavba může být možná pouze po úplném vyčištění okolí. Pak se z crisis mechanic stane běžná odměna po boji.

**Mitigace:**

- stavební zona může poskytovat slabou, ne absolutní obrannou výhodu,
- nepřátelský spawn během stavby má přicházet čitelně,
- hrdinové musí mít možnost rotovat, kdo stojí a kdo kryje,
- progress se nezruší při krátkém vystoupení,
- playtest musí prokázat stavbu pod aktivním tlakem, ne pouze po vyčištění.

---

## 17. Acceptance criteria pro schválení plné roadmapy

Plná produkce rozšířených worldů, kontinentů, Castle stromů a dalších hrdinů se schválí pouze tehdy, pokud vertical slice splní alespoň:

1. **70 % testerů** označí kombinaci boje a stavby za zábavnější než variantu bez stavění.
2. Alespoň **60 % významných staveb** vznikne pod aktivním tlakem, ne pouze v bezpečném relax okně.
3. Tým využije alespoň dvě rozdílné strategie socketů napříč testy.
4. Žádný tower archetyp netvoří více než **50 % všech voleb**.
5. Každý ze čtyř hrdinů mění týmové chování při construction crisis.
6. Hráči dokážou po prohře správně pojmenovat hlavní příčinu v alespoň **75 % případů**.
7. Director zůstane uvnitř ekonomického budgetu **±25 %**.
8. Overgeared tým má na starším worldu měřitelně nižší TTK a damage taken než recommended tým.
9. Veřejná nebo no-voice skupina dokáže dokončit stavbu pomocí ping systému.
10. Technická stabilita: deterministic digest, lockstep shoda, bez dvojího odečtení gold, bez divergence construction progressu.

---

## 18. Doporučená implementační redukce původní Stage 7

### Původní Stage 7a – generator

**Nahradit:** jednou ručně navrženou mapou a datovým seznamem sockets.

### Původní Stage 7b – pathing a barricades

**Zmenšit:** předdefinované alternativní lane chování; žádná obecná kombinatorická kontrola `canPlace`.

### Původní Stage 7c – build mode a towers

**Nahradit:** interaction mode na socketu, 3 tower archetypy, team construction progress.

### Původní Stage 7d – traps a reactions

**Zrušit traps.** Statusy ponechat jen v omezeném rozsahu burning, frozen, shocked, stunned, slowed.

### Původní Stage 7e – upgrades, sell, caps, autopilot

- Upgrades Level 2–3 až po ověření Level 1.
- Sell zrušit.
- Demolish zrušit.
- Caps nahradit počtem dostupných sockets a Castle unlocky.
- Autopilot musí simulovat nejen volbu tower, ale i čas a riziko construction channelu; jinak balance měří nereálnou hru.

---

## 19. Aktuální rozhodnutí

### Schváleno

- Produktový směr: **Co-op Crisis Defense**.
- Předdefinovaná chytrá stavební místa.
- Stavba vyžaduje fyzickou přítomnost na místě.
- Týmové krytí během stavby.
- Movement pace testovat kolem snížení o 25 %.
- Jedno vylepšení odemyká další.
- Traps se ruší.
- Worldy mohou obsahovat několik kontinentů.
- Vertical slice se omezuje podle tohoto dokumentu.
- Stage 10 pilot se přesouvá před Stage 6b.
- Director čte permanent gear capacity, ale musí umožnit dominanci.
- Ekonomický zásah directoru maximálně přibližně ±20–25 %.
- Ekonomický framework zůstává zatím beze změny.
- Statusy: burning, frozen, shocked, stunned, slowed.
- Castle progression: 70–80 % horizontální, 20–30 % numerická.
- Stavby se nikdy neprodávají ani nebourají.
- Health bary pouze pro elity a bossy; objective bary pro důležité event jednotky.
- Procedurální build raster se ruší ve prospěch ručně definovaných sockets.

### Odloženo

- přesná tower nabídka pro každý socket,
- přesný build-time scaling,
- pravidla partial progress decay,
- gold contribution model,
- počet hráčů 2/3/4 jako primární target,
- veřejný matchmaking vs premade-first strategie,
- opravy zničených staveb,
- rozsah continent variation.

### Zrušeno pro vertical slice

- traps,
- volný build grid,
- prodej,
- demolish,
- procedurální map generator,
- široká reaction tabulka,
- health bary běžných nepřátel,
- všech 24 hrdinů,
- 30 legendary effects,
- plných pět Castle trees.

---

## 20. Finální produktová otázka

Vertical slice nemá dokázat, že umíme naprogramovat věže, sockets nebo director. Musí odpovědět:

> **Je pro tým skutečně zábavné riskovat pozici a společně držet stavební bod, zatímco zbytek hráčů kryje stavitele a současně hrozí jiná krize?**

Pokud ano, Petr's Batch má odlišitelnou identitu. Pokud ne, předdefinované sockets pouze zjednodušily technickou část, ale nevyřešily hlavní designový problém.
