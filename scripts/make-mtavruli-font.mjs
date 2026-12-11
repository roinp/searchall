/**
 * Builds a Georgian font where ordinary letters (Mkhedruli, U+10D0–10FF) are drawn
 * with their capital forms (Mtavruli, U+1C90–1CBF), so every letter sits on one line
 * with the same height, like Latin capitals.
 *
 * Only the cmap table (code point → glyph) changes: the text in the page stays normal
 * Georgian, so search, copy/paste, screen readers and SEO are unaffected.
 * The variable-weight data (fvar/gvar…) is kept as is.
 *
 * Source: Google Sans (SIL Open Font License 1.1, no Reserved Font Name).
 * Run: node scripts/make-mtavruli-font.mjs
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import wawoff2 from 'wawoff2';

const SRC = 'node_modules/@fontsource-variable/google-sans/files/google-sans-georgian-wght-normal.woff2';
const OUT = 'src/assets/fonts/google-sans-georgian-mtavruli.woff2';

const ttf = Buffer.from(await wawoff2.decompress(await readFile(SRC)));

// ── sfnt table directory ──
const numTables = ttf.readUInt16BE(4);
const tables = [];
for (let i = 0; i < numTables; i++) {
  const o = 12 + i * 16;
  tables.push({
    tag: ttf.toString('latin1', o, o + 4),
    offset: ttf.readUInt32BE(o + 8),
    length: ttf.readUInt32BE(o + 12),
  });
}
const cmapT = tables.find((t) => t.tag === 'cmap');
const cmap = ttf.subarray(cmapT.offset, cmapT.offset + cmapT.length);

// ── read every Unicode subtable (formats 4 and 12) into one map ──
const map = new Map();
const nSub = cmap.readUInt16BE(2);
for (let i = 0; i < nSub; i++) {
  const platform = cmap.readUInt16BE(4 + i * 8);
  const off = cmap.readUInt32BE(4 + i * 8 + 4);
  const format = cmap.readUInt16BE(off);
  if (platform === 1) continue;
  if (format === 4) {
    const segX2 = cmap.readUInt16BE(off + 6);
    const ends = off + 14;
    const starts = ends + segX2 + 2;
    const deltas = starts + segX2;
    const ranges = deltas + segX2;
    for (let s = 0; s < segX2 / 2; s++) {
      const end = cmap.readUInt16BE(ends + s * 2);
      const start = cmap.readUInt16BE(starts + s * 2);
      const delta = cmap.readInt16BE(deltas + s * 2);
      const ro = cmap.readUInt16BE(ranges + s * 2);
      for (let c = start; c <= end && c !== 0xffff; c++) {
        let g;
        if (ro === 0) g = (c + delta) & 0xffff;
        else {
          g = cmap.readUInt16BE(ranges + s * 2 + ro + (c - start) * 2);
          if (g) g = (g + delta) & 0xffff;
        }
        if (g) map.set(c, g);
      }
    }
  } else if (format === 12) {
    const groups = cmap.readUInt32BE(off + 12);
    for (let k = 0; k < groups; k++) {
      const p = off + 16 + k * 12;
      const s = cmap.readUInt32BE(p);
      const e = cmap.readUInt32BE(p + 4);
      const g = cmap.readUInt32BE(p + 8);
      for (let c = s; c <= e; c++) map.set(c, g + (c - s));
    }
  }
}

// ── Mkhedruli → Mtavruli glyphs ──
let swapped = 0;
for (let c = 0x10d0; c <= 0x10ff; c++) {
  const cap = map.get(c + 0xbc0);
  if (map.has(c) && cap) {
    map.set(c, cap);
    swapped++;
  }
}
if (swapped < 33) throw new Error(`only ${swapped} Georgian letters have capital glyphs`);

// ── write a new cmap: format 4 (BMP) for (0,3) and (3,1) ──
const codes = [...map.keys()].filter((c) => c < 0xffff).sort((a, b) => a - b);
const segs = [];
for (const c of codes) {
  const g = map.get(c);
  const last = segs[segs.length - 1];
  if (last && c === last.end + 1 && g - c === last.delta) last.end = c;
  else segs.push({ start: c, end: c, delta: g - c });
}
segs.push({ start: 0xffff, end: 0xffff, delta: 1 });
const n = segs.length;
const f4len = 16 + n * 8;
const f4 = Buffer.alloc(f4len);
const pow = 2 ** Math.floor(Math.log2(n));
f4.writeUInt16BE(4, 0);
f4.writeUInt16BE(f4len, 2);
f4.writeUInt16BE(0, 4);
f4.writeUInt16BE(n * 2, 6);
f4.writeUInt16BE(pow * 2, 8);
f4.writeUInt16BE(Math.log2(pow), 10);
f4.writeUInt16BE(n * 2 - pow * 2, 12);
segs.forEach((s, i) => {
  f4.writeUInt16BE(s.end, 14 + i * 2);
  f4.writeUInt16BE(s.start, 16 + n * 2 + i * 2);
  f4.writeUInt16BE((s.delta + 0x10000) & 0xffff, 16 + n * 4 + i * 2);
  f4.writeUInt16BE(0, 16 + n * 6 + i * 2);
});
const head = Buffer.alloc(4 + 2 * 8);
head.writeUInt16BE(0, 0);
head.writeUInt16BE(2, 2);
[[0, 3], [3, 1]].forEach(([p, e], i) => {
  head.writeUInt16BE(p, 4 + i * 8);
  head.writeUInt16BE(e, 6 + i * 8);
  head.writeUInt32BE(head.length, 8 + i * 8);
});
const newCmap = Buffer.concat([head, f4]);

// ── rebuild the sfnt with the new cmap, fresh offsets and checksums ──
const pad4 = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const checksum = (b) => {
  const p = pad4(b);
  let s = 0;
  for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0;
  return s;
};
const bodies = tables
  .slice()
  .sort((a, b) => (a.tag < b.tag ? -1 : 1))
  .map((t) => {
    let data = t.tag === 'cmap' ? newCmap : Buffer.from(ttf.subarray(t.offset, t.offset + t.length));
    if (t.tag === 'head') {
      data = Buffer.from(data);
      data.writeUInt32BE(0, 8); // checkSumAdjustment, set below
    }
    return { tag: t.tag, data };
  });
const dir = Buffer.alloc(12 + bodies.length * 16);
ttf.copy(dir, 0, 0, 12);
let offset = dir.length;
const chunks = [];
bodies.forEach((t, i) => {
  const o = 12 + i * 16;
  dir.write(t.tag, o, 'latin1');
  dir.writeUInt32BE(checksum(t.data), o + 4);
  dir.writeUInt32BE(offset, o + 8);
  dir.writeUInt32BE(t.data.length, o + 12);
  t.offset = offset;
  const padded = pad4(t.data);
  chunks.push(padded);
  offset += padded.length;
});
const font = Buffer.concat([dir, ...chunks]);
const headT = bodies.find((t) => t.tag === 'head');
font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, headT.offset + 8);

await mkdir('src/assets/fonts', { recursive: true });
const woff2 = Buffer.from(await wawoff2.compress(font));
await writeFile(OUT, woff2);
console.log(`${OUT}: ${swapped} letters → capitals, ${(woff2.length / 1024).toFixed(1)} KB`);
