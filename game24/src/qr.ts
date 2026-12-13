// Pure ISO/IEC 18004 QR Code generator (Byte mode, ECC Level M, Versions 1..10).
// Zero external dependencies; works identically in browser and Node.js.

export type QrVersion = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface QrMatrix {
  version: QrVersion;
  size: number;
  mask: number;
  modules: Uint8Array[];
}

export interface RenderQrSvgOptions {
  size?: number | undefined;
  margin?: number | undefined;
  fg?: string | undefined;
  bg?: string | undefined;
}

// [totalCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
type VersionSpec = readonly [number, number, number, number, number, number];

const VERSION_SPEC_M: Readonly<Record<QrVersion, VersionSpec>> = {
  1: [26, 10, 1, 16, 0, 0],
  2: [44, 16, 1, 28, 0, 0],
  3: [70, 26, 1, 44, 0, 0],
  4: [100, 18, 2, 32, 0, 0],
  5: [134, 24, 2, 43, 0, 0],
  6: [172, 16, 4, 27, 0, 0],
  7: [196, 18, 4, 31, 0, 0],
  8: [242, 22, 2, 38, 2, 39],
  9: [292, 22, 3, 36, 2, 37],
  10: [346, 26, 4, 43, 1, 44],
};

const ALIGN_POS: Readonly<Record<QrVersion, readonly number[]>> = {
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

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]!;
})();

export function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a]! + GF_LOG[b]!]!;
}

export function rsGenerator(deg: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < deg; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j++) {
      next[j] = next[j]! ^ poly[j]!;
      next[j + 1] = next[j + 1]! ^ gfMul(poly[j]!, root);
    }
    poly = next;
  }
  return poly;
}

export function rsRemainder(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGenerator(ecLen);
  const res = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i]! ^ res[0]!;
    res.copyWithin(0, 1);
    res[ecLen - 1] = 0;
    for (let j = 0; j < ecLen; j++) {
      res[j] = res[j]! ^ gfMul(gen[j + 1]!, factor);
    }
  }
  return res;
}

function chooseVersion(byteLen: number): QrVersion {
  for (let v = 1; v <= 10; v++) {
    const [, , g1b, g1d, g2b, g2d] = VERSION_SPEC_M[v as QrVersion];
    const dataBytes = g1b * g1d + g2b * g2d;
    const headerBits = 4 + (v >= 10 ? 16 : 8);
    const capacity = Math.floor((dataBytes * 8 - headerBits) / 8);
    if (byteLen <= capacity) return v as QrVersion;
  }
  throw new Error(`Teks QR terlalu panjang (${byteLen} byte)`);
}

function buildCodewords(bytes: Uint8Array, version: QrVersion): Uint8Array {
  const [, ecLen, g1b, g1d, g2b, g2d] = VERSION_SPEC_M[version];
  const totalData = g1b * g1d + g2b * g2d;
  const bits: number[] = [];
  const pushBits = (val: number, len: number): void => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, version >= 10 ? 16 : 8);
  for (const b of bytes) pushBits(b, 8);

  const maxDataBits = totalData * 8;
  const term = Math.min(4, maxDataBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(totalData);
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]!;
    data[i >> 3] = v;
  }
  const padBytes = [0xec, 0x11];
  for (let i = bits.length >> 3, p = 0; i < totalData; i++, p = (p + 1) & 1) {
    data[i] = padBytes[p]!;
  }

  // Split into RS blocks & interleave
  const blocks: { data: Uint8Array; ec: Uint8Array }[] = [];
  let offset = 0;
  for (let i = 0; i < g1b; i++) {
    const slice = data.subarray(offset, offset + g1d);
    blocks.push({ data: slice, ec: rsRemainder(slice, ecLen) });
    offset += g1d;
  }
  for (let i = 0; i < g2b; i++) {
    const slice = data.subarray(offset, offset + g2d);
    blocks.push({ data: slice, ec: rsRemainder(slice, ecLen) });
    offset += g2d;
  }

  const out: number[] = [];
  const maxD = Math.max(g1d, g2d);
  for (let i = 0; i < maxD; i++) {
    for (const b of blocks) {
      if (i < b.data.length) out.push(b.data[i]!);
    }
  }
  for (let i = 0; i < ecLen; i++) {
    for (const b of blocks) out.push(b.ec[i]!);
  }
  return Uint8Array.from(out);
}

function formatBits(mask: number): number {
  const data = mask & 7; // ECC M = 00
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if ((rem >>> (i + 10)) & 1) rem ^= 0x537 << i;
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function versionBits(ver: number): number {
  let rem = ver << 12;
  for (let i = 5; i >= 0; i--) {
    if ((rem >>> (i + 12)) & 1) rem ^= 0x1f25 << i;
  }
  return (ver << 12) | rem;
}

type SetModuleFn = (r: number, c: number, dark: boolean) => void;

interface FunctionPatterns {
  mods: Uint8Array[];
  isFn: Uint8Array[];
  setFn: SetModuleFn;
}

function placeFunctionPatterns(size: number, version: QrVersion): FunctionPatterns {
  const mods = Array.from({ length: size }, () => new Uint8Array(size));
  const isFn = Array.from({ length: size }, () => new Uint8Array(size));

  const setFn: SetModuleFn = (r, c, dark) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    mods[r]![c] = dark ? 1 : 0;
    isFn[r]![c] = 1;
  };

  const drawFinder = (tr: number, tc: number): void => {
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const r = tr + dy;
        const c = tc + dx;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const dist = Math.max(Math.abs(dy - 3), Math.abs(dx - 3));
        setFn(r, c, dist !== 2 && dist !== 4);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  const align = ALIGN_POS[version];
  for (let i = 0; i < align.length; i++) {
    for (let j = 0; j < align.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) {
        continue;
      }
      const cr = align[i]!;
      const cc = align[j]!;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFn(cr + dy, cc + dx, Math.max(Math.abs(dy), Math.abs(dx)) !== 1);
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i++) {
    const dark = (i & 1) === 0;
    if (!isFn[6]![i]) setFn(6, i, dark);
    if (!isFn[i]![6]) setFn(i, 6, dark);
  }

  setFn(size - 8, 8, true); // Dark module

  // Reserve format info cells so data placement skips them
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isFn[8]![i] = 1;
      isFn[i]![8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    if (i < 7) isFn[size - 1 - i]![8] = 1;
    isFn[8]![size - 8 + i] = 1;
  }

  if (version >= 7) {
    const vbits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const dark = ((vbits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFn(a, b, dark);
      setFn(b, a, dark);
    }
  }

  return { mods, isFn, setFn };
}

function drawFormat(setFn: SetModuleFn, size: number, mask: number): void {
  const bits = formatBits(mask);
  const bit = (pos: number): boolean => ((bits >>> pos) & 1) === 1;

  // ISO/IEC 18004 Section 7.9.1: MSB (bit 14) starts at (8, 0) / (size-1, 8), LSB (bit 0) ends at (0, 8) / (8, size-1)
  for (let i = 0; i <= 5; i++) setFn(8, i, bit(14 - i));
  setFn(8, 7, bit(8));
  setFn(8, 8, bit(7));
  setFn(7, 8, bit(6));
  for (let i = 0; i <= 5; i++) setFn(5 - i, 8, bit(5 - i));

  for (let i = 0; i < 7; i++) setFn(size - 1 - i, 8, bit(14 - i));
  for (let i = 0; i < 8; i++) setFn(8, size - 8 + i, bit(7 - i));
}

const MASK_FNS: readonly ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function penaltyScore(mods: readonly Uint8Array[], size: number): number {
  let score = 0;

  // Rule 1: adjacent same-color modules in rows and cols
  for (let r = 0; r < size; r++) {
    let runColor = mods[r]![0]!;
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (mods[r]![c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = mods[r]![c]!;
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = mods[0]![c]!;
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (mods[r]![c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = mods[r]![c]!;
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const col = mods[r]![c];
      if (col === mods[r]![c + 1] && col === mods[r + 1]![c] && col === mods[r + 1]![c + 1]) {
        score += 3;
      }
    }
  }

  // Rule 3: finder-like 1:1:3:1:1 patterns
  const checkLine = (arr: Uint8Array): void => {
    for (let i = 0; i <= arr.length - 11; i++) {
      const p1 =
        arr[i] === 1 &&
        arr[i + 1] === 0 &&
        arr[i + 2] === 1 &&
        arr[i + 3] === 1 &&
        arr[i + 4] === 1 &&
        arr[i + 5] === 0 &&
        arr[i + 6] === 1 &&
        arr[i + 7] === 0 &&
        arr[i + 8] === 0 &&
        arr[i + 9] === 0 &&
        arr[i + 10] === 0;
      const p2 =
        arr[i] === 0 &&
        arr[i + 1] === 0 &&
        arr[i + 2] === 0 &&
        arr[i + 3] === 0 &&
        arr[i + 4] === 1 &&
        arr[i + 5] === 0 &&
        arr[i + 6] === 1 &&
        arr[i + 7] === 1 &&
        arr[i + 8] === 1 &&
        arr[i + 9] === 0 &&
        arr[i + 10] === 1;
      if (p1 || p2) score += 40;
    }
  };
  const colArr = new Uint8Array(size);
  for (let r = 0; r < size; r++) checkLine(mods[r]!);
  for (let c = 0; c < size; c++) {
    for (let r = 0; r < size; r++) colArr[r] = mods[r]![c]!;
    checkLine(colArr);
  }

  // Rule 4: dark ratio deviation from 50%
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) dark += mods[r]![c]!;
  }
  const pct = (dark * 100) / (size * size);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  score += k * 10;

  return score;
}

/** Encodes a string into a QR matrix { version, size, mask, modules } using ECC-M Byte mode. */
export function encodeQrMatrix(text: unknown): QrMatrix {
  const bytes = new TextEncoder().encode(String(text));
  const version = chooseVersion(bytes.length);
  const size = 17 + 4 * version;
  const codewords = buildCodewords(bytes, version);
  const { mods, isFn, setFn } = placeFunctionPatterns(size, version);

  // Place data bits in upward/downward zigzag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - step : step;
        if (isFn[r]![c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3]! >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        mods[r]![c] = bit;
      }
    }
  }

  let bestMask = 0;
  let bestScore = Infinity;
  let bestMods: Uint8Array[] | null = null;

  for (let mask = 0; mask < 8; mask++) {
    const fn = MASK_FNS[mask]!;
    const cand = mods.map((row, r) =>
      Uint8Array.from(row, (v, c) => (isFn[r]![c] ? v : v ^ (fn(r, c) ? 1 : 0)))
    );
    const setCand: SetModuleFn = (r, c, dark) => {
      cand[r]![c] = dark ? 1 : 0;
    };
    drawFormat(setCand, size, mask);
    const s = penaltyScore(cand, size);
    if (s < bestScore) {
      bestScore = s;
      bestMask = mask;
      bestMods = cand;
    }
  }

  return { version, size, mask: bestMask, modules: bestMods! };
}

/** Renders a crisp SVG QR code string with ISO 4-module white quiet zone. */
export function renderQrSvg(text: unknown, { size = 240, margin = 4, fg = '#000000', bg = '#ffffff' }: RenderQrSvgOptions = {}): string {
  const qr = encodeQrMatrix(text);
  const view = qr.size + margin * 2;
  let d = '';
  for (let r = 0; r < qr.size; r++) {
    const row = qr.modules[r]!;
    let c = 0;
    while (c < qr.size) {
      if (row[c] === 1) {
        let len = 1;
        while (c + len < qr.size && row[c + len] === 1) len++;
        d += `M${c + margin} ${r + margin}h${len}v1h-${len}z`;
        c += len;
      } else {
        c++;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${view} ${view}" shape-rendering="crispEdges" role="img" aria-label="Kode QR Room Game 24"><rect width="${view}" height="${view}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
}
