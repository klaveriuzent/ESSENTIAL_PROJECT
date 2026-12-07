// Hostile or broken .xlsx / .zip input must end quickly with a readable error or a bounded result.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import zlib from 'node:zlib';
import { unzip, zip } from '@klaveriuzent/essential-ui-core/xlsx/zip.js';
import { colIndex, readXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';

const WB = '<workbook><sheets><sheet name="S" sheetId="1" r:id="rId1"/></sheets></workbook>';
const RELS = '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>';

/** An .xlsx holding one sheet with the given <sheetData> content (and optional shared strings). */
const book = (sheetData, extra = []) =>
  zip([{ name: 'xl/workbook.xml', data: WB }, { name: 'xl/_rels/workbook.xml.rels', data: RELS }, { name: 'xl/worksheets/sheet1.xml', data: `<worksheet><sheetData>${sheetData}</sheetData></worksheet>` }, ...extra]);

/** Hand-built ZIP: entries { name, body, method, rawSize, localAt? } (localAt overrides the offset in the directory). */
function rawZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(e.method, 8);
    local.writeUInt32LE(e.body.length, 18);
    local.writeUInt32LE(e.rawSize, 22);
    local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(e.method, 10);
    central.writeUInt32LE(e.body.length, 20);
    central.writeUInt32LE(e.rawSize, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(e.localAt ?? offset, 42);
    locals.push(local, name, e.body);
    centrals.push(central, name);
    offset += 30 + name.length + e.body.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, dir, end]));
}

/** Runs fn, returns its error (or result) and checks it took under a second. */
async function fast(fn, limit = 1000) {
  const t = performance.now();
  let out;
  try {
    out = await fn();
  } catch (err) {
    out = err;
  }
  const ms = performance.now() - t;
  assert.ok(ms < limit, `took ${Math.round(ms)} ms`);
  return out;
}

describe('readXlsx limits', () => {
  it('colIndex rejects references past column XFD or with more than 3 letters', () => {
    assert.equal(colIndex('XFD1'), 16383);
    assert.equal(colIndex('XFE1'), -1);
    assert.equal(colIndex('ZZZZZ1'), -1);
    assert.equal(colIndex('AAAA1'), -1);
  });

  it('a row number of 30,000,000 throws "Too many rows" without allocating', async () => {
    const bytes = await book('<row r="30000000"><c r="A30000000"><v>1</v></c></row>');
    const err = await fast(() => readXlsx(bytes));
    assert.ok(err instanceof Error && /Too many rows/.test(err.message), String(err));
  });

  it('maxRows is an option, and a row just inside it is read', async () => {
    const bytes = await book('<row r="5"><c r="A5"><v>7</v></c></row>');
    const err = await fast(() => readXlsx(bytes, { maxRows: 4 }));
    assert.match(err.message, /Too many rows/);
    const ok = await readXlsx(bytes, { maxRows: 5 });
    assert.deepEqual(ok.rows, [[], [], [], [], [7]]);
  });

  it('a cell reference ZZZZZ1 throws "Too many columns"', async () => {
    const bytes = await book('<row r="1"><c r="ZZZZZ1"><v>1</v></c></row>');
    const err = await fast(() => readXlsx(bytes));
    assert.match(err.message, /Too many columns/);
  });

  it('maxCols is an option (default 1,000)', async () => {
    const bytes = await book('<row r="1"><c r="ALM1"><v>1</v></c></row>'); // column 1001
    assert.match((await fast(() => readXlsx(bytes))).message, /Too many columns/);
    const ok = await readXlsx(bytes, { maxCols: 2000 });
    assert.equal(ok.rows[0].length, 1001);
    assert.equal(ok.rows[0][1000], 1);
  });

  it('caps the cells of the result (maxCells)', async () => {
    const sheet = Array.from({ length: 50 }, (_, i) => `<row r="${i + 1}"><c r="ALL${i + 1}"><v>1</v></c></row>`).join('');
    const bytes = await book(sheet);
    assert.match((await fast(() => readXlsx(bytes, { maxCells: 10000 }))).message, /Too many cells/);
    assert.equal((await readXlsx(bytes)).rows.length, 50);
  });

  it('40,000 unterminated <row> tags finish fast with a bounded result', async () => {
    const bytes = await book('<row r="1"><c r="A1"><v>1</v></c></row>' + '<row><c r="A1"><v>1</v>'.repeat(40000));
    const out = await fast(() => readXlsx(bytes));
    assert.ok(!(out instanceof Error), String(out));
    assert.deepEqual(out.rows, [[1]]);
  });

  it('unterminated <si>, <t> and <rPh> in shared strings finish fast', async () => {
    const sst = '<sst><si><t>ok</t></si>' + '<si><rPh><t>'.repeat(30000) + '</sst>';
    const bytes = await book('<row r="1"><c r="A1" t="s"><v>0</v></c></row>', [{ name: 'xl/sharedStrings.xml', data: sst }]);
    const out = await fast(() => readXlsx(bytes));
    assert.deepEqual(out.rows, [['ok']]);
  });

  it('unterminated <sheet> and <c> tags finish fast', async () => {
    const bytes = await book('<row r="1">' + '<c r="A1"'.repeat(40000) + '</row>');
    const out = await fast(() => readXlsx(bytes));
    assert.deepEqual(out.rows, [[]]);
  });

  it('a sheet entry that inflates past the cap throws while inflating', async () => {
    const huge = zlib.deflateRawSync(Buffer.alloc(8 * 1024 * 1024, 0x20));
    const files = [
      { name: 'xl/workbook.xml', body: Buffer.from(WB), method: 0, rawSize: WB.length },
      { name: 'xl/_rels/workbook.xml.rels', body: Buffer.from(RELS), method: 0, rawSize: RELS.length },
      // the declared size lies (100 bytes): only counting the inflate catches it
      { name: 'xl/worksheets/sheet1.xml', body: huge, method: 8, rawSize: 100 },
    ];
    const err = await fast(() => readXlsx(rawZip(files), { maxEntryBytes: 1024 * 1024 }));
    assert.match(err.message, /too large/);
  });

  it('entries readXlsx does not need are never unpacked', async () => {
    const huge = zlib.deflateRawSync(Buffer.alloc(8 * 1024 * 1024));
    const files = [
      { name: 'xl/workbook.xml', body: Buffer.from(WB), method: 0, rawSize: WB.length },
      { name: 'xl/_rels/workbook.xml.rels', body: Buffer.from(RELS), method: 0, rawSize: RELS.length },
      { name: 'xl/worksheets/sheet1.xml', body: Buffer.from('<sheetData><row r="1"><c r="A1"><v>3</v></c></row></sheetData>'), method: 0, rawSize: 66 },
      { name: 'xl/media/big.bin', body: huge, method: 8, rawSize: 100 },
    ];
    const out = await fast(() => readXlsx(rawZip(files), { maxEntryBytes: 1024 * 1024 }));
    assert.deepEqual(out.rows, [[3]]);
  });
});

describe('unzip limits', () => {
  const entry = (name, size) => ({ name, body: zlib.deflateRawSync(Buffer.alloc(size)), method: 8, rawSize: 10 });

  it('throws as soon as one entry inflates past maxEntryBytes', async () => {
    const err = await fast(() => unzip(rawZip([entry('a', 4 * 1024 * 1024)]), { maxEntryBytes: 64 * 1024 }));
    assert.match(err.message, /ZIP entry "a" is too large/);
  });

  it('rejects an entry whose declared size is already past the cap', async () => {
    const e = { ...entry('a', 1000), rawSize: 2 * 1024 * 1024 };
    assert.match((await fast(() => unzip(rawZip([e]), { maxEntryBytes: 1024 * 1024 }))).message, /too large/);
  });

  it('the default cap stops a 60 MB entry', async () => {
    // inflates up to the real 50 MB cap before stopping, so allow more time when the whole suite runs at once
    const err = await fast(() => unzip(rawZip([entry('a', 60 * 1024 * 1024)])), 5000);
    assert.match(err.message, /too large/);
  });

  it('caps the total of all entries (maxTotalBytes)', async () => {
    const err = await fast(() => unzip(rawZip([entry('a', 600 * 1024), entry('b', 600 * 1024)]), { maxTotalBytes: 1024 * 1024 }));
    assert.match(err.message, /too large when unpacked/);
  });

  it('caps stored entries too', async () => {
    const e = { name: 's', body: Buffer.alloc(2048), method: 0, rawSize: 2048 };
    assert.match((await unzip(rawZip([e]), { maxEntryBytes: 1024 }).catch((err) => err)).message, /too large/);
  });

  it('caps the number of entries (maxEntries)', async () => {
    const list = Array.from({ length: 5 }, (_, i) => ({ name: `f${i}`, body: Buffer.from('x'), method: 0, rawSize: 1 }));
    await assert.rejects(unzip(rawZip(list), { maxEntries: 4 }), /Too many entries/);
    assert.equal((await unzip(rawZip(list))).size, 5);
  });

  it('rejects entries that share or overlap a local header', async () => {
    const a = { name: 'a', body: Buffer.from('hello'), method: 0, rawSize: 5 };
    const b = { name: 'b', body: Buffer.from('world'), method: 0, rawSize: 5, localAt: 0 };
    await assert.rejects(unzip(rawZip([a, b])), /overlap/);
  });

  it('`only` skips entries without unpacking them', async () => {
    const files = await unzip(rawZip([entry('big', 4 * 1024 * 1024), { name: 'small', body: Buffer.from('ok'), method: 0, rawSize: 2 }]), {
      only: (n) => n === 'small',
      maxEntryBytes: 1024,
    });
    assert.deepEqual([...files.keys()], ['small']);
  });

  it('broken offsets give a readable error, not a RangeError', async () => {
    const bad = rawZip([{ name: 'a', body: Buffer.from('x'), method: 0, rawSize: 1, localAt: 999999 }]);
    await assert.rejects(unzip(bad), /Broken ZIP/);
  });
});
