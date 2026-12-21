/**
 * Pixel comparison for the visual parity run.
 *
 * `diffRgba` is a pure function over RGBA byte arrays (unit-tested in Node).
 * `comparePngs` runs it inside Chromium, which decodes the PNGs losslessly
 * on a canvas, so no image library is needed. Any differing pixel counts:
 * there is no tolerance, and nothing is masked.
 */

/**
 * Compare two RGBA images. Sizes may differ: the overlap is compared and the
 * size difference reported. Returns mismatched pixel count, bounding box of
 * the differences, and an RGBA diff image (overlap size) where unchanged
 * pixels are a faded copy of `a` and changed pixels are solid red.
 */
export function diffRgba(a, aWidth, aHeight, b, bWidth, bHeight) {
  const width = Math.min(aWidth, bWidth);
  const height = Math.min(aHeight, bHeight);
  const out = new Uint8ClampedArray(width * height * 4);
  let mismatched = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ia = (y * aWidth + x) * 4;
      const ib = (y * bWidth + x) * 4;
      const o = (y * width + x) * 4;
      const same =
        a[ia] === b[ib] &&
        a[ia + 1] === b[ib + 1] &&
        a[ia + 2] === b[ib + 2] &&
        a[ia + 3] === b[ib + 3];
      if (same) {
        const gray = (a[ia] * 0.3 + a[ia + 1] * 0.59 + a[ia + 2] * 0.11) | 0;
        const faded = 255 - ((255 - gray) >> 2);
        out[o] = faded;
        out[o + 1] = faded;
        out[o + 2] = faded;
      } else {
        mismatched++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        out[o] = 255;
        out[o + 1] = 0;
        out[o + 2] = 0;
      }
      out[o + 3] = 255;
    }
  }
  const sizeMismatch = aWidth !== bWidth || aHeight !== bHeight;
  return {
    mismatched,
    sizeMismatch,
    sizes: { a: [aWidth, aHeight], b: [bWidth, bHeight] },
    bbox:
      maxX < 0
        ? null
        : { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 },
    equal: mismatched === 0 && !sizeMismatch,
    width,
    height,
    out,
  };
}

/**
 * Compare two PNG buffers using a Playwright page (any page; about:blank is
 * fine). Returns the diffRgba summary plus `diffPng` (Buffer) when unequal.
 */
export async function comparePngs(page, pngA, pngB) {
  const result = await page.evaluate(
    async ([src, a64, b64]) => {
      const diff = new Function(`return (${src})`)();
      const decode = async (b64png) => {
        const blob = await (await fetch(`data:image/png;base64,${b64png}`)).blob();
        const bitmap = await createImageBitmap(blob, {
          colorSpaceConversion: "none",
          premultiplyAlpha: "none",
        });
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext("2d", { colorSpace: "srgb" });
        ctx.drawImage(bitmap, 0, 0);
        return {
          w: bitmap.width,
          h: bitmap.height,
          data: ctx.getImageData(0, 0, bitmap.width, bitmap.height).data,
        };
      };
      const [A, B] = await Promise.all([decode(a64), decode(b64)]);
      const r = diff(A.data, A.w, A.h, B.data, B.w, B.h);
      let diffPng = null;
      if (!r.equal && r.width > 0 && r.height > 0) {
        const canvas = new OffscreenCanvas(r.width, r.height);
        canvas
          .getContext("2d")
          .putImageData(new ImageData(r.out, r.width, r.height), 0, 0);
        const blob = await canvas.convertToBlob({ type: "image/png" });
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let bin = "";
        for (let i = 0; i < bytes.length; i += 0x8000) {
          bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        }
        diffPng = btoa(bin);
      }
      const { out: _out, ...summary } = r;
      return { ...summary, diffPng };
    },
    [diffRgba.toString(), pngA.toString("base64"), pngB.toString("base64")],
  );
  return {
    ...result,
    diffPng: result.diffPng ? Buffer.from(result.diffPng, "base64") : null,
  };
}
