import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { describe, it } from 'node:test';
import { deflateSync } from 'node:zlib';
import { comparePNG, crc32, decodePNG, encodePNG } from '../../scripts/png.mjs';

const image = (width, height, fill) => {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set(fill(i % width, Math.floor(i / width)), i * 4);
  return { width, height, data };
};

describe('png codec (visual tests)', () => {
  it('computes the standard CRC-32', () => {
    assert.equal(crc32(Buffer.from('123456789')), 0xcbf43926);
  });

  it('round-trips RGBA pixels', () => {
    const img = image(7, 5, (x, y) => [x * 30, y * 50, (x + y) * 10, 255 - x]);
    const back = decodePNG(encodePNG(img));
    assert.equal(back.width, 7);
    assert.equal(back.height, 5);
    assert.deepEqual([...back.data], [...img.data]);
  });

  it('decodes RGB rows with every filter type', () => {
    // a 3x5 RGB image, one row per filter (none, sub, up, average, paeth), built by hand
    const width = 3;
    const rows = [
      [0, 10, 20, 30, 40, 50, 60, 70, 80, 90],
      [1, 5, 5, 5, 1, 1, 1, 1, 1, 1],
      [2, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [3, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [4, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ];
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(rows.length, 4);
    ihdr[8] = 8;
    ihdr[9] = 2;
    const chunk = (name, body) => {
      const head = Buffer.alloc(8);
      head.writeUInt32BE(body.length, 0);
      head.write(name, 4, 'latin1');
      const crc = Buffer.alloc(4);
      crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
      return Buffer.concat([head, body, crc]);
    };
    const png = Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(Buffer.from(rows.flat()))),
      chunk('IEND', Buffer.alloc(0)),
    ]);
    const { data } = decodePNG(png);
    const px = (x, y) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 3)];
    assert.deepEqual(px(0, 0), [10, 20, 30]);
    assert.deepEqual(px(2, 1), [7, 7, 7]); // sub: 5, then +1, +1
    assert.deepEqual(px(0, 2), [6, 6, 6]); // up: row above + 1
    assert.deepEqual(px(0, 3), [3, 3, 3]); // average of left (0) and up (6)
    assert.deepEqual(px(1, 4), [5, 5, 5]); // paeth: left 3, up 5, corner 3 -> up
  });

  it('counts changed pixels with a tolerance and marks a size change', () => {
    const a = image(4, 4, () => [100, 100, 100, 255]);
    const b = image(4, 4, (x, y) => (x === 0 && y === 0 ? [200, 100, 100, 255] : x === 1 && y === 0 ? [110, 100, 100, 255] : [100, 100, 100, 255]));
    const cmp = comparePNG(a, b, { threshold: 24 });
    assert.equal(cmp.diffPixels, 1);
    assert.equal(cmp.sameSize, true);
    const taller = comparePNG(a, image(4, 5, () => [100, 100, 100, 255]));
    assert.equal(taller.sameSize, false);
    assert.equal(taller.diffPixels, 4);
  });
});
