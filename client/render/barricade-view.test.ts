import { describe, expect, it } from "vitest";
import { fenceTurn } from "./barricade-view";

/** The sim direction of the fence's local x and of its face (local +z) for a turn. */
const along = (t: number): [number, number] => [Math.cos(t), Math.sin(t)];
const face = (t: number): [number, number] => [Math.sin(t), -Math.cos(t)];

describe("fenceTurn", () => {
  it("lays the fence along a slanted gate and faces it out (the Thorn Crown's north-east gate)", () => {
    // the gate at 54 degrees: its palisade runs along the tangent (-sin 54, cos 54)
    const r: [number, number] = [Math.cos((54 * Math.PI) / 180), Math.sin((54 * Math.PI) / 180)];
    const t = fenceTurn(-r[1], r[0], r[0], r[1]);
    const [x, y] = along(t);
    expect(Math.abs(x * r[0] + y * r[1])).toBeLessThan(1e-9);
    const [fx, fy] = face(t);
    expect(fx * r[0] + fy * r[1]).toBeCloseTo(1, 9);
  });

  it("faces out on every axis gate whichever way the palisade runs", () => {
    for (const [ex, ey, rx, ry] of [[1, 0, 0, 1], [-1, 0, 0, 1], [0, -1, 1, 0], [0, 1, -1, 0], [1, 0, 0, -1]] as const) {
      const [fx, fy] = face(fenceTurn(ex, ey, rx, ry));
      expect(fx * rx + fy * ry, `${ex},${ey}`).toBeCloseTo(1, 9);
    }
  });
});
