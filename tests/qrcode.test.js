import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LEVELS,
  alignmentPositions,
  dataCodewords,
  encodeQR,
  formatBits,
  functionModules,
  gfMultiply,
  maskAt,
  modulesToPath,
  rawDataModules,
  rsDivisor,
  rsRemainder,
  versionBits,
} from '@klaveriuzent/essential-ui-core/QRCode/qrUtils.js';

/** Byte-mode capacity, as listed in the spec's capacity table. */
const byteCapacity = (v, l) => Math.floor((dataCodewords(v, l) * 8 - 4 - (v <= 9 ? 8 : 16)) / 8);

/**
 * A small reader for the symbols the encoder makes, written apart from it: reads the format
 * information, unmasks, collects the codewords, undoes the interleaving, checks every block with
 * Reed-Solomon syndromes (polynomial evaluation, not the encoder's division) and parses byte mode.
 */
function readQR(modules) {
  const size = modules.length;
  const version = (size - 17) / 4;
  let bits = 0;
  const at = (x, y) => (modules[y][x] ? 1 : 0);
  const fmt = [];
  for (let i = 0; i <= 5; i++) fmt[i] = at(8, i);
  fmt[6] = at(8, 7);
  fmt[7] = at(8, 8);
  fmt[8] = at(7, 8);
  for (let i = 9; i < 15; i++) fmt[i] = at(14 - i, 8);
  fmt.forEach((b, i) => (bits |= b << i));
  // the copy next to the other two finders must agree
  let copy = 0;
  for (let i = 0; i < 8; i++) copy |= at(size - 1 - i, 8) << i;
  for (let i = 8; i < 15; i++) copy |= at(8, size - 15 + i) << i;
  assert.equal(copy, bits, 'both format copies match');
  const mask = ((bits ^ 0x5412) >>> 10) & 7;
  const level = { 1: 'L', 0: 'M', 3: 'Q', 2: 'H' }[(bits ^ 0x5412) >>> 13];
  assert.equal(formatBits(level, mask), bits, 'format bits carry a valid BCH code');

  const isFunction = functionModules(version);
  const raw = [];
  let cur = 0;
  let n = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (isFunction[y][x]) continue;
        const bit = modules[y][x] !== maskAt(mask, x, y);
        cur = (cur << 1) | (bit ? 1 : 0);
        if (++n % 8 === 0) {
          raw.push(cur);
          cur = 0;
        }
      }
    }
  }

  const total = Math.floor(rawDataModules(version) / 8);
  const eccTotal = total - dataCodewords(version, level);
  // The block count is not read from the encoder's tables: try every count that divides the ecc
  // total and keep the one whose blocks all have zero Reed-Solomon syndromes.
  for (let b = 1; b <= 81; b++) {
    if (eccTotal % b !== 0) continue;
    const eccLen = eccTotal / b;
    const numShort = b - (total % b);
    const shortLen = Math.floor(total / b);
    // padded blocks of shortLen + 1; short blocks have an empty slot where their data ends
    const blocks = Array.from({ length: b }, () => []);
    let k = 0;
    for (let i = 0; i <= shortLen; i++) {
      for (let j = 0; j < b; j++) {
        if (i === shortLen - eccLen && j < numShort) continue;
        if (k < raw.length) blocks[j].push(raw[k++]);
      }
    }
    if (blocks.some((block, j) => block.length !== shortLen + (j < numShort ? 0 : 1))) continue;
    const syndromesZero = blocks.every((block) => {
      for (let s = 0, a = 1; s < eccLen; s++, a = gfMultiply(a, 2)) {
        let v = 0;
        for (const c of block) v = gfMultiply(v, a) ^ c;
        if (v !== 0) return false;
      }
      return true;
    });
    if (!syndromesZero) continue;
    const data = blocks.flatMap((block) => block.slice(0, block.length - eccLen));
    const bitsOf = data.flatMap((byte) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => (byte >>> i) & 1));
    const take = (from, len) => bitsOf.slice(from, from + len).reduce((acc, bit) => (acc << 1) | bit, 0);
    assert.equal(take(0, 4), 0b0100, 'byte mode');
    const countBits = version <= 9 ? 8 : 16;
    const count = take(4, countBits);
    const bytes = [];
    for (let i = 0; i < count; i++) bytes.push(take(4 + countBits + i * 8, 8));
    return { text: new TextDecoder().decode(new Uint8Array(bytes)), version, level, mask };
  }
  throw new Error('no block layout gave valid Reed-Solomon syndromes');
}

describe('QR code encoder', () => {
  it('matches the published Reed-Solomon example (HELLO WORLD, 1-M)', () => {
    const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
    assert.deepEqual(rsRemainder(data, rsDivisor(10)), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  });

  it('makes the format information of the spec table', () => {
    const bin = (s) => parseInt(s, 2);
    assert.equal(formatBits('L', 0), bin('111011111000100'));
    assert.equal(formatBits('L', 4), bin('110011000101111'));
    assert.equal(formatBits('M', 0), bin('101010000010010'));
    assert.equal(formatBits('M', 1), bin('101000100100101'));
    assert.equal(formatBits('Q', 0), bin('011010101011111'));
    assert.equal(formatBits('H', 0), bin('001011010001001'));
  });

  it('makes the version information of the spec table', () => {
    assert.equal(versionBits(7), 0x07c94);
    assert.equal(versionBits(40), 0x28c69);
  });

  it('has the byte capacities of the spec table', () => {
    assert.deepEqual(LEVELS.map((l) => byteCapacity(1, l)), [17, 14, 11, 7]);
    assert.deepEqual(LEVELS.map((l) => byteCapacity(10, l)), [271, 213, 151, 119]);
    assert.deepEqual(LEVELS.map((l) => byteCapacity(40, l)), [2953, 2331, 1663, 1273]);
  });

  it('places alignment patterns where the spec does', () => {
    assert.deepEqual(alignmentPositions(1), []);
    assert.deepEqual(alignmentPositions(2), [6, 18]);
    assert.deepEqual(alignmentPositions(7), [6, 22, 38]);
    assert.deepEqual(alignmentPositions(32), [6, 34, 60, 86, 112, 138]);
    assert.deepEqual(alignmentPositions(40), [6, 30, 58, 86, 114, 142, 170]);
  });

  it('picks the smallest version that fits', () => {
    assert.equal(encodeQR('x'.repeat(14), { errorLevel: 'M' }).version, 1);
    assert.equal(encodeQR('x'.repeat(15), { errorLevel: 'M' }).version, 2);
    assert.equal(encodeQR('a').size, 21);
    assert.throws(() => encodeQR('x'.repeat(3000), { errorLevel: 'L' }), RangeError);
  });

  it('draws the finder patterns and the dark module', () => {
    const { modules, size } = encodeQR('PO-2026-000123');
    const finderRow = [true, true, true, true, true, true, true, false];
    assert.deepEqual(modules[0].slice(0, 8), finderRow);
    assert.deepEqual(modules[3].slice(0, 8), [true, false, true, true, true, false, true, false]);
    assert.equal(modules[size - 8][8], true);
  });

  for (const [text, level] of [
    ['PO-2026-000123', 'M'],
    ['https://example.com/aset/AST-000781', 'L'],
    ['Rp 12.450.000 — Gudang Jakarta ✓', 'Q'],
    ['Laptop kerja 14" · '.repeat(12), 'H'], // version 7+: version information is drawn
    ['x'.repeat(2331), 'M'], // version 40
  ]) {
    it(`reads back "${text.slice(0, 24)}…" at level ${level}`, () => {
      const qr = encodeQR(text, { errorLevel: level });
      const back = readQR(qr.modules);
      assert.equal(back.text, text);
      assert.equal(back.level, level);
      assert.equal(back.mask, qr.mask);
    });
  }

  it('reads back with every mask', () => {
    for (let mask = 0; mask < 8; mask++) {
      const qr = encodeQR('GR-2026-00157', { errorLevel: 'H', mask });
      assert.equal(qr.mask, mask);
      assert.equal(readQR(qr.modules).text, 'GR-2026-00157');
    }
  });

  it('turns modules into one path rectangle per run', () => {
    assert.equal(modulesToPath([[true, true, false, true]], 1), 'M1 1h2v1h-2zM4 1h1v1h-1z');
  });
});
