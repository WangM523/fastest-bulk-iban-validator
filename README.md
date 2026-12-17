# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/WangM523/fastest-bulk-iban-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/WangM523/fastest-bulk-iban-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun bounty "Fastest Bulk IBAN Checksum Validator in Node".

`main.ts` (plain JavaScript, run as `node main.ts`) reads the single file in
`/input` and writes one answer per line to `/output/<id>.out`:
`<CC> VALID`, `<CC> INVALID`, or `XX INVALID` when the line does not start
with two ASCII letters after spaces are stripped and letters upper-cased.

An IBAN is valid when it is 15-34 characters, matches
`/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and the ISO 13616 rearrangement
(first four characters moved to the end, A-Z replaced by 10-35)
is congruent to 1 mod 97.

## How it is fast

- One pass over the raw input bytes; no string splitting, no regex, no BigInt.
- A 256-entry table maps each byte to its value (digits 0-9, letters 10-35,
  anything else invalid), handling lower case in the same lookup.
- Lines that are already decided (bad leading letters, bad check digits,
  illegal character, overlong) are skipped with a native `indexOf` scan
  for the next newline.
- The body accumulates as a plain number and is reduced mod 97 only when
  it grows past 1e10. The four head characters are folded in at the end:
  the rearranged number is `body * 10^6 + head`, and `10^6 mod 97 = 27`.
- Answers are written as bytes into one preallocated buffer.
