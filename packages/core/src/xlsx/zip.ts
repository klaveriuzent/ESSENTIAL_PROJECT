/*
 * Minimal ZIP container for .xlsx files: write (stored or deflated) and read (stored or deflated).
 * No dependencies: deflate goes through the platform's CompressionStream / DecompressionStream
 * ('deflate-raw'), available in current browsers and in Node 22.
 */

/** A file to put into a ZIP archive: text is stored as UTF-8. */
export interface ZipFile {
  name: string;
  data: string | Uint8Array<ArrayBuffer>;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

let CRC_TABLE: Uint32Array | undefined;
/** CRC-32 (IEEE) of bytes, as ZIP needs it. */
export function crc32(bytes: Uint8Array): number {
  if (!CRC_TABLE) {
    CRC_TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC_TABLE[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE![(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

const canStream = (kind: 'CompressionStream' | 'DecompressionStream'): boolean => {
  try {
    return typeof globalThis[kind] === 'function' && !!new globalThis[kind]('deflate-raw');
  } catch {
    return false;
  }
};

/** Bytes through a (De)CompressionStream('deflate-raw'). */
async function pipe(bytes: Uint8Array<ArrayBuffer>, Stream: typeof CompressionStream | typeof DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** DOS date / time of a Date, as ZIP headers store it. */
function dosTime(d: Date): { time: number; date: number } {
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  return { time, date };
}

/**
 * ZIP archive of files: [{ name, data: string | Uint8Array }].
 * @param options  compress: deflate when the platform can (default true)
 */
export async function zip(
  files: readonly ZipFile[],
  { compress = true, date = new Date() }: { compress?: boolean; date?: Date } = {},
): Promise<Uint8Array<ArrayBuffer>> {
  const deflate = compress && canStream('CompressionStream');
  const { time, date: day } = dosTime(date);
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;

  for (const f of files) {
    const name = enc.encode(f.name);
    const raw = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = crc32(raw);
    let body = raw;
    let method = 0;
    if (deflate && raw.length > 64) {
      const packed = await pipe(raw, CompressionStream);
      if (packed.length < raw.length) {
        body = packed;
        method = 8;
      }
    }

    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 names
    lv.setUint16(8, method, true);
    lv.setUint16(10, time, true);
    lv.setUint16(12, day, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, body.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    locals.push(local, body);

    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, method, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, day, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, body.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    centrals.push(central);

    offset += local.length + body.length;
  }

  const centralSize = centrals.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const parts = [...locals, ...centrals, end];
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const MB = 1024 * 1024;
const mb = (n: number) => `${Math.round((n / MB) * 10) / 10} MB`;

/**
 * Bytes of a raw deflate stream, read chunk by chunk: stops as soon as the output passes `limit`
 * (so a small "zip bomb" entry cannot fill the memory before it is rejected).
 */
async function inflateLimited(body: Uint8Array<ArrayBuffer>, limit: number, tooLarge: () => Error): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel().catch(() => {});
      throw tooLarge();
    }
    chunks.push(value);
  }
  if (chunks.length === 1) return chunks[0];
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

/** Limits for reading a ZIP archive. */
export interface UnzipOptions {
  /** Unpack only the entries whose name passes (the others are skipped, not decompressed). */
  only?: (name: string) => boolean;
  /** Largest uncompressed size of one entry (default 50 MB). */
  maxEntryBytes?: number;
  /** Largest uncompressed size of all unpacked entries together (default 200 MB). */
  maxTotalBytes?: number;
  /** Most entries the archive may list (default 10,000). */
  maxEntries?: number;
}

/**
 * Files of a ZIP archive, read from its central directory.
 * Throws a readable Error for broken or oversized archives: an entry larger than `maxEntryBytes`,
 * all entries together larger than `maxTotalBytes`, more than `maxEntries` entries, or entries that overlap.
 * @returns name -> uncompressed bytes
 */
export async function unzip(
  input: ArrayBuffer | Uint8Array<ArrayBuffer>,
  { only, maxEntryBytes = 50 * MB, maxTotalBytes = 200 * MB, maxEntries = 10000 }: UnzipOptions = {},
): Promise<Map<string, Uint8Array<ArrayBuffer>>> {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (at: number) => {
    if (at < 0 || at + 2 > bytes.length) throw new Error('Broken ZIP file');
    return view.getUint16(at, true);
  };
  const u32 = (at: number) => {
    if (at < 0 || at + 4 > bytes.length) throw new Error('Broken ZIP file');
    return view.getUint32(at, true);
  };
  // end of central directory: search backwards (a comment of up to 64 KB may follow it)
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Not a ZIP file');
  const count = u16(eocd + 10);
  if (count > maxEntries) throw new Error(`Too many entries in this ZIP file (${count}, the limit is ${maxEntries})`);
  let p = u32(eocd + 16);

  // read the whole directory first: entries must not overlap (a trick of some "zip bombs")
  const entries: { name: string; method: number; size: number; rawSize: number; localAt: number; dataAt: number }[] = [];
  for (let n = 0; n < count; n++) {
    if (u32(p) !== 0x02014b50) throw new Error('Broken ZIP directory');
    const method = u16(p + 10);
    const size = u32(p + 20);
    const rawSize = u32(p + 24);
    const nameLen = u16(p + 28);
    const extraLen = u16(p + 30);
    const commentLen = u16(p + 32);
    const localAt = u32(p + 42);
    if (p + 46 + nameLen > bytes.length) throw new Error('Broken ZIP directory');
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;

    if (u32(localAt) !== 0x04034b50) throw new Error(`Broken ZIP entry "${name}"`);
    const dataAt = localAt + 30 + u16(localAt + 26) + u16(localAt + 28);
    if (dataAt + size > bytes.length) throw new Error(`Broken ZIP entry "${name}"`);
    entries.push({ name, method, size, rawSize, localAt, dataAt });
  }
  const byOffset = [...entries].sort((a, b) => a.localAt - b.localAt);
  for (let i = 1; i < byOffset.length; i++) {
    const prev = byOffset[i - 1];
    if (byOffset[i].localAt < prev.dataAt + prev.size) throw new Error('Broken ZIP file: entries overlap');
  }

  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  let total = 0;
  for (const { name, method, size, rawSize, dataAt } of entries) {
    if (only && !only(name)) continue;
    const tooLarge = () => new Error(`ZIP entry "${name}" is too large (the limit is ${mb(maxEntryBytes)})`);
    const tooMuch = () => new Error(`ZIP file is too large when unpacked (the limit is ${mb(maxTotalBytes)})`);
    const body = bytes.subarray(dataAt, dataAt + size);
    let data: Uint8Array<ArrayBuffer>;
    if (method === 0) {
      if (body.length > maxEntryBytes) throw tooLarge();
      data = body;
    } else if (method === 8) {
      if (!canStream('DecompressionStream')) throw new Error('This browser cannot read compressed files');
      // the declared size may lie, so the inflate itself is counted as well
      if (rawSize > maxEntryBytes) throw tooLarge();
      if (total + rawSize > maxTotalBytes) throw tooMuch();
      const limit = Math.min(maxEntryBytes, maxTotalBytes - total);
      data = await inflateLimited(body, limit, limit < maxEntryBytes ? tooMuch : tooLarge);
    } else throw new Error(`Unsupported ZIP method ${method}`);
    total += data.length;
    if (total > maxTotalBytes) throw tooMuch();
    files.set(name, data);
  }
  return files;
}

export const utf8 = (bytes: AllowSharedBufferSource): string => dec.decode(bytes);
