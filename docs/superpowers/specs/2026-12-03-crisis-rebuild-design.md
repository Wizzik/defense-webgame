---
stav: schváleno 2026-12-03
základ: main f48f15c, PR 64
---
# Návrh přestavby: krizový co-op

Značky: **[Ty]** = tvoje rozhodnutí. **[Já]** = moje volba, můžeš ji změnit.

## 1. Proč a co
Skupina hrdinů brání hradby a vybíhá ven řešit krize. Nestihne všechno, takže volí, co obětuje. **[Ty]**

**Úspěch:** po kole se hráči baví o tom, co měli rozhodnout jinak.

**Selhání:** nejlepší taktika je stát uvnitř a jen střílet, nebo je stavění jen čekání v kruhu.

## 2. Jak to postavit
- **Přestavba dnešní hry. [Ty]** Jedna sada pravidel. Hra ale bude po dobu přestavby nevyvážená.
- Nový režim vedle dnešní hry: snadné srovnání, ale dvojí údržba. Nevybráno.
- Začít od nuly: znovu souboj i hra po síti. Nevybráno.

Dnešní verzi označíme v gitu značkou `classic-2026-11-30`, aby šla spustit pro srovnání. **[Já]**

Každý krok má vlastní větev. Do `main` jde až na tvé slovo, protože odtud se hra sama nasazuje. **[Já]**

## 3. Pravidla

### Hrad a hradby
- Hrad nemá HP. **[Ty]**
- Hradby tvoří kruh kolem hradu se třemi bránami: sever, východ, západ. Poloměr asi 700, dnešní mapa má 6000 × 6000. **[Já]**
- V každé bráně je jedna barikáda. Nepřátelé ji ničí, samotná zeď je nezničitelná. **[Já]**
- „Uvnitř“ je každý nepřítel za hradbami. Když jich je uvnitř **50 najednou**, hrad padne. **[Ty]**
- Zabitý nebo vytlačený nepřítel se přestane počítat. **[Ty]**
- Běžný nepřítel = 1, elita = 3, boss = 10. **[Já]**
- Při 50 začne odpočet 5 sekund. Když počet klesne pod 50, odpočet se zruší. **[Já]**
- Počítadlo je pořád vidět. Varuje při 25 a 40. **[Já]**
- Při pádu všech hráčů se prohrává jako dnes. Vítězí se poražením finálního bosse, taky jako dnes. **[Já]**

### Nepřátelé
- Hlavní proud jde k nejbližší bráně a útočí na barikádu. Menší část jde po hráčích. **[Ty]** Poměr zůstane podle dnešních `hunterShare`. **[Já]**
- Ruší se pravidlo, že hráč u hradu přitáhne všechny nepřátele (`heroDefendRange`). **[Já]**
- Uvnitř jdou po nejbližším hráči. Když tam žádný není, obsadí střed. **[Já]**

### Tempo
- O 25 %: pohyb hráčů a nepřátel ×0,75, cooldowny spellů ×1,25, pauzy mezi útoky nepřátel ×1,25. **[Ty]**
- Základní útok hráče, dash a blink beze změny. **[Já]**
- Platí i pro bosse a jejich spelly. Varovné kruhy zůstanou stejně dlouhé, takže na úhyb bude spíš méně prostoru. Ověří se v kroku 1. **[Já]**
- Počet nepřátel se upraví po prvním testu. **[Já]**
- Délka kola zůstává, finální boss v 16:40. **[Ty]**

### Barikády a věže
- Barikáda se po zničení opraví za zlato a stáním u ní. Je levnější než nová. **[Já]**
- Tři místa pro věže, jedno u každé brány. Na výběr Mrazivá, Blesková a Balista. Volba je na celé kolo. **[Já, podle PR 64]**
- Stavba: 5–7 s, jen když u ní stojí živý hráč. Víc hráčů staví rychleji: 1×, 1,6×, 2×, 2,3×. Po odchodu se zastaví, po 10 s pomalu klesá. **[Já, podle PR 64]**
- Žádný prodej, bourání ani pasti. **[Ty, PR 64]**
- Zlato na stavbu platí hráč, který ji začal. Ostatní neplatí. **[Já]**

### Truhly a itemy
- Truhla stojí zlato a nabídne 3 karty se spelly, stejně jako při levelu. Když už není co zlepšit, nabídne atribut. **[Ty + Já]**
- Z truhel nepadají itemy. **[Ty]**
- Trvalé itemy: z bossů (už dnes), nově z eventů a výher. **[Ty]** Jeden za splněný event, jeden za výhru. **[Já]**
- Dnešní itemy a uložené postupy zůstanou. **[Já]**
- Efekty na hrad se převedou **[Já]**:

| Dnes | Nově |
|---|---|
| hrad dostává menší poškození | barikády dostávají menší poškození |
| zlato léčí hrad | zlato opravuje nejpoškozenější barikádu |
| ty a hrad jste chvíli nezranitelní | ty a barikády jste chvíli nezranitelní |

### Krize
- Nejvýš jedna hlavní krize a k ní běžný útok. Jednou za kolo volba mezi dvěma. **[Ty]**
- Každá má varování, volbu, důsledek při selhání a možnost nápravy. **[Já, podle PR 64]**
- **Beranidlo:** míří k jedné bráně. Při ignorování zničí barikádu a otevře průchod. **[Ty]**
- **Karavan:** stojí mimo hradby a je pod útokem. Doprovod přinese zlato a jeden trvalý item. Při ignorování jen přijdeš o odměnu. **[Ty + Já]**
- Ve volbě přijdou ve stejnou chvíli na opačných stranách. Časy a vzdálenosti se naladí tak, aby dva hráči obě těžko stihli. **[Já]**
- Pingy hned: Danger, Defend, Assist, On my way, Retreat, Repair. Ping na krizi ukáže její stav. **[Ty + Já]**

### Lab
- Obrazovka v menu. Vybereš hrdinu, úroveň, spelly, itemy, nepřítele a počet. **[Já]**
- Ukazuje **[Ty]**:
  - DPS celkem a podle spellů
  - čas do smrti nepřítele
  - čas do smrti hráče
  - cooldowny, dosah, plochu
  - kolik nepřátel spell zasáhne
- Později: výdrž barikády, DPS věží a čas do 50 nepřátel uvnitř. **[Já]**
- Používá stejnou simulaci jako hra, takže čísla souhlasí. Čísla v Labu měníš jen na zkoušku. Hodnoty do hry ukládá až úprava `design/*.yaml`. **[Já]**

### Hrdinové
- Čtyři první: Stonehorn, Frostweaver, Arcfang, Gravecaller. **[Já]** PR 64 má místo Stonehorna Ashsinger, ale potom by chyběl bojovník zblízka.
- Každý má vlastní hlavní mechaniku a dva buildy. **[Ty]** Návrh každého hrdiny ti dám předem. **[Já]**
- Ostatních 20 hrdinů zůstane hratelných. **[Ty + Já]**

## 4. Co se teď nedělá
- plná Castle progression, nové worldy a kontinenty, další hrdinové
- 30 legendary efektů, složitý merchant, velký stat sheet
- mnoho boss modifiers, úplné globální statusy, director podle gear capacity
- sólo pomocník s příkazy, kombinace eventů, vlny draků **[Já]**

Hraje se jen world 1. **[Já]** Worldy 2–5 se zamknou, protože pro ně nejsou hradby. Uložený postup se nesmaže.

## 5. Kroky
Po každém kroku hraješ a rozhodneš, jestli pokračovat.

| # | Krok | Hotovo, když |
|---|---|---|
| 1 | Tempo a malý Lab | změříš hrdinu proti nepříteli a vyzkoušíš tempo 0,85 / 0,75 / 0,65 |
| 2 | Hrdinové | jeden je zábavný, potom čtyři hrdinové se dvěma buildy |
| 3 | Hradby | tři brány, barikády, počítadlo 50, autopilot umí bránit |
| 4 | Stavění a pingy | tři věže a opravy fungují i po síti |
| 5 | Krize a odměny | beranidlo, karavan, volba mezi nimi, nové truhly a itemy |
| 6 | Boss a čitelnost | boss mění chování při 50 % HP, po prohře vidíš příčinu |
| 7 | Tempo kola a statistiky | růst, vrchol, klid; damage meter skupiny a report |

Hrad s HP se ruší až v kroku 3. Do té doby hra funguje jako dnes.

Zásobník eventů: rituál, sabotéři, požár a golem jsou další na řadě. Zbylé nápady zůstávají v `2026-12-03-crisis-ideas-events.md`.

## 6. Kdy zastavit nebo změnit směr
- Stavění popisujete jako čekání v kruhu.
- Nejlepší je zůstat všichni uvnitř, nebo jeden hrdina čistí hrad sám.
- Volba mezi krizemi je pokaždé stejná.
- Po prohře nevíte, proč jste prohráli.

## 7. Technické podmínky
- Nová pravidla patří do `sim/` a čísla do `design/*.yaml`. Výsledek musí být stejný u všech hráčů. Po změně pravidel se mění kontrolní otisk (`sim:digest`).
- Verze síťového protokolu se zvýší. Staří a noví klienti se nesmí spojit.
- `npm run check` musí projít před každým commitem.
- Texty ve hře jsou anglicky.

## 8. Co se stane s plánem v gitu
- Framework z PR 64 zůstává podkladem. Tento návrh má přednost, kde se liší.
- Roadmapa batch 4 se přepíše do sedmi kroků. Původní stage 1 (rychlé opravy) se přidá ke kroku 2. Zbylé věci z ostatních stage se odloží.
- Nic se nesloučí do `main` bez tvého slova.
