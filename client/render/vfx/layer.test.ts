import { describe, expect, it } from "vitest";
import { crossStrip } from "./geometry";
import { writeBeam3 } from "./layer";

describe("vfx beam", () => {
  it("puts a strip's ends on A and B, wherever they are", () => {
    const m = new Float32Array(16);
    expect(writeBeam3(m, 0, 10, 0.7, -4, 13, 0.7, 0, 0.5)).toBe(true);
    const pos = crossStrip().getAttribute("position");
    let minD = Infinity;
    let maxD = Infinity;
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const wx = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
      const wy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
      const wz = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
      minD = Math.min(minD, Math.hypot(wx - 10, wy - 0.7, wz + 4));
      maxD = Math.min(maxD, Math.hypot(wx - 13, wy - 0.7, wz));
    }
    expect(minD).toBeLessThan(0.2);
    expect(maxD).toBeLessThan(0.2);
  });
});
