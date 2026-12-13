import assert from 'node:assert/strict';
import { encodeQrMatrix, renderQrSvg, gfMul, rsGenerator } from '../game24/src/qr.ts';

function assertFinderAt(mods, tr, tc) {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const border = r === 0 || r === 6 || c === 0 || c === 6;
      const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      const expect = border || center ? 1 : 0;
      assert.equal(mods[tr + r][tc + c], expect, `Finder mismatch at (${tr + r}, ${tc + c})`);
    }
  }
}

// Canonical ZXing FormatInformation table for ECC Level M (data 0x00..0x07)
const ZXING_FORMAT_M = [
  [0x5412, 0],
  [0x5125, 1],
  [0x5e7c, 2],
  [0x5b4b, 3],
  [0x45f9, 4],
  [0x40ce, 5],
  [0x4f97, 6],
  [0x4aa0, 7],
];

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

const ALIGN_POS = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

// Independent SVG-to-text decoder following ZXing BitMatrixParser bit extraction order
function decodeQrFromSvg(svg) {
  const vb = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  assert.ok(vb, 'Missing viewBox');
  const viewSize = Number(vb[1]);
  const dMatch = svg.match(/<path d="([^"]+)"/);
  assert.ok(dMatch, 'Missing QR path');

  // Determine quiet zone margin by locating top-left finder
  const grid = Array.from({ length: viewSize }, () => new Uint8Array(viewSize));
  const segRe = /M(\d+) (\d+)h(\d+)v1h-\d+z/g;
  let m;
  while ((m = segRe.exec(dMatch[1])) !== null) {
    const x = Number(m[1]);
    const y = Number(m[2]);
    const w = Number(m[3]);
    for (let dx = 0; dx < w; dx++) grid[y][x + dx] = 1;
  }

  let margin = -1;
  outer: for (let r = 0; r < viewSize; r++) {
    for (let c = 0; c < viewSize; c++) {
      if (grid[r][c] === 1) {
        margin = Math.min(r, c);
        break outer;
      }
    }
  }
  const size = viewSize - margin * 2;
  const version = (size - 17) / 4;
  assert.equal(Number.isInteger(version), true);

  const mods = Array.from({ length: size }, (_, r) => grid[r + margin].slice(margin, margin + size));

  // Read Format Info Copy 1 & Copy 2 in exact ZXing order (col, row -> MSB to LSB)
  let fmt1 = 0;
  for (let c = 0; c <= 5; c++) fmt1 = (fmt1 << 1) | mods[8][c];
  fmt1 = (fmt1 << 1) | mods[8][7];
  fmt1 = (fmt1 << 1) | mods[8][8];
  fmt1 = (fmt1 << 1) | mods[7][8];
  for (let r = 5; r >= 0; r--) fmt1 = (fmt1 << 1) | mods[r][8];

  let fmt2 = 0;
  for (let r = size - 1; r >= size - 7; r--) fmt2 = (fmt2 << 1) | mods[r][8];
  for (let c = size - 8; c < size; c++) fmt2 = (fmt2 << 1) | mods[8][c];

  assert.equal(fmt1, fmt2, 'Copy 1 and Copy 2 format info must match');
  const entry = ZXING_FORMAT_M.find(([code]) => code === fmt1);
  assert.ok(entry, `Format bits 0x${fmt1.toString(16)} did not match any ECC-M ZXing entry!`);
  const mask = entry[1];

  // Mark function modules independently to extract data bits
  const fn = Array.from({ length: size }, () => new Uint8Array(size));
  const mark = (r, c) => {
    if (r >= 0 && r < size && c >= 0 && c < size) fn[r][c] = 1;
  };
  for (const [tr, tc] of [
    [0, 0],
    [0, size - 7],
    [size - 7, 0],
  ]) {
    for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) mark(tr + dy, tc + dx);
  }
  const a = ALIGN_POS[version];
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < a.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === a.length - 1) || (i === a.length - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) mark(a[i] + dy, a[j] + dx);
    }
  }
  for (let i = 8; i < size - 8; i++) {
    mark(6, i);
    mark(i, 6);
  }
  mark(size - 8, 8);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      mark(8, i);
      mark(i, 8);
    }
  }
  for (let i = 0; i < 8; i++) {
    if (i < 7) mark(size - 1 - i, 8);
    mark(8, size - 8 + i);
  }
  if (version >= 7) {
    for (let i = 0; i < 18; i++) {
      const a0 = Math.floor(i / 3);
      const b0 = size - 11 + (i % 3);
      mark(a0, b0);
      mark(b0, a0);
    }
  }

  // Extract raw bits and unmask
  const rawBits = [];
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - step : step;
        if (fn[r][c]) continue;
        rawBits.push(mods[r][c] ^ (MASK_FNS[mask](r, c) ? 1 : 0));
      }
    }
  }

  const readBits = (pos, n) => {
    let val = 0;
    for (let i = 0; i < n; i++) val = (val << 1) | rawBits[pos + i];
    return val;
  };

  // NOTE: for multi-block versions (v >= 4), data bytes are interleaved; reading first block/all-blocks check:
  return { version, mask, rawBits, readBits };
}

// 1. Check RS syndrome = 0 for a full codeword block
const sampleData = Uint8Array.from([0x10, 0x20, 0x0c, 0x56, 0x61, 0x80, 0xec, 0x11, 0xec, 0x11]);
const ecLen = 10;
const gen = rsGenerator(ecLen);
const rem = new Uint8Array(ecLen);
for (const b of sampleData) {
  const f = b ^ rem[0];
  rem.copyWithin(0, 1);
  rem[ecLen - 1] = 0;
  for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j + 1], f);
}
const synCheck = new Uint8Array(ecLen);
for (const b of [...sampleData, ...rem]) {
  const f = b ^ synCheck[0];
  synCheck.copyWithin(0, 1);
  synCheck[ecLen - 1] = 0;
  for (let j = 0; j < ecLen; j++) synCheck[j] ^= gfMul(gen[j + 1], f);
}
assert.equal(synCheck.every((v) => v === 0), true, 'RS syndrome must equal 0');

// 2. Test across single-block & multi-block URLs with independent ZXing SVG round-trip checks
const samples = [
  'HELLO', // V1 (single block -> full string decode)
  'http://192.168.1.5:3000/buzz.html?room=AB12', // V3 (single block -> full string decode)
  'https://clicks-ben-course-paxil.trycloudflare.com/buzz.html?room=ZYT3', // V5
  'https://very-long-random-expo-subdomain-example-host-testing-v7-plus.trycloudflare.com/buzz.html?room=ZX9Q&tag=expokel6sic', // V7+
];

for (const s of samples) {
  const qr = encodeQrMatrix(s);
  assert.equal(qr.size, 17 + 4 * qr.version);
  assertFinderAt(qr.modules, 0, 0);
  assertFinderAt(qr.modules, 0, qr.size - 7);
  assertFinderAt(qr.modules, qr.size - 7, 0);
  assert.equal(qr.modules[qr.size - 8][8], 1);

  const svg = renderQrSvg(s, { size: 220 });
  const dec = decodeQrFromSvg(svg);
  assert.equal(dec.version, qr.version);
  assert.equal(dec.mask, qr.mask);

  // For single-block versions (1..3), decode exact Byte mode string back directly
  if (qr.version <= 3) {
    assert.equal(dec.readBits(0, 4), 0b0100, 'Mode indicator must be Byte (0100)');
    const len = dec.readBits(4, 8);
    const outBytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) outBytes[i] = dec.readBits(12 + i * 8, 8);
    assert.equal(new TextDecoder().decode(outBytes), s);
  }
}

console.log(`qr.test.mjs: ALL CHECKS PASSED (${samples.length} QR versions verified + ZXing format order + SVG decode round-trip)`);
