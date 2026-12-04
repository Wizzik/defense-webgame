# Petr's crisis ideas, mechanics (2026-12-03, word for word, blank lines removed; backlog, not a spec)

3. Nejdůležitější mechanika: více krizí současně
Tohle bych považoval za samotné srdce hry.
Nestačí náhodně generovat eventy. Musí vznikat situace, kdy tým musí skutečně rozhodovat o prioritách.
Představ si mapu se třemi hlavními přístupovými cestami:
Příklad krizové situace
SEVER
Obléhací beranidlo
01:30
Nutné zničit před útokem na bránu.
VÝCHOD
Magický rituál
02:40
Nepřátelé budou silnější.
ZÁPAD
Karavan
03:20
Získání velkého množství materiálů.
HRAD
Běžná invaze
ACTIVE
Barikády jsou pod útokem.
Možné rozhodnutí čtyřčlenného týmu:
Hráč	Úkol
1	Zůstává u hradu
2	Ničí beranidlo
3	Deaktivuje rituál
4	Pomáhá s rituálem
Karavan je obětován.
Tohle rozhodnutí má mít důsledky. Neexistuje ideální řešení všech krizí.
Důležité je, aby se situace pokaždé trochu měnila. Někdy bude kritický hrad, jindy bude výhodnější riskovat jeho obranu a vyřešit krizi venku.
4. Ping systém – udělal bych ho jako v LoL/Dota, ale s příkazy
Nestačí pouze pingnout místo. Hráči musí být schopni rychle sdělit, co potřebují.
Doporučil bych radiální menu:
Navrhované pingy:
Ping	Význam
Danger	Tady je kritická hrozba
Defend	Braňte toto místo
Assist	Potřebuji pomoc
Attack	Zaútočte na tento cíl
On my way	Jdu tam
Retreat	Stáhněte se
Repair	Opravte barikádu
Interact	Aktivujte mechanismus
Další důležitá funkce: Ping by měl být propojený s eventem. Když někdo označí nekromantický rituál, ostatní uvidí nejen značku, ale také počet zbývajících krystalů a stav eventu.
Hráči tak nemusí neustále otevírat mapu.
5. Singleplayer – helper jako skutečný spoluhráč
Tohle je podle mě obrovská příležitost. Nechtěl bych, aby helper byl jen další NPC, které automaticky bojuje.
Hráč by měl mít možnost mu zadávat strategické příkazy.
Představoval bych si jednoduché taktické menu:
COMPANION COMMAND
READY
Sir Aldric
Guardian · HP 850/850
Waiting for orders
Co má helper dělat?
Defend
Bránit hrad
Attack
Zaútočit na cíl
Repair
Opravovat obranu
Move
Jít na označené místo
Collect
Sbírat suroviny
Follow
Následovat hráče
Priority
Combat
Defensive
Risk tolerance
Medium
Co bych helperovi dovolil?
- Opravovat barikády a stavby.
- Zabíjet slabší nepřátele.
- Připravovat pasti.
- Doprovázet karavan.
- Bránit konkrétní vstup do hradu.
- Aktivovat mechanismy.
- Pomáhat hráči při krizových eventech.
Zajímavá mechanika: Helper má omezenou schopnost samostatného rozhodování. Pokud hráč zadá příkaz Defend, bude bránit určenou oblast, ale při opravdu kritickém eventu může upozornit:
„Commander! The eastern barricade is under heavy attack. Should I abandon my position?“
Hráč tak musí rozhodnout.
6. Další mechanika: Eventy, které se vzájemně ovlivňují
Tohle bych přidal až po základních eventech.
Nejzajímavější krizové situace vzniknou kombinací dvou událostí.
Kombinace	Výsledek
Lesní požár + karavan	Karavan uvízne v ohni
Nekromant + hnízdo nestvůr	Nekromant oživuje pavouky
Wyverna + magická bouře	Wyverna ztrácí kontrolu a útočí náhodně
Poškozený most + obléhání	Nepřátelé získají novou cestu
Korupce + portál	Portál produkuje silnější monstra
Uprchlíci + asasíni	Asasíni se snaží infiltrovat mezi civilisty
Meteor + krystalový důl	Důl je nestabilní, ale nabízí vzácné suroviny
Magická věž + bouře	Věž může být přetížena a explodovat
Tím docílíš toho, že stejné eventy nebudou působit pokaždé stejně.
7. Jak bych to rozložil během jednoho 16minutového kola
Navázal bych na tvoji současnou strukturu fází a přidal dynamický krizový systém.
16-minute survival session
8. 0:00–3:00 — Preparation
   Stavění barikád, pastí a věží. První menší krize.
   Low pressure
9. 3:00–6:00 — First complications
   Dva současné eventy. Hráči začínají opouštět obranu.
   Medium pressure
10. 6:00–10:00 — Escalation
   Tři eventy současně, kombinace nepřátel a environmentálních problémů.
   High pressure
11. 10:00–13:00 — Critical decisions
   Velká krize, obléhání nebo katastrofa. Hráči musí obětovat část zdrojů či obrany.
   Critical pressure
12. 13:00–16:00 — Final siege
   Všechny následky předchozích rozhodnutí se projeví. Finální útok a boss.
   Maximum pressure
Nemusíš ale každou minutu spouštět nový event. Některé by měly vznikat náhodně a jiné jako přímý následek toho, že hráči něco zanedbali.
8. Co bych implementoval jako první – MVP
Nedělal bych rovnou všech 30 eventů. Nejdříve bych ověřil, zda samotná kooperativní mechanika funguje.
Moje první šestice:
Event	Co testuje
Obléhací beranidlo	Prioritizaci obrany
Nekromantický rituál	Rozdělení hráčů
Zásobovací karavan	Doprovod a eskortu
Lesní požár	Environmentální krizi
Sabotéři	Rychlou reakci
Probuzení golema	Koordinovaný boss fight
A k tomu:
- Ping systém.
- Event tracker.
- Helper command menu pro singleplayer.
- Možnost nechat event selhat.
- Dynamické následky selhání.
- Zobrazení priorit a zbývajícího času.
Jedna zásadní designová rada: Nedělej z každého eventu časovanou povinnost. Pokud hráči musí splnit všechno, hra se změní v hektický seznam úkolů. Některé události musí být dobrovolné, některé musí mít dlouhodobé následky a některé musí být možné vyřešit jen částečně.
9. Můj návrh na unikátní identitu hry
Zavedl bych systém nazvaný Castle Crisis Director.
Ten by průběžně sledoval:
- Kolik hráčů je u hradu.
- Jak moc jsou poškozené barikády.
- Kolik je dostupných zdrojů.
- Jaké eventy už proběhly.
- Které části mapy jsou nechráněné.
- Jak si hráči vedou.
Podle toho by vybíral další krize.
Například: Jestliže všichni hráči neustále zůstávají u hradu, Director může nabídnout výhodnou, ale časově omezenou příležitost mimo hrad. Pokud naopak všichni běhají po mapě, může přijít nečekaný útok na bránu.
Ne jako umělé trestání hráčů, ale jako vytváření zajímavých rozhodnutí.
A to nejdůležitější: chtěl bych, aby po skončení každého kola hráči diskutovali o tom, co měli udělat jinak. „Měli jsme nechat jednoho člověka u severní brány.“ „Neměli jsme zachraňovat karavan.“ „Příště musíme poslat helpera na opravy.“
To je přesně ten druh zážitku, kvůli kterému se lidé vracejí hrát znovu.
