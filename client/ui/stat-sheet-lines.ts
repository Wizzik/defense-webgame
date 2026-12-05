import type { GameData } from "../../data/schema";
import { armorReduction, type HeroState } from "../../sim";
import { type Lang, type MessageKey, t } from "./i18n";

/** One line of the stat sheet: its name, its value as text and what it does (the hover help). */
/** The groups of the sheet, in order (Petr 2026-12-05: "setřídit, dle attack, defense, stats, others"). */
export const STAT_GROUPS = ["attributes", "defense", "attack", "spells", "utility"] as const;
export type StatGroup = (typeof STAT_GROUPS)[number];

export interface StatLine {
  key: string;
  group: StatGroup;
  /** The stat icon it shows (client/ui/stat-icons.ts). */
  icon: string;
  name: string;
  value: string;
  help: string;
}

/** The group of each sheet line; a key missing here is utility. */
const GROUP_OF: Record<string, StatGroup> = {
  str: "attributes", agi: "attributes", int: "attributes", primary: "attributes",
  maxHp: "defense", regen: "defense", armor: "defense", damageTaken: "defense", dodge: "defense", thorns: "defense",
  damage: "attack", attackSpeed: "attack", critChance: "attack", critDamage: "attack", lifesteal: "attack",
  spellPower: "spells", cooldown: "spells", ultimate: "spells", area: "spells",
};

/** The icon of a sheet line whose key is not an item stat's id. */
const ICON_OF: Record<string, string> = {
  maxHp: "hp", cooldown: "cooldownSpeed", ultimate: "ultimateCooldown", area: "areaSize",
};

const pct = (share: number): string => `${Math.round(share * 1000) / 10} %`;
const one = (n: number): string => String(Math.round(n * 10) / 10);

/**
 * Every parameter of a hero with his gear, passives and level (Petr 2026-12-05: "seznam všech parametrů z itemu atd a
 * při najetí na ně vysvětlení co znamenají"), in the order of the sheet: attributes, defence, attack, spells, the rest.
 */
export function statLines(data: GameData, hero: HeroState, lang: Lang): StatLine[] {
  const c = data.constants;
  const rules = data.rules.hero;
  const s = hero.stats;
  const g = hero.gear;
  const str = hero.str + g.str;
  const agi = hero.agi + g.agi;
  const int = hero.int + g.int;
  const line = (key: string, value: string, vars: Record<string, string | number> = {}): StatLine => ({
    key, value, group: GROUP_OF[key] ?? "utility", icon: ICON_OF[key] ?? (key === "primary" ? hero.def.primary : key), name: t(lang, `sheet.${key}` as MessageKey), help: t(lang, `sheet.${key}.help` as MessageKey, vars),
  });
  const primary = hero.def.primary;
  return [
    line("str", String(Math.round(str)), { hp: c.strHitPointBonus, regen: rules.regenPerStr }),
    line("agi", String(Math.round(agi)), { armor: c.agiDefenseBonus, speed: one(c.agiAttackSpeedBonus * 100) }),
    line("int", String(Math.round(int)), { power: one(rules.spellPowerPerInt * 100), cd: one(rules.cooldownSpeedPerInt * 100) }),
    line("primary", t(lang, `sheet.attr.${primary}` as MessageKey), { bonus: c.primaryAttackBonus }),
    line("maxHp", String(Math.round(s.maxHp))),
    line("regen", one(s.regenPerSecond)),
    line("armor", one(s.armor), { less: pct(armorReduction(s.armor, c.defenseArmor)) }),
    line("damageTaken", pct(1 - s.damageTakenScale)),
    line("dodge", pct(s.dodge)),
    line("thorns", pct(s.thorns)),
    line("damage", `${Math.round(s.damageMin)}-${Math.round(s.damageMax)}`),
    line("attackSpeed", one(1 / s.attackIntervalSeconds)),
    line("critChance", pct(s.critChance)),
    line("critDamage", `x${one(1 + s.critDamage)}`),
    line("lifesteal", pct(g.lifesteal)),
    line("spellPower", `x${(Math.round(s.spellPower * 100) / 100).toFixed(2)}`),
    line("cooldown", `+${pct(1 / s.cooldownScale - 1)}`),
    line("ultimate", `+${pct(1 / s.ultimateScale - 1)}`),
    line("area", `+${pct(s.areaScale - 1)}`),
    line("moveSpeed", String(Math.round(s.moveSpeed))),
    line("magicFind", pct(g.magicFind)),
    line("goldFind", `+${pct(g.goldFind + hero.passive.gold)}`),
    line("magnet", `+${Math.round(g.magnet + hero.passive.magnet)}`),
  ];
}
