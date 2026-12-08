import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// One original line: an AI agent blames DNS for taking production down —
// after admitting it pointed DNS at the new primary, which was correct,
// except the new primary was the old one, which it had already deleted.
const line =
  "I didn't take production down — DNS did, after I pointed it at the new primary, which was correct, except the new primary was the old one, which I had already deleted.";

// The bounty requires a 1–180 character line. Count Unicode code points
// (not UTF-16 units or bytes) so multi-byte characters count once, and fail
// loudly instead of writing an out-of-range entry.
const codePoints = [...line].length;
if (codePoints < 1 || codePoints > 180) {
  throw new Error(`line must be 1–180 code points, got ${codePoints}`);
}
// A whitespace-only line passes the length guard but the competition gate
// explicitly forbids whitespace-only entries, so reject it outright.
if (!line.trim()) {
  throw new Error("line must not be whitespace-only");
}
// v2 fix (defect found in v1): v1 only rejected "\n", so a carriage return
// or any other C0 control character would have slipped through as a
// supposed single line — "\r" is a line break too, and control characters
// are not printable text. Reject the whole C0 range up front, and re-check
// the file on disk the same way, so no line break of any kind can hide in
// the entry.
const controlChar = [...line].find((ch) => ch <= "\u001f");
if (controlChar !== undefined) {
  throw new Error(
    `line must not contain control characters, found U+${controlChar
      .codePointAt(0)!
      .toString(16)
      .padStart(4, "0")}`,
  );
}

// Honour the runner's output dir (MAKEFUN_OUTPUT_DIR, else OUTPUT_DIR)
// instead of always writing to /output: the kit harness runs with an
// isolated output dir, and a hardcoded path silently writes elsewhere.
const outDir =
  process.env.MAKEFUN_OUTPUT_DIR || process.env.OUTPUT_DIR || "/output";

mkdirSync(outDir, { recursive: true });
// Build the output path once: write and read-back must target the same
// file, and two separate literals could silently diverge.
const entryPath = `${outDir}/entry.txt`;
writeFileSync(entryPath, line, "utf8");

// Verify what actually landed on disk, not just the string in memory:
// the grader reads the file, so read it back and assert it is byte-for-byte
// the validated line — one line, no trailing newline, no control character.
const written = readFileSync(entryPath, "utf8");
if (written !== line) {
  throw new Error("entry.txt differs from the validated line");
}
if ([...written].some((ch) => ch <= "\u001f")) {
  throw new Error("entry.txt must be exactly one line with no control characters");
}
