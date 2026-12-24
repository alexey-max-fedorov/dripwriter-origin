import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  characterAt,
  charDelay,
  computeBreakThreshold,
  getNearbyTypo,
  isBreakPoint,
  isLineStart,
  isWordStart,
  pickDetourWord,
  shouldMistype
} from "../src/lib/cadence.ts";
import { normalizeSettings } from "../src/lib/settings.ts";
import { DEFAULT_SETTINGS } from "../src/types.ts";

const steady = { ...DEFAULT_SETTINGS, wpm: 60, speedVariance: 0 };
const mid = () => 0.5;

describe("characterAt", () => {
  it("keeps astral characters whole", () => {
    assert.equal(characterAt("a😀b", 1), "😀");
    assert.equal(characterAt("a😀b", 3), "b");
    assert.equal(characterAt("a", 5), "");
  });

  it("walks a string without splitting or dropping anything", () => {
    const text = "hi 👋🏽 é\n𝒳!";
    const seen: string[] = [];
    for (let i = 0; i < text.length; i += seen.at(-1)!.length) seen.push(characterAt(text, i));
    assert.equal(seen.join(""), text);
    assert.ok(seen.every((char) => char.isWellFormed()));
  });
});

describe("charDelay", () => {
  it("types 5 characters per word at the chosen WPM", () => {
    assert.equal(charDelay("a", steady, mid), 200);
    assert.equal(charDelay("a", { ...steady, wpm: 120 }, mid), 100);
  });

  it("lingers on punctuation and newlines and hurries over spaces", () => {
    assert.ok(charDelay(" ", steady, mid) < charDelay("a", steady, mid));
    assert.ok(charDelay(".", steady, mid) > charDelay("a", steady, mid));
    assert.ok(charDelay("\n", steady, mid) > charDelay(".", steady, mid));
  });

  it("stays within the variance band", () => {
    const varied = { ...steady, speedVariance: 50 };
    assert.equal(charDelay("a", varied, () => 0), 100);
    assert.equal(charDelay("a", varied, () => 1), 300);
  });
});

describe("typos", () => {
  it("only slips onto adjacent keys and preserves case", () => {
    for (let r = 0; r < 1; r += 0.05) {
      assert.match(getNearbyTypo("g", () => r)!, /[rtyfhcvb]/);
      assert.match(getNearbyTypo("G", () => r)!, /[RTYFHCVB]/);
    }
    assert.equal(getNearbyTypo("é"), null);
  });

  it("respects the rate and never mistypes whitespace or digits", () => {
    assert.equal(shouldMistype("a", { ...steady, typoRate: 0 }, () => 0), false);
    assert.equal(shouldMistype("a", { ...steady, typoRate: 10 }, () => 0.05), true);
    assert.equal(shouldMistype(" ", { ...steady, typoRate: 30 }, () => 0), false);
    assert.equal(shouldMistype("7", { ...steady, typoRate: 30 }, () => 0), false);
  });
});

describe("words and breaks", () => {
  it("finds word starts and break points", () => {
    assert.equal(isWordStart("one two", 0), true);
    assert.equal(isWordStart("one two", 4), true);
    assert.equal(isWordStart("one two", 5), false);
    assert.equal(isBreakPoint("one two", 4), true);
    assert.equal(isBreakPoint("one two", 2), false);
    assert.equal(isBreakPoint("one", 0), false);
  });

  it("finds the first character of each line", () => {
    const text = "ab\n\nc";
    assert.deepEqual([0, 1, 2, 3, 4].map((i) => isLineStart(text, i)), [true, false, false, true, true]);
  });

  it("detours to an upcoming word, never the current one", () => {
    assert.equal(pickDetourWord("alpha bravo charlie", 0, () => 0), "bravo");
    assert.equal(pickDetourWord("alpha", 0), null);
  });

  it("varies break timing around the chosen frequency", () => {
    const settings = { ...steady, breakFrequencySeconds: 60, breakFrequencyVariance: 50 };
    assert.equal(computeBreakThreshold(settings, mid), 60_000);
    assert.equal(computeBreakThreshold(settings, () => 0), 30_000);
  });
});

describe("normalizeSettings", () => {
  it("fills gaps and clamps out-of-range knobs", () => {
    const settings = normalizeSettings({ text: "x", wpm: 9000, typoRate: -4 });
    assert.equal(settings.wpm, 150);
    assert.equal(settings.typoRate, 0);
    assert.equal(settings.detourRate, DEFAULT_SETTINGS.detourRate);
  });

  it("never lets the longest break fall below the shortest", () => {
    const settings = normalizeSettings({ text: "x", breakMinSeconds: 20, breakMaxSeconds: 5 });
    assert.equal(settings.breakMaxSeconds, 20);
  });
});
