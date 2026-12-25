import { DEFAULT_SETTINGS, type ClankwriterSettings } from "../types.ts";

/** Fills gaps and clamps every knob: API callers can pass anything at all. */
export function normalizeSettings(settings: Partial<ClankwriterSettings>): ClankwriterSettings {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  const breakMinSeconds = clampInt(merged.breakMinSeconds, 3, 60);

  return {
    text: merged.text,
    wpm: clampInt(merged.wpm, 20, 150),
    speedVariance: clampInt(merged.speedVariance, 0, 80),
    typoRate: clampInt(merged.typoRate, 0, 30),
    detourRate: clampInt(merged.detourRate, 0, 25),
    breakFrequencySeconds: clampInt(merged.breakFrequencySeconds, 10, 600),
    breakFrequencyVariance: clampInt(merged.breakFrequencyVariance, 0, 100),
    breakMinSeconds,
    breakMaxSeconds: clampInt(merged.breakMaxSeconds, breakMinSeconds, 90)
  };
}

function clampInt(value: number, min: number, max: number): number {
  return Math.min(Math.max(Math.round(value), min), max);
}
