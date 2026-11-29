import { type Rgb, rgb } from "./fx/instances";

/**
 * The elements of the spells, shared by the ability icons (`icon`, a CSS colour) and the spell effects (`fx`: the
 * glow, the dimmer edge colour, the smoke and the dark scorch), so an icon and its spell match (Petr, 2026-11-29).
 */
export const ELEMENT_IDS = [
  "earth", "nature", "shadow", "bone", "soul", "storm", "heal", "spirit", "mist", "spark", "fire", "blood", "rot",
  "water", "frost", "holy", "steel", "arcane",
] as const;
export type ElementId = (typeof ELEMENT_IDS)[number];

interface ElementColors {
  /** The icon colour (CSS). */
  icon: string;
  /** Effects: the bright glow, the edge, the smoke's light tone, the scorch on the floor. */
  primary: number;
  secondary: number;
  smoke: number;
  scorch: number;
}

export const ELEMENTS: Readonly<Record<ElementId, ElementColors>> = {
  earth: { icon: "#c9b48f", primary: 0xffd8a0, secondary: 0x9a6a3a, smoke: 0x8c7356, scorch: 0x2a1d10 },
  nature: { icon: "#8fd694", primary: 0xc8ffb0, secondary: 0x3fae4f, smoke: 0x6f8f5a, scorch: 0x13240f },
  shadow: { icon: "#b79cff", primary: 0xe0d0ff, secondary: 0x6a3cd8, smoke: 0x3a2d55, scorch: 0x120a22 },
  bone: { icon: "#e3dcc2", primary: 0xfffbe6, secondary: 0x6fd9b0, smoke: 0x8f8a78, scorch: 0x10201a },
  soul: { icon: "#9fe0c4", primary: 0xd8fff0, secondary: 0x1fb88a, smoke: 0x40685c, scorch: 0x06201a },
  storm: { icon: "#7fd8ff", primary: 0xeefaff, secondary: 0x2f9dff, smoke: 0x5a6a80, scorch: 0x0a1628 },
  heal: { icon: "#6fb7ff", primary: 0xe0f2ff, secondary: 0x3f8fff, smoke: 0x6a88a8, scorch: 0x0a1a30 },
  spirit: { icon: "#a8c8ff", primary: 0xeef4ff, secondary: 0x6f8fff, smoke: 0x6a7898, scorch: 0x0e1430 },
  mist: { icon: "#c9b8ff", primary: 0xf0eaff, secondary: 0x8f6fff, smoke: 0x7a7090, scorch: 0x16102a },
  spark: { icon: "#ffe36e", primary: 0xfffbe0, secondary: 0xffb020, smoke: 0x8a7a5a, scorch: 0x2a1c06 },
  fire: { icon: "#ff6b74", primary: 0xffe08a, secondary: 0xff3a10, smoke: 0x4a3a34, scorch: 0x1e0a04 },
  blood: { icon: "#e2475a", primary: 0xffb0b8, secondary: 0xc8102e, smoke: 0x4a2a2e, scorch: 0x22040a },
  rot: { icon: "#b5cf62", primary: 0xeaff9a, secondary: 0x7a9a10, smoke: 0x5a6438, scorch: 0x141a04 },
  water: { icon: "#4fc3f7", primary: 0xd8f6ff, secondary: 0x1a8fd8, smoke: 0x6a8ea8, scorch: 0x041826 },
  frost: { icon: "#c4f1ff", primary: 0xffffff, secondary: 0x5fc8ff, smoke: 0xb8d8e8, scorch: 0x10283a },
  holy: { icon: "#ffd97a", primary: 0xfffae0, secondary: 0xffc030, smoke: 0x9a8a6a, scorch: 0x2a2008 },
  steel: { icon: "#c3ccd6", primary: 0xffffff, secondary: 0x8fa0b8, smoke: 0x707880, scorch: 0x14181e },
  arcane: { icon: "#d18cff", primary: 0xf6e0ff, secondary: 0xa040ff, smoke: 0x5a3a70, scorch: 0x1a0828 },
};

/** Linear rgb of an element's effect colours, made once. */
export interface Palette {
  readonly primary: Rgb;
  readonly secondary: Rgb;
  readonly smoke: Rgb;
  readonly scorch: Rgb;
}

const PALETTES = new Map<ElementId, Palette>();

export function palette(element: ElementId): Palette {
  let p = PALETTES.get(element);
  if (!p) {
    const e = ELEMENTS[element];
    p = { primary: rgb(e.primary), secondary: rgb(e.secondary), smoke: rgb(e.smoke), scorch: rgb(e.scorch) };
    PALETTES.set(element, p);
  }
  return p;
}
