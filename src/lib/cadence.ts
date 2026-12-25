/**
 * The human model: how fast to type, when to slip, when to pause. Pure functions
 * of their inputs plus an injectable random source, so all of it is unit-testable.
 */

import type { ClankwriterSettings } from "../types.ts";

type Random = () => number;

const KEYBOARD_ROWS = [
  { keys: "1234567890", offset: 0 },
  { keys: "qwertyuiop", offset: 0.3 },
  { keys: "asdfghjkl", offset: 0.8 },
  { keys: "zxcvbnm", offset: 1.3 },
  { keys: ",./", offset: 1.8 }
];

const NEIGHBORS = buildNeighborMap();

export function randomBetween(min: number, max: number, random: Random = Math.random): number {
  return min + random() * (max - min);
}

/**
 * The full character at `index`. Emoji and other astral characters span two UTF-16
 * units; typing them as halves puts broken glyphs in editors that insert each one.
 */
export function characterAt(text: string, index: number): string {
  const codePoint = text.codePointAt(index);
  return codePoint === undefined ? "" : String.fromCodePoint(codePoint);
}

export function charDelay(
  char: string,
  settings: ClankwriterSettings,
  random: Random = Math.random
): number {
  const baseDelay = 60000 / (settings.wpm * 5);
  const variance = settings.speedVariance / 100;
  const delay = baseDelay * randomBetween(Math.max(0.12, 1 - variance), 1 + variance, random);

  if (char === " ") return delay * 0.55;
  if (char === "\n") return delay * 3.8;
  if (/[.,!?;:]/.test(char)) return delay * 2.7;
  if (/[A-Z]/.test(char)) return delay * 1.15;
  return delay;
}

export function shouldMistype(
  char: string,
  settings: ClankwriterSettings,
  random: Random = Math.random
): boolean {
  return /[a-zA-Z,./]/.test(char) && random() < settings.typoRate / 100;
}

/** A key adjacent to `char`, matching its case, or null when it has no neighbours. */
export function getNearbyTypo(char: string, random: Random = Math.random): string | null {
  const lowercase = char.toLowerCase();
  const neighbors = NEIGHBORS.get(lowercase);
  if (!neighbors?.length) return null;

  const typo = neighbors[Math.floor(random() * neighbors.length)];
  return char === lowercase ? typo : typo.toUpperCase();
}

export function computeBreakThreshold(
  settings: ClankwriterSettings,
  random: Random = Math.random
): number {
  const variance = settings.breakFrequencyVariance / 100;
  const multiplier = 1 + (random() * 2 - 1) * variance;
  return Math.max(1000, settings.breakFrequencySeconds * 1000 * multiplier);
}

/** Breaks only happen after whitespace or punctuation, never mid-word. */
export function isBreakPoint(text: string, index: number): boolean {
  return /\s|[.,!?;:]/.test(text[index - 1] ?? "");
}

export function isWordStart(text: string, index: number): boolean {
  return /[A-Za-z]/.test(text[index] ?? "") && !/[A-Za-z]/.test(text[index - 1] ?? " ");
}

export function isLineStart(text: string, index: number): boolean {
  return index === 0 || text[index - 1] === "\n";
}

/** An upcoming word to type early by mistake, or null when none is suitable. */
export function pickDetourWord(
  text: string,
  index: number,
  random: Random = Math.random
): string | null {
  const upcoming = Array.from(text.slice(index).matchAll(/\b[A-Za-z][A-Za-z'-]{2,10}\b/g))
    .map((match) => match[0])
    .slice(1, 8)
    .filter((word) => word.length <= 10);

  return upcoming.length ? upcoming[Math.floor(random() * upcoming.length)] : null;
}

function buildNeighborMap(): Map<string, string[]> {
  const keys = KEYBOARD_ROWS.flatMap(({ keys: rowKeys, offset }, row) =>
    [...rowKeys].map((key, index) => ({ key, row, column: offset + index }))
  );

  return new Map(
    keys.map((from) => [
      from.key,
      keys
        .filter(
          (to) =>
            to.key !== from.key &&
            Math.abs(to.row - from.row) <= 1 &&
            Math.abs(to.column - from.column) <= 1.2
        )
        .map((to) => to.key)
    ])
  );
}
