import { describe, expect, it } from "vitest";

import { diffRgba } from "./image-diff.mjs";

function solid(width, height, [r, g, b]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  }
  return data;
}

describe("diffRgba", () => {
  it("reports identical images as equal", () => {
    const a = solid(4, 3, [10, 20, 30]);
    const result = diffRgba(a, 4, 3, solid(4, 3, [10, 20, 30]), 4, 3);
    expect(result).toMatchObject({ equal: true, mismatched: 0, bbox: null });
  });

  it("counts a single changed channel and bounds it", () => {
    const a = solid(5, 5, [200, 200, 200]);
    const b = solid(5, 5, [200, 200, 200]);
    b[(2 * 5 + 3) * 4 + 1] = 201; // pixel (3,2), green +1
    const result = diffRgba(a, 5, 5, b, 5, 5);
    expect(result.equal).toBe(false);
    expect(result.mismatched).toBe(1);
    expect(result.bbox).toEqual({ x: 3, y: 2, width: 1, height: 1 });
    const o = (2 * 5 + 3) * 4;
    expect([...result.out.slice(o, o + 3)]).toEqual([255, 0, 0]);
  });

  it("never treats a size change as equal, even when the overlap matches", () => {
    const result = diffRgba(solid(4, 4, [1, 1, 1]), 4, 4, solid(4, 6, [1, 1, 1]), 4, 6);
    expect(result.mismatched).toBe(0);
    expect(result.sizeMismatch).toBe(true);
    expect(result.equal).toBe(false);
  });
});
