import { describe, expect, it } from "vitest";
import { fbmNoise } from "./noise";

describe("vfx noise", () => {
  it("is seeded, fills [0, 1] and tiles", () => {
    const size = 64;
    const a = fbmNoise(size, 3);
    expect(fbmNoise(size, 3)).toEqual(a);
    expect(fbmNoise(size, 4)).not.toEqual(a);
    expect(Math.min(...a)).toBeCloseTo(0, 6);
    expect(Math.max(...a)).toBeCloseTo(1, 6);
    // the last column runs on into the first: neighbours across the seam differ as little as inside
    let seam = 0;
    let inside = 0;
    for (let j = 0; j < size; j++) {
      seam += Math.abs(a[j * size + size - 1]! - a[j * size]!);
      inside += Math.abs(a[j * size + 1]! - a[j * size]!);
    }
    expect(seam).toBeLessThan(inside * 2);
  });
});
