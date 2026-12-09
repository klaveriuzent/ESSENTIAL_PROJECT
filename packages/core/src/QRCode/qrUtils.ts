/*
 * QR Code encoder (byte mode, UTF-8, versions 1-40, error correction L / M / Q / H), written from
 * the QR Code specification. Kept free of React so tests/core/qrcode.test.js can run it.
 *
 * encodeQR(text, { errorLevel }) -> { version, size, mask, errorLevel, modules } where
 * modules[y][x] is true for a dark module.
 */

/** QR error correction level: L (7%), M (15%), Q (25%), H (30%). */
export type QRErrorLevel = 'L' | 'M' | 'Q' | 'H';

/** The result of encodeQR. */
export interface QRSymbol {
  version: number;
  size: number;
  mask: number;
  errorLevel: QRErrorLevel;
  /** modules[y][x] is true for a dark module. */
  modules: boolean[][];
}

export interface EncodeQROptions {
  errorLevel?: QRErrorLevel;
  minVersion?: number;
  /** Force one of the 8 masks (default: the one with the lowest penalty). */
  mask?: number;
}

interface QRGrid {
  size: number;
  modules: boolean[][];
  isFunction: boolean[][];
  set: (x: number, y: number, dark: boolean) => void;
}

export const LEVELS: QRErrorLevel[] = ['L', 'M', 'Q', 'H'];
// format-info bits of each level (the spec's own order: M = 00, L = 01, H = 10, Q = 11)
const FORMAT_BITS: Record<QRErrorLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

// error correction codewords per block, by level and version (index 0 unused)
const ECC_PER_BLOCK: Record<QRErrorLevel, number[]> = {
  L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  Q: [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  H: [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
};

// number of error correction blocks, by level and version (index 0 unused)
const NUM_BLOCKS: Record<QRErrorLevel, number[]> = {
  L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  Q: [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  H: [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
};

const getBit = (x: number, i: number): boolean => ((x >>> i) & 1) !== 0;

/** Modules available for data and error correction codewords (everything but function patterns). */
export function rawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    result -= (25 * align - 10) * align - 55;
    if (version >= 7) result -= 36;
  }
  return result;
}

/** Data codewords (bytes) a symbol holds at this version and level. */
export const dataCodewords = (version: number, level: QRErrorLevel): number => Math.floor(rawDataModules(version) / 8) - ECC_PER_BLOCK[level][version] * NUM_BLOCKS[level][version];

/** Centers of the alignment patterns along each axis. */
export function alignmentPositions(version: number): number[] {
  if (version === 1) return [];
  const size = version * 4 + 17;
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < count; pos -= step) result.splice(1, 0, pos);
  return result;
}

// ---- Reed-Solomon over GF(2^8) with the polynomial x^8 + x^4 + x^3 + x^2 + 1

export function gfMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

/** Generator polynomial of the given degree (leading 1 left out), highest power first. */
export function rsDivisor(degree: number): number[] {
  const result: number[] = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMultiply(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMultiply(root, 0x02);
  }
  return result;
}

/** Error correction codewords of a block of data. */
export function rsRemainder(data: readonly number[], divisor: readonly number[]): number[] {
  const result: number[] = new Array(divisor.length).fill(0);
  for (const b of data) {
    const factor = b ^ result.shift()!;
    result.push(0);
    divisor.forEach((coef, i) => (result[i] ^= gfMultiply(coef, factor)));
  }
  return result;
}

// ---- format and version information

/** 15 format bits (level + mask, BCH protected and masked with 101010000010010). */
export function formatBits(level: QRErrorLevel, mask: number): number {
  const data = (FORMAT_BITS[level] << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

/** 18 version bits (versions 7 and up), BCH protected. */
export function versionBits(version: number): number {
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (version << 12) | rem;
}

// ---- data

/** UTF-8 bytes of a string. */
export const utf8 = (text: unknown): number[] => Array.from(new TextEncoder().encode(String(text ?? '')));

/** Smallest version (from minVersion) whose capacity at `level` fits `bytes` in byte mode, or 0. */
export function fitVersion(byteCount: number, level: QRErrorLevel, minVersion = 1): number {
  for (let v = minVersion; v <= 40; v++) {
    const countBits = v <= 9 ? 8 : 16;
    if (4 + countBits + byteCount * 8 <= dataCodewords(v, level) * 8) return v;
  }
  return 0;
}

/** Data codewords: byte mode header, the bytes, terminator and padding. */
export function dataCodewordsFor(bytes: readonly number[], version: number, level: QRErrorLevel): number[] {
  const bits: number[] = [];
  const put = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  put(0b0100, 4); // byte mode
  put(bytes.length, version <= 9 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  const capacity = dataCodewords(version, level) * 8;
  put(0, Math.min(4, capacity - bits.length)); // terminator
  put(0, (8 - (bits.length % 8)) % 8);
  const out: number[] = [];
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((acc, b) => (acc << 1) | b, 0));
  for (let pad = 0xec; out.length < capacity / 8; pad ^= 0xec ^ 0x11) out.push(pad);
  return out;
}

/** Splits data into blocks, adds error correction to each and interleaves them. */
export function addErrorCorrection(data: readonly number[], version: number, level: QRErrorLevel): number[] {
  const numBlocks = NUM_BLOCKS[level][version];
  const eccLen = ECC_PER_BLOCK[level][version];
  const rawCodewords = Math.floor(rawDataModules(version) / 8);
  const numShort = numBlocks - (rawCodewords % numBlocks);
  const shortLen = Math.floor(rawCodewords / numBlocks);
  const divisor = rsDivisor(eccLen);

  const blocks: number[][] = [];
  for (let i = 0, k = 0; i < numBlocks; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < numShort ? 0 : 1));
    k += dat.length;
    const ecc = rsRemainder(dat, divisor);
    if (i < numShort) dat.push(0); // placeholder so all blocks line up
    blocks.push(dat.concat(ecc));
  }
  const result: number[] = [];
  for (let i = 0; i < blocks[0].length; i++) {
    blocks.forEach((block, j) => {
      if (i !== shortLen - eccLen || j >= numShort) result.push(block[i]);
    });
  }
  return result;
}

// ---- drawing

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x: number) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function makeGrid(version: number): QRGrid {
  const size = version * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    modules[y][x] = dark;
    isFunction[y][x] = true;
  };
  return { size, modules, isFunction, set };
}

function drawFormat(grid: QRGrid, level: QRErrorLevel, mask: number): void {
  const { size, set } = grid;
  const bits = formatBits(level, mask);
  for (let i = 0; i <= 5; i++) set(8, i, getBit(bits, i));
  set(8, 7, getBit(bits, 6));
  set(8, 8, getBit(bits, 7));
  set(7, 8, getBit(bits, 8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, getBit(bits, i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, getBit(bits, i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, getBit(bits, i));
  set(8, size - 8, true); // the dark module
}

function drawFunctionPatterns(grid: QRGrid, version: number, level: QRErrorLevel): void {
  const { size, set } = grid;
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, dist !== 2 && dist !== 4);
      }
    }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);

  const pos = alignmentPositions(version);
  const last = pos.length - 1;
  pos.forEach((y, i) =>
    pos.forEach((x, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return; // finder corners
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    })
  );

  drawFormat(grid, level, 0); // reserves the area; redrawn with the chosen mask
  if (version >= 7) {
    const bits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, getBit(bits, i));
      set(b, a, getBit(bits, i));
    }
  }
}

function drawCodewords(grid: QRGrid, codewords: readonly number[]): void {
  const { size, modules, isFunction } = grid;
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // skip the vertical timing pattern
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunction[y][x] && i < codewords.length * 8) {
          modules[y][x] = getBit(codewords[i >>> 3], 7 - (i & 7));
          i++;
        }
      }
    }
  }
}

function applyMask(grid: QRGrid, mask: number): void {
  const { size, modules, isFunction } = grid;
  const f = MASKS[mask];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!isFunction[y][x] && f(x, y)) modules[y][x] = !modules[y][x];
}

/** Which modules belong to function patterns at this version ([y][x] = true), e.g. for reading a symbol back. */
export function functionModules(version: number): boolean[][] {
  const grid = makeGrid(version);
  drawFunctionPatterns(grid, version, 'M');
  return grid.isFunction;
}

/** The 8 mask conditions, (x, y) => invert. */
export const maskAt = (mask: number, x: number, y: number): boolean => MASKS[mask](x, y);

/** Penalty score of a finished symbol (lower is easier to scan), per the four rules of the spec. */
export function penalty(modules: readonly (readonly boolean[])[]): number {
  const size = modules.length;
  let score = 0;
  const line = (get: (i: number) => boolean): number => {
    // rule 1: runs of 5+ of one color; rule 3: finder-like 1011101 with 4 light modules on a side
    let s = 0;
    let run = 1;
    for (let i = 1; i <= size; i++) {
      if (i < size && get(i) === get(i - 1)) run++;
      else {
        if (run >= 5) s += 3 + (run - 5);
        run = 1;
      }
    }
    const at = (i: number): boolean => (i < 0 || i >= size ? false : get(i)); // outside the symbol counts as light
    for (let i = -4; i < size; i++) {
      const core = at(i) && !at(i + 1) && at(i + 2) && at(i + 3) && at(i + 4) && !at(i + 5) && at(i + 6);
      if (!core) continue;
      const lightBefore = !at(i - 1) && !at(i - 2) && !at(i - 3) && !at(i - 4);
      const lightAfter = !at(i + 7) && !at(i + 8) && !at(i + 9) && !at(i + 10);
      if (lightBefore || lightAfter) s += 40;
    }
    return s;
  };
  for (let y = 0; y < size; y++) score += line((x) => modules[y][x]);
  for (let x = 0; x < size; x++) score += line((y) => modules[y][x]);
  // rule 2: 2x2 blocks of one color
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = modules[y][x];
      if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) score += 3;
    }
  }
  // rule 4: balance of dark and light
  let dark = 0;
  for (const row of modules) for (const m of row) if (m) dark++;
  const total = size * size;
  const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
  score += Math.max(0, k) * 10;
  return score;
}

/**
 * Encodes text as a QR Code.
 * options.mask: force one of the 8 masks (default: the one with the lowest penalty)
 */
export function encodeQR(text: string, { errorLevel = 'M', minVersion = 1, mask: forcedMask }: EncodeQROptions = {}): QRSymbol {
  const level = LEVELS.includes(errorLevel) ? errorLevel : 'M';
  const bytes = utf8(text);
  const version = fitVersion(bytes.length, level, minVersion);
  if (!version) throw new RangeError(`QR code: ${bytes.length} bytes do not fit at level ${level}`);
  const codewords = addErrorCorrection(dataCodewordsFor(bytes, version, level), version, level);

  const build = (mask: number): QRGrid => {
    const grid = makeGrid(version);
    drawFunctionPatterns(grid, version, level);
    drawCodewords(grid, codewords);
    applyMask(grid, mask);
    drawFormat(grid, level, mask);
    return grid;
  };

  let best: { grid: QRGrid; score: number; mask: number } | null = null;
  const masks = forcedMask !== undefined && forcedMask >= 0 && forcedMask <= 7 ? [forcedMask] : [0, 1, 2, 3, 4, 5, 6, 7];
  for (const mask of masks) {
    const grid = build(mask);
    const score = masks.length === 1 ? 0 : penalty(grid.modules);
    if (!best || score < best.score) best = { grid, score, mask };
  }
  const chosen = best!; // masks is never empty
  return { version, size: chosen.grid.size, mask: chosen.mask, errorLevel: level, modules: chosen.grid.modules };
}

/** SVG path data of the dark modules, one rectangle per horizontal run, offset by `margin` modules. */
export function modulesToPath(modules: readonly (readonly boolean[])[], margin = 0): string {
  let d = '';
  modules.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      let end = x;
      while (end + 1 < row.length && row[end + 1]) end++;
      d += `M${x + margin} ${y + margin}h${end - x + 1}v1h${-(end - x + 1)}z`;
      x = end;
    }
  });
  return d;
}
