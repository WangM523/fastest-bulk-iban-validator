// Fastest bulk IBAN checksum validator (ISO 13616 mod-97).
// Reads the single file in /input, writes one answer per line to /output.
// One pass over the raw bytes: spaces skipped, a-z upper-cased via tables,
// the running number reduced mod 97 only when it grows large.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// Byte -> value: digits 0-9, letters (either case) 10-35, anything else -1.
const VAL = new Int8Array(256).fill(-1);
// Byte -> decimal multiplier for appending it to the running number:
// 10 for a digit, 100 for a letter (two decimal digits).
const MUL = new Uint8Array(256);
for (let c = 48; c <= 57; c++) { VAL[c] = c - 48; MUL[c] = 10; }
for (let c = 65; c <= 90; c++) { VAL[c] = c - 55; MUL[c] = 100; }
for (let c = 97; c <= 122; c++) { VAL[c] = c - 87; MUL[c] = 100; }

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

// Count lines (every LF ends a line; a trailing partial line still counts).
let lines = 0;
for (let i = buf.indexOf(10); i !== -1; i = buf.indexOf(10, i + 1)) lines++;
if (n > 0 && buf[n - 1] !== 10) lines++;

const out = Buffer.allocUnsafe(lines * 11);
let o = 0;

let i = 0;
while (i < n) {
  // Head: the first four non-space characters, CC + two check digits.
  // head folds the head's contribution to the final mod:
  // headValue % 97 = (L1*9 + L2*3 + check) % 97.
  let pos = 0;
  let cc1 = 88; // 'X'
  let cc2 = 88;
  let head = 0;
  let bad = 0; // 1 = XX INVALID, 2 = CC INVALID, decided already

  while (pos < 4 && i < n) {
    const b = buf[i++];
    if (b === 10) { i--; break; }
    if (b === 32) continue;
    const v = VAL[b];
    if (pos < 2) {
      if (v < 10) { bad = 1; break; }
      if (pos === 0) { cc1 = v + 55; head = v * 9; }
      else { cc2 = v + 55; head += v * 3; }
    } else {
      if (v < 0 || v > 9) { bad = 2; break; }
      head += pos === 2 ? v * 10 : v;
    }
    pos++;
  }

  if (!bad && pos === 4) {
    // Body: tight loop over the remaining characters of the line.
    let acc = 0;
    while (i < n) {
      const b = buf[i++];
      if (b === 10) { i--; break; }
      if (b === 32) continue;
      const v = VAL[b];
      if (v < 0) { bad = 2; break; }
      acc = acc * MUL[b] + v;
      if (acc > 10000000000) acc %= 97;
      if (++pos > 34) { bad = 2; break; }
    }
    if (!bad) {
      // Rearranged number = body followed by the 6 head digits, so
      // mod = body * 10^6 + headValue, with 10^6 % 97 = 27.
      const valid = pos >= 15 && ((acc % 97) * 27 + head) % 97 === 1;
      out[o++] = cc1; out[o++] = cc2; out[o++] = 32;
      if (valid) {
        out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
      } else {
        out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
        out[o++] = 76; out[o++] = 73; out[o++] = 68;
      }
      out[o++] = 10;
      if (i < n) i++; // consume the LF
      continue;
    }
  }

  // Decided early, or the line ended inside the head: emit and skip to LF.
  if (bad === 1 || pos < 2) { cc1 = 88; cc2 = 88; }
  out[o++] = cc1; out[o++] = cc2; out[o++] = 32;
  out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
  out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
  const e = buf.indexOf(10, i);
  i = e === -1 ? n : e + 1;
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out.subarray(0, o));
